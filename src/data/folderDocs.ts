/**
 * Documents dropped into the project's `Documents/` folder.
 *
 *   Documents/<Brand>/<Outlet>/<file>   → that outlet
 *   Documents/<Brand>/<file>            → that outlet, if the filename names one
 *                                          ("CAPICHE VESU.pdf" → Capiche · Vesu);
 *                                          otherwise the brand
 *   Documents/Company/<file>            → the organisation
 *
 * These mirror the folder: drop a file in and it appears, delete it and it goes.
 * They are read-only in the app — the folder is the source of truth, so an edit
 * here would be overwritten the moment the folder is re-read.
 */
import type { Brand, Doc, DocumentType, Outlet } from './types'
import { ORG_ID } from './seed'

export interface FolderDocEntry {
  id: string
  segments: string[]
  filename: string
  name: string
  mimeType: string
  size: number
  modified: number
  expiryDate?: string
  url: string
}

export interface FolderManifest {
  generatedAt: string
  entries: FolderDocEntry[]
  skipped: { path: string; reason: string }[]
}

export interface FolderMapping {
  docs: Doc[]
  /** Files whose folder names match no brand or outlet — surfaced, not dropped. */
  unmatched: { path: string; reason: string }[]
}

const MANIFEST_URL = '/documents-manifest.json'
const COMPANY_FOLDER = 'company'

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ')

/** Escapes a name for use inside a RegExp. */
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Finds an outlet named in a filename, e.g. "CAPICHE VESU.pdf" → Vesu, or
 * "AIKO AMBLI.pdf" → Ahmedabad via that outlet's "Ambli" alias.
 *
 * Whole words only, so a short name like "Uni" does not match inside
 * "University". The longest matching term wins, so a specific locality beats a
 * broader one. Candidates are always scoped to one brand, so Capiche's own
 * Ambli outlet can never claim an Aiko file.
 */
function outletFromFilename(stem: string, brandOutlets: Outlet[]): Outlet | undefined {
  const haystack = norm(stem)
  const candidates = brandOutlets.flatMap((o) =>
    [o.name, ...(o.aliases ?? [])].map((term) => ({ outlet: o, term: norm(term) })))
  return candidates
    .sort((a, b) => b.term.length - a.term.length)
    .find(({ term }) => new RegExp(`\\b${escapeRe(term)}\\b`).test(haystack))
    ?.outlet
}

export async function fetchFolderManifest(): Promise<FolderManifest> {
  try {
    const res = await fetch(MANIFEST_URL, { cache: 'no-store' })
    if (!res.ok) return { generatedAt: '', entries: [], skipped: [] }
    return (await res.json()) as FolderManifest
  } catch {
    // No plugin (e.g. a static host without the folder) — simply no folder docs.
    return { generatedAt: '', entries: [], skipped: [] }
  }
}

/**
 * Best-effort type match on the document's name, so "Fire NOC.pdf" files itself.
 *
 * Keywords are checked before the looser name contains-checks, so a filename
 * saying "Application" is typed as one rather than falling through to the
 * FSSAI-certificate default.
 */
function inferType(name: string, types: DocumentType[]): DocumentType | undefined {
  const n = norm(name)
  const keyworded = types.find((t) =>
    (t.matchKeywords ?? []).some((k) => new RegExp(`\\b${escapeRe(norm(k))}\\b`).test(n)))
  return types.find((t) => norm(t.name) === n)
    ?? keyworded
    ?? types.find((t) => n.includes(norm(t.name)))
    ?? types.find((t) => norm(t.name).includes(n) && n.length > 3)
}

export function mapFolderDocs(
  manifest: FolderManifest,
  brands: Brand[],
  outlets: Outlet[],
  types: DocumentType[],
): FolderMapping {
  const docs: Doc[] = []
  const unmatched: { path: string; reason: string }[] = [...manifest.skipped]

  for (const entry of manifest.entries) {
    const [folder, outletFolder] = entry.segments
    const path = [...entry.segments, entry.filename].join('/')
    const isCompany = norm(folder) === COMPANY_FOLDER

    let brand: Brand | undefined
    let outlet: Outlet | undefined

    if (!isCompany) {
      // A const, so the narrowing survives into the closures below.
      const matchedBrand = brands.find((b) => norm(b.name) === norm(folder))
      if (!matchedBrand) {
        unmatched.push({ path, reason: `no brand called “${folder}”` })
        continue
      }
      brand = matchedBrand
      const brandOutlets = outlets.filter((o) => o.brandId === matchedBrand.id)
      if (outletFolder) {
        outlet = brandOutlets.find((o) => norm(o.name) === norm(outletFolder))
        if (!outlet) {
          unmatched.push({ path, reason: `${matchedBrand.name} has no outlet called “${outletFolder}”` })
          continue
        }
      } else {
        // Sitting straight in the brand folder — the filename may still name an
        // outlet, which is how these are usually saved.
        outlet = outletFromFilename(entry.name, brandOutlets)
        // A brand with exactly one outlet has no ambiguity to resolve: a file in
        // its folder is about that outlet however it happens to be named.
        if (!outlet && brandOutlets.length === 1) outlet = brandOutlets[0]
      }
    } else if (outletFolder) {
      unmatched.push({ path, reason: 'Company documents should sit directly in Documents/Company/' })
      continue
    }

    const type = inferType(entry.name, types)
    const at = new Date(entry.modified).toISOString()

    docs.push({
      id: entry.id,
      orgId: ORG_ID,
      source: 'folder',
      fileUrl: entry.url,
      scope: isCompany ? 'organization' : outlet ? 'outlet' : 'brand',
      brandId: brand?.id,
      outletId: outlet?.id,
      // Everything filed here is an FSSAI certificate unless the filename names
      // another type, so that is the fallback rather than "Miscellaneous".
      typeId: type?.id ?? 'dt_fssai',
      categoryId: type?.categoryId ?? 'cat_licence',
      name: entry.name,
      expiryDate: entry.expiryDate,
      notes: undefined,
      currentVersionId: entry.id,
      version: 1,
      archived: false,
      createdBy: 'folder',
      createdAt: at,
      updatedAt: at,
      // Carried through so the detail view can show the real file and size.
      documentNumber: undefined,
      issueDate: undefined,
      issuingAuthority: undefined,
    })
  }

  return { docs, unmatched }
}

/** Filename and byte size, for the detail rows. */
export function folderFileInfo(manifest: FolderManifest, docId: string) {
  return manifest.entries.find((e) => e.id === docId)
}
