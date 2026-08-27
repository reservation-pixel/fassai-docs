/**
 * Expiry status engine — rules.md §3.
 *
 * Status is ALWAYS derived from the expiry date. Nothing here reads a stored
 * status field, because a stored status goes stale the moment the clock ticks.
 */
import type { ComplianceStatus, Doc, Milestone } from '../data/types'

export const MILESTONES: Milestone[] = [30, 15, 7, 1, 0]
export const DEFAULT_WARNING_WINDOW_DAYS = 30

/** Midnight local time, so "expires today" is not decided by the hour of day. */
export function startOfDay(d: Date | string): Date {
  const date = typeof d === 'string' ? parseDateOnly(d) : new Date(d)
  date.setHours(0, 0, 0, 0)
  return date
}

/** Parses YYYY-MM-DD as a LOCAL date. `new Date('2026-01-01')` is UTC and drifts. */
export function parseDateOnly(s: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return new Date(s)
}

export function toDateOnly(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Whole days from today to the expiry date. Negative = already past. */
export function daysUntil(expiry: string, today: Date = new Date()): number {
  const MS_PER_DAY = 86_400_000
  return Math.round((startOfDay(expiry).getTime() - startOfDay(today).getTime()) / MS_PER_DAY)
}

export function statusOf(
  expiryDate: string | undefined,
  warningWindowDays: number = DEFAULT_WARNING_WINDOW_DAYS,
  today: Date = new Date(),
): ComplianceStatus {
  if (!expiryDate) return 'no_expiry'
  const days = daysUntil(expiryDate, today)
  if (days < 0) return 'expired'
  if (days <= warningWindowDays) return 'expiring'
  return 'valid'
}

export function documentStatus(
  doc: Pick<Doc, 'expiryDate'>,
  warningWindowDays?: number,
  today?: Date,
): ComplianceStatus {
  return statusOf(doc.expiryDate, warningWindowDays, today)
}

export const STATUS_LABEL: Record<ComplianceStatus, string> = {
  valid: 'Valid',
  expiring: 'Expiring Soon',
  expired: 'Expired',
  no_expiry: 'No Expiry',
}

/** Worst-first, so sorting a list surfaces problems at the top. */
export const STATUS_SEVERITY: Record<ComplianceStatus, number> = {
  expired: 0,
  expiring: 1,
  valid: 2,
  no_expiry: 3,
}

export interface ComplianceCounts {
  total: number
  valid: number
  expiring: number
  expired: number
  noExpiry: number
}

export function countCompliance(
  docs: Pick<Doc, 'expiryDate'>[],
  warningWindowDays?: number,
  today?: Date,
): ComplianceCounts {
  const counts: ComplianceCounts = { total: docs.length, valid: 0, expiring: 0, expired: 0, noExpiry: 0 }
  for (const d of docs) {
    switch (documentStatus(d, warningWindowDays, today)) {
      case 'valid': counts.valid++; break
      case 'expiring': counts.expiring++; break
      case 'expired': counts.expired++; break
      case 'no_expiry': counts.noExpiry++; break
    }
  }
  return counts
}

/**
 * The milestone a document has reached, or null if none.
 * Returns the TIGHTEST milestone crossed (7 rather than 30 at 5 days out) so a
 * document that sat unopened does not replay every earlier alert at once.
 */
export function currentMilestone(expiryDate: string | undefined, today: Date = new Date()): Milestone | null {
  if (!expiryDate) return null
  const days = daysUntil(expiryDate, today)
  if (days < 0) return 0
  for (const m of [1, 7, 15, 30] as Milestone[]) {
    if (days <= m) return m
  }
  return null
}

export function expiryLabel(expiryDate: string | undefined, today: Date = new Date()): string {
  if (!expiryDate) return 'No expiry'
  const days = daysUntil(expiryDate, today)
  if (days < -1) return `Expired ${Math.abs(days)} days ago`
  if (days === -1) return 'Expired yesterday'
  if (days === 0) return 'Expires today'
  if (days === 1) return 'Expires tomorrow'
  if (days <= 60) return `Expires in ${days} days`
  return `Expires ${formatDate(expiryDate)}`
}

export function formatDate(s: string | undefined): string {
  if (!s) return '—'
  return parseDateOnly(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function formatDateTime(s: string): string {
  return new Date(s).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

/** Prefills expiry when a document type declares a typical validity. */
export function addMonths(dateStr: string, months: number): string {
  const d = parseDateOnly(dateStr)
  const targetMonth = d.getMonth() + months
  const result = new Date(d.getFullYear(), targetMonth, d.getDate())
  // Rolled past the end of a short month (31 Jan + 1mo) — clamp to month end.
  if (result.getMonth() !== ((targetMonth % 12) + 12) % 12) result.setDate(0)
  // Licences run to the day before the anniversary.
  result.setDate(result.getDate() - 1)
  return toDateOnly(result)
}
