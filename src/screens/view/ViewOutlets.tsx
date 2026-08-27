/** A brand's outlets. Reached by tapping a brand tile. */
import { Link, Navigate, useParams } from 'react-router-dom'
import { ChevronRight, MapPin, Briefcase } from 'lucide-react'
import { useApp } from '../../lib/store'
import { useDocuments } from '../../lib/useDocuments'
import { countCompliance, type ComplianceCounts } from '../../domain/expiry'
import { EmptyState, Spinner } from '../../components/ui'
import { ViewBody, ViewHeader, ViewPage } from './ViewShared'

export function ViewOutlets() {
  const { brandId = '' } = useParams()
  const { brands, outlets, settings, loading } = useApp()
  const { docs, loading: docsLoading } = useDocuments({ brandId })

  const brand = brands.find((b) => b.id === brandId)
  const brandOutlets = outlets.filter((o) => o.brandId === brandId)
  const brandLevel = docs.filter((d) => d.scope === 'brand')

  if (loading) return <Spinner />
  // Prep kitchens hold documents directly; there is no outlet level to show.
  if (brand?.kind === 'prep') return <Navigate to={`/view/${brandId}/brand`} replace />
  if (!brand) {
    return (
      <ViewPage>
        <ViewHeader back="/view" />
        <ViewBody><EmptyState title="Brand not found" /></ViewBody>
      </ViewPage>
    )
  }

  return (
    <ViewPage>
      <ViewHeader back="/view" title={brand.name} />
      <ViewBody>
        <div className="mb-4 flex items-center gap-3">
          {brand.logo && <img src={brand.logo} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />}
          <div className="min-w-0">
            <p className="truncate text-[17px] font-bold text-ink">{brand.name}</p>
            <p className="truncate text-[13px] text-ink-muted">
              {brandOutlets.length} outlet{brandOutlets.length === 1 ? '' : 's'} · {docs.length} document{docs.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        {docsLoading ? <Spinner /> : brandOutlets.length === 0 && brandLevel.length === 0 ? (
          <EmptyState title={`No outlets for ${brand.name} yet`} />
        ) : (
          <div className="space-y-2.5">
            {brandOutlets.map((outlet) => (
              <Row
                key={outlet.id}
                to={`/view/${brand.id}/${outlet.id}`}
                title={outlet.name}
                subtitle={outlet.city || outlet.address || 'Location not set'}
                counts={countCompliance(docs.filter((d) => d.outletId === outlet.id), settings.warningWindowDays)}
              />
            ))}
            {brandLevel.length > 0 && (
              <Row
                to={`/view/${brand.id}/brand`}
                title="Brand documents"
                subtitle="Held at brand level"
                icon={Briefcase}
                counts={countCompliance(brandLevel, settings.warningWindowDays)}
              />
            )}
          </div>
        )}
      </ViewBody>
    </ViewPage>
  )
}

function Row({ to, title, subtitle, counts, icon: Icon = MapPin }: {
  to: string; title: string; subtitle: string; counts: ComplianceCounts; icon?: typeof MapPin
}) {
  return (
    <Link to={to} className="card press flex items-center gap-3 p-4">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-ink">{title}</p>
        <p className="mt-0.5 flex items-center gap-1 truncate text-[12.5px] text-ink-muted">
          <Icon size={12} className="shrink-0" />
          {subtitle}
        </p>
      </div>
      <Tallies counts={counts} />
      <ChevronRight size={18} className="shrink-0 text-ink-faint" />
    </Link>
  )
}

export function Tallies({ counts }: { counts: ComplianceCounts }) {
  if (counts.total === 0) return <span className="shrink-0 text-[12px] text-ink-faint">Empty</span>
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {counts.expired > 0 && <Tally n={counts.expired} cls="bg-expired-bg text-expired" />}
      {counts.expiring > 0 && <Tally n={counts.expiring} cls="bg-expiring-bg text-expiring" />}
      {counts.expired === 0 && counts.expiring === 0 && <Tally n={counts.total} cls="bg-valid-bg text-valid" />}
    </div>
  )
}

function Tally({ n, cls }: { n: number; cls: string }) {
  return <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${cls}`}>{n}</span>
}
