/** Pieces shared by the three view-only screens. */
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'

/** Full-bleed brand band, edge to edge at every width. */
export function ViewHeader({ back, title }: { back?: string; title?: string }) {
  const navigate = useNavigate()
  return (
    <header className="safe-top relative bg-brand px-4 pb-6 pt-7">
      {back && (
        <button
          onClick={() => navigate(back)}
          aria-label="Back"
          className="press compact absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-white active:bg-white/10"
        >
          <ChevronLeft size={24} />
        </button>
      )}
      <img
        src="/brand/wordmark-white.png"
        alt="Bookends Hospitality"
        className="mx-auto h-auto w-[190px] max-w-[55%]"
      />
      {title && <p className="mt-3 text-center text-[15px] font-semibold text-white/85">{title}</p>}
    </header>
  )
}

export function ViewPage({ children }: { children: ReactNode }) {
  return <div className="min-h-dvh bg-ground">{children}</div>
}

export function ViewBody({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-2xl px-4 pb-12 pt-5">{children}</div>
}
