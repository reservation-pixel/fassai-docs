/**
 * Live view of the Documents/ folder, shared app-wide.
 *
 * The dev server pings when the folder changes, so a file dropped in appears
 * without a manual reload.
 */
import { useCallback, useEffect, useState } from 'react'
import { fetchFolderManifest, mapFolderDocs, type FolderManifest } from '../data/folderDocs'
import type { Brand, Doc, DocumentType, Outlet } from '../data/types'

const EMPTY: FolderManifest = { generatedAt: '', entries: [], skipped: [] }

export function useFolderDocs(brands: Brand[], outlets: Outlet[], types: DocumentType[]) {
  const [manifest, setManifest] = useState<FolderManifest>(EMPTY)
  const [loading, setLoading] = useState(true)

  const reload = useCallback(async () => {
    setManifest(await fetchFolderManifest())
    setLoading(false)
  }, [])

  useEffect(() => { void reload() }, [reload])

  useEffect(() => {
    if (!import.meta.hot) return
    const onChange = () => { void reload() }
    import.meta.hot.on('documents-folder-changed', onChange)
    return () => { import.meta.hot?.off('documents-folder-changed', onChange) }
  }, [reload])

  const { docs, unmatched }: { docs: Doc[]; unmatched: { path: string; reason: string }[] } =
    brands.length ? mapFolderDocs(manifest, brands, outlets, types) : { docs: [], unmatched: [] }

  return { docs, unmatched, manifest, loading, reload }
}
