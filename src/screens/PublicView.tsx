/**
 * Read-only view.
 *
 * A single page for someone who should see the records but change nothing — an
 * auditor, a landlord, a consultant. Centred wordmark, then one div per brand.
 * Tap a brand to reveal its outlets; tap an outlet to reveal its documents.
 * No bottom nav, no add button, and nothing anywhere that mutates a document.
 */
import { useEffect, useMemo, useState } from 'react'
import { Briefcase, ChevronDown, Download, FileText, MapPin } from 'lucide-react'
import { repository } from '../data'
import type { Brand, Doc, DocumentVersion, Outlet } from '../data/types'
import { useApp, useLookups } from '../lib/store'
import { useDocuments } from '../lib/useDocuments'
import {
  countCompliance, documentStatus, expiryLabel, formatDate, formatDateTime, STATUS_SEVERITY,
  type ComplianceCounts,
} from '../domain/expiry'
import { formatBytes, isImage, isPdf } from '../domain/files'
import { Button, Sheet, Spinner, StatusPill } from '../components/ui'

export function PublicView() {
  const { org, brands, outlets, settings, loading } = useApp()
  const { type: findType } = useLookups()
  const { docs, loading: docsLoading } = useDocuments()
  const [openBrands, setOpenBrands] = useState<Set<string>>(new Set())
  const [openOutlets, setOpenOutlets] = useState<Set<string>>(new Set())
  const [preview, setPreview] = useState<Doc | null>(null)

  const toggle = (set: (fn: (s: Set<string>) => Set<string>) => void, id: string) =>
    set((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })

  /** Worst status first, so a problem is never buried under valid documents. */
  const sortDocs = (list: Doc[]) => [...list].sort((a, b) => {
    const sa = STATUS_SEVERITY[documentStatus(a, settings.warningWindowDays)]
    const sb = STATUS_SEVERITY[documentStatus(b, settings.warningWindowDays)]
    return sa - sb || (a.expiryDate ?? 'z').localeCompare(b.expiryDate ?? 'z')
  })

  const companyDocs = useMemo(
    () => sortDocs(docs.filter((d) => d.scope === 'organization')),
    [docs, settings.warningWindowDays],
  )

  const typeName = (d: Doc) => findType(d.typeId)?.name ?? 'Document'

  if (loading) return <Spinner label="Loading…" />

  return (
    <div className="min-h-dvh bg-ground">
      {/* Full-bleed brand band, edge to edge at every width. The wordmark is
          transparent so it sits on the blue rather than carrying its own block
          of it; only the content below is width-capped for readability. */}
      <header className="safe-top bg-brand px-4 pb-7 pt-8">
        <img
          src="/brand/wordmark-white.png"
          alt={org?.name ?? 'Bookends Hospitality'}
          className="mx-auto h-auto w-[230px] max-w-[70%]"
        />
      </header>

      {docsLoading ? <Spinner /> : (
        <div className="mx-auto max-w-2xl space-y-3 px-4 pb-10 pt-5">
          {brands.map((brand) => (
            <BrandPanel
              key={brand.id}
              brand={brand}
              outlets={outlets.filter((o) => o.brandId === brand.id)}
              docs={docs}
              expanded={openBrands.has(brand.id)}
              onToggle={() => toggle(setOpenBrands, brand.id)}
              openOutlets={openOutlets}
              onToggleOutlet={(id) => toggle(setOpenOutlets, id)}
              onOpenDoc={setPreview}
              sortDocs={sortDocs}
              typeName={typeName}
              warningWindowDays={settings.warningWindowDays}
            />
          ))}

          {/*
            The brands are the whole structure. A company div appears only when
            there are company-level records, so they are never silently dropped.
          */}
          {companyDocs.length > 0 && (
            <CompanyPanel
              name={org?.name ?? 'Bookends Hospitality'}
              docs={companyDocs}
              counts={countCompliance(companyDocs, settings.warningWindowDays)}
              expanded={openBrands.has('company')}
              onToggle={() => toggle(setOpenBrands, 'company')}
              onOpenDoc={setPreview}
              typeName={typeName}
              warningWindowDays={settings.warningWindowDays}
            />
          )}
        </div>
      )}

      <DocPreviewSheet doc={preview} onClose={() => setPreview(null)} />
    </div>
  )
}

function BrandPanel({
  brand, outlets, docs, expanded, onToggle, openOutlets, onToggleOutlet,
  onOpenDoc, sortDocs, typeName, warningWindowDays,
}: {
  brand: Brand
  outlets: Outlet[]
  docs: Doc[]
  expanded: boolean
  onToggle: () => void
  openOutlets: Set<string>
  onToggleOutlet: (id: string) => void
  onOpenDoc: (d: Doc) => void
  sortDocs: (l: Doc[]) => Doc[]
  typeName: (d: Doc) => string
  warningWindowDays: number
}) {
  const brandDocs = docs.filter((d) => d.brandId === brand.id)
  const counts = countCompliance(brandDocs, warningWindowDays)
  const brandLevel = sortDocs(brandDocs.filter((d) => d.scope === 'brand'))
  const panelId = `brand-panel-${brand.id}`

  return (
    <div className="card overflow-hidden p-0">
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="press flex w-full items-center gap-3 p-4 text-left"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand text-[13px] font-bold text-white">
          {brand.code}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-bold leading-tight text-ink">{brand.name}</p>
          {brand.cuisine && <p className="truncate text-[12px] text-ink-faint">{brand.cuisine}</p>}
          <p className="mt-0.5 truncate text-[13px] text-ink-muted">
            {outlets.length === 0 ? 'No outlets' : `${outlets.length} outlet${outlets.length === 1 ? '' : 's'}`}
            {' · '}{counts.total} document{counts.total === 1 ? '' : 's'}
          </p>
        </div>
        <StatusTallies counts={counts} />
        <ChevronDown
          size={20}
          className={`shrink-0 text-ink-faint transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
        />
      </button>

      {expanded && (
        <div id={panelId} className="border-t border-line bg-ground/50">
          {outlets.length === 0 && brandLevel.length === 0 ? (
            <p className="px-4 py-5 text-center text-[13px] text-ink-muted">
              No outlets have been added for {brand.name} yet.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {outlets.map((outlet) => (
                <OutletRow
                  key={outlet.id}
                  id={outlet.id}
                  title={outlet.name}
                  subtitle={outlet.city || outlet.address || 'Location not set'}
                  docs={sortDocs(docs.filter((d) => d.outletId === outlet.id))}
                  expanded={openOutlets.has(outlet.id)}
                  onToggle={() => onToggleOutlet(outlet.id)}
                  onOpenDoc={onOpenDoc}
                  typeName={typeName}
                  warningWindowDays={warningWindowDays}
                />
              ))}
              {brandLevel.length > 0 && (
                <OutletRow
                  id={`brandlevel-${brand.id}`}
                  title="Brand documents"
                  subtitle="Held at brand level"
                  icon={Briefcase}
                  docs={brandLevel}
                  expanded={openOutlets.has(`brandlevel-${brand.id}`)}
                  onToggle={() => onToggleOutlet(`brandlevel-${brand.id}`)}
                  onOpenDoc={onOpenDoc}
                  typeName={typeName}
                  warningWindowDays={warningWindowDays}
                />
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

function CompanyPanel({
  name, docs, counts, expanded, onToggle, onOpenDoc, typeName, warningWindowDays,
}: {
  name: string
  docs: Doc[]
  counts: ComplianceCounts
  expanded: boolean
  onToggle: () => void
  onOpenDoc: (d: Doc) => void
  typeName: (d: Doc) => string
  warningWindowDays: number
}) {
  return (
    <div className="card overflow-hidden p-0">
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls="company-panel"
        className="press flex w-full items-center gap-3 p-4 text-left"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ink text-white">
          <Briefcase size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-bold leading-tight text-ink">Company</p>
          <p className="mt-0.5 truncate text-[13px] text-ink-muted">
            {name} · {counts.total} document{counts.total === 1 ? '' : 's'}
          </p>
        </div>
        <StatusTallies counts={counts} />
        <ChevronDown
          size={20}
          className={`shrink-0 text-ink-faint transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
        />
      </button>
      {expanded && (
        <div id="company-panel" className="border-t border-line bg-ground/50 px-3 py-1">
          <DocList docs={docs} onOpenDoc={onOpenDoc} typeName={typeName} warningWindowDays={warningWindowDays} />
        </div>
      )}
    </div>
  )
}

function OutletRow({
  id, title, subtitle, docs, expanded, onToggle, onOpenDoc, typeName, warningWindowDays,
  icon: Icon = MapPin,
}: {
  id: string
  title: string
  subtitle: string
  docs: Doc[]
  expanded: boolean
  onToggle: () => void
  onOpenDoc: (d: Doc) => void
  typeName: (d: Doc) => string
  warningWindowDays: number
  icon?: typeof MapPin
}) {
  const counts = countCompliance(docs, warningWindowDays)
  const panelId = `outlet-panel-${id}`
  return (
    <li>
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="press flex w-full items-center gap-3 px-4 py-3.5 text-left"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-ink">{title}</p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[12.5px] text-ink-muted">
            <Icon size={12} className="shrink-0" />
            {subtitle}
          </p>
        </div>
        <StatusTallies counts={counts} />
        <ChevronDown
          size={17}
          className={`shrink-0 text-ink-faint transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
        />
      </button>
      {expanded && (
        <div id={panelId} className="border-t border-line bg-surface px-3 py-1">
          <DocList docs={docs} onOpenDoc={onOpenDoc} typeName={typeName} warningWindowDays={warningWindowDays} />
        </div>
      )}
    </li>
  )
}

function DocList({ docs, onOpenDoc, typeName, warningWindowDays }: {
  docs: Doc[]
  onOpenDoc: (d: Doc) => void
  typeName: (d: Doc) => string
  warningWindowDays: number
}) {
  if (docs.length === 0) {
    return <p className="px-1 py-4 text-center text-[13px] text-ink-muted">No documents filed here yet.</p>
  }
  return (
    <ul className="divide-y divide-line">
      {docs.map((d) => (
        <li key={d.id}>
          <button onClick={() => onOpenDoc(d)} className="press flex w-full items-center gap-3 px-1 py-3 text-left">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand">
              <FileText size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-medium text-ink">{d.name}</p>
              <p className="truncate text-[12px] text-ink-muted">{typeName(d)} · {expiryLabel(d.expiryDate)}</p>
            </div>
            <StatusPill status={documentStatus(d, warningWindowDays)} size="sm" />
          </button>
        </li>
      ))}
    </ul>
  )
}

function StatusTallies({ counts }: { counts: ComplianceCounts }) {
  if (counts.total === 0) return <span className="shrink-0 text-[12px] text-ink-faint">Empty</span>
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {counts.expired > 0 && <Tally n={counts.expired} cls="bg-expired-bg text-expired" />}
      {counts.expiring > 0 && <Tally n={counts.expiring} cls="bg-expiring-bg text-expiring" />}
      {counts.expired === 0 && counts.expiring === 0 && (
        <Tally n={counts.total} cls="bg-valid-bg text-valid" />
      )}
    </div>
  )
}

function Tally({ n, cls }: { n: number; cls: string }) {
  return <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${cls}`}>{n}</span>
}

/** Preview + download only. Nothing here mutates a document. */
function DocPreviewSheet({ doc, onClose }: { doc: Doc | null; onClose: () => void }) {
  const { settings } = useApp()
  const { type: findType, outletLabel, brand: findBrand } = useLookups()
  const [version, setVersion] = useState<DocumentVersion | null>(null)
  const [url, setUrl] = useState('')

  useEffect(() => {
    let revoked = ''
    if (!doc) { setVersion(null); setUrl(''); return }
    void (async () => {
      const versions = await repository.listVersions(doc.id)
      const current = versions.find((v) => v.id === doc.currentVersionId) ?? versions[0]
      setVersion(current ?? null)
      if (current) {
        const objectUrl = await repository.getFileUrl(current.fileId)
        revoked = objectUrl
        setUrl(objectUrl)
      }
    })()
    return () => { if (revoked) URL.revokeObjectURL(revoked) }
  }, [doc])

  if (!doc) return null

  const context = doc.scope === 'outlet' ? outletLabel(doc.outletId)
    : doc.scope === 'brand' ? (findBrand(doc.brandId)?.name ?? 'Brand')
    : 'Company'

  async function download() {
    if (!version || !doc) return
    const blob = await repository.getFileBlob(version.fileId)
    if (!blob) return
    const href = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = href
    a.download = version.filename
    a.click()
    URL.revokeObjectURL(href)
    // Reading is still an event worth recording. rules.md §7.
    await repository.log({
      action: 'download', targetType: 'document', targetId: doc.id, targetName: doc.name,
      outletId: doc.outletId, brandId: doc.brandId, meta: { via: 'view-only page' },
    })
  }

  return (
    <Sheet open onClose={onClose} title={doc.name}>
      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {version && isImage(version.mimeType) && url ? (
          <img src={url} alt={doc.name} className="max-h-[45vh] w-full bg-neutral-bg object-contain" />
        ) : version && isPdf(version.mimeType) && url ? (
          <object data={url} type="application/pdf" className="h-[45vh] w-full">
            <div className="flex flex-col items-center gap-3 p-8 text-center">
              <FileText size={30} className="text-ink-faint" />
              <p className="text-sm text-ink-muted">Preview is not available in this browser.</p>
              <Button variant="secondary" onClick={() => window.open(url, '_blank')}>Open PDF</Button>
            </div>
          </object>
        ) : (
          <div className="flex flex-col items-center gap-2 p-10 text-ink-faint">
            <FileText size={28} />
            <p className="text-sm">No preview</p>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <StatusPill status={documentStatus(doc, settings.warningWindowDays)} />
        <span className="truncate text-[13px] text-ink-muted">{expiryLabel(doc.expiryDate)}</span>
      </div>

      <dl className="card mt-3 divide-y divide-line p-0">
        <PreviewRow label="Document type" value={findType(doc.typeId)?.name ?? '—'} />
        <PreviewRow label="Belongs to" value={context} />
        <PreviewRow label="Document number" value={doc.documentNumber || '—'} />
        <PreviewRow label="Issuing authority" value={doc.issuingAuthority || '—'} />
        <PreviewRow label="Issue date" value={formatDate(doc.issueDate)} />
        <PreviewRow label="Expiry date" value={doc.expiryDate ? formatDate(doc.expiryDate) : 'No expiry'} />
        {version && <PreviewRow label="File" value={`${version.filename} · ${formatBytes(version.size)}`} />}
        {version && <PreviewRow label="Uploaded" value={formatDateTime(version.uploadedAt)} />}
        {doc.notes && <PreviewRow label="Notes" value={doc.notes} />}
      </dl>

      <div className="mt-4 flex gap-3">
        <Button variant="ghost" full onClick={onClose}>Close</Button>
        <Button full onClick={download}><Download size={17} /> Download</Button>
      </div>
    </Sheet>
  )
}

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-4 py-2.5">
      <dt className="text-[12px] text-ink-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-sm font-medium text-ink">{value}</dd>
    </div>
  )
}
