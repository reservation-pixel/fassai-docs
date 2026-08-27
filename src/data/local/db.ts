/**
 * IndexedDB schema. Metadata lives in object stores; files live as Blobs in a
 * separate `files` store so document rows stay small and cheap to scan.
 */
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type {
  AuditLog, Brand, Doc, DocumentCategory, DocumentType, DocumentVersion,
  Notification, Organization, Outlet, Settings, StoredFile, User,
} from '../types'

export const DB_NAME = 'bookends-docs'
export const DB_VERSION = 1

export interface BookendsDB extends DBSchema {
  meta: { key: string; value: unknown }
  organizations: { key: string; value: Organization }
  settings: { key: string; value: Settings }
  brands: { key: string; value: Brand; indexes: { by_org: string } }
  outlets: { key: string; value: Outlet; indexes: { by_brand: string; by_org: string } }
  categories: { key: string; value: DocumentCategory }
  document_types: { key: string; value: DocumentType; indexes: { by_category: string } }
  documents: {
    key: string
    value: Doc
    indexes: { by_org: string; by_brand: string; by_outlet: string; by_type: string; by_updated: string }
  }
  document_versions: { key: string; value: DocumentVersion; indexes: { by_document: string } }
  files: { key: string; value: StoredFile }
  notifications: { key: string; value: Notification; indexes: { by_document: string; by_created: string } }
  audit_logs: { key: string; value: AuditLog; indexes: { by_at: string; by_outlet: string; by_brand: string; by_target: string } }
  users: { key: string; value: User }
}

let dbPromise: Promise<IDBPDatabase<BookendsDB>> | null = null

export function getDB(): Promise<IDBPDatabase<BookendsDB>> {
  if (!dbPromise) {
    dbPromise = openDB<BookendsDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore('meta')
        db.createObjectStore('organizations', { keyPath: 'id' })
        db.createObjectStore('settings', { keyPath: 'orgId' })

        const brands = db.createObjectStore('brands', { keyPath: 'id' })
        brands.createIndex('by_org', 'orgId')

        const outlets = db.createObjectStore('outlets', { keyPath: 'id' })
        outlets.createIndex('by_brand', 'brandId')
        outlets.createIndex('by_org', 'orgId')

        db.createObjectStore('categories', { keyPath: 'id' })

        const types = db.createObjectStore('document_types', { keyPath: 'id' })
        types.createIndex('by_category', 'categoryId')

        const docs = db.createObjectStore('documents', { keyPath: 'id' })
        docs.createIndex('by_org', 'orgId')
        docs.createIndex('by_brand', 'brandId')
        docs.createIndex('by_outlet', 'outletId')
        docs.createIndex('by_type', 'typeId')
        docs.createIndex('by_updated', 'updatedAt')

        const versions = db.createObjectStore('document_versions', { keyPath: 'id' })
        versions.createIndex('by_document', 'documentId')

        db.createObjectStore('files', { keyPath: 'id' })

        const notifs = db.createObjectStore('notifications', { keyPath: 'id' })
        notifs.createIndex('by_document', 'documentId')
        notifs.createIndex('by_created', 'createdAt')

        const audit = db.createObjectStore('audit_logs', { keyPath: 'id' })
        audit.createIndex('by_at', 'at')
        audit.createIndex('by_outlet', 'outletId')
        audit.createIndex('by_brand', 'brandId')
        audit.createIndex('by_target', 'targetId')

        db.createObjectStore('users', { keyPath: 'id' })
      },
    })
  }
  return dbPromise
}

export async function deleteDB(): Promise<void> {
  const db = await getDB()
  db.close()
  dbPromise = null
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(DB_NAME)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
    req.onblocked = () => resolve()
  })
}

/** Sortable, collision-resistant enough for a single-device store. */
export function newId(prefix: string): string {
  const rand = typeof globalThis.crypto?.randomUUID === 'function'
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
    : Math.random().toString(36).slice(2, 12)
  return `${prefix}_${Date.now().toString(36)}${rand}`
}
