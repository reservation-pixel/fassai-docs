/** design.md §3 — greeting, search, KPIs, needs attention, recent. */
import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, Search, Plus, ChevronRight } from 'lucide-react'
import { useApp, useLookups } from '../lib/store'
import { useDocuments } from '../lib/useDocuments'
import { countCompliance, documentStatus, STATUS_SEVERITY, expiryLabel } from '../domain/expiry'
import { DocumentCard, KpiCard } from '../components/cards'
import { EmptyState, SectionTitle, Spinner, StatusPill } from '../components/ui'

export function Home() {
  const { brands, outlets, settings, user, unreadCount, loading } = useApp()
  const { type: findType, outletLabel, brand: findBrand } = useLookups()
  const { docs, loading: docsLoading } = useDocuments()
  const navigate = useNavigate()

  const counts = useMemo(
    () => countCompliance(docs, settings.warningWindowDays),
    [docs, settings.warningWindowDays],
  )

  const attention = useMemo(() => docs
    .filter((d) => ['expired', 'expiring'].includes(documentStatus(d, settings.warningWindowDays)))
    .sort((a, b) => {
      const sa = STATUS_SEVERITY[documentStatus(a, settings.warningWindowDays)]
      const sb = STATUS_SEVERITY[documentStatus(b, settings.warningWindowDays)]
      return sa - sb || (a.expiryDate ?? '').localeCompare(b.expiryDate ?? '')
    })
    .slice(0, 4), [docs, settings.warningWindowDays])

  const recent = useMemo(() => docs.slice(0, 4), [docs])

  const contextOf = (d: (typeof docs)[number]) =>
    d.scope === 'outlet' ? outletLabel(d.outletId)
    : d.scope === 'brand' ? (findBrand(d.brandId)?.name ?? 'Brand')
    : 'Bookends Hospitality'

  if (loading) return <Spinner label="Opening your documents…" />

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="safe-top">
      <header className="flex items-center justify-between px-4 pb-4 pt-4">
        <img src="/brand/logo.jpg" alt="Bookends Hospitality" className="h-10 w-10 rounded-xl object-cover" />
        <div className="flex items-center gap-1">
          <Link to="/notifications" aria-label="Notifications" className="press relative flex h-11 w-11 items-center justify-center rounded-full text-ink">
            <Bell size={21} />
            {unreadCount > 0 && (
              <span className="absolute right-2 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-expired px-1 text-[10px] font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
          <Link to="/more" aria-label="Profile" className="press flex h-11 w-11 items-center justify-center">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-[13px] font-bold text-white">
              {(user?.name ?? '?').slice(0, 1).toUpperCase()}
            </span>
          </Link>
        </div>
      </header>

      <div className="px-4">
        <p className="text-[15px] text-ink-muted">{greeting},</p>
        <h1 className="mt-0.5 text-2xl font-bold leading-tight text-ink">Bookends Hospitality</h1>

        <button
          onClick={() => navigate('/documents?focus=1')}
          className="press mt-4 flex w-full items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-3 text-left text-[15px] text-ink-faint"
        >
          <Search size={18} />
          Search licences, certificates, outlets…
        </button>

        <div className="mt-4 grid grid-cols-4 gap-2.5">
          <KpiCard label="Brands" value={brands.length} to="/brands" />
          <KpiCard label="Documents" value={counts.total} to="/documents" />
          <KpiCard label="Expiring" value={counts.expiring} tone="expiring" to="/expiry" />
          <KpiCard label="Expired" value={counts.expired} tone="expired" to="/expiry" />
        </div>
      </div>

      {docsLoading ? <Spinner /> : (
        <>
          <section className="mt-7 px-4">
            <SectionTitle action={
              attention.length > 0
                ? <Link to="/expiry" className="compact text-[13px] font-semibold text-brand">View all</Link>
                : undefined
            }>
              Needs attention
            </SectionTitle>
            {attention.length === 0 ? (
              <div className="card flex items-center gap-3 p-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-valid-bg text-valid">✓</span>
                <div>
                  <p className="text-sm font-semibold text-ink">Nothing expiring</p>
                  <p className="text-[13px] text-ink-muted">
                    {counts.total === 0 ? 'No documents uploaded yet.' : 'All tracked documents are valid.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {attention.map((d) => (
                  <Link key={d.id} to={`/documents/${d.id}`} className="card press flex items-center gap-3 p-3.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{d.name}</p>
                      <p className="truncate text-[12px] text-ink-muted">{contextOf(d)} · {expiryLabel(d.expiryDate)}</p>
                    </div>
                    <StatusPill status={documentStatus(d, settings.warningWindowDays)} size="sm" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          <section className="mt-7 px-4">
            <SectionTitle action={<Link to="/brands" className="compact text-[13px] font-semibold text-brand">All outlets</Link>}>
              Brands
            </SectionTitle>
            <div className="space-y-2">
              {brands.map((b) => {
                const bDocs = docs.filter((d) => d.brandId === b.id)
                const c = countCompliance(bDocs, settings.warningWindowDays)
                const n = outlets.filter((o) => o.brandId === b.id).length
                return (
                  <Link key={b.id} to={`/brands/${b.id}`} className="card press flex items-center gap-3 p-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-[13px] font-bold text-white">
                      {b.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-ink">{b.name}</p>
                      <p className="truncate text-[12px] text-ink-muted">
                        {n === 0 ? 'No outlets yet' : `${n} outlet${n === 1 ? '' : 's'}`} · {c.total} document{c.total === 1 ? '' : 's'}
                      </p>
                    </div>
                    {c.expired > 0 && <span className="rounded-md bg-expired-bg px-1.5 py-0.5 text-[11px] font-bold text-expired">{c.expired}</span>}
                    {c.expired === 0 && c.expiring > 0 && <span className="rounded-md bg-expiring-bg px-1.5 py-0.5 text-[11px] font-bold text-expiring">{c.expiring}</span>}
                    <ChevronRight size={18} className="shrink-0 text-ink-faint" />
                  </Link>
                )
              })}
            </div>
          </section>

          <section className="mt-7 px-4">
            <SectionTitle action={<Link to="/documents" className="compact text-[13px] font-semibold text-brand">See all</Link>}>
              Recent documents
            </SectionTitle>
            {recent.length === 0 ? (
              <EmptyState
                title="No documents yet"
                body="Add your first licence or certificate and it will appear here with its expiry status."
                action={
                  <Link to="/documents/new" className="press inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white">
                    <Plus size={17} /> Add document
                  </Link>
                }
              />
            ) : (
              <div className="space-y-2">
                {recent.map((d) => (
                  <DocumentCard
                    key={d.id}
                    doc={d}
                    typeName={findType(d.typeId)?.name ?? 'Document'}
                    contextLabel={contextOf(d)}
                    warningWindowDays={settings.warningWindowDays}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
