/** Create/edit sheets for brands and outlets. */
import { useEffect, useState } from 'react'
import { repository } from '../data'
import type { Brand, Outlet } from '../data/types'
import { Button, Field, Sheet, inputClass } from '../components/ui'

export function BrandFormSheet({ open, brand, onClose, onSaved }: {
  open: boolean; brand?: Brand; onClose: () => void; onSaved: () => void | Promise<void>
}) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [cuisine, setCuisine] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setName(brand?.name ?? '')
    setCode(brand?.code ?? '')
    setCuisine(brand?.cuisine ?? '')
    setError('')
  }, [open, brand])

  async function save() {
    if (!name.trim()) { setError('Brand name is required.'); return }
    setSaving(true)
    try {
      const payload = {
        name: name.trim(),
        code: (code.trim() || name.trim().slice(0, 3)).toUpperCase(),
        cuisine: cuisine.trim() || undefined,
      }
      if (brand) await repository.updateBrand(brand.id, payload)
      else await repository.createBrand(payload)
      await onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={brand ? 'Edit brand' : 'New brand'}>
      <div className="space-y-4">
        <Field label="Brand name" required>
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Capiche" autoFocus />
        </Field>
        <Field label="Short code" hint="Two or three letters, shown on cards.">
          <input className={inputClass} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="CAP" maxLength={4} />
        </Field>
        <Field label="Cuisine or concept">
          <input className={inputClass} value={cuisine} onChange={(e) => setCuisine(e.target.value)} placeholder="Italian & European" />
        </Field>
        {error && <p className="text-sm text-expired">{error}</p>}
        <div className="flex gap-3 pt-1">
          <Button variant="ghost" full onClick={onClose}>Cancel</Button>
          <Button full onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save brand'}</Button>
        </div>
      </div>
    </Sheet>
  )
}

export function OutletFormSheet({ open, brandId, outlet, onClose, onSaved }: {
  open: boolean; brandId: string; outlet?: Outlet; onClose: () => void; onSaved: () => void | Promise<void>
}) {
  const [form, setForm] = useState({
    name: '', code: '', address: '', city: '', contactName: '', contactPhone: '', contactEmail: '', fssaiLicenceNo: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setForm({
      name: outlet?.name ?? '',
      code: outlet?.code ?? '',
      address: outlet?.address ?? '',
      city: outlet?.city ?? '',
      contactName: outlet?.contactName ?? '',
      contactPhone: outlet?.contactPhone ?? '',
      contactEmail: outlet?.contactEmail ?? '',
      fssaiLicenceNo: outlet?.fssaiLicenceNo ?? '',
    })
    setError('')
  }, [open, outlet])

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  async function save() {
    if (!form.name.trim()) { setError('Location name is required.'); return }
    setSaving(true)
    try {
      const payload = {
        brandId,
        name: form.name.trim(),
        code: (form.code.trim() || form.name.trim().slice(0, 3)).toUpperCase(),
        address: form.address.trim() || undefined,
        city: form.city.trim() || undefined,
        contactName: form.contactName.trim() || undefined,
        contactPhone: form.contactPhone.trim() || undefined,
        contactEmail: form.contactEmail.trim() || undefined,
        fssaiLicenceNo: form.fssaiLicenceNo.trim() || undefined,
      }
      if (outlet) await repository.updateOutlet(outlet.id, payload)
      else await repository.createOutlet(payload)
      await onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={outlet ? 'Edit outlet' : 'New outlet'}>
      <div className="space-y-4">
        <Field label="Location name" hint="The outlet reads as “Brand — Location”." required>
          <input className={inputClass} value={form.name} onChange={set('name')} placeholder="Koregaon Park" autoFocus />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Code"><input className={inputClass} value={form.code} onChange={set('code')} placeholder="KP" maxLength={6} /></Field>
          <Field label="City"><input className={inputClass} value={form.city} onChange={set('city')} placeholder="Pune" /></Field>
        </div>
        <Field label="Address"><input className={inputClass} value={form.address} onChange={set('address')} placeholder="Lane 5, Koregaon Park" /></Field>
        <Field label="FSSAI licence number" hint="Kept on the outlet for quick reference.">
          <input className={inputClass} value={form.fssaiLicenceNo} onChange={set('fssaiLicenceNo')} inputMode="numeric" placeholder="14 digits" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Contact"><input className={inputClass} value={form.contactName} onChange={set('contactName')} placeholder="Manager" /></Field>
          <Field label="Phone"><input className={inputClass} value={form.contactPhone} onChange={set('contactPhone')} inputMode="tel" placeholder="+91…" /></Field>
        </div>
        {error && <p className="text-sm text-expired">{error}</p>}
        <div className="flex gap-3 pt-1">
          <Button variant="ghost" full onClick={onClose}>Cancel</Button>
          <Button full onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save outlet'}</Button>
        </div>
      </div>
    </Sheet>
  )
}
