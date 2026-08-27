/**
 * PDF viewer modal, rendered with pdf.js onto a canvas.
 *
 * `<object data=...>` was the previous approach and it is unreliable — iOS
 * Safari refuses to render PDFs inline, and several browsers show a download
 * prompt instead. Rasterising each page ourselves works the same everywhere.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Loader2, X, ZoomIn, ZoomOut } from 'lucide-react'
import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

const MIN_ZOOM = 0.5
const MAX_ZOOM = 3

export interface PdfViewerProps {
  /** Object URL or served path. */
  url: string
  title: string
  subtitle?: string
  onClose: () => void
  onDownload?: () => void
}

export function PdfViewer({ url, title, subtitle, onClose, onDownload }: PdfViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const holderRef = useRef<HTMLDivElement>(null)
  const docRef = useRef<pdfjs.PDFDocumentProxy | null>(null)
  const renderTaskRef = useRef<pdfjs.RenderTask | null>(null)

  const [pageCount, setPageCount] = useState(0)
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Load the document once per url.
  useEffect(() => {
    let cancelled = false
    setLoading(true); setError(''); setPage(1); setZoom(1)

    const task = pdfjs.getDocument({ url })
    task.promise.then(
      (doc) => {
        if (cancelled) return
        docRef.current = doc
        setPageCount(doc.numPages)
        setLoading(false)
      },
      (e: unknown) => {
        if (cancelled) return
        setError(e instanceof Error ? e.message : 'This PDF could not be opened.')
        setLoading(false)
      },
    )

    return () => {
      cancelled = true
      void task.destroy()
      docRef.current = null
    }
  }, [url])

  // Render the current page whenever it, the zoom, or the document changes.
  const render = useCallback(async () => {
    const doc = docRef.current
    const canvas = canvasRef.current
    if (!doc || !canvas) return

    // A page render already in flight must be cancelled, or pdf.js throws when
    // two renders target the same canvas.
    renderTaskRef.current?.cancel()

    const pdfPage = await doc.getPage(page)
    const available = (holderRef.current?.clientWidth ?? 320) - 16
    const unscaled = pdfPage.getViewport({ scale: 1 })
    const fit = available / unscaled.width
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2)
    const viewport = pdfPage.getViewport({ scale: fit * zoom * dpr })

    canvas.width = Math.floor(viewport.width)
    canvas.height = Math.floor(viewport.height)
    canvas.style.width = `${Math.floor(viewport.width / dpr)}px`
    canvas.style.height = `${Math.floor(viewport.height / dpr)}px`

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const task = pdfPage.render({ canvas, canvasContext: ctx, viewport })
    renderTaskRef.current = task
    try {
      await task.promise
    } catch (e) {
      // A cancelled render is expected when paging quickly; anything else is not.
      if ((e as { name?: string })?.name !== 'RenderingCancelledException') {
        setError('This page could not be drawn.')
      }
    }
  }, [page, zoom])

  useEffect(() => { if (!loading && !error) void render() }, [render, loading, error])

  // Re-render on resize so rotating the phone does not leave a stale bitmap.
  useEffect(() => {
    if (loading || error) return
    let frame = 0
    const onResize = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => { void render() })
    }
    globalThis.addEventListener('resize', onResize)
    return () => { globalThis.removeEventListener('resize', onResize); cancelAnimationFrame(frame) }
  }, [render, loading, error])

  // Escape closes; arrows page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setPage((p) => Math.min(p + 1, pageCount || 1))
      if (e.key === 'ArrowLeft') setPage((p) => Math.max(p - 1, 1))
    }
    globalThis.addEventListener('keydown', onKey)
    return () => globalThis.removeEventListener('keydown', onKey)
  }, [onClose, pageCount])

  // The page behind must not scroll while the modal is open.
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [])

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-black/85" role="dialog" aria-modal="true" aria-label={title}>
      <header className="flex items-center gap-3 px-3 pb-2 pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold text-white">{title}</p>
          {subtitle && <p className="truncate text-[12px] text-white/60">{subtitle}</p>}
        </div>
        {onDownload && (
          <button
            onClick={onDownload}
            aria-label="Download"
            className="press compact flex h-10 w-10 items-center justify-center rounded-full text-white/90 active:bg-white/10"
          >
            <Download size={19} />
          </button>
        )}
        <button
          onClick={onClose}
          aria-label="Close viewer"
          className="press compact flex h-10 w-10 items-center justify-center rounded-full text-white active:bg-white/10"
        >
          <X size={22} />
        </button>
      </header>

      <div ref={holderRef} className="flex-1 overflow-auto px-2 py-2">
        {loading ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-white/70">
            <Loader2 size={26} className="animate-spin" />
            <p className="text-sm">Opening…</p>
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
            <p className="text-sm text-white/80">{error}</p>
            {onDownload && (
              <button onClick={onDownload} className="press rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white">
                Download instead
              </button>
            )}
          </div>
        ) : (
          <div className="flex justify-center">
            <canvas ref={canvasRef} className="max-w-none rounded-md bg-white shadow-lg" />
          </div>
        )}
      </div>

      {!loading && !error && (
        <footer className="flex items-center justify-center gap-2 px-3 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          <button
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, +(z - 0.25).toFixed(2)))}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out"
            className="press compact flex h-10 w-10 items-center justify-center rounded-full text-white/90 disabled:opacity-30 active:bg-white/10"
          >
            <ZoomOut size={18} />
          </button>
          <span className="min-w-12 text-center text-[12px] tabular-nums text-white/70">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, +(z + 0.25).toFixed(2)))}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in"
            className="press compact flex h-10 w-10 items-center justify-center rounded-full text-white/90 disabled:opacity-30 active:bg-white/10"
          >
            <ZoomIn size={18} />
          </button>

          {pageCount > 1 && (
            <>
              <span className="mx-1 h-5 w-px bg-white/20" />
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                aria-label="Previous page"
                className="press compact flex h-10 w-10 items-center justify-center rounded-full text-white/90 disabled:opacity-30 active:bg-white/10"
              >
                <ChevronLeft size={20} />
              </button>
              <span className="min-w-16 text-center text-[12px] tabular-nums text-white/80">{page} / {pageCount}</span>
              <button
                onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                disabled={page >= pageCount}
                aria-label="Next page"
                className="press compact flex h-10 w-10 items-center justify-center rounded-full text-white/90 disabled:opacity-30 active:bg-white/10"
              >
                <ChevronRight size={20} />
              </button>
            </>
          )}
        </footer>
      )}
    </div>
  )
}
