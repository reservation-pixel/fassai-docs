/** Loads documents through the repository and applies role visibility. */
import { useCallback, useEffect, useState } from 'react'
import { repository } from '../data'
import type { DocumentFilter } from '../data/repository'
import type { Doc } from '../data/types'
import { visibleDocuments } from '../domain/permissions'
import { useApp } from './store'

export function useDocuments(filter: DocumentFilter = {}) {
  const { user } = useApp()
  const [docs, setDocs] = useState<Doc[]>([])
  const [loading, setLoading] = useState(true)
  const key = JSON.stringify(filter)

  const load = useCallback(async () => {
    const all = await repository.listDocuments(JSON.parse(key) as DocumentFilter)
    setDocs(user ? visibleDocuments(user, all) : [])
    setLoading(false)
  // key is the serialised filter; re-running on the object identity would loop.
  }, [key, user])

  useEffect(() => { void load() }, [load])

  return { docs, loading, reload: load }
}
