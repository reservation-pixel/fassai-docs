/**
 * An outlet's documents. Tapping one opens the PDF viewer modal; images open in
 * a lightbox. Read-only throughout — nothing here mutates a document.
 */
import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { FileText, FolderOpen, Image as ImageIcon } from 'lucide-react'
import { repository } from '../../data'
import type { Doc } from '../../data/types'
import { useApp, useLookups } from '../../lib/store'
import { useDocuments } from '../../lib/useDocuments'
import { documentStatus, formatDate, STATUS_SEVERITY } from '../../domain/expiry'
import { isPdf } from '../../domain/files'
import { EmptyState, Spinner, StatusPill } from '../../components/ui'
import { PdfViewer } from '../../components/PdfViewer'
import { ViewBody, ViewHeader, ViewPage } from './ViewShared'

function looksLikeImage(d: Doc): boolean {
  return /\.(jpe?g|png)$/i.test(d.fileUrl ?? '')
}

export function ViewDocuments() {
  const { brandId = '', outletId = '' } = useParams()
  const { brands, outlets, settings, loading } = useApp()
  const { type: findType } = useLookups()

  const isBrandLevel = outletId === 'brand'
  const { docs: all, loading: docsLoading } = useDocuments({ brandId })

  const brand = brands.find((b) => b.id === brandId)
  const outlet = outlets.find((o) => o.id === outletId)

  const docs = useMemo(() => {
    const list = isBrandLevel
      ? all.filter((d) => d.scope === 'brand')
      : all.filter((d) => d.outletId === outletId)
    // Worst status first, so an expired licence is never buried.
    return [...list].sort((a, b) => {
      const sa = STATUS_SEVERITY[documentStatus(a, settings.warningWindowDays)]
      const sb = STATUS_SEVERITY[documentStatus(b, settings.warningWindowDays)]
      return sa - sb || (a.expiryDate ?? 'z').localeCompare(b.expiryDate ?? 'z')
    })
  }, [all, outletId, isBrandLevel, settings.warningWindowDays])

  const [open, setOpen] = useState<Doc | null>(null)

  if (loading) return <Spinner />
  if (!brand || (!outlet && !isBrandLevel)) {
    return (
      <ViewPage>
        <ViewHeader back={`/view/${brandId}`} />
        <ViewBody><EmptyState title="Outlet not found" /></ViewBody>
      </ViewPage>
    )
  }

  const isPrep = brand.kind === 'prep'
  const title = isBrandLevel ? (isPrep ? brand.name : 'Brand documents') : outlet!.name
  const subtitle = isBrandLevel
    ? (isPrep ? 'Prep kitchen' : brand.name)
    : `${brand.name} · ${outlet!.city ?? ''}`.trim()

  return (
    <ViewPage>
      <ViewHeader back={isPrep ? '/view' : `/view/${brandId}`} title={title} />
      <ViewBody>
        <p className="mb-3 px-1 text-[13px] text-ink-muted">{subtitle}</p>

        {docsLoading ? <Spinner /> : docs.length === 0 ? (
          <EmptyState
            icon={<FolderOpen size={26} />}
            title="No documents yet"
            body={`Add files to Documents/${brand.name}/${isBrandLevel ? '' : outlet!.name + '/'} and they appear here.`}
          />
        ) : (
          <ul className="space-y-2.5">
            {docs.map((d) => (
              <li key={d.id}>
                <button onClick={() => setOpen(d)} className="press card flex w-full items-center gap-3 p-3.5 text-left">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-light text-brand">
                    {looksLikeImage(d) ? <ImageIcon size={18} /> : <FileText size={18} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-ink">{d.name}</p>
                    <p className="truncate text-[12.5px] text-ink-muted">
                      {findType(d.typeId)?.name ?? 'Document'}
                    </p>
                  </div>
                  {d.expiryDate && (
                    <StatusPill status={documentStatus(d, settings.warningWindowDays)} size="sm" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </ViewBody>

      {open && (
        <DocumentModal
          doc={open}
          subtitle={`${findType(open.typeId)?.name ?? 'Document'}${open.expiryDate ? ` · expires ${formatDate(open.expiryDate)}` : ''}`}
          onClose={() => setOpen(null)}
        />
      )}
    </ViewPage>
  )
}

/**
 * Resolves the document's bytes — a served path for folder documents, an object
 * URL for uploaded ones — then shows the right viewer for its type.
 */
function DocumentModal({ doc, subtitle, onClose }: { doc: Doc; subtitle: string; onClose: () => void }) {
  const [url, setUrl] = useState('')
  const [mime, setMime] = useState('application/pdf')
  const [filename, setFilename] = useState(doc.name)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let objectUrl = ''
    let cancelled = false

    void (async () => {
      if (doc.source === 'folder' && doc.fileUrl) {
        // Served straight from the folder — no blob to create or revoke.
        setUrl(doc.fileUrl)
        setMime(doc.fileUrl.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/*')
        setFilename(decodeURIComponent(doc.fileUrl.split('/').pop() ?? doc.name))
        return
      }
      const versions = await repository.listVersions(doc.id)
      const current = versions.find((v) => v.id === doc.currentVersionId) ?? versions[0]
      if (!current) { setFailed(true); return }
      const blob = await repository.getFileBlob(current.fileId)
      if (!blob || cancelled) { if (!blob) setFailed(true); return }
      objectUrl = URL.createObjectURL(blob)
      setUrl(objectUrl)
      setMime(current.mimeType)
      setFilename(current.filename)
    })()

    return () => { cancelled = true; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [doc])

  async function download() {
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    // Reading is still an event worth recording. rules.md §7.
    if (doc.source !== 'folder') {
      await repository.log({
        action: 'download', targetType: 'document', targetId: doc.id, targetName: doc.name,
        outletId: doc.outletId, brandId: doc.brandId, meta: { via: 'view-only page' },
      })
    }
  }

  if (failed) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 px-8" role="dialog" aria-modal="true">
        <div className="text-center">
          <p className="text-sm text-white/80">This document's file is missing.</p>
          <button onClick={onClose} className="press mt-4 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white">Close</button>
        </div>
      </div>
    )
  }

  if (!url) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85" role="dialog" aria-modal="true" aria-label="Opening document">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/25 border-t-white" />
      </div>
    )
  }

  if (isPdf(mime)) {
    return <PdfViewer url={url} title={doc.name} subtitle={subtitle} onClose={onClose} onDownload={download} />
  }

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-black/90" role="dialog" aria-modal="true" aria-label={doc.name}>
      <header className="flex items-center gap-3 px-3 pb-2 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-white">{doc.name}</p>
          <p className="truncate text-[12px] text-white/60">{subtitle}</p>
        </div>
        <button onClick={download} aria-label="Download" className="press compact flex h-10 w-10 items-center justify-center rounded-full text-white/90">↓</button>
        <button onClick={onClose} aria-label="Close viewer" className="press compact flex h-10 w-10 items-center justify-center rounded-full text-2xl leading-none text-white">×</button>
      </header>
      <div className="flex flex-1 items-center justify-center overflow-auto p-3">
        <img src={url} alt={doc.name} className="max-h-full max-w-full object-contain" />
      </div>
    </div>
  )
}
