/**
 * App-wide state. Loads the reference data (org, brands, outlets, catalogue,
 * settings, current user) once and hands screens a `refresh()` after mutations.
 * Documents stay out of here — screens query the repository directly so a
 * large library never sits in one context.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { initRepository, repository } from '../data'
import { useFolderDocs } from './useFolderDocs'
import type { Brand, Doc, DocumentCategory, DocumentType, Organization, Outlet, Settings, User } from '../data/types'

interface AppState {
  loading: boolean
  org: Organization | null
  settings: Settings
  brands: Brand[]
  outlets: Outlet[]
  categories: DocumentCategory[]
  types: DocumentType[]
  user: User | null
  unreadCount: number
  /** Documents mirrored from the Documents/ folder — read-only. */
  folderDocs: Doc[]
  /** Folder files that match no brand or outlet, so they can be reported. */
  folderUnmatched: { path: string; reason: string }[]
  refresh: () => Promise<void>
  refreshNotifications: () => Promise<void>
  setUser: (id: string) => Promise<void>
}

const FALLBACK_SETTINGS: Settings = { orgId: 'org_bookends', warningWindowDays: 30, maxUploadMb: 15 }

const Ctx = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [org, setOrg] = useState<Organization | null>(null)
  const [settings, setSettings] = useState<Settings>(FALLBACK_SETTINGS)
  const [brands, setBrands] = useState<Brand[]>([])
  const [outlets, setOutlets] = useState<Outlet[]>([])
  const [categories, setCategories] = useState<DocumentCategory[]>([])
  const [types, setTypes] = useState<DocumentType[]>([])
  const [user, setUserState] = useState<User | null>(null)
  const [unreadCount, setUnreadCount] = useState(0)

  const refreshNotifications = useCallback(async () => {
    await repository.syncExpiryNotifications()
    setUnreadCount((await repository.listNotifications(true)).length)
  }, [])

  const refresh = useCallback(async () => {
    const [o, s, b, ou, c, t, u] = await Promise.all([
      repository.getOrganization(),
      repository.getSettings(),
      repository.listBrands(),
      repository.listOutlets(),
      repository.listCategories(),
      repository.listDocumentTypes(),
      repository.getCurrentUser(),
    ])
    setOrg(o); setSettings(s); setBrands(b); setOutlets(ou)
    setCategories(c); setTypes(t); setUserState(u)
  }, [])

  const setUser = useCallback(async (id: string) => {
    setUserState(await repository.setCurrentUser(id))
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      await initRepository()
      if (cancelled) return
      await refresh()
      await refreshNotifications()
      if (!cancelled) setLoading(false)
    })()
    return () => { cancelled = true }
  }, [refresh, refreshNotifications])

  const { docs: folderDocs, unmatched: folderUnmatched } = useFolderDocs(brands, outlets, types)

  const value = useMemo<AppState>(() => ({
    loading, org, settings, brands, outlets, categories, types, user,
    unreadCount, folderDocs, folderUnmatched, refresh, refreshNotifications, setUser,
  }), [loading, org, settings, brands, outlets, categories, types, user, unreadCount,
       folderDocs, folderUnmatched, refresh, refreshNotifications, setUser])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp(): AppState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

/** Lookup helpers — every screen needs to turn an id into a display name. */
export function useLookups() {
  const { brands, outlets, types, categories } = useApp()
  return useMemo(() => ({
    brand: (id?: string) => brands.find((b) => b.id === id),
    outlet: (id?: string) => outlets.find((o) => o.id === id),
    type: (id?: string) => types.find((t) => t.id === id),
    category: (id?: string) => categories.find((c) => c.id === id),
    outletsOf: (brandId: string) => outlets.filter((o) => o.brandId === brandId),
    /** "Capiche — Koregaon Park", the way an outlet is spoken about. */
    outletLabel: (id?: string) => {
      const o = outlets.find((x) => x.id === id)
      if (!o) return '—'
      const b = brands.find((x) => x.id === o.brandId)
      return b ? `${b.name} — ${o.name}` : o.name
    },
  }), [brands, outlets, types, categories])
}
