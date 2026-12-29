'use client'

import React, { useEffect, useId, useRef } from 'react'

// ---- Section header ----
export function SectionHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: string
  actions?: React.ReactNode
}) {
  return (
    <div className="au-page-head">
      <div>
        <h2 className="au-page-title">{title}</h2>
        {subtitle && <p className="au-page-sub">{subtitle}</p>}
      </div>
      {actions && <div className="au-page-actions">{actions}</div>}
    </div>
  )
}

// ---- Stat card ----
export type StatTone = 'default' | 'green' | 'blue' | 'purple' | 'amber' | 'rose'

export function StatCard({
  label,
  value,
  hint,
  icon,
  trend,
  tone = 'default',
}: {
  label: string
  value: React.ReactNode
  hint?: string
  icon?: React.ReactNode
  trend?: { value: string; positive?: boolean }
  tone?: StatTone
}) {
  const iconTone =
    tone === 'green' || tone === 'blue' || tone === 'purple' || tone === 'amber' || tone === 'rose'
      ? ` tone-${tone}`
      : ''

  return (
    <div className="au-stat">
      <div className="au-stat-top">
        <span className="au-stat-label">{label}</span>
        {icon && (
          <span className={`au-stat-icon${iconTone}`} aria-hidden="true">
            {icon}
          </span>
        )}
      </div>
      <div className="au-stat-value">{value}</div>
      {(trend || hint) && (
        <div className="au-stat-foot">
          {trend && (
            <span className={`au-trend ${trend.positive ? 'up' : 'down'}`}>
              {trend.positive ? '↑ ' : '↓ '}
              {trend.value}
            </span>
          )}
          {hint && <span>{hint}</span>}
        </div>
      )}
    </div>
  )
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return <div className="au-stat-grid">{children}</div>
}

// ---- Panel (titled card, e.g. for charts) ----
export function Panel({
  title,
  subtitle,
  right,
  children,
  style,
  className = '',
}: {
  title?: string
  subtitle?: string
  right?: React.ReactNode
  children: React.ReactNode
  style?: React.CSSProperties
  className?: string
}) {
  return (
    <div className={`au-panel ${className}`} style={style}>
      {(title || subtitle || right) && (
        <div className="au-panel-head">
          <div>
            {title && <h3 className="au-panel-title">{title}</h3>}
            {subtitle && <p className="au-panel-sub">{subtitle}</p>}
          </div>
          {right && <div className="au-panel-tools">{right}</div>}
        </div>
      )}
      {children}
    </div>
  )
}

// ---- Badge / status chip ----
export type BadgeTone = 'default' | 'active' | 'warn' | 'danger' | 'info' | 'purple'

export function Badge({
  children,
  tone = 'default',
  dot = false,
}: {
  children: React.ReactNode
  tone?: BadgeTone
  dot?: boolean
}) {
  return (
    <span className={`au-chip ${tone}`}>
      {dot && <span className="au-chip-dot" aria-hidden="true" />}
      {children}
    </span>
  )
}

export function statusTone(status: string): BadgeTone {
  if (status === 'active' || status === 'paid') return 'active'
  if (status === 'suspended' || status === 'pending') return 'warn'
  if (status === 'banned' || status === 'failed') return 'danger'
  return 'default'
}

// ---- Table scroll wrapper (keeps wide tables responsive) ----
export function TableScroll({
  children,
  variant = 'stage',
}: {
  children: React.ReactNode
  /**
   * `stage` (default) puts working tables on the graphite instrument
   * surface; `paper` is for registers and logs people read closely
   * (invoices, login logs, audit trail, feedback inbox).
   */
  variant?: 'stage' | 'paper'
}) {
  return (
    <div
      className={`table-scroll au-table-wrap ${variant === 'paper' ? 'au-paper' : 'au-stage'}`}
    >
      {children}
    </div>
  )
}

// ---- Pagination ----
export function Pagination({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number
  pageSize: number
  total: number
  onPage: (p: number) => void
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (total === 0) return null
  return (
    <nav className="au-pagination" aria-label="Pagination">
      <span className="au-pagination-info">
        {total} total · page {page}/{pages}
      </span>
      <button
        type="button"
        className="au-btn au-btn-sm"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        Prev
      </button>
      <button
        type="button"
        className="au-btn au-btn-sm"
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
      >
        Next
      </button>
    </nav>
  )
}

// ---- Empty state ----
export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="au-empty">{children}</div>
}

// ---- Skeleton ----
export function Skeleton({
  height = 16,
  width = '100%',
  style,
}: {
  height?: number | string
  width?: number | string
  style?: React.CSSProperties
}) {
  return <div className="skeleton" style={{ height, width, ...style }} aria-hidden="true" />
}

export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="au-panel">
      <Skeleton height={22} width="40%" />
      <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} height={14} />
        ))}
      </div>
    </div>
  )
}

// ---- Field wrapper ----
export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="au-field">
      <span className="au-field-label">{label}</span>
      {children}
    </label>
  )
}

// ---- Confirm dialog ----
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  tone = 'default',
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  tone?: BadgeTone
  onConfirm: () => void
  onCancel: () => void
}) {
  const titleId = useId()
  const bodyId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const cancelRef = useRef<HTMLButtonElement>(null)
  const cancelHandler = useRef(onCancel)
  cancelHandler.current = onCancel

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    // Focus the safe action first: Enter cancels rather than confirming.
    cancelRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        cancelHandler.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [],
      )
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const activeEl = document.activeElement
      if (!panelRef.current?.contains(activeEl)) {
        e.preventDefault()
        first.focus()
        return
      }
      if (e.shiftKey && activeEl === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && activeEl === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = previousOverflow
      opener?.focus?.()
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className="dialog-overlay"
      onClick={onCancel}
      role="presentation"
    >
      <div
        ref={panelRef}
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id={titleId} className="m-0">
          {title}
        </h3>
        <p id={bodyId} className="mt-2 mb-0 text-[13.5px] leading-relaxed text-[var(--body)]">
          {message}
        </p>
        <div className="mt-5 flex justify-end gap-2 flex-wrap">
          <button ref={cancelRef} type="button" className="au-btn" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className={`au-btn ${tone === 'danger' ? 'au-btn-danger' : 'au-btn-primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

// ---- Tabs ----

export interface TabDef {
  id: string
  label: string
  /** Rendered next to the label, e.g. a count or a warning dot. */
  badge?: React.ReactNode
}

/**
 * Horizontal tab strip.
 *
 * State is owned by the caller rather than held here, because the user page needs
 * to know which tab is open in order to decide what to fetch — a self-contained tab
 * component would force every panel's data to load on mount whether or not it was
 * ever shown.
 *
 * Rendered as real buttons with `aria-selected` inside a `tablist` so keyboard and
 * screen-reader users get the semantics, not just the appearance, with arrow keys
 * moving between tabs (roving tabindex).
 */
export function Tabs({
  tabs,
  active,
  onChange,
  ariaLabel = 'Sections',
}: {
  tabs: TabDef[]
  active: string
  onChange: (id: string) => void
  ariaLabel?: string
}) {
  return (
    <div role="tablist" aria-label={ariaLabel} className="au-tabs">
      {tabs.map((t) => {
        const selected = t.id === active
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => {
              if (
                e.key !== 'ArrowRight' &&
                e.key !== 'ArrowLeft' &&
                e.key !== 'Home' &&
                e.key !== 'End'
              ) {
                return
              }
              e.preventDefault()
              const list = Array.from(
                e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]') ??
                  [],
              )
              if (list.length === 0) return
              const idx = list.indexOf(e.currentTarget)
              let nextIdx = idx
              if (e.key === 'ArrowRight') nextIdx = (idx + 1) % list.length
              if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + list.length) % list.length
              if (e.key === 'Home') nextIdx = 0
              if (e.key === 'End') nextIdx = list.length - 1
              const target = list[nextIdx]
              target?.focus()
              target?.click()
            }}
            className="au-tab"
          >
            <span>{t.label}</span>
            {t.badge != null && <span className="au-tab-count">{t.badge}</span>}
          </button>
        )
      })}
    </div>
  )
}

// ---- formatting helpers ----
export const usd = (cents: number) =>
  `$${(cents / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}`
export const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString() : '—')
export const fmtDateTime = (d: string | null) => (d ? new Date(d).toLocaleString() : '—')

/**
 * Pull a readable message out of a failed API response.
 *
 * Nest's ValidationPipe returns `message` as an ARRAY of per-field errors, while
 * thrown HttpExceptions return it as a string — so both shapes have to be handled or
 * the operator sees "[object Object]". Surfacing the server's own wording matters
 * here because the admin routes reject with instructions ("exceeds the per-action
 * limit of 100,000", "adjustment is disabled"), and a generic status code would
 * throw that guidance away.
 */
export async function errorText(res: Response): Promise<string> {
  const body = (await res.json().catch(() => ({}))) as {
    message?: string | string[]
  }
  const message = Array.isArray(body.message)
    ? body.message.join(', ')
    : body.message
  return message ?? `${res.status}`
}
