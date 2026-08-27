/** A brand and the outlets underneath it, plus brand-level documents. */
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Plus, Pencil } from 'lucide-react'
import { useApp, useLookups } from '../lib/store'
import { useDocuments } from '../lib/useDocuments'
import { countCompliance } from '../domain/expiry'
import { can } from '../domain/permissions'
import { ComplianceBar, DocumentCard, OutletCard } from '../components/cards'
import { PageHeader } from '../components/AppShell'
import { Button, EmptyState, SectionTitle, Spinner } from '../components/ui'
import { BrandFormSheet, OutletFormSheet } from './forms'

export function BrandDetail() {
  const { brandId = '' } = useParams()
  const { brands, outlets, settings, user, refresh } = useApp()
  const { type: findType } = useLookups()
  const { docs, loading, reload } = useDocuments({ brandId })
  const [addingOutlet, setAddingOutlet] = useState(false)
  const [editing, setEditing] = useState(false)

  const brand = brands.find((b) => b.id === brandId)
  const brandOutlets = useMemo(() => outlets.filter((o) => o.brandId === brandId), [outlets, brandId])
  const counts = useMemo(() => countCompliance(docs, settings.warningWindowDays), [docs, settings.warningWindowDays])
  const brandLevelDocs = useMemo(() => docs.filter((d) => d.scope === 'brand'), [docs])

  if (!brand) return <EmptyState title="Brand not found" body="It may have been archived." />

  const mayManage = can(user, 'outlet.manage')

  return (
    <div>
      <PageHeader
        title={brand.name}
        subtitle={brand.cuisine}
        back="/brands"
        action={can(user, 'brand.manage') ? (
          <button onClick={() => setEditing(true)} aria-label="Edit brand" className="press compact flex h-9 w-9 items-center justify-center rounded-full text-ink-muted">
            <Pencil size={17} />
          </button>
        ) : undefined}
      />

      <div className="px-4 pt-4">
        <div className="card p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-sm font-bold text-white">{brand.code}</span>
            <div>
              <p className="font-semibold text-ink">{brandOutlets.length} outlet{brandOutlets.length === 1 ? '' : 's'}</p>
              <p className="text-[13px] text-ink-muted">{counts.total} document{counts.total === 1 ? '' : 's'} across this brand</p>
            </div>
          </div>
          <ComplianceBar counts={counts} />
        </div>
      </div>

      <section className="mt-6 px-4">
        <SectionTitle action={mayManage ? (
          <button onClick={() => setAddingOutlet(true)} className="compact flex items-center gap-1 text-[13px] font-semibold text-brand">
            <Plus size={15} /> Add outlet
          </button>
        ) : undefined}>
          Outlets
        </SectionTitle>

        {loading ? <Spinner /> : brandOutlets.length === 0 ? (
          <EmptyState
            title={`No ${brand.name} outlets yet`}
            body="Add the locations this brand operates from. Licences and certificates are then filed under each one."
            action={mayManage ? <Button onClick={() => setAddingOutlet(true)}><Plus size={17} /> Add outlet</Button> : undefined}
          />
        ) : (
          <div className="space-y-3">
            {brandOutlets.map((o) => (
              <OutletCard
                key={o.id}
                outlet={o}
                counts={countCompliance(docs.filter((d) => d.outletId === o.id), settings.warningWindowDays)}
              />
            ))}
          </div>
        )}
      </section>

      {brandLevelDocs.length > 0 && (
        <section className="mt-6 px-4">
          <SectionTitle>Brand-level documents</SectionTitle>
          <div className="space-y-2">
            {brandLevelDocs.map((d) => (
              <DocumentCard
                key={d.id}
                doc={d}
                typeName={findType(d.typeId)?.name ?? 'Document'}
                contextLabel={brand.name}
                warningWindowDays={settings.warningWindowDays}
              />
            ))}
          </div>
        </section>
      )}

      <div className="mt-6 px-4">
        <Link to={`/documents?brand=${brand.id}`} className="press card block p-4 text-center text-sm font-semibold text-brand">
          View all {brand.name} documents
        </Link>
      </div>

      <OutletFormSheet
        open={addingOutlet}
        brandId={brand.id}
        onClose={() => setAddingOutlet(false)}
        onSaved={async () => { setAddingOutlet(false); await refresh(); await reload() }}
      />
      <BrandFormSheet
        open={editing}
        brand={brand}
        onClose={() => setEditing(false)}
        onSaved={async () => { setEditing(false); await refresh() }}
      />
    </div>
  )
}
