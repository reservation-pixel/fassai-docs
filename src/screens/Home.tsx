/**
 * Home is deliberately just the header and the three brands.
 *
 * Everything else — search, expiry, recent uploads — has its own tab or a place
 * in More, so the first screen answers one question: which brand?
 */
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useApp } from '../lib/store'
import { useDocuments } from '../lib/useDocuments'
import { countCompliance } from '../domain/expiry'
import { BrandCard } from '../components/cards'
import { Spinner } from '../components/ui'

export function Home() {
  const { brands, outlets, settings, user, unreadCount, loading } = useApp()
  const { docs, loading: docsLoading } = useDocuments()

  const rows = useMemo(() => brands.map((b) => ({
    brand: b,
    outletCount: outlets.filter((o) => o.brandId === b.id).length,
    counts: countCompliance(docs.filter((d) => d.brandId === b.id), settings.warningWindowDays),
  })), [brands, outlets, docs, settings.warningWindowDays])

  if (loading) return <Spinner label="Opening your documents…" />

  return (
    <div className="safe-top">
      <header className="flex items-center gap-3 px-4 pb-5 pt-4">
        <img src="/brand/logo.jpg" alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
        <h1 className="min-w-0 flex-1 truncate text-[17px] font-bold tracking-tight text-ink">
          Bookends Hospitality
        </h1>
        <Link to="/notifications" aria-label="Notifications" className="press relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink">
          <Bell size={21} />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-expired px-1 text-[10px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>
        <Link to="/more" aria-label="Profile" className="press flex h-11 w-11 shrink-0 items-center justify-center">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-[13px] font-bold text-white">
            {(user?.name ?? '?').slice(0, 1).toUpperCase()}
          </span>
        </Link>
      </header>

      <div className="space-y-3 px-4">
        {docsLoading
          ? <Spinner />
          : rows.map(({ brand, outletCount, counts }) => (
              <BrandCard key={brand.id} brand={brand} outletCount={outletCount} counts={counts} />
            ))}
      </div>
    </div>
  )
}
