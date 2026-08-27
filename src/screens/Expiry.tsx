/** design.md §8 — Expired / within 30 / within 90 / Upcoming. */
import { useMemo } from 'react'
import { useApp, useLookups } from '../lib/store'
import { useDocuments } from '../lib/useDocuments'
import { daysUntil } from '../domain/expiry'
import { DocumentCard } from '../components/cards'
import { PageHeader } from '../components/AppShell'
import { EmptyState, SectionTitle, Spinner } from '../components/ui'

export function Expiry() {
  const { settings } = useApp()
  const { type: findType, outletLabel, brand: findBrand } = useLookups()
  const { docs, loading } = useDocuments()

  const groups = useMemo(() => {
    const tracked = docs.filter((d) => d.expiryDate)
      .sort((a, b) => (a.expiryDate ?? '').localeCompare(b.expiryDate ?? ''))
    const bucket = (lo: number, hi: number) => tracked.filter((d) => {
      const n = daysUntil(d.expiryDate!)
      return n >= lo && n <= hi
    })
    return [
      { title: 'Expired', docs: tracked.filter((d) => daysUntil(d.expiryDate!) < 0).reverse(), tone: 'text-expired' },
      { title: 'Expiring within 30 days', docs: bucket(0, 30), tone: 'text-expiring' },
      { title: 'Expiring within 90 days', docs: bucket(31, 90), tone: 'text-ink' },
      { title: 'Upcoming', docs: tracked.filter((d) => daysUntil(d.expiryDate!) > 90), tone: 'text-ink' },
    ]
  }, [docs])

  const noExpiry = useMemo(() => docs.filter((d) => !d.expiryDate), [docs])
  const total = groups.reduce((n, g) => n + g.docs.length, 0)

  const contextOf = (d: (typeof docs)[number]) =>
    d.scope === 'outlet' ? outletLabel(d.outletId)
    : d.scope === 'brand' ? (findBrand(d.brandId)?.name ?? 'Brand')
    : 'Bookends Hospitality'

  return (
    <div>
      <PageHeader title="Expiry" subtitle={`${total} document${total === 1 ? '' : 's'} with an expiry date`} back="/" />
      <div className="space-y-6 px-4 pt-4">
        {loading ? <Spinner /> : total === 0 ? (
          <EmptyState
            title="Nothing to track yet"
            body="Documents with an expiry date appear here, grouped by how soon they lapse."
          />
        ) : (
          groups.filter((g) => g.docs.length > 0).map((g) => (
            <section key={g.title}>
              <SectionTitle action={<span className={`text-[13px] font-bold ${g.tone}`}>{g.docs.length}</span>}>
                {g.title}
              </SectionTitle>
              <div className="space-y-2">
                {g.docs.map((d) => (
                  <DocumentCard
                    key={d.id}
                    doc={d}
                    typeName={findType(d.typeId)?.name ?? 'Document'}
                    contextLabel={contextOf(d)}
                    warningWindowDays={settings.warningWindowDays}
                  />
                ))}
              </div>
            </section>
          ))
        )}

        {noExpiry.length > 0 && (
          <section>
            <SectionTitle action={<span className="text-[13px] font-bold text-ink-faint">{noExpiry.length}</span>}>
              No expiry date
            </SectionTitle>
            <div className="space-y-2">
              {noExpiry.map((d) => (
                <DocumentCard
                  key={d.id}
                  doc={d}
                  typeName={findType(d.typeId)?.name ?? 'Document'}
                  contextLabel={contextOf(d)}
                  warningWindowDays={settings.warningWindowDays}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
