/** Shared primitives. design.md §9 — rounded cards, minimal shadows, 44px targets. */
import { type ReactNode, type ButtonHTMLAttributes } from 'react'
import { Link } from 'react-router-dom'
import type { ComplianceStatus } from '../data/types'
import { STATUS_LABEL } from '../domain/expiry'

const STATUS_CLASS: Record<ComplianceStatus, string> = {
  valid: 'bg-valid-bg text-valid',
  expiring: 'bg-expiring-bg text-expiring',
  expired: 'bg-expired-bg text-expired',
  no_expiry: 'bg-neutral-bg text-neutral',
}

const DOT_CLASS: Record<ComplianceStatus, string> = {
  valid: 'bg-valid',
  expiring: 'bg-expiring',
  expired: 'bg-expired',
  no_expiry: 'bg-neutral',
}

export function StatusPill({ status, size = 'md' }: { status: ComplianceStatus; size?: 'sm' | 'md' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap ${STATUS_CLASS[status]} ${
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASS[status]}`} />
      {STATUS_LABEL[status]}
    </span>
  )
}

export function StatusDot({ status }: { status: ComplianceStatus }) {
  return <span className={`inline-block h-2 w-2 rounded-full ${DOT_CLASS[status]}`} />
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  full?: boolean
}

export function Button({ variant = 'primary', full, className = '', children, ...rest }: ButtonProps) {
  const base = 'press inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold disabled:opacity-40 disabled:pointer-events-none'
  const variants = {
    primary: 'bg-brand text-white active:bg-brand-dark',
    secondary: 'bg-brand-light text-brand active:bg-brand-tint',
    ghost: 'bg-surface text-ink border border-line active:bg-ground',
    danger: 'bg-expired-bg text-expired active:bg-expired active:text-white',
  }
  return (
    <button className={`${base} ${variants[variant]} ${full ? 'w-full' : ''} ${className}`} {...rest}>
      {children}
    </button>
  )
}

export function Card({ children, className = '', onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  const cls = `card p-4 ${onClick ? 'press cursor-pointer text-left w-full' : ''} ${className}`
  return onClick ? <button className={cls} onClick={onClick}>{children}</button> : <div className={cls}>{children}</div>
}

export function CardLink({ to, children, className = '' }: { to: string; children: ReactNode; className?: string }) {
  return <Link to={to} className={`card press block p-4 ${className}`}>{children}</Link>
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-center justify-between px-1">
      <h2 className="text-[13px] font-semibold uppercase tracking-wide text-ink-muted">{children}</h2>
      {action}
    </div>
  )
}

export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-10 text-center">
      {icon && <div className="mb-3 text-ink-faint">{icon}</div>}
      <p className="font-semibold text-ink">{title}</p>
      {body && <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-ink-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/**
 * Wraps a SINGLE native control, so clicking the label focuses it.
 * For button groups or several controls use FieldGroup — a <label> around
 * multiple controls hands every one of them the label text as its
 * accessible name.
 */
export function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">
        {label} {required && <span className="text-expired">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-muted">{hint}</span>}
    </label>
  )
}

/** Same look as Field, but a labelled group rather than a <label>. */
export function FieldGroup({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="block">
      <span className="mb-1.5 block text-sm font-medium text-ink">
        {label} {required && <span className="text-expired">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-muted">{hint}</span>}
    </div>
  )
}

export const inputClass =
  'w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-[15px] text-ink outline-none placeholder:text-ink-faint focus:border-brand focus:ring-2 focus:ring-brand/15'

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-ink-muted">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-brand" />
      {label && <p className="text-sm">{label}</p>}
    </div>
  )
}

/** Bottom sheet — the mobile-native place for filters and confirmations. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 bg-black/40" aria-label="Close" onClick={onClose} />
      <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] sm:mb-6 sm:rounded-3xl">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line-strong sm:hidden" />
        <h2 className="mb-4 text-lg font-bold text-ink">{title}</h2>
        {children}
      </div>
    </div>
  )
}

export function Confirm({
  open, title, body, confirmLabel = 'Confirm', destructive, onConfirm, onCancel,
}: {
  open: boolean; title: string; body: string; confirmLabel?: string
  destructive?: boolean; onConfirm: () => void; onCancel: () => void
}) {
  return (
    <Sheet open={open} onClose={onCancel} title={title}>
      <p className="mb-6 text-sm leading-relaxed text-ink-muted">{body}</p>
      <div className="flex gap-3">
        <Button variant="ghost" full onClick={onCancel}>Cancel</Button>
        <Button variant={destructive ? 'danger' : 'primary'} full onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Sheet>
  )
}

export function Chip({ active, onClick, children, count }: { active: boolean; onClick: () => void; children: ReactNode; count?: number }) {
  return (
    <button
      onClick={onClick}
      className={`press compact shrink-0 rounded-full border px-3.5 py-2 text-[13px] font-medium ${
        active ? 'border-brand bg-brand text-white' : 'border-line bg-surface text-ink-muted'
      }`}
    >
      {children}
      {count !== undefined && <span className={`ml-1.5 ${active ? 'text-white/70' : 'text-ink-faint'}`}>{count}</span>}
    </button>
  )
}

export function Toast({ message, tone = 'info' }: { message: string; tone?: 'info' | 'error' | 'success' }) {
  const tones = {
    info: 'bg-ink text-white',
    error: 'bg-expired text-white',
    success: 'bg-valid text-white',
  }
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4">
      <div className={`rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${tones[tone]}`}>{message}</div>
    </div>
  )
}
