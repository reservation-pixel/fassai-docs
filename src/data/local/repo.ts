/**
 * IndexedDB-backed Repository.
 *
 * Every mutation writes an audit entry (rules.md §7) and every file write keeps
 * the prior version (rules.md §2). Deletion is archive-first (rules.md §6).
 */
import { getDB, deleteDB, newId } from './db'
import type {
  AuditInput, DocumentFilter, NewDocumentInput, Repository,
} from '../repository'
import type {
  AuditLog, Brand, Doc, DocumentCategory, DocumentType, DocumentVersion, ID,
  Notification, Organization, Outlet, Settings, User,
} from '../types'
import {
  ORG_ID, ROOT_USER_ID, seedBrands, seedCategories, seedDocumentTypes,
  seedOrganization, seedOutlets, seedPreps, seedSettings, seedUser,
} from '../seed'
import { checksum } from '../../domain/files'
import { MILESTONES, currentMilestone, daysUntil, expiryLabel } from '../../domain/expiry'

const CURRENT_USER_KEY = 'currentUserId'
const SEEDED_KEY = 'seededAt'
const OUTLETS_SEEDED_KEY = 'outletsSeededAt'
const BRAND_LOGOS_KEY = 'brandLogosSeededAt'
const PREPS_SEEDED_KEY = 'prepsSeededAt'
const FSSAI_RENAME_KEY = 'fssaiRenamedAt'
const OUTLET_ALIASES_KEY = 'outletAliasesSeededAt'
const TYPES_TOPUP_KEY = 'typesToppedUpAt'

function nowIso() {
  return new Date().toISOString()
}

export class LocalRepository implements Repository {
  private currentUserId: ID = ROOT_USER_ID

  async init(): Promise<void> {
    const db = await getDB()
    const seeded = await db.get('meta', SEEDED_KEY)
    if (!seeded) {
      const tx = db.transaction(
        ['organizations', 'settings', 'brands', 'categories', 'document_types', 'users', 'meta'],
        'readwrite',
      )
      await tx.objectStore('organizations').put(seedOrganization)
      await tx.objectStore('settings').put(seedSettings)
      for (const b of [...seedBrands, ...seedPreps]) await tx.objectStore('brands').put(b)
      for (const c of seedCategories) await tx.objectStore('categories').put(c)
      for (const t of seedDocumentTypes) await tx.objectStore('document_types').put(t)
      await tx.objectStore('users').put(seedUser)
      await tx.objectStore('meta').put(nowIso(), SEEDED_KEY)
      await tx.done
    }
    // Outlets were added after the first release, so this runs for existing
    // installs too — and skips any outlet already present, to avoid clobbering
    // one the owner has since edited.
    const outletsSeeded = await db.get('meta', OUTLETS_SEEDED_KEY)
    if (!outletsSeeded) {
      const tx = db.transaction(['outlets', 'meta'], 'readwrite')
      const store = tx.objectStore('outlets')
      for (const o of seedOutlets) {
        if (!(await store.get(o.id))) {
          await store.put({ ...o, orgId: ORG_ID, archived: false, createdAt: nowIso() })
        }
      }
      await tx.objectStore('meta').put(nowIso(), OUTLETS_SEEDED_KEY)
      await tx.done
    }

    // Brand logos arrived after the first release; backfill them onto the seeded
    // brands, leaving alone any brand that already carries one.
    const logosSeeded = await db.get('meta', BRAND_LOGOS_KEY)
    if (!logosSeeded) {
      const tx = db.transaction(['brands', 'meta'], 'readwrite')
      const store = tx.objectStore('brands')
      for (const seeded of seedBrands) {
        const existing = await store.get(seeded.id)
        if (existing && !existing.logo && seeded.logo) {
          await store.put({ ...existing, logo: seeded.logo })
        }
      }
      await tx.objectStore('meta').put(nowIso(), BRAND_LOGOS_KEY)
      await tx.done
    }

    // Prep kitchens arrived after the first release; add them to existing
    // installs, skipping any already present.
    const prepsSeeded = await db.get('meta', PREPS_SEEDED_KEY)
    if (!prepsSeeded) {
      const tx = db.transaction(['brands', 'meta'], 'readwrite')
      const store = tx.objectStore('brands')
      for (const prep of seedPreps) {
        if (!(await store.get(prep.id))) await store.put(prep)
      }
      await tx.objectStore('meta').put(nowIso(), PREPS_SEEDED_KEY)
      await tx.done
    }

    // "FSSAI Licence" → "FSSAI Certificate", the owner's term for it.
    const renamed = await db.get('meta', FSSAI_RENAME_KEY)
    if (!renamed) {
      const tx = db.transaction(['document_types', 'meta'], 'readwrite')
      const store = tx.objectStore('document_types')
      const fssai = await store.get('dt_fssai')
      if (fssai && fssai.name === 'FSSAI Licence') {
        await store.put({ ...fssai, name: 'FSSAI Certificate' })
      }
      await tx.objectStore('meta').put(nowIso(), FSSAI_RENAME_KEY)
      await tx.done
    }

    // Outlet aliases arrived after the first release; backfill the seeded ones,
    // leaving alone any outlet that already carries its own.
    const aliasesSeeded = await db.get('meta', OUTLET_ALIASES_KEY)
    if (!aliasesSeeded) {
      const tx = db.transaction(['outlets', 'meta'], 'readwrite')
      const store = tx.objectStore('outlets')
      for (const seeded of seedOutlets) {
        if (!seeded.aliases?.length) continue
        const existing = await store.get(seeded.id)
        if (existing && !existing.aliases?.length) {
          await store.put({ ...existing, aliases: seeded.aliases })
        }
      }
      await tx.objectStore('meta').put(nowIso(), OUTLET_ALIASES_KEY)
      await tx.done
    }

    // Document types added after the first release (FSSAI Application) reach
    // existing installs here, without touching types the owner has edited.
    const typesToppedUp = await db.get('meta', TYPES_TOPUP_KEY)
    if (!typesToppedUp) {
      const tx = db.transaction(['document_types', 'meta'], 'readwrite')
      const store = tx.objectStore('document_types')
      for (const t of seedDocumentTypes) {
        if (!(await store.get(t.id))) await store.put(t)
      }
      await tx.objectStore('meta').put(nowIso(), TYPES_TOPUP_KEY)
      await tx.done
    }

    const stored = (await db.get('meta', CURRENT_USER_KEY)) as ID | undefined
    this.currentUserId = stored ?? ROOT_USER_ID
  }

  // ── Organization & settings ────────────────────────────────────────────
  async getOrganization(): Promise<Organization> {
    const db = await getDB()
    return (await db.get('organizations', ORG_ID)) ?? seedOrganization
  }

  async updateOrganization(patch: Partial<Organization>): Promise<Organization> {
    const db = await getDB()
    const next = { ...(await this.getOrganization()), ...patch, id: ORG_ID }
    await db.put('organizations', next)
    return next
  }

  async getSettings(): Promise<Settings> {
    const db = await getDB()
    return (await db.get('settings', ORG_ID)) ?? seedSettings
  }

  async updateSettings(patch: Partial<Settings>): Promise<Settings> {
    const db = await getDB()
    const next = { ...(await this.getSettings()), ...patch, orgId: ORG_ID }
    await db.put('settings', next)
    await this.log({
      action: 'settings_change', targetType: 'settings', targetId: ORG_ID,
      targetName: 'Settings', meta: patch as Record<string, unknown>,
    })
    return next
  }

  // ── Brands ─────────────────────────────────────────────────────────────
  async listBrands(includeArchived = false): Promise<Brand[]> {
    const db = await getDB()
    const all = await db.getAllFromIndex('brands', 'by_org', ORG_ID)
    return all
      .filter((b) => includeArchived || !b.archived)
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999) || a.name.localeCompare(b.name))
  }

  async getBrand(id: ID): Promise<Brand | undefined> {
    return (await getDB()).get('brands', id)
  }

  async createBrand(input: Omit<Brand, 'id' | 'orgId' | 'createdAt' | 'archived'>): Promise<Brand> {
    const db = await getDB()
    const existing = await db.getAllFromIndex('brands', 'by_org', ORG_ID)
    const nextOrder = Math.max(0, ...existing.map((b) => b.sortOrder ?? 0)) + 1
    const brand: Brand = { sortOrder: nextOrder, ...input, id: newId('brand'), orgId: ORG_ID, archived: false, createdAt: nowIso() }
    await db.put('brands', brand)
    await this.log({ action: 'brand_create', targetType: 'brand', targetId: brand.id, targetName: brand.name, brandId: brand.id })
    return brand
  }

  async updateBrand(id: ID, patch: Partial<Brand>): Promise<Brand> {
    const db = await getDB()
    const existing = await db.get('brands', id)
    if (!existing) throw new Error('Brand not found')
    const next = { ...existing, ...patch, id }
    await db.put('brands', next)
    await this.log({ action: 'brand_update', targetType: 'brand', targetId: id, targetName: next.name, brandId: id })
    return next
  }

  async archiveBrand(id: ID, archived: boolean): Promise<Brand> {
    const next = await this.updateBrand(id, { archived })
    await this.log({
      action: archived ? 'brand_archive' : 'restore', targetType: 'brand',
      targetId: id, targetName: next.name, brandId: id,
    })
    return next
  }

  // ── Outlets ────────────────────────────────────────────────────────────
  async listOutlets(brandId?: ID, includeArchived = false): Promise<Outlet[]> {
    const db = await getDB()
    const all = brandId
      ? await db.getAllFromIndex('outlets', 'by_brand', brandId)
      : await db.getAllFromIndex('outlets', 'by_org', ORG_ID)
    return all
      .filter((o) => includeArchived || !o.archived)
      .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999) || a.name.localeCompare(b.name))
  }

  async getOutlet(id: ID): Promise<Outlet | undefined> {
    return (await getDB()).get('outlets', id)
  }

  async createOutlet(input: Omit<Outlet, 'id' | 'orgId' | 'createdAt' | 'archived'>): Promise<Outlet> {
    const db = await getDB()
    // A new outlet joins the end of its brand's list rather than jumping the queue.
    const siblings = await db.getAllFromIndex('outlets', 'by_brand', input.brandId)
    const nextOrder = Math.max(0, ...siblings.map((o) => o.sortOrder ?? 0)) + 1
    const outlet: Outlet = { sortOrder: nextOrder, ...input, id: newId('outlet'), orgId: ORG_ID, archived: false, createdAt: nowIso() }
    await db.put('outlets', outlet)
    await this.log({
      action: 'outlet_create', targetType: 'outlet', targetId: outlet.id,
      targetName: outlet.name, outletId: outlet.id, brandId: outlet.brandId,
    })
    return outlet
  }

  async updateOutlet(id: ID, patch: Partial<Outlet>): Promise<Outlet> {
    const db = await getDB()
    const existing = await db.get('outlets', id)
    if (!existing) throw new Error('Outlet not found')
    const next = { ...existing, ...patch, id }
    await db.put('outlets', next)
    await this.log({
      action: 'outlet_update', targetType: 'outlet', targetId: id,
      targetName: next.name, outletId: id, brandId: next.brandId,
    })
    return next
  }

  async archiveOutlet(id: ID, archived: boolean): Promise<Outlet> {
    const next = await this.updateOutlet(id, { archived })
    await this.log({
      action: archived ? 'outlet_archive' : 'restore', targetType: 'outlet',
      targetId: id, targetName: next.name, outletId: id, brandId: next.brandId,
    })
    return next
  }

  // ── Catalogue ──────────────────────────────────────────────────────────
  async listCategories(): Promise<DocumentCategory[]> {
    const db = await getDB()
    return (await db.getAll('categories')).sort((a, b) => a.sortOrder - b.sortOrder)
  }

  async listDocumentTypes(categoryId?: ID): Promise<DocumentType[]> {
    const db = await getDB()
    const all = categoryId
      ? await db.getAllFromIndex('document_types', 'by_category', categoryId)
      : await db.getAll('document_types')
    return all.sort((a, b) => a.name.localeCompare(b.name))
  }

  async createDocumentType(input: Omit<DocumentType, 'id'>): Promise<DocumentType> {
    const db = await getDB()
    const type: DocumentType = { ...input, id: newId('dt') }
    await db.put('document_types', type)
    return type
  }

  // ── Documents ──────────────────────────────────────────────────────────
  async listDocuments(filter: DocumentFilter = {}): Promise<Doc[]> {
    const db = await getDB()
    let docs = await db.getAllFromIndex('documents', 'by_org', ORG_ID)

    if (!filter.includeArchived) docs = docs.filter((d) => !d.archived)
    if (filter.outletId) docs = docs.filter((d) => d.outletId === filter.outletId)
    if (filter.brandId) docs = docs.filter((d) => d.brandId === filter.brandId)
    if (filter.categoryId) docs = docs.filter((d) => d.categoryId === filter.categoryId)
    if (filter.typeId) docs = docs.filter((d) => d.typeId === filter.typeId)
    if (filter.scope) docs = docs.filter((d) => d.scope === filter.scope)

    if (filter.search?.trim()) {
      const q = filter.search.trim().toLowerCase()
      docs = docs.filter((d) =>
        d.name.toLowerCase().includes(q) ||
        (d.documentNumber ?? '').toLowerCase().includes(q) ||
        (d.issuingAuthority ?? '').toLowerCase().includes(q) ||
        (d.notes ?? '').toLowerCase().includes(q))
    }

    return docs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  async getDocument(id: ID): Promise<Doc | undefined> {
    return (await getDB()).get('documents', id)
  }

  async createDocument(input: NewDocumentInput): Promise<Doc> {
    const db = await getDB()
    const type = await db.get('document_types', input.typeId)
    if (!type) throw new Error('Unknown document type')

    const blob = input.file instanceof File ? input.file.slice() : input.file
    const sum = await checksum(blob)
    const fileId = newId('file')
    const docId = newId('doc')
    const versionId = newId('ver')
    const at = nowIso()

    const version: DocumentVersion = {
      id: versionId, documentId: docId, version: 1, fileId,
      filename: input.filename, mimeType: input.mimeType, size: blob.size,
      checksum: sum, uploadedBy: this.currentUserId, uploadedAt: at,
    }

    const doc: Doc = {
      id: docId,
      orgId: ORG_ID,
      scope: input.scope,
      brandId: input.brandId,
      outletId: input.scope === 'outlet' ? input.outletId : undefined,
      typeId: input.typeId,
      categoryId: type.categoryId,
      name: input.name.trim(),
      documentNumber: input.documentNumber?.trim() || undefined,
      issueDate: input.issueDate || undefined,
      expiryDate: input.expiryDate || undefined,
      issuingAuthority: input.issuingAuthority?.trim() || undefined,
      notes: input.notes?.trim() || undefined,
      currentVersionId: versionId,
      version: 1,
      archived: false,
      createdBy: this.currentUserId,
      createdAt: at,
      updatedAt: at,
    }

    // rules.md §10 — the file, its version row and the document land together.
    const tx = db.transaction(['files', 'document_versions', 'documents'], 'readwrite')
    await tx.objectStore('files').put({
      id: fileId, blob, filename: input.filename, mimeType: input.mimeType,
      size: blob.size, checksum: sum,
    })
    await tx.objectStore('document_versions').put(version)
    await tx.objectStore('documents').put(doc)
    await tx.done

    await this.log({
      action: 'upload', targetType: 'document', targetId: doc.id, targetName: doc.name,
      outletId: doc.outletId, brandId: doc.brandId,
      meta: { version: 1, size: blob.size, filename: input.filename },
    })
    return doc
  }

  async updateDocument(id: ID, patch: Partial<Doc>): Promise<Doc> {
    const db = await getDB()
    const existing = await db.get('documents', id)
    if (!existing) throw new Error('Document not found')
    const next: Doc = { ...existing, ...patch, id, updatedAt: nowIso() }
    await db.put('documents', next)
    await this.log({
      action: 'update', targetType: 'document', targetId: id, targetName: next.name,
      outletId: next.outletId, brandId: next.brandId,
      meta: { fields: Object.keys(patch) },
    })
    // Expiry may have moved — let a fresh milestone fire.
    if (patch.expiryDate !== undefined) await this.clearNotificationsFor(id)
    return next
  }

  async replaceDocumentFile(id: ID, file: Blob, filename: string, mimeType: string, note?: string): Promise<Doc> {
    const db = await getDB()
    const existing = await db.get('documents', id)
    if (!existing) throw new Error('Document not found')

    const sum = await checksum(file)
    const fileId = newId('file')
    const versionId = newId('ver')
    const at = nowIso()
    const nextVersion = existing.version + 1

    const version: DocumentVersion = {
      id: versionId, documentId: id, version: nextVersion, fileId, filename,
      mimeType, size: file.size, checksum: sum, uploadedBy: this.currentUserId,
      uploadedAt: at, note,
    }
    const next: Doc = { ...existing, currentVersionId: versionId, version: nextVersion, updatedAt: at }

    // The previous version row and its file are deliberately left in place.
    const tx = db.transaction(['files', 'document_versions', 'documents'], 'readwrite')
    await tx.objectStore('files').put({ id: fileId, blob: file, filename, mimeType, size: file.size, checksum: sum })
    await tx.objectStore('document_versions').put(version)
    await tx.objectStore('documents').put(next)
    await tx.done

    await this.log({
      action: 'replace', targetType: 'document', targetId: id, targetName: next.name,
      outletId: next.outletId, brandId: next.brandId,
      meta: { version: nextVersion, previousVersion: existing.version, filename },
    })
    return next
  }

  async archiveDocument(id: ID, archived: boolean): Promise<Doc> {
    const db = await getDB()
    const existing = await db.get('documents', id)
    if (!existing) throw new Error('Document not found')
    const next = { ...existing, archived, updatedAt: nowIso() }
    await db.put('documents', next)
    await this.log({
      action: archived ? 'archive' : 'restore', targetType: 'document',
      targetId: id, targetName: next.name, outletId: next.outletId, brandId: next.brandId,
    })
    return next
  }

  /** Permanent removal. rules.md §6 — audit history survives the record. */
  async deleteDocument(id: ID): Promise<void> {
    const db = await getDB()
    const doc = await db.get('documents', id)
    if (!doc) return
    const versions = await db.getAllFromIndex('document_versions', 'by_document', id)

    const tx = db.transaction(['documents', 'document_versions', 'files', 'notifications'], 'readwrite')
    for (const v of versions) {
      await tx.objectStore('files').delete(v.fileId)
      await tx.objectStore('document_versions').delete(v.id)
    }
    for (const n of await tx.objectStore('notifications').index('by_document').getAllKeys(id)) {
      await tx.objectStore('notifications').delete(n)
    }
    await tx.objectStore('documents').delete(id)
    await tx.done

    await this.log({
      action: 'delete', targetType: 'document', targetId: id, targetName: doc.name,
      outletId: doc.outletId, brandId: doc.brandId,
      meta: { versionsRemoved: versions.length },
    })
  }

  async listVersions(documentId: ID): Promise<DocumentVersion[]> {
    const db = await getDB()
    const all = await db.getAllFromIndex('document_versions', 'by_document', documentId)
    return all.sort((a, b) => b.version - a.version)
  }

  async getFileUrl(fileId: ID): Promise<string> {
    const file = await this.getFileBlob(fileId)
    if (!file) throw new Error('File not found')
    return URL.createObjectURL(file)
  }

  async getFileBlob(fileId: ID): Promise<Blob | undefined> {
    const db = await getDB()
    return (await db.get('files', fileId))?.blob
  }

  // ── Notifications ──────────────────────────────────────────────────────
  async listNotifications(unreadOnly = false): Promise<Notification[]> {
    const db = await getDB()
    const all = await db.getAll('notifications')
    return all
      .filter((n) => !unreadOnly || !n.readAt)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }

  async markNotificationRead(id: ID): Promise<void> {
    const db = await getDB()
    const n = await db.get('notifications', id)
    if (n && !n.readAt) await db.put('notifications', { ...n, readAt: nowIso() })
  }

  async markAllNotificationsRead(): Promise<void> {
    const db = await getDB()
    const tx = db.transaction('notifications', 'readwrite')
    for (const n of await tx.store.getAll()) {
      if (!n.readAt) await tx.store.put({ ...n, readAt: nowIso() })
    }
    await tx.done
  }

  /**
   * rules.md §4 — one notification per (document, milestone), ever.
   * Existing rows are the delivery record that prevents a repeat.
   */
  async syncExpiryNotifications(): Promise<Notification[]> {
    const db = await getDB()
    const docs = (await db.getAllFromIndex('documents', 'by_org', ORG_ID))
      .filter((d) => !d.archived && d.expiryDate)
    const existing = await db.getAll('notifications')
    const seen = new Set(existing.map((n) => `${n.documentId}:${n.milestone}`))
    const created: Notification[] = []

    for (const doc of docs) {
      const milestone = currentMilestone(doc.expiryDate)
      if (milestone === null) continue
      // Backfill every milestone at or above the one reached, so a document
      // added late does not look like it was never flagged.
      for (const m of MILESTONES) {
        const reached = m === 0 ? daysUntil(doc.expiryDate!) < 0 : daysUntil(doc.expiryDate!) <= m
        if (!reached) continue
        const key = `${doc.id}:${m}`
        if (seen.has(key)) continue
        seen.add(key)
        const notif: Notification = {
          id: newId('notif'),
          orgId: ORG_ID,
          documentId: doc.id,
          milestone: m,
          title: m === 0 ? `${doc.name} has expired` : `${doc.name} expires soon`,
          body: expiryLabel(doc.expiryDate),
          createdAt: nowIso(),
        }
        created.push(notif)
      }
    }

    if (created.length) {
      const tx = db.transaction('notifications', 'readwrite')
      for (const n of created) await tx.store.put(n)
      await tx.done
    }
    return created
  }

  private async clearNotificationsFor(documentId: ID): Promise<void> {
    const db = await getDB()
    const tx = db.transaction('notifications', 'readwrite')
    for (const key of await tx.store.index('by_document').getAllKeys(documentId)) {
      await tx.store.delete(key)
    }
    await tx.done
  }

  // ── Audit ──────────────────────────────────────────────────────────────
  async listAudit(opts: { outletId?: ID; brandId?: ID; documentId?: ID; limit?: number } = {}): Promise<AuditLog[]> {
    const db = await getDB()
    let logs: AuditLog[]
    if (opts.outletId) logs = await db.getAllFromIndex('audit_logs', 'by_outlet', opts.outletId)
    else if (opts.brandId) logs = await db.getAllFromIndex('audit_logs', 'by_brand', opts.brandId)
    else if (opts.documentId) logs = await db.getAllFromIndex('audit_logs', 'by_target', opts.documentId)
    else logs = await db.getAll('audit_logs')
    logs.sort((a, b) => b.at.localeCompare(a.at))
    return opts.limit ? logs.slice(0, opts.limit) : logs
  }

  async log(input: AuditInput): Promise<void> {
    const db = await getDB()
    const actor = (await db.get('users', this.currentUserId)) ?? seedUser
    const entry: AuditLog = {
      id: newId('audit'),
      orgId: ORG_ID,
      actorId: actor.id,
      actorName: actor.name,
      at: nowIso(),
      ...input,
    }
    await db.put('audit_logs', entry)
  }

  // ── Users ──────────────────────────────────────────────────────────────
  async listUsers(): Promise<User[]> {
    const db = await getDB()
    return (await db.getAll('users')).sort((a, b) => a.name.localeCompare(b.name))
  }

  async getCurrentUser(): Promise<User> {
    const db = await getDB()
    return (await db.get('users', this.currentUserId)) ?? seedUser
  }

  async setCurrentUser(id: ID): Promise<User> {
    const db = await getDB()
    const user = await db.get('users', id)
    if (!user) throw new Error('User not found')
    this.currentUserId = id
    await db.put('meta', id, CURRENT_USER_KEY)
    await this.log({ action: 'login', targetType: 'session', targetId: id, targetName: user.name })
    return user
  }

  async createUser(input: Omit<User, 'id' | 'orgId' | 'createdAt' | 'active'>): Promise<User> {
    const db = await getDB()
    const user: User = { ...input, id: newId('usr'), orgId: ORG_ID, active: true, createdAt: nowIso() }
    await db.put('users', user)
    await this.log({ action: 'user_change', targetType: 'user', targetId: user.id, targetName: user.name, meta: { created: true, role: user.role } })
    return user
  }

  async updateUser(id: ID, patch: Partial<User>): Promise<User> {
    const db = await getDB()
    const existing = await db.get('users', id)
    if (!existing) throw new Error('User not found')
    const next = { ...existing, ...patch, id }
    await db.put('users', next)
    const roleChanged = patch.role && patch.role !== existing.role
    const accessChanged = patch.outletAccess !== undefined
    await this.log({
      action: roleChanged || accessChanged ? 'permission_change' : 'user_change',
      targetType: 'user', targetId: id, targetName: next.name,
      meta: { role: next.role, outlets: next.outletAccess.length },
    })
    return next
  }

  async resetAll(): Promise<void> {
    await deleteDB()
    this.currentUserId = ROOT_USER_ID
    await this.init()
  }
}
