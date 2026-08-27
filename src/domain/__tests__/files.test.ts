import { describe, expect, it } from 'vitest'
import { detectMime, formatBytes, validateUpload } from '../files'

const bytes = (...b: number[]): Uint8Array<ArrayBuffer> => new Uint8Array([...b, 0, 0, 0, 0, 0, 0, 0, 0])
const blobOf = (u8: Uint8Array<ArrayBuffer>, size = u8.length): Blob =>
  new Blob([size > u8.length ? new Uint8Array([...u8, ...new Uint8Array(size - u8.length)]) : u8])

describe('detectMime — rules.md §8', () => {
  it('recognises the three allowed formats by signature', () => {
    expect(detectMime(bytes(0x25, 0x50, 0x44, 0x46))).toBe('application/pdf')
    expect(detectMime(bytes(0xff, 0xd8, 0xff))).toBe('image/jpeg')
    expect(detectMime(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe('image/png')
  })

  it('rejects anything else', () => {
    expect(detectMime(bytes(0x50, 0x4b, 0x03, 0x04))).toBeNull() // ZIP / docx
    expect(detectMime(bytes(0x00, 0x00, 0x00))).toBeNull()
  })
})

describe('validateUpload', () => {
  it('accepts a real PDF', async () => {
    const result = await validateUpload(blobOf(bytes(0x25, 0x50, 0x44, 0x46)), 'licence.pdf')
    expect(result.ok).toBe(true)
    expect(result.mime).toBe('application/pdf')
  })

  it('rejects a .docx renamed to .pdf — the extension is a claim, not evidence', async () => {
    const result = await validateUpload(blobOf(bytes(0x50, 0x4b, 0x03, 0x04)), 'licence.pdf')
    expect(result.ok).toBe(false)
    expect(result.error).toContain('not a PDF')
  })

  it('rejects an empty file', async () => {
    const result = await validateUpload(new Blob([]), 'empty.pdf')
    expect(result.ok).toBe(false)
  })

  it('enforces the size cap', async () => {
    const big = blobOf(bytes(0x25, 0x50, 0x44, 0x46), 3 * 1024 * 1024)
    expect((await validateUpload(big, 'big.pdf', 2)).ok).toBe(false)
    expect((await validateUpload(big, 'big.pdf', 15)).ok).toBe(true)
  })
})

describe('formatBytes', () => {
  it('scales the unit', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(2048)).toBe('2 KB')
    expect(formatBytes(3 * 1024 * 1024)).toBe('3.0 MB')
  })
})
