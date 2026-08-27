/** design.md §7 — type, scope, dates, file or camera, notes. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Camera, Upload, X, FileCheck2 } from 'lucide-react'
import { repository } from '../data'
import type { DocumentScope } from '../data/types'
import { useApp, useLookups } from '../lib/store'
import { ACCEPT_ATTR, formatBytes, validateUpload } from '../domain/files'
import { addMonths, toDateOnly } from '../domain/expiry'
import { Button, Field, FieldGroup, Toast, inputClass } from '../components/ui'

export function AddDocument() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { types, categories, brands, outlets, settings, refreshNotifications } = useApp()
  const { outletLabel } = useLookups()

  const presetOutlet = params.get('outlet') ?? ''
  const presetOutletBrand = outlets.find((o) => o.id === presetOutlet)?.brandId ?? ''

  const [typeId, setTypeId] = useState('')
  const [scope, setScope] = useState<DocumentScope>(presetOutlet ? 'outlet' : 'outlet')
  const [brandId, setBrandId] = useState(presetOutletBrand)
  const [outletId, setOutletId] = useState(presetOutlet)
  const [name, setName] = useState('')
  const [documentNumber, setDocumentNumber] = useState('')
  const [issueDate, setIssueDate] = useState('')
  const [expiryDate, setExpiryDate] = useState('')
  const [issuingAuthority, setIssuingAuthority] = useState('')
  const [notes, setNotes] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState('')

  const pickRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)

  const type = types.find((t) => t.id === typeId)
  const typesByCategory = useMemo(() => categories.map((c) => ({
    category: c,
    types: types.filter((t) => t.categoryId === c.id),
  })).filter((g) => g.types.length > 0), [categories, types])

  // Choosing a type sets the sensible scope, the default name and the expiry.
  useEffect(() => {
    if (!type) return
    setScope((prev) => (params.get('outlet') ? 'outlet' : type.defaultScope || prev))
    setName((prev) => (prev ? prev : type.name))
    if (!type.expires) setExpiryDate('')
  }, [type, params])

  // Issue date + typical validity prefills expiry, so the common case is no typing.
  useEffect(() => {
    if (type?.expires && issueDate && type.defaultValidityMonths && !expiryDate) {
      setExpiryDate(addMonths(issueDate, type.defaultValidityMonths))
    }
  }, [issueDate, type, expiryDate])

  const outletOptions = brandId ? outlets.filter((o) => o.brandId === brandId) : outlets

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0]
    e.target.value = ''
    if (!picked) return
    setFileError('')
    const result = await validateUpload(picked, picked.name, settings.maxUploadMb)
    if (!result.ok) { setFileError(result.error ?? 'That file cannot be uploaded.'); setFile(null); return }
    setFile(picked)
    if (!name.trim() && !type) setName(picked.name.replace(/\.[^.]+$/, ''))
  }

  async function submit() {
    setError('')
    if (!typeId) return setError('Choose a document type.')
    if (!name.trim()) return setError('Give the document a name.')
    if (scope === 'outlet' && !outletId) return setError('Choose the outlet this document belongs to.')
    if (scope === 'brand' && !brandId) return setError('Choose the brand this document belongs to.')
    if (!file) return setError('Attach the PDF, JPG or PNG.')

    const check = await validateUpload(file, file.name, settings.maxUploadMb)
    if (!check.ok) return setFileError(check.error ?? 'That file cannot be uploaded.')

    setSaving(true)
    try {
      const doc = await repository.createDocument({
        scope,
        brandId: scope === 'organization' ? undefined : (scope === 'outlet' ? outlets.find((o) => o.id === outletId)?.brandId : brandId),
        outletId: scope === 'outlet' ? outletId : undefined,
        typeId,
        name: name.trim(),
        documentNumber,
        issueDate,
        expiryDate: type?.expires === false ? '' : expiryDate,
        issuingAuthority,
        notes,
        file,
        filename: file.name,
        mimeType: check.mime!,
      })
      await refreshNotifications()
      navigate(`/documents/${doc.id}`, { replace: true })
    } catch (e) {
      setSaving(false)
      setToast(e instanceof Error ? e.message : 'Could not save the document.')
      setTimeout(() => setToast(''), 3500)
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col bg-ground">
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-ground/95 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur">
        <button onClick={() => navigate(-1)} aria-label="Cancel" className="press compact -ml-1 flex h-9 w-9 items-center justify-center rounded-full text-ink">
          <X size={21} />
        </button>
        <h1 className="flex-1 text-lg font-bold text-ink">Add document</h1>
      </header>

      <div className="flex-1 space-y-4 px-4 py-4">
        <Field label="Document type" required>
          <select className={inputClass} value={typeId} onChange={(e) => setTypeId(e.target.value)}>
            <option value="">Choose a type…</option>
            {typesByCategory.map(({ category, types: ts }) => (
              <optgroup key={category.id} label={category.name}>
                {ts.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </optgroup>
            ))}
          </select>
        </Field>

        <FieldGroup label="Belongs to" required>
          <div className="grid grid-cols-3 gap-2">
            {(['outlet', 'brand', 'organization'] as DocumentScope[]).map((s) => (
              <button
                key={s}
                onClick={() => setScope(s)}
                className={`press compact rounded-xl border px-2 py-2.5 text-[13px] font-semibold capitalize ${
                  scope === s ? 'border-brand bg-brand-light text-brand' : 'border-line bg-surface text-ink-muted'
                }`}
              >
                {s === 'organization' ? 'Company' : s}
              </button>
            ))}
          </div>
        </FieldGroup>

        {scope !== 'organization' && (
          <Field label="Brand" required={scope === 'brand'}>
            <select className={inputClass} value={brandId} onChange={(e) => { setBrandId(e.target.value); setOutletId('') }}>
              <option value="">Choose a brand…</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
          </Field>
        )}

        {scope === 'outlet' && (
          <Field label="Outlet" required hint={outlets.length === 0 ? 'No outlets yet — add one under a brand first.' : undefined}>
            <select className={inputClass} value={outletId} onChange={(e) => setOutletId(e.target.value)}>
              <option value="">Choose an outlet…</option>
              {outletOptions.map((o) => <option key={o.id} value={o.id}>{outletLabel(o.id)}</option>)}
            </select>
          </Field>
        )}

        <Field label="Document name" required>
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="FSSAI Licence" />
        </Field>

        <Field label="Document number">
          <input className={inputClass} value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} placeholder="Licence / registration number" />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Issue date">
            <input type="date" className={inputClass} value={issueDate} max={toDateOnly(new Date())} onChange={(e) => setIssueDate(e.target.value)} />
          </Field>
          <Field label="Expiry date" hint={type && !type.expires ? 'This type does not expire.' : undefined}>
            <input
              type="date"
              className={inputClass}
              value={expiryDate}
              disabled={type ? !type.expires : false}
              onChange={(e) => setExpiryDate(e.target.value)}
            />
          </Field>
        </div>

        <Field label="Issuing authority">
          <input className={inputClass} value={issuingAuthority} onChange={(e) => setIssuingAuthority(e.target.value)} placeholder="FSSAI, Municipal Corporation…" />
        </Field>

        <FieldGroup label="File" required hint={`PDF, JPG or PNG · up to ${settings.maxUploadMb} MB`}>
          {file ? (
            <div className="card flex items-center gap-3 p-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-valid-bg text-valid"><FileCheck2 size={18} /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{file.name}</p>
                <p className="text-[12px] text-ink-muted">{formatBytes(file.size)}</p>
              </div>
              <button onClick={() => setFile(null)} aria-label="Remove file" className="compact text-ink-faint"><X size={18} /></button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => pickRef.current?.click()} className="press flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-line-strong bg-surface py-5 text-[13px] font-semibold text-ink-muted">
                <Upload size={20} /> Choose file
              </button>
              <button onClick={() => cameraRef.current?.click()} className="press flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-line-strong bg-surface py-5 text-[13px] font-semibold text-ink-muted">
                <Camera size={20} /> Scan / photo
              </button>
            </div>
          )}
          <input ref={pickRef} type="file" accept={ACCEPT_ATTR} onChange={onPick} className="hidden" />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" onChange={onPick} className="hidden" />
          {fileError && <p className="mt-2 text-sm text-expired">{fileError}</p>}
        </FieldGroup>

        <Field label="Notes">
          <textarea className={`${inputClass} min-h-24 resize-none`} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything worth remembering about this document" />
        </Field>

        {error && <p className="text-sm font-medium text-expired">{error}</p>}
      </div>

      <div className="sticky bottom-0 border-t border-line bg-surface px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        <Button full onClick={submit} disabled={saving}>{saving ? 'Saving…' : 'Save document'}</Button>
      </div>

      {toast && <Toast message={toast} tone="error" />}
    </div>
  )
}
