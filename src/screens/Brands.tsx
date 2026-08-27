/** Brand list — the "Outlets" tab. Capiche / Aiko / Beshak, each holding outlets. */
import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { useApp } from '../lib/store'
import { useDocuments } from '../lib/useDocuments'
import { countCompliance } from '../domain/expiry'
import { can } from '../domain/permissions'
import { BrandCard } from '../components/cards'
import { PageHeader } from '../components/AppShell'
import { Button, Spinner } from '../components/ui'
import { BrandFormSheet } from './forms'

export function Brands() {
  const { brands, outlets, settings, user, refresh } = useApp()
  const { docs, loading, reload } = useDocuments()
  const [adding, setAdding] = useState(false)

  const rows = useMemo(() => brands.map((b) => ({
    brand: b,
    outletCount: outlets.filter((o) => o.brandId === b.id).length,
    counts: countCompliance(docs.filter((d) => d.brandId === b.id), settings.warningWindowDays),
  })), [brands, outlets, docs, settings.warningWindowDays])

  const mayManage = can(user, 'brand.manage')

  return (
    <div>
      <PageHeader
        title="Outlets"
        subtitle={`${brands.length} brands · ${outlets.length} outlets`}
        action={mayManage ? (
          <button onClick={() => setAdding(true)} aria-label="Add brand" className="press compact flex h-9 items-center gap-1 rounded-full bg-brand-light px-3 text-[13px] font-semibold text-brand">
            <Plus size={16} /> Brand
          </button>
        ) : undefined}
      />
      <div className="space-y-3 px-4 pt-4">
        {loading ? <Spinner /> : rows.map(({ brand, outletCount, counts }) => (
          <BrandCard key={brand.id} brand={brand} outletCount={outletCount} counts={counts} />
        ))}
        {!loading && brands.length === 0 && mayManage && (
          <Button full onClick={() => setAdding(true)}><Plus size={17} /> Add your first brand</Button>
        )}
      </div>

      <BrandFormSheet
        open={adding}
        onClose={() => setAdding(false)}
        onSaved={async () => { setAdding(false); await refresh(); await reload() }}
      />
    </div>
  )
}
