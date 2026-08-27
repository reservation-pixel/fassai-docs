/** Settings, people, catalogue, activity — and the honest note about local storage. */
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ChevronRight, ScrollText, Users, SlidersHorizontal, Info, LogOut, Store, Tag, ShieldAlert,
  CalendarClock, Eye,
} from 'lucide-react'
import { repository } from '../data'
import { ROLE_LABELS } from '../data/types'
import { useApp } from '../lib/store'
import { can } from '../domain/permissions'
import { PageHeader } from '../components/AppShell'
import { Button, Confirm, Field, Sheet, inputClass } from '../components/ui'

export function More() {
  const { user, org, brands, outlets, settings, refresh } = useApp()
  const navigate = useNavigate()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [window_, setWindow] = useState(String(settings.warningWindowDays))
  const [maxMb, setMaxMb] = useState(String(settings.maxUploadMb))

  async function saveSettings() {
    await repository.updateSettings({
      warningWindowDays: Math.max(1, Math.min(365, Number(window_) || 30)),
      maxUploadMb: Math.max(1, Math.min(100, Number(maxMb) || 15)),
    })
    await refresh()
    setSettingsOpen(false)
  }

  const rows = [
    // Home is brands-only, so this is the way in to the expiry dashboard.
    { to: '/expiry', icon: CalendarClock, label: 'Expiry dashboard', value: '', show: true },
    { to: '/view', icon: Eye, label: 'View-only page', value: '', show: true },
    { to: '/brands', icon: Store, label: 'Brands & outlets', value: `${brands.length} · ${outlets.length}`, show: true },
    { to: '/types', icon: Tag, label: 'Document types', value: '', show: can(user, 'type.manage') },
    { to: '/activity', icon: ScrollText, label: 'Activity log', value: '', show: can(user, 'audit.view') },
    { to: '/people', icon: Users, label: 'People & roles', value: '', show: can(user, 'user.manage') },
  ].filter((r) => r.show)

  return (
    <div>
      <PageHeader title="More" />

      <div className="px-4 pt-4">
        <div className="card flex items-center gap-3 p-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand text-base font-bold text-white">
            {(user?.name ?? '?').slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-ink">{user?.name}</p>
            <p className="truncate text-[13px] text-ink-muted">{user ? ROLE_LABELS[user.role] : ''} · {org?.name}</p>
          </div>
        </div>

        <div className="card mt-4 divide-y divide-line p-0">
          {rows.map(({ to, icon: Icon, label, value }) => (
            <Link key={to} to={to} className="press flex items-center gap-3 px-4 py-3.5">
              <Icon size={19} className="text-ink-muted" />
              <span className="flex-1 text-sm font-medium text-ink">{label}</span>
              {value && <span className="text-[13px] text-ink-faint">{value}</span>}
              <ChevronRight size={17} className="text-ink-faint" />
            </Link>
          ))}
          {can(user, 'settings.manage') && (
            <button onClick={() => setSettingsOpen(true)} className="press flex w-full items-center gap-3 px-4 py-3.5 text-left">
              <SlidersHorizontal size={19} className="text-ink-muted" />
              <span className="flex-1 text-sm font-medium text-ink">Settings</span>
              <span className="text-[13px] text-ink-faint">{settings.warningWindowDays}-day warning</span>
              <ChevronRight size={17} className="text-ink-faint" />
            </button>
          )}
          <Link to="/login" className="press flex items-center gap-3 px-4 py-3.5">
            <LogOut size={19} className="text-ink-muted" />
            <span className="flex-1 text-sm font-medium text-ink">Switch user</span>
            <ChevronRight size={17} className="text-ink-faint" />
          </Link>
        </div>

        {/* The user deserves to know exactly where their documents live. */}
        <div className="card mt-4 flex items-start gap-3 border-expiring/30 bg-expiring-bg/40 p-4">
          <ShieldAlert size={19} className="mt-0.5 shrink-0 text-expiring" />
          <div className="text-[13px] leading-relaxed text-ink">
            <p className="font-semibold">Documents are stored on this device only</p>
            <p className="mt-1 text-ink-muted">
              This build keeps every file in this browser. It does not sync between phones, and clearing
              site data erases it. Keep the originals until the server backend is connected.
            </p>
          </div>
        </div>

        <div className="card mt-4 flex items-start gap-3 p-4">
          <Info size={19} className="mt-0.5 shrink-0 text-ink-muted" />
          <div className="text-[13px] leading-relaxed text-ink-muted">
            <p className="font-semibold text-ink">Bookends Hospitality — Documents</p>
            <p className="mt-1">
              A record of your operational documents. It does not replace the issuing authority — you remain
              responsible for keeping licences genuine and current.
            </p>
          </div>
        </div>

        <div className="mt-4 pb-4">
          <Button variant="ghost" full onClick={() => setResetting(true)}>Reset local data</Button>
        </div>
      </div>

      <Sheet open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Settings">
        <div className="space-y-4">
          <Field label="Expiry warning window" hint="Days before expiry that a document turns orange.">
            <input type="number" inputMode="numeric" min={1} max={365} className={inputClass} value={window_} onChange={(e) => setWindow(e.target.value)} />
          </Field>
          <Field label="Maximum upload size (MB)">
            <input type="number" inputMode="numeric" min={1} max={100} className={inputClass} value={maxMb} onChange={(e) => setMaxMb(e.target.value)} />
          </Field>
          <div className="flex gap-3 pt-1">
            <Button variant="ghost" full onClick={() => setSettingsOpen(false)}>Cancel</Button>
            <Button full onClick={saveSettings}>Save</Button>
          </div>
        </div>
      </Sheet>

      <Confirm
        open={resetting}
        title="Reset local data?"
        body="Every document, outlet and log stored in this browser is erased and the app returns to its seeded state. This cannot be undone."
        confirmLabel="Erase everything"
        destructive
        onCancel={() => setResetting(false)}
        onConfirm={async () => {
          setResetting(false)
          await repository.resetAll()
          await refresh()
          navigate('/', { replace: true })
        }}
      />
    </div>
  )
}
