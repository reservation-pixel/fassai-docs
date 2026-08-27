/** Loads documents through the repository and applies role visibility. */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { repository } from '../data'
import type { DocumentFilter } from '../data/repository'
import type { Doc } from '../data/types'
import { visibleDocuments } from '../domain/permissions'
import { useApp } from './store'

/** The repository filters uploaded documents in SQL-ish fashion; folder
 *  documents live in memory, so the same predicates are applied here. */
function matchesFilter(d: Doc, f: DocumentFilter): boolean {
  if (f.outletId && d.outletId !== f.outletId) return false
  if (f.brandId && d.brandId !== f.brandId) return false
  if (f.categoryId && d.categoryId !== f.categoryId) return false
  if (f.typeId && d.typeId !== f.typeId) return false
  if (f.scope && d.scope !== f.scope) return false
  if (f.search?.trim()) {
    const q = f.search.trim().toLowerCase()
    const hay = [d.name, d.documentNumber, d.issuingAuthority, d.notes]
      .filter(Boolean).join(' ').toLowerCase()
    if (!hay.includes(q)) return false
  }
  return true
}

export function useDocuments(filter: DocumentFilter = {}) {
  const { user, folderDocs } = useApp()
  const [stored, setStored] = useState<Doc[]>([])
  const [loading, setLoading] = useState(true)
  const key = JSON.stringify(filter)

  const load = useCallback(async () => {
    setStored(await repository.listDocuments(JSON.parse(key) as DocumentFilter))
    setLoading(false)
  // key is the serialised filter; re-running on the object identity would loop.
  }, [key])

  useEffect(() => { void load() }, [load])

  const docs = useMemo(() => {
    if (!user) return []
    const f = JSON.parse(key) as DocumentFilter
    const fromFolder = folderDocs.filter((d) => matchesFilter(d, f))
    const merged = [...stored, ...fromFolder]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    return visibleDocuments(user, merged)
  }, [stored, folderDocs, key, user])

  return { docs, loading, reload: load }
}
