/** Notification centre. Milestones fire once each — rules.md §4. */
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BellOff, CheckCheck } from 'lucide-react'
import { repository } from '../data'
import type { Notification } from '../data/types'
import { useApp } from '../lib/store'
import { formatDateTime } from '../domain/expiry'
import { PageHeader } from '../components/AppShell'
import { EmptyState, Spinner } from '../components/ui'

export function Notifications() {
  const { refreshNotifications } = useApp()
  const [items, setItems] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    await repository.syncExpiryNotifications()
    setItems(await repository.listNotifications())
    setLoading(false)
  }, [])

  useEffect(() => { void load() }, [load])

  async function markAll() {
    await repository.markAllNotificationsRead()
    await load()
    await refreshNotifications()
  }

  const unread = items.filter((n) => !n.readAt).length

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={unread ? `${unread} unread` : 'All caught up'}
        back="/"
        action={unread > 0 ? (
          <button onClick={markAll} aria-label="Mark all read" className="press compact flex h-9 items-center gap-1 rounded-full bg-brand-light px-3 text-[13px] font-semibold text-brand">
            <CheckCheck size={15} /> Read
          </button>
        ) : undefined}
      />
      <div className="space-y-2 px-4 pt-4">
        {loading ? <Spinner /> : items.length === 0 ? (
          <EmptyState
            icon={<BellOff size={26} />}
            title="No alerts"
            body="You are notified 30, 15, 7 and 1 day before a document expires, and on the day it lapses."
          />
        ) : items.map((n) => (
          <Link
            key={n.id}
            to={`/documents/${n.documentId}`}
            onClick={() => { void repository.markNotificationRead(n.id).then(refreshNotifications) }}
            className={`card press block p-3.5 ${n.readAt ? '' : 'border-brand bg-brand-tint'}`}
          >
            <div className="flex items-start gap-3">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.milestone === 0 ? 'bg-expired' : 'bg-expiring'}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">{n.title}</p>
                <p className="mt-0.5 text-[13px] text-ink-muted">{n.body}</p>
                <p className="mt-1 text-[11px] text-ink-faint">{formatDateTime(n.createdAt)}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}
