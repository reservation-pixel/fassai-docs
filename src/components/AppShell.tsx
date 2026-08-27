/** design.md §2 — bottom nav plus a floating add button. */
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { Home, Store, FileText, MoreHorizontal, Plus } from 'lucide-react'
import type { ReactNode } from 'react'

const TABS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/brands', label: 'Outlets', icon: Store, end: false },
  { to: '/documents', label: 'Documents', icon: FileText, end: false },
  { to: '/more', label: 'More', icon: MoreHorizontal, end: false },
]

/** Routes that own the whole screen — no nav chrome, no FAB. */
const FULLSCREEN = ['/documents/new', '/login', '/view']

export function AppShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const bare = FULLSCREEN.some((p) => pathname.startsWith(p))

  if (bare) return <>{children}</>

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
      <main className="flex-1 pb-32">{children}</main>

      <button
        onClick={() => navigate('/documents/new')}
        aria-label="Add document"
        className="press fixed bottom-24 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-lg shadow-brand/25 sm:right-[max(1rem,calc(50vw-16rem))]"
      >
        <Plus size={26} strokeWidth={2.5} />
      </button>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl">
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                  isActive ? 'text-brand' : 'text-ink-faint'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={22} strokeWidth={isActive ? 2.4 : 2} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

/** Standard page header for drill-down screens. */
export function PageHeader({ title, subtitle, back, action }: {
  title: string; subtitle?: string; back?: string; action?: ReactNode
}) {
  const navigate = useNavigate()
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ground/95 px-4 pb-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur">
      <div className="flex items-start gap-3">
        {back !== undefined && (
          <button
            onClick={() => (back ? navigate(back) : navigate(-1))}
            aria-label="Back"
            className="press compact -ml-1 mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold leading-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-0.5 truncate text-sm text-ink-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
    </header>
  )
}
