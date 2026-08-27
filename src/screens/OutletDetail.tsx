/** design.md §4 — Overview / Documents / Activity tabs. */
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MapPin, Phone, Pencil, Plus, FileText } from 'lucide-react'
import { repository } from '../data'
import type { AuditLog } from '../data/types'
import { useApp, useLookups } from '../lib/store'
import { useDocuments } from '../lib/useDocuments'
import { countCompliance, documentStatus, formatDateTime, STATUS_SEVERITY } from '../domain/expiry'
import { can } from '../domain/permissions'
import { ComplianceBar, DocumentCard } from '../components/cards'
import { PageHeader } from '../components/AppShell'
import { Button, EmptyState, SectionTitle, Spinner, StatusPill } from '../components/ui'
import { OutletFormSheet } from './forms'
import { ACTION_LABEL } from './auditLabels'

type Tab = 'overview' | 'documents' | 'activity'

export function OutletDetail() {
  const { outletId = '' } = useParams()
  const { outlets, brands, settings, user, refresh } = useApp()
  const { type: findType } = useLookups()
  const { docs, loading, reload } = useDocuments({ outletId })
  const [tab, setTab] = useState<Tab>('overview')
  const [editing, setEditing] = useState(false)
  const [audit, setAudit] = useState<AuditLog[]>([])

  const outlet = outlets.find((o) => o.id === outletId)
  const brand = brands.find((b) => b.id === outlet?.brandId)
  const counts = useMemo(() => countCompliance(docs, settings.warningWindowDays), [docs, settings.warningWindowDays])

  const sorted = useMemo(() => [...docs].sort((a, b) => {
    const sa = STATUS_SEVERITY[documentStatus(a, settings.warningWindowDays)]
    const sb = STATUS_SEVERITY[documentStatus(b, settings.warningWindowDays)]
    return sa - sb || (a.expiryDate ?? 'z').localeCompare(b.expiryDate ?? 'z')
  }), [docs, settings.warningWindowDays])

  useEffect(() => {
    if (tab === 'activity' && outletId) void repository.listAudit({ outletId, limit: 100 }).then(setAudit)
  }, [tab, outletId])

  if (!outlet) return <EmptyState title="Outlet not found" body="It may have been archived." />

  return (
    <div>
      <PageHeader
        title={outlet.name}
        subtitle={brand ? `${brand.name} · ${outlet.city ?? 'Location not set'}` : outlet.city}
        back={brand ? `/brands/${brand.id}` : '/brands'}
        action={can(user, 'outlet.manage') ? (
          <button onClick={() => setEditing(true)} aria-label="Edit outlet" className="press compact flex h-9 w-9 items-center justify-center rounded-full text-ink-muted">
            <Pencil size={17} />
          </button>
        ) : undefined}
      />

      <div role="tablist" aria-label="Outlet sections" className="sticky top-[68px] z-20 flex gap-1 border-b border-line bg-ground px-4 pb-0 pt-2">
        {(['overview', 'documents', 'activity'] as Tab[]).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            aria-label={t}
            onClick={() => setTab(t)}
            className={`compact flex-1 border-b-2 pb-2.5 pt-1 text-[13px] font-semibold capitalize ${
              tab === t ? 'border-brand text-brand' : 'border-transparent text-ink-muted'
            }`}
          >
            {t}
            {t === 'documents' && docs.length > 0 && <span className="ml-1 text-ink-faint">{docs.length}</span>}
          </button>
        ))}
      </div>

      {loading ? <Spinner /> : (
        <div className="px-4 pt-4">
          {tab === 'overview' && (
            <div className="space-y-4">
              <div className="card p-4">
                <p className="text-[13px] font-semibold uppercase tracking-wide text-ink-muted">Compliance</p>
                <ComplianceBar counts={counts} />
              </div>

              <div className="card divide-y divide-line p-0">
                <Row icon={<MapPin size={16} />} label="Address" value={[outlet.address, outlet.city].filter(Boolean).join(', ') || '—'} />
                <Row icon={<FileText size={16} />} label="FSSAI licence no." value={outlet.fssaiLicenceNo || '—'} />
                <Row icon={<Phone size={16} />} label="Contact" value={[outlet.contactName, outlet.contactPhone].filter(Boolean).join(' · ') || '—'} />
              </div>

              {counts.expired + counts.expiring > 0 && (
                <div>
                  <SectionTitle>Needs attention</SectionTitle>
                  <div className="space-y-2">
                    {sorted.filter((d) => ['expired', 'expiring'].includes(documentStatus(d, settings.warningWindowDays))).slice(0, 5).map((d) => (
                      <Link key={d.id} to={`/documents/${d.id}`} className="card press flex items-center gap-3 p-3.5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-ink">{d.name}</p>
                          <p className="truncate text-[12px] text-ink-muted">{findType(d.typeId)?.name}</p>
                        </div>
                        <StatusPill status={documentStatus(d, settings.warningWindowDays)} size="sm" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <Link to={`/documents/new?outlet=${outlet.id}`} className="press card flex items-center justify-center gap-2 p-4 text-sm font-semibold text-brand">
                <Plus size={17} /> Add document to this outlet
              </Link>
            </div>
          )}

          {tab === 'documents' && (
            sorted.length === 0 ? (
              <EmptyState
                title="No documents yet"
                body={`Upload the FSSAI licence, trade licence and fire NOC for ${outlet.name} to start tracking expiry.`}
                action={<Link to={`/documents/new?outlet=${outlet.id}`}><Button><Plus size={17} /> Add document</Button></Link>}
              />
            ) : (
              <div className="space-y-2">
                {sorted.map((d) => (
                  <DocumentCard
                    key={d.id}
                    doc={d}
                    typeName={findType(d.typeId)?.name ?? 'Document'}
                    contextLabel={outlet.name}
                    warningWindowDays={settings.warningWindowDays}
                  />
                ))}
              </div>
            )
          )}

          {tab === 'activity' && (
            audit.length === 0 ? (
              <EmptyState title="No activity yet" body="Uploads, edits and downloads for this outlet will be listed here." />
            ) : (
              <div className="card divide-y divide-line p-0">
                {audit.map((a) => (
                  <div key={a.id} className="px-4 py-3">
                    <p className="text-sm text-ink">
                      <span className="font-semibold">{a.actorName}</span> {ACTION_LABEL[a.action]} <span className="font-medium">{a.targetName}</span>
                    </p>
                    <p className="mt-0.5 text-[12px] text-ink-faint">{formatDateTime(a.at)}</p>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}

      <OutletFormSheet
        open={editing}
        brandId={outlet.brandId}
        outlet={outlet}
        onClose={() => setEditing(false)}
        onSaved={async () => { setEditing(false); await refresh(); await reload() }}
      />
    </div>
  )
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3.5">
      <span className="mt-0.5 text-ink-faint">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[12px] text-ink-muted">{label}</p>
        <p className="mt-0.5 break-words text-sm font-medium text-ink">{value}</p>
      </div>
    </div>
  )
}
