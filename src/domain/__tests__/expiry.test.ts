import { describe, expect, it } from 'vitest'
import {
  addMonths, countCompliance, currentMilestone, daysUntil, expiryLabel, statusOf, toDateOnly,
} from '../expiry'

/** A fixed "today" so these never drift with the wall clock. */
const TODAY = new Date(2026, 5, 15) // 15 Jun 2026, local

function offset(days: number): string {
  const d = new Date(TODAY)
  d.setDate(d.getDate() + days)
  return toDateOnly(d)
}

describe('statusOf — rules.md §3', () => {
  it('treats a missing expiry date as an intentional "no expiry"', () => {
    expect(statusOf(undefined, 30, TODAY)).toBe('no_expiry')
  })

  it('marks yesterday as expired', () => {
    expect(statusOf(offset(-1), 30, TODAY)).toBe('expired')
  })

  it('marks today as expiring, not expired — the licence is still valid today', () => {
    expect(statusOf(offset(0), 30, TODAY)).toBe('expiring')
  })

  it('marks the last day of the warning window as expiring', () => {
    expect(statusOf(offset(30), 30, TODAY)).toBe('expiring')
  })

  it('marks one day past the window as valid', () => {
    expect(statusOf(offset(31), 30, TODAY)).toBe('valid')
  })

  it('honours a changed warning window', () => {
    expect(statusOf(offset(45), 30, TODAY)).toBe('valid')
    expect(statusOf(offset(45), 60, TODAY)).toBe('expiring')
  })
})

describe('daysUntil', () => {
  it('is not thrown off by the time of day', () => {
    const lateToday = new Date(2026, 5, 15, 23, 30)
    expect(daysUntil(offset(1), lateToday)).toBe(1)
  })

  it('parses YYYY-MM-DD as a local date rather than UTC', () => {
    // A UTC parse in a positive-offset zone would land on the previous day.
    expect(daysUntil('2026-06-15', TODAY)).toBe(0)
  })
})

describe('currentMilestone — rules.md §4', () => {
  it('returns the tightest milestone crossed, not the loosest', () => {
    expect(currentMilestone(offset(5), TODAY)).toBe(7)
    expect(currentMilestone(offset(20), TODAY)).toBe(30)
    expect(currentMilestone(offset(1), TODAY)).toBe(1)
  })

  it('returns 0 once expired', () => {
    expect(currentMilestone(offset(-3), TODAY)).toBe(0)
  })

  it('returns null when nothing is due and when there is no expiry', () => {
    expect(currentMilestone(offset(90), TODAY)).toBeNull()
    expect(currentMilestone(undefined, TODAY)).toBeNull()
  })
})

describe('countCompliance', () => {
  it('buckets a mixed set', () => {
    const counts = countCompliance(
      [{ expiryDate: offset(-2) }, { expiryDate: offset(10) }, { expiryDate: offset(200) }, { expiryDate: undefined }],
      30, TODAY,
    )
    expect(counts).toEqual({ total: 4, valid: 1, expiring: 1, expired: 1, noExpiry: 1 })
  })
})

describe('expiryLabel', () => {
  it('reads naturally near the boundary', () => {
    expect(expiryLabel(offset(0), TODAY)).toBe('Expires today')
    expect(expiryLabel(offset(1), TODAY)).toBe('Expires tomorrow')
    expect(expiryLabel(offset(-1), TODAY)).toBe('Expired yesterday')
    expect(expiryLabel(offset(-5), TODAY)).toBe('Expired 5 days ago')
    expect(expiryLabel(undefined, TODAY)).toBe('No expiry')
  })
})

describe('addMonths — expiry prefill', () => {
  it('runs to the day before the anniversary', () => {
    expect(addMonths('2026-01-01', 12)).toBe('2026-12-31')
  })

  it('clamps when the target month is shorter', () => {
    // 31 Jan + 1 month has no 31 Feb — must not roll into March.
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-27')
  })
})
