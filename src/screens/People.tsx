/** People & roles. Access is enforced in the UI only until the API lands. */
import { useEffect, useState } from 'react'
import { Plus, UserCheck } from 'lucide-react'
import { repository } from '../data'
import { ROLE_LABELS, type Role, type User } from '../data/types'
import { useApp, useLookups } from '../lib/store'
import { isOrgWide } from '../domain/permissions'
import { PageHeader } from '../components/AppShell'
import { Button, Field, FieldGroup, Sheet, Spinner, inputClass } from '../components/ui'

export function People() {
  const { user: current, outlets, setUser } = useApp()
  const { outletLabel } = useLookups()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<User | 'new' | null>(null)

  async function load() {
    setUsers(await repository.listUsers())
    setLoading(false)
  }
  useEffect(() => { void load() }, [])

  return (
    <div>
      <PageHeader
        title="People & roles"
        subtitle={`${users.length} user${users.length === 1 ? '' : 's'}`}
        back="/more"
        action={
          <button onClick={() => setEditing('new')} aria-label="Add person" className="press compact flex h-9 items-center gap-1 rounded-full bg-brand-light px-3 text-[13px] font-semibold text-brand">
            <Plus size={16} /> Add
          </button>
        }
      />
      <div className="space-y-2 px-4 pt-4">
        {loading ? <Spinner /> : users.map((u) => (
          <div key={u.id} className="card p-3.5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-light text-[13px] font-bold text-brand">
                {u.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">
                  {u.name}
                  {u.id === current?.id && <span className="ml-2 text-[11px] font-semibold uppercase text-brand">You</span>}
                </p>
                <p className="truncate text-[13px] text-ink-muted">{ROLE_LABELS[u.role]} · {u.email}</p>
              </div>
              <button onClick={() => setEditing(u)} className="compact text-[13px] font-semibold text-brand">Edit</button>
            </div>
            {!isOrgWide(u.role) && (
              <p className="mt-2 border-t border-line pt-2 text-[12px] text-ink-muted">
                {u.outletAccess.length === 0
                  ? 'No outlet access assigned'
                  : u.outletAccess.map((id) => outletLabel(id)).join(' · ')}
              </p>
            )}
            {u.id !== current?.id && (
              <button
                onClick={async () => { await setUser(u.id); await load() }}
                className="press compact mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-ground py-2 text-[12px] font-semibold text-ink-muted"
              >
                <UserCheck size={14} /> View the app as {u.name}
              </button>
            )}
          </div>
        ))}
      </div>

      <UserSheet
        target={editing}
        outlets={outlets}
        outletLabel={outletLabel}
        onClose={() => setEditing(null)}
        onSaved={async () => { setEditing(null); await load() }}
      />
    </div>
  )
}

function UserSheet({ target, outlets, outletLabel, onClose, onSaved }: {
  target: User | 'new' | null
  outlets: { id: string }[]
  outletLabel: (id?: string) => string
  onClose: () => void
  onSaved: () => void | Promise<void>
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>('outlet_manager')
  const [access, setAccess] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!target) return
    const u = target === 'new' ? null : target
    setName(u?.name ?? '')
    setEmail(u?.email ?? '')
    setRole(u?.role ?? 'outlet_manager')
    setAccess(u?.outletAccess ?? [])
    setError('')
  }, [target])

  async function save() {
    if (!name.trim()) return setError('Name is required.')
    if (!email.trim()) return setError('Email is required.')
    setSaving(true)
    try {
      const payload = { name: name.trim(), email: email.trim(), role, outletAccess: isOrgWide(role) ? [] : access }
      if (target && target !== 'new') await repository.updateUser(target.id, payload)
      else await repository.createUser(payload)
      await onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open={target !== null} onClose={onClose} title={target === 'new' ? 'Add person' : 'Edit person'}>
      <div className="space-y-4">
        <Field label="Name" required><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Email" required><input type="email" inputMode="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Role" required>
          <select className={inputClass} value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {(Object.keys(ROLE_LABELS) as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
        </Field>
        {!isOrgWide(role) && (
          <FieldGroup label="Outlet access" hint="This person sees documents only for the outlets you tick.">
            <div className="space-y-1 rounded-xl border border-line bg-surface p-2">
              {outlets.length === 0 && <p className="px-2 py-2 text-sm text-ink-muted">No outlets yet.</p>}
              {outlets.map((o) => (
                <label key={o.id} className="flex items-center gap-3 rounded-lg px-2 py-2">
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-[#00249c]"
                    style={{ minHeight: 0 }}
                    checked={access.includes(o.id)}
                    onChange={(e) => setAccess((a) => e.target.checked ? [...a, o.id] : a.filter((x) => x !== o.id))}
                  />
                  <span className="text-sm text-ink">{outletLabel(o.id)}</span>
                </label>
              ))}
            </div>
          </FieldGroup>
        )}
        {error && <p className="text-sm text-expired">{error}</p>}
        <div className="flex gap-3 pt-1">
          <Button variant="ghost" full onClick={onClose}>Cancel</Button>
          <Button full onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
        </div>
      </div>
    </Sheet>
  )
}
