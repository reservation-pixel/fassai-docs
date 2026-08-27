import { describe, expect, it } from 'vitest'
import type { User } from '../../data/types'
import { can, canAccessOutlet, canSeeDocument, visibleDocuments } from '../permissions'

const user = (role: User['role'], outletAccess: string[] = []): Pick<User, 'role' | 'outletAccess'> =>
  ({ role, outletAccess })

describe('can — rules.md §5', () => {
  it('gives super admin permanent deletion, and gives it to nobody else', () => {
    expect(can(user('super_admin'), 'document.delete')).toBe(true)
    expect(can(user('admin'), 'document.delete')).toBe(false)
    expect(can(user('outlet_manager'), 'document.delete')).toBe(false)
  })

  it('keeps viewer/auditor read-only', () => {
    expect(can(user('viewer'), 'document.view')).toBe(true)
    expect(can(user('viewer'), 'document.download')).toBe(true)
    expect(can(user('viewer'), 'document.upload')).toBe(false)
    expect(can(user('viewer'), 'document.archive')).toBe(false)
  })

  it('lets staff view and download but not upload', () => {
    expect(can(user('staff'), 'document.download')).toBe(true)
    expect(can(user('staff'), 'document.upload')).toBe(false)
  })

  it('keeps outlet managers out of org administration', () => {
    expect(can(user('outlet_manager'), 'document.upload')).toBe(true)
    expect(can(user('outlet_manager'), 'user.manage')).toBe(false)
    expect(can(user('outlet_manager'), 'brand.manage')).toBe(false)
  })

  it('denies everything to a missing user', () => {
    expect(can(undefined, 'document.view')).toBe(false)
    expect(can(null, 'document.view')).toBe(false)
  })
})

describe('outlet scoping — rules.md §1', () => {
  it('limits an outlet manager to assigned outlets', () => {
    const manager = user('outlet_manager', ['o1'])
    expect(canAccessOutlet(manager, 'o1')).toBe(true)
    expect(canAccessOutlet(manager, 'o2')).toBe(false)
  })

  it('gives org-wide roles every outlet without an explicit grant', () => {
    expect(canAccessOutlet(user('admin'), 'anything')).toBe(true)
    expect(canAccessOutlet(user('super_admin'), 'anything')).toBe(true)
  })

  it('keeps company and brand documents visible to everyone who can view', () => {
    const manager = user('outlet_manager', ['o1'])
    expect(canSeeDocument(manager, { scope: 'organization' })).toBe(true)
    expect(canSeeDocument(manager, { scope: 'brand' })).toBe(true)
    expect(canSeeDocument(manager, { scope: 'outlet', outletId: 'o2' })).toBe(false)
  })

  it('filters a list before any count is shown', () => {
    const manager = user('staff', ['o1'])
    const docs = [
      { id: 'a', scope: 'outlet' as const, outletId: 'o1' },
      { id: 'b', scope: 'outlet' as const, outletId: 'o2' },
      { id: 'c', scope: 'organization' as const },
    ]
    expect(visibleDocuments(manager, docs).map((d) => d.id)).toEqual(['a', 'c'])
    expect(visibleDocuments(user('admin'), docs)).toHaveLength(3)
  })
})
