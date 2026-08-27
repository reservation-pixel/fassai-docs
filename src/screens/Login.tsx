/**
 * Profile picker.
 *
 * NOT authentication — there is no server to authenticate against yet. It
 * selects which role the app behaves as, so permission gating can be checked.
 * architecture.md §6 replaces this with email + password once the API exists.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { repository } from '../data'
import { ROLE_LABELS, type User } from '../data/types'
import { useApp } from '../lib/store'
import { Spinner } from '../components/ui'

export function Login() {
  const { user, setUser } = useApp()
  const navigate = useNavigate()
  const [users, setUsers] = useState<User[] | null>(null)

  useEffect(() => { void repository.listUsers().then(setUsers) }, [])

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
      <div className="mb-8 flex flex-col items-center text-center">
        <img src="/brand/logo.jpg" alt="Bookends Hospitality" className="h-20 w-20 rounded-2xl object-cover" />
        <h1 className="mt-4 text-2xl font-bold text-ink">Bookends Hospitality</h1>
        <p className="mt-1 text-sm text-ink-muted">Licences, certificates and compliance records</p>
      </div>

      {users === null ? <Spinner /> : (
        <div className="space-y-2">
          {users.map((u) => (
            <button
              key={u.id}
              onClick={async () => { await setUser(u.id); navigate('/', { replace: true }) }}
              className={`card press flex w-full items-center gap-3 p-4 text-left ${u.id === user?.id ? 'border-brand' : ''}`}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                {u.name.slice(0, 1).toUpperCase()}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">{u.name}</p>
                <p className="truncate text-[13px] text-ink-muted">{ROLE_LABELS[u.role]}</p>
              </div>
              {u.id === user?.id && <span className="text-[11px] font-bold uppercase text-brand">Current</span>}
            </button>
          ))}
        </div>
      )}

      <p className="mt-8 text-center text-[12px] leading-relaxed text-ink-faint">
        This build has no password. It selects which role the app behaves as, so you can check what each
        person would see. Real sign-in arrives with the server backend.
      </p>
    </div>
  )
}
