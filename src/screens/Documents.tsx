/** design.md §5 — search, status chips, filter sheet, sort. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { useApp, useLookups } from '../lib/store'
import { useDocuments } from '../lib/useDocuments'
import { countCompliance, documentStatus, STATUS_SEVERITY } from '../domain/expiry'
import type { ComplianceStatus } from '../data/types'
import { DocumentCard } from '../components/cards'
import { PageHeader } from '../components/AppShell'
import { Button, Chip, EmptyState, Field, Sheet, Spinner, inputClass } from '../components/ui'

type StatusChip = 'all' | ComplianceStatus
type Sort = 'recent' | 'expiry' | 'name'

const SORT_LABEL: Record<Sort, string> = { recent: 'Newest', expiry: 'Expiry', name: 'Name' }

export function Documents() {
  const [params, setParams] = useSearchParams()
  const { brands, outlets, categories, types, settings } = useApp()
  const { type: findType, outletLabel, brand: findBrand } = useLookups()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusChip>('all')
  const [sort, setSort] = useState<Sort>('recent')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [brandId, setBrandId] = useState(params.get('brand') ?? '')
  const [outletId, setOutletId] = useState(params.get('outlet') ?? '')
  const [categoryId, setCategoryId] = useState('')
  const [typeId, setTypeId] = useState('')
  const [includeArchived, setIncludeArchived] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (params.get('focus')) {
      searchRef.current?.focus()
      params.delete('focus')
      setParams(params, { replace: true })
    }
  }, [params, setParams])

  useEffect(() => {
    const s = params.get('status')
    if (s === 'expired' || s === 'expiring') setStatus(s)
  }, [params])

  const { docs, loading } = useDocuments(
    useMemo(() => ({ search, brandId: brandId || undefined, outletId: outletId || undefined, categoryId: categoryId || undefined, typeId: typeId || undefined, includeArchived }),
      [search, brandId, outletId, categoryId, typeId, includeArchived]),
  )

  const counts = useMemo(() => countCompliance(docs, settings.warningWindowDays), [docs, settings.warningWindowDays])

  const visible = useMemo(() => {
    let list = status === 'all' ? docs : docs.filter((d) => documentStatus(d, settings.warningWindowDays) === status)
    list = [...list]
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name))
    else if (sort === 'expiry') list.sort((a, b) => {
      const sa = STATUS_SEVERITY[documentStatus(a, settings.warningWindowDays)]
      const sb = STATUS_SEVERITY[documentStatus(b, settings.warningWindowDays)]
      return sa - sb || (a.expiryDate ?? 'z').localeCompare(b.expiryDate ?? 'z')
    })
    return list
  }, [docs, status, sort, settings.warningWindowDays])

  const activeFilters = [brandId, outletId, categoryId, typeId].filter(Boolean).length + (includeArchived ? 1 : 0)
  const outletOptions = brandId ? outlets.filter((o) => o.brandId === brandId) : outlets
  const typeOptions = categoryId ? types.filter((t) => t.categoryId === categoryId) : types

  const contextOf = (d: (typeof docs)[number]) =>
    d.scope === 'outlet' ? outletLabel(d.outletId)
    : d.scope === 'brand' ? (findBrand(d.brandId)?.name ?? 'Brand')
    : 'Bookends Hospitality'

  function clearFilters() {
    setBrandId(''); setOutletId(''); setCategoryId(''); setTypeId(''); setIncludeArchived(false)
  }

  return (
    <div>
      <PageHeader title="Documents" subtitle={`${counts.total} in view`} />

      <div className="sticky top-[68px] z-20 space-y-2.5 bg-ground px-4 pb-3 pt-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
            <input
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or document number"
              className={`${inputClass} pl-10 pr-9`}
              type="search"
            />
            {search && (
              <button onClick={() => setSearch('')} aria-label="Clear search" className="compact absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-faint">
                <X size={17} />
              </button>
            )}
          </div>
          <button
            onClick={() => setFiltersOpen(true)}
            aria-label="Filters"
            className={`press relative flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-xl border ${
              activeFilters ? 'border-brand bg-brand-light text-brand' : 'border-line bg-surface text-ink-muted'
            }`}
          >
            <SlidersHorizontal size={18} />
            {activeFilters > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">
                {activeFilters}
              </span>
            )}
          </button>
        </div>

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          <Chip active={status === 'all'} onClick={() => setStatus('all')} count={counts.total}>All</Chip>
          <Chip active={status === 'valid'} onClick={() => setStatus('valid')} count={counts.valid}>Valid</Chip>
          <Chip active={status === 'expiring'} onClick={() => setStatus('expiring')} count={counts.expiring}>Expiring</Chip>
          <Chip active={status === 'expired'} onClick={() => setStatus('expired')} count={counts.expired}>Expired</Chip>
          <Chip active={status === 'no_expiry'} onClick={() => setStatus('no_expiry')} count={counts.noExpiry}>No expiry</Chip>
        </div>
      </div>

      <div className="px-4">
        <div className="mb-2 flex items-center justify-between px-1">
          <p className="text-[12px] text-ink-muted">{visible.length} document{visible.length === 1 ? '' : 's'}</p>
          <div className="flex items-center gap-1 text-[12px]">
            <span className="text-ink-muted">Sort</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="compact rounded-lg border border-line bg-surface px-2 py-1 text-[12px] font-medium text-ink"
              style={{ fontSize: 12, minHeight: 0 }}
            >
              {(Object.keys(SORT_LABEL) as Sort[]).map((s) => <option key={s} value={s}>{SORT_LABEL[s]}</option>)}
            </select>
          </div>
        </div>

        {loading ? <Spinner /> : visible.length === 0 ? (
          <EmptyState
            title={search || activeFilters ? 'No matches' : 'No documents yet'}
            body={search || activeFilters
              ? 'Try a different search term, or clear the filters.'
              : 'Upload a licence or certificate and it appears here with its expiry status.'}
            action={(search || activeFilters) ? <Button variant="ghost" onClick={() => { setSearch(''); clearFilters(); setStatus('all') }}>Clear all</Button> : undefined}
          />
        ) : (
          <div className="space-y-2">
            {visible.map((d) => (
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
      </div>

      <Sheet open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters">
        <div className="space-y-4">
          <Field label="Brand">
            <select className={inputClass} value={brandId} onChange={(e) => { setBrandId(e.target.value); setOutletId('') }}>
              <option value="">All brands</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </Field>
          <Field label="Outlet">
            <select className={inputClass} value={outletId} onChange={(e) => setOutletId(e.target.value)}>
              <option value="">All outlets</option>
              {outletOptions.map((o) => <option key={o.id} value={o.id}>{outletLabel(o.id)}</option>)}
            </select>
          </Field>
          <Field label="Category">
            <select className={inputClass} value={categoryId} onChange={(e) => { setCategoryId(e.target.value); setTypeId('') }}>
              <option value="">All categories</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Document type">
            <select className={inputClass} value={typeId} onChange={(e) => setTypeId(e.target.value)}>
              <option value="">All types</option>
              {typeOptions.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </Field>
          <label className="flex items-center gap-3 py-1">
            <input type="checkbox" checked={includeArchived} onChange={(e) => setIncludeArchived(e.target.checked)} className="h-5 w-5 accent-[#00249c]" style={{ minHeight: 0 }} />
            <span className="text-sm text-ink">Include archived documents</span>
          </label>
          <div className="flex gap-3 pt-1">
            <Button variant="ghost" full onClick={clearFilters}>Clear</Button>
            <Button full onClick={() => setFiltersOpen(false)}>Show {visible.length} result{visible.length === 1 ? '' : 's'}</Button>
          </div>
        </div>
      </Sheet>
    </div>
  )
}
