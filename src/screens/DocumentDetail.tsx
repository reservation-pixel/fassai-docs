/** design.md §6 — preview, metadata, download, share, replace, versions. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Download, Share2, RefreshCw, Archive, Trash2, FileText, History, Pencil } from 'lucide-react'
import { repository } from '../data'
import type { Doc, DocumentVersion } from '../data/types'
import { useApp, useLookups } from '../lib/store'
import { documentStatus, expiryLabel, formatDate, formatDateTime } from '../domain/expiry'
import { can } from '../domain/permissions'
import { ACCEPT_ATTR, formatBytes, isImage, isPdf, validateUpload } from '../domain/files'
import { PageHeader } from '../components/AppShell'
import { PdfViewer } from '../components/PdfViewer'
import { FolderOpen } from 'lucide-react'
import { Button, Confirm, EmptyState, Field, Sheet, Spinner, StatusPill, Toast, inputClass } from '../components/ui'

export function DocumentDetail() {
  const { docId = '' } = useParams()
  const navigate = useNavigate()
  const { settings, user, folderDocs, refreshNotifications } = useApp()
  const { type: findType, outletLabel, brand: findBrand } = useLookups()

  const [doc, setDoc] = useState<Doc | null>(null)
  const [versions, setVersions] = useState<DocumentVersion[]>([])
  const [url, setUrl] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState<{ msg: string; tone: 'info' | 'error' | 'success' } | null>(null)
  const [confirm, setConfirm] = useState<null | 'archive' | 'restore' | 'delete'>(null)
  const [showVersions, setShowVersions] = useState(false)
  const [editing, setEditing] = useState(false)
  const [viewerOpen, setViewerOpen] = useState(false)
  const replaceRef = useRef<HTMLInputElement>(null)

  const flash = (msg: string, tone: 'info' | 'error' | 'success' = 'info') => {
    setToast({ msg, tone })
    setTimeout(() => setToast(null), 3000)
  }

  const load = useCallback(async () => {
    // Folder documents mirror the Documents/ folder; they are not in IndexedDB.
    if (docId.startsWith('folder:')) {
      const fromFolder = folderDocs.find((d) => d.id === docId)
      setDoc(fromFolder ?? null)
      setVersions([])
      setUrl(fromFolder?.fileUrl ?? '')
      setLoading(false)
      return
    }
    const d = await repository.getDocument(docId)
    if (!d) { setLoading(false); return }
    setDoc(d)
    const vs = await repository.listVersions(docId)
    setVersions(vs)
    const current = vs.find((v) => v.id === d.currentVersionId) ?? vs[0]
    if (current) {
      const objectUrl = await repository.getFileUrl(current.fileId)
      setUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return objectUrl })
    }
    setLoading(false)
  }, [docId, folderDocs])

  useEffect(() => { void load() }, [load])
  // The preview holds an object URL; release it when the screen goes away.
  useEffect(() => () => { if (url.startsWith('blob:')) URL.revokeObjectURL(url) }, [url])

  if (loading) return <Spinner label="Opening document…" />
  if (!doc) return <EmptyState title="Document not found" body="It may have been deleted." />

  const current = versions.find((v) => v.id === doc.currentVersionId) ?? versions[0]
  const isFolder = doc.source === 'folder'
  const type = findType(doc.typeId)
  const status = documentStatus(doc, settings.warningWindowDays)
  const mimeOf = isFolder
    ? (doc.fileUrl?.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/jpeg')
    : (current?.mimeType ?? '')
  const isImageDoc = isImage(mimeOf)
  const folderPath = isFolder ? decodeFolderId(doc.id) : ''
  const context = doc.scope === 'outlet' ? outletLabel(doc.outletId)
    : doc.scope === 'brand' ? (findBrand(doc.brandId)?.name ?? 'Brand')
    : 'Bookends Hospitality'

  async function download(version = current) {
    if (!doc) return
    // A folder document has no stored version — its bytes are served from disk.
    if (doc.source === 'folder' && doc.fileUrl) {
      const a = document.createElement('a')
      a.href = doc.fileUrl
      a.download = decodeURIComponent(doc.fileUrl.split('/').pop() ?? doc.name)
      a.click()
      return
    }
    if (!version) return
    const blob = await repository.getFileBlob(version.fileId)
    if (!blob) return flash('File is missing.', 'error')
    const href = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = href
    a.download = version.filename
    a.click()
    URL.revokeObjectURL(href)
    await repository.log({
      action: 'download', targetType: 'document', targetId: doc.id, targetName: doc.name,
      outletId: doc.outletId, brandId: doc.brandId, meta: { version: version.version },
    })
    flash('Downloaded', 'success')
  }

  async function share() {
    if (!doc) return
    const blob = doc.source === 'folder' && doc.fileUrl
      ? await fetch(doc.fileUrl).then((r) => r.blob()).catch(() => undefined)
      : current ? await repository.getFileBlob(current.fileId) : undefined
    if (!blob) return flash('File is missing.', 'error')
    const filename = doc.source === 'folder' && doc.fileUrl
      ? decodeURIComponent(doc.fileUrl.split('/').pop() ?? doc.name)
      : current!.filename
    const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' })
    // rules.md §9 — sharing goes through the OS sheet; nothing is made public.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: doc.name })
        await repository.log({
          action: 'share', targetType: 'document', targetId: doc.id, targetName: doc.name,
          outletId: doc.outletId, brandId: doc.brandId,
        })
      } catch { /* user dismissed the share sheet */ }
    } else {
      flash('Sharing is not supported here — use Download.', 'error')
    }
  }

  async function onReplace(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0]
    e.target.value = ''
    if (!picked || !doc) return
    const check = await validateUpload(picked, picked.name, settings.maxUploadMb)
    if (!check.ok) return flash(check.error ?? 'That file cannot be uploaded.', 'error')
    await repository.replaceDocumentFile(doc.id, picked, picked.name, check.mime!)
    await load()
    flash('Replaced — the previous version is kept', 'success')
  }

  async function runConfirm() {
    if (!doc) return
    const action = confirm
    setConfirm(null)
    if (action === 'archive') { await repository.archiveDocument(doc.id, true); await load(); flash('Archived') }
    if (action === 'restore') { await repository.archiveDocument(doc.id, false); await load(); flash('Restored') }
    if (action === 'delete') {
      await repository.deleteDocument(doc.id)
      await refreshNotifications()
      navigate('/documents', { replace: true })
    }
  }

  return (
    <div>
      <PageHeader
        title={doc.name}
        subtitle={`${type?.name ?? 'Document'} · ${context}`}
        back=""
        action={!isFolder && can(user, 'document.edit') ? (
          <button onClick={() => setEditing(true)} aria-label="Edit details" className="press compact flex h-9 w-9 items-center justify-center rounded-full text-ink-muted">
            <Pencil size={17} />
          </button>
        ) : undefined}
      />

      <div className="px-4 pt-4">
        <div className="overflow-hidden rounded-2xl border border-line bg-surface">
          {isImageDoc && url ? (
            <button onClick={() => setViewerOpen(true)} className="press block w-full">
              <img src={url} alt={doc.name} className="max-h-[60vh] w-full bg-neutral-bg object-contain" />
            </button>
          ) : url ? (
            <button
              onClick={() => setViewerOpen(true)}
              className="press flex w-full flex-col items-center gap-3 p-10 text-center"
            >
              <FileText size={34} className="text-brand" />
              <span className="text-sm font-semibold text-brand">Open document</span>
              <span className="text-[12px] text-ink-muted">Opens in the viewer</span>
            </button>
          ) : (
            <div className="flex flex-col items-center gap-2 p-10 text-ink-faint">
              <FileText size={30} />
              <p className="text-sm">No preview</p>
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between gap-3">
          <StatusPill status={status} />
          <span className="truncate text-[13px] text-ink-muted">{expiryLabel(doc.expiryDate)}</span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <ActionButton icon={<Download size={18} />} label="Download" onClick={() => download()} disabled={!can(user, 'document.download')} />
          <ActionButton icon={<Share2 size={18} />} label="Share" onClick={share} disabled={!can(user, 'document.share')} />
          <ActionButton icon={<RefreshCw size={18} />} label="Replace" onClick={() => replaceRef.current?.click()} disabled={isFolder || !can(user, 'document.replace')} />
        </div>
        <input ref={replaceRef} type="file" accept={ACCEPT_ATTR} onChange={onReplace} className="hidden" />

        <div className="card mt-4 divide-y divide-line p-0">
          <Row label="Document type" value={type?.name ?? '—'} />
          <Row label="Belongs to" value={context} />
          <Row label="Document number" value={doc.documentNumber || '—'} />
          <Row label="Issuing authority" value={doc.issuingAuthority || '—'} />
          <Row label="Issue date" value={formatDate(doc.issueDate)} />
          <Row label="Expiry date" value={doc.expiryDate ? formatDate(doc.expiryDate) : 'No expiry'} />
          <Row
            label="File"
            value={current ? `${current.filename} · ${formatBytes(current.size)}`
              : isFolder ? decodeURIComponent(doc.fileUrl?.split('/').pop() ?? '—') : '—'}
          />
          <Row
            label={isFolder ? 'Last modified' : 'Uploaded'}
            value={current ? formatDateTime(current.uploadedAt)
              : isFolder ? formatDateTime(doc.updatedAt) : '—'}
          />
          {doc.notes && <Row label="Notes" value={doc.notes} />}
        </div>

        {isFolder && (
          <div className="card mt-3 flex items-start gap-3 p-4">
            <FolderOpen size={18} className="mt-0.5 shrink-0 text-ink-muted" />
            <div className="text-[13px] leading-relaxed">
              <p className="font-semibold text-ink">From the Documents folder</p>
              <p className="mt-0.5 text-ink-muted">
                This file mirrors <span className="font-medium">Documents/{folderPath}</span>. Edit or remove it
                there — changes here would be overwritten on the next read.
              </p>
            </div>
          </div>
        )}

        {!isFolder && (
        <button onClick={() => setShowVersions(true)} className="press card mt-3 flex w-full items-center gap-3 p-4 text-left">
          <History size={18} className="text-ink-muted" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-ink">Version history</p>
            <p className="text-[12px] text-ink-muted">{versions.length} version{versions.length === 1 ? '' : 's'} · currently v{doc.version}</p>
          </div>
        </button>
        )}

        <div className="mt-4 space-y-2 pb-4">
          {!isFolder && can(user, 'document.archive') && (
            <Button variant="ghost" full onClick={() => setConfirm(doc.archived ? 'restore' : 'archive')}>
              <Archive size={17} /> {doc.archived ? 'Restore document' : 'Archive document'}
            </Button>
          )}
          {!isFolder && can(user, 'document.delete') && (
            <Button variant="danger" full onClick={() => setConfirm('delete')}>
              <Trash2 size={17} /> Delete permanently
            </Button>
          )}
        </div>
      </div>

      <Sheet open={showVersions} onClose={() => setShowVersions(false)} title="Version history">
        <div className="space-y-2">
          {versions.map((v) => (
            <div key={v.id} className={`card p-3.5 ${v.id === doc.currentVersionId ? 'border-brand' : ''}`}>
              <div className="flex items-center gap-3">
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[13px] font-bold ${
                  v.id === doc.currentVersionId ? 'bg-brand text-white' : 'bg-neutral-bg text-ink-muted'
                }`}>v{v.version}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{v.filename}</p>
                  <p className="text-[12px] text-ink-muted">{formatDateTime(v.uploadedAt)} · {formatBytes(v.size)}</p>
                </div>
                <button onClick={() => download(v)} aria-label={`Download version ${v.version}`} className="press compact flex h-9 w-9 items-center justify-center rounded-full text-brand">
                  <Download size={17} />
                </button>
              </div>
              {v.id === doc.currentVersionId && <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-brand">Current</p>}
            </div>
          ))}
        </div>
      </Sheet>

      {viewerOpen && url && (
        isPdf(mimeOf) ? (
          <PdfViewer
            url={url}
            title={doc.name}
            subtitle={`${type?.name ?? 'Document'} · ${context}`}
            onClose={() => setViewerOpen(false)}
            onDownload={() => void download()}
          />
        ) : (
          <div className="fixed inset-0 z-[70] flex flex-col bg-black/90" role="dialog" aria-modal="true" aria-label={doc.name}>
            <header className="flex items-center gap-3 px-3 pb-2 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
              <p className="min-w-0 flex-1 truncate text-[15px] font-semibold text-white">{doc.name}</p>
              <button onClick={() => setViewerOpen(false)} aria-label="Close viewer" className="press compact flex h-10 w-10 items-center justify-center rounded-full text-2xl leading-none text-white">×</button>
            </header>
            <div className="flex flex-1 items-center justify-center overflow-auto p-3">
              <img src={url} alt={doc.name} className="max-h-full max-w-full object-contain" />
            </div>
          </div>
        )
      )}

      <EditDetailsSheet open={editing} doc={doc} onClose={() => setEditing(false)} onSaved={async () => { setEditing(false); await load(); await refreshNotifications() }} />

      <Confirm
        open={confirm !== null}
        title={confirm === 'delete' ? 'Delete permanently?' : confirm === 'restore' ? 'Restore document?' : 'Archive document?'}
        body={
          confirm === 'delete'
            ? 'The file and every stored version are removed. The audit history of this document is kept. This cannot be undone.'
            : confirm === 'restore'
              ? 'It will appear in the main document list again.'
              : 'It is hidden from the main list but stays available to authorised users and keeps its versions.'
        }
        confirmLabel={confirm === 'delete' ? 'Delete' : confirm === 'restore' ? 'Restore' : 'Archive'}
        destructive={confirm === 'delete'}
        onConfirm={runConfirm}
        onCancel={() => setConfirm(null)}
      />

      {toast && <Toast message={toast.msg} tone={toast.tone} />}
    </div>
  )
}

/** Folder ids are base64url of the path below Documents/. */
function decodeFolderId(id: string): string {
  try {
    return atob(id.slice('folder:'.length).replace(/-/g, '+').replace(/_/g, '/'))
  } catch {
    return ''
  }
}

function ActionButton({ icon, label, onClick, disabled }: { icon: React.ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className="press card flex flex-col items-center gap-1.5 py-3.5 text-[12px] font-semibold text-ink disabled:opacity-40">
      <span className="text-brand">{icon}</span>
      {label}
    </button>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-4 py-3">
      <p className="text-[12px] text-ink-muted">{label}</p>
      <p className="mt-0.5 break-words text-sm font-medium text-ink">{value}</p>
    </div>
  )
}

function EditDetailsSheet({ open, doc, onClose, onSaved }: {
  open: boolean; doc: Doc; onClose: () => void; onSaved: () => void | Promise<void>
}) {
  const { types } = useApp()
  const type = types.find((t) => t.id === doc.typeId)
  const [form, setForm] = useState({ name: '', documentNumber: '', issueDate: '', expiryDate: '', issuingAuthority: '', notes: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm({
      name: doc.name,
      documentNumber: doc.documentNumber ?? '',
      issueDate: doc.issueDate ?? '',
      expiryDate: doc.expiryDate ?? '',
      issuingAuthority: doc.issuingAuthority ?? '',
      notes: doc.notes ?? '',
    })
  }, [open, doc])

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  async function save() {
    if (!form.name.trim()) return
    setSaving(true)
    await repository.updateDocument(doc.id, {
      name: form.name.trim(),
      documentNumber: form.documentNumber.trim() || undefined,
      issueDate: form.issueDate || undefined,
      expiryDate: form.expiryDate || undefined,
      issuingAuthority: form.issuingAuthority.trim() || undefined,
      notes: form.notes.trim() || undefined,
    })
    setSaving(false)
    await onSaved()
  }

  return (
    <Sheet open={open} onClose={onClose} title="Edit details">
      <div className="space-y-4">
        <Field label="Document name" required><input className={inputClass} value={form.name} onChange={set('name')} /></Field>
        <Field label="Document number"><input className={inputClass} value={form.documentNumber} onChange={set('documentNumber')} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Issue date"><input type="date" className={inputClass} value={form.issueDate} onChange={set('issueDate')} /></Field>
          <Field label="Expiry date" hint={type && !type.expires ? 'This type does not expire.' : undefined}>
            <input type="date" className={inputClass} value={form.expiryDate} onChange={set('expiryDate')} />
          </Field>
        </div>
        <Field label="Issuing authority"><input className={inputClass} value={form.issuingAuthority} onChange={set('issuingAuthority')} /></Field>
        <Field label="Notes"><textarea className={`${inputClass} min-h-20 resize-none`} value={form.notes} onChange={set('notes')} /></Field>
        <div className="flex gap-3 pt-1">
          <Button variant="ghost" full onClick={onClose}>Cancel</Button>
          <Button full onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</Button>
        </div>
      </div>
    </Sheet>
  )
}
