/**
 * Core entities. Mirrors prd.md §4, with `brands` inserted between organization
 * and outlets: Bookends Hospitality → Capiche / Aiko / Beshak → outlets → documents.
 */

export type ID = string

/** rules.md §5 */
export type Role = 'super_admin' | 'admin' | 'outlet_manager' | 'staff' | 'viewer'

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  outlet_manager: 'Outlet Manager',
  staff: 'Staff',
  viewer: 'Viewer / Auditor',
}

/** Where a document hangs in the hierarchy. rules.md §2. */
export type DocumentScope = 'organization' | 'brand' | 'outlet'

/** Computed from expiryDate, never stored. rules.md §3. */
export type ComplianceStatus = 'valid' | 'expiring' | 'expired' | 'no_expiry'

export interface Organization {
  id: ID
  name: string
  legalName?: string
  gstin?: string
  pan?: string
  address?: string
  createdAt: string
}

export interface Brand {
  id: ID
  orgId: ID
  name: string
  /** Short code used in document references, e.g. CAP, AIK, BSK. */
  code: string
  cuisine?: string
  description?: string
  /** Path to the brand's square logo tile. Falls back to the code chip. */
  logo?: string
  /**
   * 'prep' marks a prep/central kitchen: a unit that holds its own licences but
   * has no outlets beneath it, so it is presented and navigated differently.
   */
  kind?: 'brand' | 'prep'
  /** Display order. Lower first; brands without one fall to the end by name. */
  sortOrder?: number
  archived: boolean
  createdAt: string
}

export interface Outlet {
  id: ID
  orgId: ID
  brandId: ID
  /** Location name — the outlet is "<brand> — <name>", e.g. Capiche — Koregaon Park. */
  name: string
  code: string
  address?: string
  city?: string
  contactName?: string
  contactPhone?: string
  contactEmail?: string
  fssaiLicenceNo?: string
  seatingCapacity?: number
  openedOn?: string
  /**
   * Other names this outlet goes by — usually its locality. A document filed as
   * "AIKO AMBLI.pdf" belongs to the Ahmedabad outlet, because Ambli is where it
   * is. Used when matching a filename to an outlet.
   */
  aliases?: string[]
  /** Display order within the brand. Lower first; unset falls to the end by name. */
  sortOrder?: number
  archived: boolean
  createdAt: string
}

export interface DocumentCategory {
  id: ID
  name: string
  /** Lucide-ish icon key resolved in the UI. */
  icon: string
  sortOrder: number
}

export interface DocumentType {
  id: ID
  categoryId: ID
  name: string
  /** Most licences expire; PAN and incorporation records do not. */
  expires: boolean
  /** Typical validity in months — prefills the expiry date on upload. */
  defaultValidityMonths?: number
  /** Which scope this type normally belongs to; the form defaults to it. */
  defaultScope: DocumentScope
  /** Statutory documents are surfaced in compliance rollups. */
  statutory: boolean
  /**
   * Extra words that identify this type in a filename, beyond its own name.
   * "Beshak Surat Application.pdf" is an application, not a certificate.
   */
  matchKeywords?: string[]
}

export interface StoredFile {
  id: ID
  blob: Blob
  filename: string
  mimeType: string
  size: number
  checksum: string
}

export interface DocumentVersion {
  id: ID
  documentId: ID
  version: number
  fileId: ID
  filename: string
  mimeType: string
  size: number
  checksum: string
  uploadedBy: ID
  uploadedAt: string
  note?: string
}

/** Where a document's bytes come from. */
export type DocSource = 'upload' | 'folder'

export interface Doc {
  id: ID
  orgId: ID
  /** 'folder' documents mirror the Documents/ folder and are read-only. */
  source?: DocSource
  /** Set for folder documents: the URL their bytes are served from. */
  fileUrl?: string
  scope: DocumentScope
  /** Set when scope is 'brand' or 'outlet'. */
  brandId?: ID
  /** Set only when scope is 'outlet'. */
  outletId?: ID
  typeId: ID
  categoryId: ID
  name: string
  documentNumber?: string
  issueDate?: string
  /** Absent means "no expiry" — an intentional state, not missing data. rules.md §3. */
  expiryDate?: string
  issuingAuthority?: string
  notes?: string
  /** Points at the newest version; older ones stay in document_versions. */
  currentVersionId: ID
  version: number
  archived: boolean
  createdBy: ID
  createdAt: string
  updatedAt: string
}

export interface User {
  id: ID
  orgId: ID
  name: string
  email: string
  role: Role
  /** Outlet ids an outlet_manager/staff may touch. Empty for org-wide roles. */
  outletAccess: ID[]
  active: boolean
  createdAt: string
}

/** rules.md §3 — milestone days before expiry. */
export type Milestone = 30 | 15 | 7 | 1 | 0

export interface Notification {
  id: ID
  orgId: ID
  documentId: ID
  milestone: Milestone
  title: string
  body: string
  createdAt: string
  readAt?: string
}

export type AuditAction =
  | 'login' | 'logout' | 'login_failed'
  | 'upload' | 'update' | 'replace' | 'download' | 'share'
  | 'archive' | 'restore' | 'delete'
  | 'brand_create' | 'brand_update' | 'brand_archive'
  | 'outlet_create' | 'outlet_update' | 'outlet_archive'
  | 'user_change' | 'permission_change' | 'settings_change'

export interface AuditLog {
  id: ID
  orgId: ID
  actorId: ID
  actorName: string
  action: AuditAction
  targetType: 'document' | 'brand' | 'outlet' | 'user' | 'session' | 'settings'
  targetId: ID
  targetName: string
  /** Denormalised so outlet activity tabs filter without joins. */
  outletId?: ID
  brandId?: ID
  at: string
  meta?: Record<string, unknown>
}

export interface Settings {
  orgId: ID
  /** Days before expiry that flips a document to "Expiring Soon". rules.md §3. */
  warningWindowDays: number
  maxUploadMb: number
}
