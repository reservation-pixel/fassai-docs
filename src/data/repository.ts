/**
 * The seam between screens and storage.
 *
 * Screens import ONLY this interface. Today it is backed by IndexedDB
 * (`local/repo.ts`); when the Node/Prisma API lands, `api/repo.ts` implements the
 * same shape and `getRepository()` in `index.ts` changes — no screen changes.
 */
import type {
  AuditAction, AuditLog, Brand, Doc, DocumentCategory, DocumentScope,
  DocumentType, DocumentVersion, ID, Notification, Organization, Outlet,
  Settings, User,
} from './types'

export interface DocumentFilter {
  search?: string
  brandId?: ID
  outletId?: ID
  categoryId?: ID
  typeId?: ID
  scope?: DocumentScope
  /** Compliance status is computed, so filtering happens after load. */
  includeArchived?: boolean
}

export interface NewDocumentInput {
  scope: DocumentScope
  brandId?: ID
  outletId?: ID
  typeId: ID
  name: string
  documentNumber?: string
  issueDate?: string
  expiryDate?: string
  issuingAuthority?: string
  notes?: string
  file: File | Blob
  filename: string
  mimeType: string
}

export interface AuditInput {
  action: AuditAction
  targetType: AuditLog['targetType']
  targetId: ID
  targetName: string
  outletId?: ID
  brandId?: ID
  meta?: Record<string, unknown>
}

export interface Repository {
  init(): Promise<void>

  getOrganization(): Promise<Organization>
  updateOrganization(patch: Partial<Organization>): Promise<Organization>

  getSettings(): Promise<Settings>
  updateSettings(patch: Partial<Settings>): Promise<Settings>

  listBrands(includeArchived?: boolean): Promise<Brand[]>
  getBrand(id: ID): Promise<Brand | undefined>
  createBrand(input: Omit<Brand, 'id' | 'orgId' | 'createdAt' | 'archived'>): Promise<Brand>
  updateBrand(id: ID, patch: Partial<Brand>): Promise<Brand>
  archiveBrand(id: ID, archived: boolean): Promise<Brand>

  listOutlets(brandId?: ID, includeArchived?: boolean): Promise<Outlet[]>
  getOutlet(id: ID): Promise<Outlet | undefined>
  createOutlet(input: Omit<Outlet, 'id' | 'orgId' | 'createdAt' | 'archived'>): Promise<Outlet>
  updateOutlet(id: ID, patch: Partial<Outlet>): Promise<Outlet>
  archiveOutlet(id: ID, archived: boolean): Promise<Outlet>

  listCategories(): Promise<DocumentCategory[]>
  listDocumentTypes(categoryId?: ID): Promise<DocumentType[]>
  createDocumentType(input: Omit<DocumentType, 'id'>): Promise<DocumentType>

  listDocuments(filter?: DocumentFilter): Promise<Doc[]>
  getDocument(id: ID): Promise<Doc | undefined>
  createDocument(input: NewDocumentInput): Promise<Doc>
  updateDocument(id: ID, patch: Partial<Doc>): Promise<Doc>
  /** rules.md §2 — writes a new version, never destroys the previous one. */
  replaceDocumentFile(id: ID, file: Blob, filename: string, mimeType: string, note?: string): Promise<Doc>
  archiveDocument(id: ID, archived: boolean): Promise<Doc>
  deleteDocument(id: ID): Promise<void>

  listVersions(documentId: ID): Promise<DocumentVersion[]>
  /** Returns an object URL the caller must revoke. */
  getFileUrl(fileId: ID): Promise<string>
  getFileBlob(fileId: ID): Promise<Blob | undefined>

  listNotifications(unreadOnly?: boolean): Promise<Notification[]>
  markNotificationRead(id: ID): Promise<void>
  markAllNotificationsRead(): Promise<void>
  /** Idempotent: creates at most one notification per (document, milestone). rules.md §4. */
  syncExpiryNotifications(): Promise<Notification[]>

  listAudit(opts?: { outletId?: ID; brandId?: ID; documentId?: ID; limit?: number }): Promise<AuditLog[]>
  log(input: AuditInput): Promise<void>

  listUsers(): Promise<User[]>
  getCurrentUser(): Promise<User>
  setCurrentUser(id: ID): Promise<User>
  createUser(input: Omit<User, 'id' | 'orgId' | 'createdAt' | 'active'>): Promise<User>
  updateUser(id: ID, patch: Partial<User>): Promise<User>

  /** Wipes local data and re-seeds. Development/reset affordance. */
  resetAll(): Promise<void>
}
