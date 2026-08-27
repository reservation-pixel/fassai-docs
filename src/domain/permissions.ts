/**
 * Role → action matrix, rules.md §5.
 *
 * This gates the UI only. Once the API exists these same checks must run
 * server-side (architecture.md §7) — a hidden button is not authorisation.
 */
import type { Doc, ID, Role, User } from '../data/types'

export type Action =
  | 'document.view' | 'document.upload' | 'document.edit' | 'document.replace'
  | 'document.download' | 'document.share' | 'document.archive' | 'document.delete'
  | 'brand.manage' | 'outlet.manage' | 'type.manage'
  | 'user.manage' | 'settings.manage' | 'audit.view'

const MATRIX: Record<Role, Action[]> = {
  super_admin: [
    'document.view', 'document.upload', 'document.edit', 'document.replace',
    'document.download', 'document.share', 'document.archive', 'document.delete',
    'brand.manage', 'outlet.manage', 'type.manage',
    'user.manage', 'settings.manage', 'audit.view',
  ],
  admin: [
    'document.view', 'document.upload', 'document.edit', 'document.replace',
    'document.download', 'document.share', 'document.archive',
    'brand.manage', 'outlet.manage', 'type.manage',
    'user.manage', 'audit.view',
  ],
  outlet_manager: [
    'document.view', 'document.upload', 'document.edit', 'document.replace',
    'document.download', 'document.share',
  ],
  staff: ['document.view', 'document.download'],
  viewer: ['document.view', 'document.download', 'audit.view'],
}

export function can(user: Pick<User, 'role'> | null | undefined, action: Action): boolean {
  if (!user) return false
  return MATRIX[user.role].includes(action)
}

/**
 * Outlet scoping — rules.md §1: non-admin users reach only assigned outlets.
 * Org- and brand-level documents stay visible to everyone who can view, since
 * they are company records rather than outlet records.
 */
export function canAccessOutlet(user: Pick<User, 'role' | 'outletAccess'>, outletId: ID): boolean {
  if (isOrgWide(user.role)) return true
  return user.outletAccess.includes(outletId)
}

export function isOrgWide(role: Role): boolean {
  return role === 'super_admin' || role === 'admin' || role === 'viewer'
}

export function canSeeDocument(user: Pick<User, 'role' | 'outletAccess'>, doc: Pick<Doc, 'scope' | 'outletId'>): boolean {
  if (doc.scope !== 'outlet' || !doc.outletId) return true
  return canAccessOutlet(user, doc.outletId)
}

/** Filters a list to what this user may see. Applied before any count is shown. */
export function visibleDocuments<T extends Pick<Doc, 'scope' | 'outletId'>>(
  user: Pick<User, 'role' | 'outletAccess'>,
  docs: T[],
): T[] {
  if (isOrgWide(user.role)) return docs
  return docs.filter((d) => canSeeDocument(user, d))
}

export function visibleOutletIds(user: Pick<User, 'role' | 'outletAccess'>, all: ID[]): ID[] {
  return isOrgWide(user.role) ? all : all.filter((id) => user.outletAccess.includes(id))
}
