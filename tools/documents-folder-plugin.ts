/**
 * Serves the project's `Documents/` folder to the app.
 *
 * Drop files in and they appear — no upload step. Layout mirrors the hierarchy:
 *
 *   Documents/<Brand>/<Outlet>/<file>.pdf   → filed against that outlet
 *   Documents/<Brand>/<file>.pdf            → filed against the brand
 *   Documents/Company/<file>.pdf            → filed against the organisation
 *
 * An expiry date is picked up from a YYYY-MM-DD anywhere in the filename, e.g.
 * "FSSAI Licence 2027-03-31.pdf". Without one the document reads as "no expiry".
 *
 * In dev the folder is watched and the manifest regenerates on change; on build
 * the files are emitted into dist/ alongside it.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, extname, sep } from 'node:path'
import type { Plugin } from 'vite'

export const DOCS_DIR = 'Documents'
export const MANIFEST_URL = '/documents-manifest.json'
export const FILES_BASE = '/documents-files'

const ALLOWED = new Set(['.pdf', '.jpg', '.jpeg', '.png'])
const MIME: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
}

export interface FolderDocEntry {
  /** Stable id derived from the path, so reloads don't churn ids. */
  id: string
  /** Path segments below Documents/, e.g. ["Capiche", "Vesu"]. */
  segments: string[]
  filename: string
  /** Display name: filename minus extension and minus the date, if present. */
  name: string
  mimeType: string
  size: number
  /** Milliseconds since epoch — the app renders it as the upload time. */
  modified: number
  expiryDate?: string
  url: string
}

export interface FolderManifest {
  generatedAt: string
  entries: FolderDocEntry[]
  /** Files present but skipped, so nothing disappears silently. */
  skipped: { path: string; reason: string }[]
}

const DATE_RE = /(\d{4}-\d{2}-\d{2})/

function encodePath(segments: string[]): string {
  return segments.map(encodeURIComponent).join('/')
}

export function scanDocuments(root: string): FolderManifest {
  const base = join(root, DOCS_DIR)
  const entries: FolderDocEntry[] = []
  const skipped: { path: string; reason: string }[] = []

  const walk = (dir: string) => {
    let items: string[]
    try {
      items = readdirSync(dir)
    } catch {
      return // folder absent — perfectly fine, it just means nothing to show
    }
    for (const item of items) {
      if (item.startsWith('.')) continue
      const full = join(dir, item)
      const stat = statSync(full)
      const rel = relative(base, full)
      if (stat.isDirectory()) {
        walk(full)
        continue
      }
      const ext = extname(item).toLowerCase()
      if (!ALLOWED.has(ext)) {
        skipped.push({ path: rel, reason: `${ext || 'no extension'} is not a PDF, JPG or PNG` })
        continue
      }
      const segments = rel.split(sep).slice(0, -1)
      if (segments.length === 0) {
        skipped.push({ path: rel, reason: 'sits loose in Documents/ — put it under a brand folder' })
        continue
      }
      if (segments.length > 2) {
        skipped.push({ path: rel, reason: 'nested too deep — use Documents/<Brand>/<Outlet>/' })
        continue
      }
      const stem = item.slice(0, item.length - ext.length)
      const date = DATE_RE.exec(stem)
      entries.push({
        // base64url of the relative path: stable across reloads and safe to put
        // in a route segment, which a raw path with slashes and spaces is not.
        id: `folder:${Buffer.from(rel.split(sep).join('/')).toString('base64url')}`,
        segments,
        filename: item,
        name: stem.replace(DATE_RE, '').replace(/[-_\s]+$/, '').trim() || stem,
        mimeType: MIME[ext],
        size: stat.size,
        modified: stat.mtimeMs,
        expiryDate: date?.[1],
        url: `${FILES_BASE}/${encodePath(rel.split(sep))}`,
      })
    }
  }

  walk(base)
  entries.sort((a, b) => a.segments.join('/').localeCompare(b.segments.join('/')) || a.name.localeCompare(b.name))
  return { generatedAt: new Date().toISOString(), entries, skipped }
}

export function documentsFolder(): Plugin {
  let root = process.cwd()

  return {
    name: 'bookends-documents-folder',

    configResolved(config) {
      root = config.root
    },

    configureServer(server) {
      const base = join(root, DOCS_DIR)
      server.watcher.add(base)

      const invalidate = (file: string) => {
        if (!file.startsWith(base)) return
        // Nudge the client so a newly dropped file shows without a manual reload.
        server.ws.send({ type: 'custom', event: 'documents-folder-changed' })
      }
      server.watcher.on('add', invalidate)
      server.watcher.on('unlink', invalidate)
      server.watcher.on('change', invalidate)

      server.middlewares.use((req, res, next) => {
        const rawUrl = (req as { url?: string }).url
        if (!rawUrl) return next()
        const [path] = rawUrl.split('?')

        if (path === MANIFEST_URL) {
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(scanDocuments(root)))
          return
        }

        if (path.startsWith(FILES_BASE + '/')) {
          const rel = decodeURIComponent(path.slice(FILES_BASE.length + 1))
          // Refuse anything trying to climb out of the folder.
          if (rel.includes('..')) { res.statusCode = 400; res.end('Bad path'); return }
          const file = join(root, DOCS_DIR, rel)
          const ext = extname(file).toLowerCase()
          if (!ALLOWED.has(ext)) { res.statusCode = 404; res.end('Not found'); return }
          try {
            const body = readFileSync(file)
            res.setHeader('Content-Type', MIME[ext])
            res.setHeader('Cache-Control', 'no-store')
            res.end(body)
          } catch {
            res.statusCode = 404
            res.end('Not found')
          }
          return
        }

        next()
      })
    },

    /** Bake the manifest and the files into the build output. */
    generateBundle() {
      const manifest = scanDocuments(root)
      this.emitFile({
        type: 'asset',
        fileName: MANIFEST_URL.slice(1),
        source: JSON.stringify(manifest),
      })
      for (const entry of manifest.entries) {
        const file = join(root, DOCS_DIR, ...entry.segments, entry.filename)
        try {
          this.emitFile({
            type: 'asset',
            fileName: `${FILES_BASE.slice(1)}/${[...entry.segments, entry.filename].join('/')}`,
            source: readFileSync(file),
          })
        } catch {
          this.warn(`Could not read ${file}`)
        }
      }
    },
  }
}
