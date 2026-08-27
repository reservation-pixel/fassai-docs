/**
 * Upload validation — rules.md §8.
 *
 * The extension is a claim, not evidence: a .docx renamed to .pdf must be
 * rejected. Type is decided by magic bytes. The server must repeat this check
 * once the API exists; the browser is not a trust boundary.
 */
export const ALLOWED_MIME = ['application/pdf', 'image/jpeg', 'image/png'] as const
export type AllowedMime = (typeof ALLOWED_MIME)[number]

export const DEFAULT_MAX_UPLOAD_MB = 15
export const ACCEPT_ATTR = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png'

const SIGNATURES: { mime: AllowedMime; bytes: number[]; label: string }[] = [
  { mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46], label: 'PDF' },          // %PDF
  { mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff], label: 'JPEG' },
  { mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], label: 'PNG' },
]

export function detectMime(header: Uint8Array): AllowedMime | null {
  for (const sig of SIGNATURES) {
    if (sig.bytes.every((b, i) => header[i] === b)) return sig.mime
  }
  return null
}

export interface ValidationResult {
  ok: boolean
  mime?: AllowedMime
  error?: string
}

export async function validateUpload(file: Blob, filename: string, maxMb = DEFAULT_MAX_UPLOAD_MB): Promise<ValidationResult> {
  if (file.size === 0) return { ok: false, error: 'That file is empty.' }
  const maxBytes = maxMb * 1024 * 1024
  if (file.size > maxBytes) {
    return { ok: false, error: `${formatBytes(file.size)} is over the ${maxMb} MB limit.` }
  }
  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer())
  const mime = detectMime(header)
  if (!mime) {
    return { ok: false, error: `“${filename}” is not a PDF, JPG or PNG. Only those three formats can be uploaded.` }
  }
  return { ok: true, mime }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/** Content hash so a re-upload of an identical file is recognisable. */
export async function checksum(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer()
  if (globalThis.crypto?.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', buf)
    return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32)
  }
  // Non-secure context (plain-http LAN testing) — a cheap non-cryptographic fallback.
  let h = 0
  const view = new Uint8Array(buf)
  for (let i = 0; i < view.length; i += 997) h = (h * 31 + view[i]) >>> 0
  return `fnv${h.toString(16)}-${blob.size.toString(16)}`
}

export function isImage(mime: string): boolean {
  return mime.startsWith('image/')
}

export function isPdf(mime: string): boolean {
  return mime === 'application/pdf'
}
