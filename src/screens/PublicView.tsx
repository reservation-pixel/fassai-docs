/**
 * Read-only view.
 *
 * A single scrolling page for someone who should see the records but change
 * nothing — an auditor, a landlord, a consultant. No bottom nav, no add button,
 * no edit/replace/archive/delete anywhere. Documents open in a preview sheet
 * rather than navigating, so the page never loses its place.
 */
import { useEffect, useMemo, useState } from 'react'
import { Briefcase, ChevronDown, Download, FileText, MapPin, Eye } from 'lucide-react'
import { repository } from '../data'
import type { Doc, DocumentVersion } from '../data/types'
import { useApp, useLookups } from '../lib/store'
import { useDocuments } from '../lib/useDocuments'
import { countCompliance, documentStatus, expiryLabel, formatDate, formatDateTime, STATUS_SEVERITY } from '../domain/expiry'
import { formatBytes, isImage, isPdf } from '../domain/files'
import { Button, Sheet, Spinner, StatusPill } from '../components/ui'

export function PublicView() {
  const { org, brands, outlets, settings, loading } = useApp()
  const { type: findType } = useLookups()
  const { docs, loading: docsLoading } = useDocuments()
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [preview, setPreview] = useState<Doc | null>(null)

  const toggle = (id: string) =>
    setOpen((prev) => {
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

  const companyDocs = useMemo(() => sortDocs(docs.filter((d) => d.scope === 'organization')), [docs, settings.warningWindowDays])

  if (loading) return <Spinner label="Loading…" />

  return (
    <div className="mx-auto min-h-dvh max-w-2xl bg-ground">
      <header className="safe-top sticky top-0 z-30 border-b border-line bg-ground/95 px-4 pb-3 pt-4 backdrop-blur">
        <div className="flex items-center gap-3">
          <img src="/brand/logo.jpg" alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
          <h1 className="min-w-0 flex-1 truncate text-[17px] font-bold tracking-tight text-ink">
            {org?.name ?? 'Bookends Hospitality'}
          </h1>
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-neutral-bg px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
            <Eye size={13} /> View only
          </span>
        </div>
      </header>

      {docsLoading ? <Spinner /> : (
        <div className="space-y-7 px-4 py-5">
          {brands.map((brand) => {
            const brandOutlets = outlets.filter((o) => o.brandId === brand.id)
            const brandDocs = docs.filter((d) => d.brandId === brand.id)
            const brandLevel = sortDocs(brandDocs.filter((d) => d.scope === 'brand'))
            const counts = countCompliance(brandDocs, settings.warningWindowDays)

            return (
              <section key={brand.id}>
                <div className="mb-2.5 flex items-center gap-2.5 px-1">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand text-[11px] font-bold text-white">
                    {brand.code}
                  </span>
                  <h2 className="min-w-0 flex-1 truncate text-[15px] font-bold text-ink">{brand.name}</h2>
                  <span className="shrink-0 text-[12px] text-ink-muted">
                    {counts.total} doc{counts.total === 1 ? '' : 's'}
                  </span>
                </div>

                <div className="space-y-2">
                  {brandOutlets.length === 0 && brandLevel.length === 0 && (
                    <p className="card px-4 py-4 text-[13px] text-ink-muted">No outlets yet.</p>
                  )}

                  {brandOutlets.map((outlet) => {
                    const outletDocs = sortDocs(docs.filter((d) => d.outletId === outlet.id))
                    const c = countCompliance(outletDocs, settings.warningWindowDays)
                    return (
                      <OutletPanel
                        key={outlet.id}
                        id={outlet.id}
                        title={outlet.name}
                        subtitle={outlet.city || outlet.address || 'Location not set'}
                        docs={outletDocs}
                        counts={c}
                        expanded={open.has(outlet.id)}
                        onToggle={() => toggle(outlet.id)}
                        onOpenDoc={setPreview}
                        typeName={(d) => findType(d.typeId)?.name ?? 'Document'}
                        warningWindowDays={settings.warningWindowDays}
                      />
                    )
                  })}

                  {brandLevel.length > 0 && (
                    <OutletPanel
                      id={`brand-${brand.id}`}
                      title={`${brand.name} — brand documents`}
                      subtitle="Held at brand level"
                      icon={Briefcase}
                      docs={brandLevel}
                      counts={countCompliance(brandLevel, settings.warningWindowDays)}
                      expanded={open.has(`brand-${brand.id}`)}
                      onToggle={() => toggle(`brand-${brand.id}`)}
                      onOpenDoc={setPreview}
                      typeName={(d) => findType(d.typeId)?.name ?? 'Document'}
                      warningWindowDays={settings.warningWindowDays}
                    />
                  )}
                </div>
              </section>
            )
          })}

          {companyDocs.length > 0 && (
            <section>
              <div className="mb-2.5 flex items-center gap-2.5 px-1">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink text-[11px] font-bold text-white">
                  CO
                </span>
                <h2 className="min-w-0 flex-1 truncate text-[15px] font-bold text-ink">Company</h2>
                <span className="shrink-0 text-[12px] text-ink-muted">
                  {companyDocs.length} doc{companyDocs.length === 1 ? '' : 's'}
                </span>
              </div>
              <OutletPanel
                id="company"
                title="Company documents"
                subtitle={org?.name ?? 'Bookends Hospitality'}
                icon={Briefcase}
                docs={companyDocs}
                counts={countCompliance(companyDocs, settings.warningWindowDays)}
                expanded={open.has('company')}
                onToggle={() => toggle('company')}
                onOpenDoc={setPreview}
                typeName={(d) => findType(d.typeId)?.name ?? 'Document'}
                warningWindowDays={settings.warningWindowDays}
              />
            </section>
          )}
        </div>
      )}

      <DocPreviewSheet doc={preview} onClose={() => setPreview(null)} />
    </div>
  )
}

function OutletPanel({
  id, title, subtitle, docs, counts, expanded, onToggle, onOpenDoc, typeName, warningWindowDays,
  icon: Icon = MapPin,
}: {
  id: string
  title: string
  subtitle: string
  icon?: typeof MapPin
  docs: Doc[]
  counts: { total: number; valid: number; expiring: number; expired: number }
  expanded: boolean
  onToggle: () => void
  onOpenDoc: (d: Doc) => void
  typeName: (d: Doc) => string
  warningWindowDays: number
}) {
  const panelId = `panel-${id}`
  return (
    <div className="card overflow-hidden p-0">
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="press flex w-full items-center gap-3 px-4 py-3.5 text-left"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink">{title}</p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[12.5px] text-ink-muted">
            <Icon size={12} className="shrink-0" />
            {subtitle}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {counts.expired > 0 && <Tally n={counts.expired} cls="bg-expired-bg text-expired" />}
          {counts.expiring > 0 && <Tally n={counts.expiring} cls="bg-expiring-bg text-expiring" />}
          {counts.expired === 0 && counts.expiring === 0 && counts.total > 0 && (
            <Tally n={counts.total} cls="bg-valid-bg text-valid" />
          )}
          {counts.total === 0 && <span className="text-[12px] text-ink-faint">Empty</span>}
        </div>

        <ChevronDown
          size={18}
          className={`shrink-0 text-ink-faint transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
        />
      </button>

      {expanded && (
        <div id={panelId} className="border-t border-line bg-ground/40 px-3 py-2">
          {docs.length === 0 ? (
            <p className="px-1 py-3 text-center text-[13px] text-ink-muted">No documents filed here yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {docs.map((d) => (
                <li key={d.id}>
                  <button onClick={() => onOpenDoc(d)} className="press flex w-full items-center gap-3 px-1 py-3 text-left">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-light text-brand">
                      <FileText size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-medium text-ink">{d.name}</p>
                      <p className="truncate text-[12px] text-ink-muted">
                        {typeName(d)} · {expiryLabel(d.expiryDate)}
                      </p>
                    </div>
                    <StatusPill status={documentStatus(d, warningWindowDays)} size="sm" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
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
