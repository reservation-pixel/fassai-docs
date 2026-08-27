/** Domain cards: brand, outlet, document. design.md §4 and §5. */
import { Link } from 'react-router-dom'
import { ChevronRight, FileText, Image as ImageIcon, MapPin } from 'lucide-react'
import type { Brand, Doc, Outlet } from '../data/types'
import type { ComplianceCounts } from '../domain/expiry'
import { documentStatus, expiryLabel } from '../domain/expiry'
import { StatusPill } from './ui'

/** The compliance triple that appears on every brand and outlet card. */
export function ComplianceBar({ counts }: { counts: ComplianceCounts }) {
  const items = [
    { label: 'Valid', n: counts.valid, cls: 'text-valid' },
    { label: 'Expiring', n: counts.expiring, cls: 'text-expiring' },
    { label: 'Expired', n: counts.expired, cls: 'text-expired' },
  ]
  return (
    <div className="mt-3 flex divide-x divide-line border-t border-line pt-3">
      {items.map((i) => (
        <div key={i.label} className="flex-1 text-center first:pl-0 last:pr-0">
          <p className={`text-lg font-bold leading-none ${i.n > 0 ? i.cls : 'text-ink-faint'}`}>{i.n}</p>
          <p className="mt-1 text-[11px] font-medium text-ink-muted">{i.label}</p>
        </div>
      ))}
    </div>
  )
}

/**
 * A brand's visual identity. Uses the brand's own logo where one exists and
 * falls back to the code chip, so a brand added later still renders.
 * Decorative: the brand name always sits beside it as real text.
 */
export function BrandMark({ brand, size = 44, className = '' }: {
  brand: Pick<Brand, 'logo' | 'code' | 'name'>
  size?: number
  className?: string
}) {
  const box = { width: size, height: size }
  if (brand.logo) {
    return (
      <img
        src={brand.logo}
        alt=""
        style={box}
        className={`shrink-0 rounded-xl object-cover ${className}`}
      />
    )
  }
  return (
    <span
      style={{ ...box, fontSize: Math.round(size * 0.28) }}
      className={`flex shrink-0 items-center justify-center rounded-xl bg-brand font-bold text-white ${className}`}
    >
      {brand.code}
    </span>
  )
}

export function BrandCard({ brand, outletCount, counts }: { brand: Brand; outletCount: number; counts: ComplianceCounts }) {
  return (
    <Link to={`/brands/${brand.id}`} className="card press block p-4">
      <div className="flex items-center gap-3">
        <BrandMark brand={brand} size={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink">{brand.name}</p>
          {brand.cuisine && <p className="truncate text-[12px] text-ink-faint">{brand.cuisine}</p>}
          <p className="truncate text-[13px] text-ink-muted">
            {outletCount === 0 ? 'No outlets yet' : `${outletCount} outlet${outletCount === 1 ? '' : 's'}`}
            {' · '}{counts.total} document{counts.total === 1 ? '' : 's'}
          </p>
        </div>
        <ChevronRight size={18} className="shrink-0 text-ink-faint" />
      </div>
      <ComplianceBar counts={counts} />
    </Link>
  )
}

export function OutletCard({ outlet, counts }: { outlet: Outlet; counts: ComplianceCounts }) {
  return (
    <Link to={`/outlets/${outlet.id}`} className="card press block p-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink">{outlet.name}</p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[13px] text-ink-muted">
            <MapPin size={13} className="shrink-0" />
            {outlet.city || outlet.address || 'Location not set'}
          </p>
        </div>
        <ChevronRight size={18} className="mt-0.5 shrink-0 text-ink-faint" />
      </div>
      <ComplianceBar counts={counts} />
    </Link>
  )
}

export function DocumentCard({
  doc, typeName, contextLabel, warningWindowDays,
}: {
  doc: Doc; typeName: string; contextLabel: string; warningWindowDays: number
}) {
  const status = documentStatus(doc, warningWindowDays)
  const Icon = doc.name.match(/\.(jpe?g|png)$/i) ? ImageIcon : FileText
  return (
    <Link to={`/documents/${doc.id}`} className="card press block p-3.5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
          <Icon size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold leading-snug text-ink">{doc.name}</p>
          <p className="mt-0.5 truncate text-[13px] text-ink-muted">{typeName} · {contextLabel}</p>
          <div className="mt-2 flex items-center gap-2">
            <StatusPill status={status} size="sm" />
            <span className="truncate text-[12px] text-ink-faint">{expiryLabel(doc.expiryDate)}</span>
          </div>
        </div>
        {doc.archived && (
          <span className="shrink-0 rounded-md bg-neutral-bg px-1.5 py-0.5 text-[10px] font-semibold uppercase text-ink-muted">
            Archived
          </span>
        )}
      </div>
    </Link>
  )
}

export function KpiCard({ label, value, tone = 'default', to }: {
  label: string; value: number | string; tone?: 'default' | 'expiring' | 'expired'; to?: string
}) {
  const tones = {
    default: 'text-ink',
    expiring: value ? 'text-expiring' : 'text-ink-faint',
    expired: value ? 'text-expired' : 'text-ink-faint',
  }
  const inner = (
    <>
      <p className={`text-2xl font-bold leading-none ${tones[tone]}`}>{value}</p>
      <p className="mt-1.5 text-[12px] font-medium leading-tight text-ink-muted">{label}</p>
    </>
  )
  return to
    ? <Link to={to} className="card press block p-3.5">{inner}</Link>
    : <div className="card p-3.5">{inner}</div>
}
