/** Full audit trail — rules.md §7. */
import { useEffect, useState } from 'react'
import { repository } from '../data'
import type { AuditLog } from '../data/types'
import { PageHeader } from '../components/AppShell'
import { EmptyState, Spinner } from '../components/ui'
import { ACTION_LABEL } from './auditLabels'

export function Activity() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    void repository.listAudit({ limit: 300 }).then((l) => { setLogs(l); setLoading(false) })
  }, [])

  const byDay = logs.reduce<Record<string, AuditLog[]>>((acc, l) => {
    const day = new Date(l.at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    ;(acc[day] ??= []).push(l)
    return acc
  }, {})

  return (
    <div>
      <PageHeader title="Activity log" subtitle={`${logs.length} entries`} back="/more" />
      <div className="space-y-5 px-4 pt-4">
        {loading ? <Spinner /> : logs.length === 0 ? (
          <EmptyState title="Nothing logged yet" body="Uploads, edits, downloads and permission changes are recorded here." />
        ) : Object.entries(byDay).map(([day, entries]) => (
          <section key={day}>
            <h2 className="mb-2 px-1 text-[13px] font-semibold uppercase tracking-wide text-ink-muted">{day}</h2>
            <div className="card divide-y divide-line p-0">
              {entries.map((l) => (
                <div key={l.id} className="px-4 py-3">
                  <p className="text-sm leading-snug text-ink">
                    <span className="font-semibold">{l.actorName}</span> {ACTION_LABEL[l.action]}{' '}
                    <span className="font-medium">{l.targetName}</span>
                  </p>
                  <p className="mt-0.5 text-[12px] text-ink-faint">
                    {new Date(l.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    {l.meta?.version ? ` · v${String(l.meta.version)}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
