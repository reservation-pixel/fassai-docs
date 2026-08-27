/** The catalogue behind the Add Document picker. */
import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { repository } from '../data'
import type { DocumentScope } from '../data/types'
import { useApp } from '../lib/store'
import { PageHeader } from '../components/AppShell'
import { Button, Field, Sheet, inputClass } from '../components/ui'

export function DocumentTypes() {
  const { categories, types, refresh } = useApp()
  const [adding, setAdding] = useState(false)

  const grouped = useMemo(() => categories.map((c) => ({
    category: c,
    types: types.filter((t) => t.categoryId === c.id),
  })), [categories, types])

  return (
    <div>
      <PageHeader
        title="Document types"
        subtitle={`${types.length} types in ${categories.length} categories`}
        back="/more"
        action={
          <button onClick={() => setAdding(true)} aria-label="Add type" className="press compact flex h-9 items-center gap-1 rounded-full bg-brand-light px-3 text-[13px] font-semibold text-brand">
            <Plus size={16} /> Add
          </button>
        }
      />
      <div className="space-y-5 px-4 pt-4">
        {grouped.map(({ category, types: ts }) => (
          <section key={category.id}>
            <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wide text-ink-muted">{category.name}</h2>
            <div className="card divide-y divide-line p-0">
              {ts.map((t) => (
                <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{t.name}</p>
                    <p className="text-[12px] text-ink-muted">
                      {t.expires ? `Expires${t.defaultValidityMonths ? ` · ${t.defaultValidityMonths} months` : ''}` : 'No expiry'}
                      {' · '}{t.defaultScope === 'organization' ? 'Company' : t.defaultScope}
                    </p>
                  </div>
                  {t.statutory && <span className="shrink-0 rounded-md bg-brand-light px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand">Statutory</span>}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      <AddTypeSheet open={adding} onClose={() => setAdding(false)} onSaved={async () => { setAdding(false); await refresh() }} />
    </div>
  )
}

function AddTypeSheet({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const { categories } = useApp()
  const [name, setName] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [expires, setExpires] = useState(true)
  const [months, setMonths] = useState('12')
  const [scope, setScope] = useState<DocumentScope>('outlet')
  const [error, setError] = useState('')

  async function save() {
    if (!name.trim()) return setError('Name is required.')
    if (!categoryId) return setError('Choose a category.')
    await repository.createDocumentType({
      name: name.trim(),
      categoryId,
      expires,
      defaultValidityMonths: expires ? Number(months) || undefined : undefined,
      defaultScope: scope,
      statutory: false,
    })
    setName(''); setError('')
    await onSaved()
  }

  return (
    <Sheet open={open} onClose={onClose} title="New document type">
      <div className="space-y-4">
        <Field label="Type name" required><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Weighing Scale Calibration" /></Field>
        <Field label="Category" required>
          <select className={inputClass} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            <option value="">Choose…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Normally belongs to">
          <select className={inputClass} value={scope} onChange={(e) => setScope(e.target.value as DocumentScope)}>
            <option value="outlet">An outlet</option>
            <option value="brand">A brand</option>
            <option value="organization">The company</option>
          </select>
        </Field>
        <label className="flex items-center gap-3">
          <input type="checkbox" className="h-5 w-5 accent-[#00249c]" style={{ minHeight: 0 }} checked={expires} onChange={(e) => setExpires(e.target.checked)} />
          <span className="text-sm text-ink">This type expires</span>
        </label>
        {expires && (
          <Field label="Typical validity (months)" hint="Used to prefill the expiry date from the issue date.">
            <input type="number" inputMode="numeric" className={inputClass} value={months} onChange={(e) => setMonths(e.target.value)} />
          </Field>
        )}
        {error && <p className="text-sm text-expired">{error}</p>}
        <div className="flex gap-3 pt-1">
          <Button variant="ghost" full onClick={onClose}>Cancel</Button>
          <Button full onClick={save}>Save type</Button>
        </div>
      </div>
    </Sheet>
  )
}
