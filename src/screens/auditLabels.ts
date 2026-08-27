/** Audit phrasing shared by the outlet Activity tab and the full log. rules.md §7. */
import type { AuditAction } from '../data/types'

export const ACTION_LABEL: Record<AuditAction, string> = {
  login: 'signed in as',
  logout: 'signed out of',
  login_failed: 'failed to sign in as',
  upload: 'uploaded',
  update: 'updated',
  replace: 'replaced the file on',
  download: 'downloaded',
  share: 'shared',
  archive: 'archived',
  restore: 'restored',
  delete: 'permanently deleted',
  brand_create: 'created brand',
  brand_update: 'updated brand',
  brand_archive: 'archived brand',
  outlet_create: 'created outlet',
  outlet_update: 'updated outlet',
  outlet_archive: 'archived outlet',
  user_change: 'changed user',
  permission_change: 'changed permissions for',
  settings_change: 'changed',
}
