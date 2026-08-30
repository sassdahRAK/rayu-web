'use client'

import React from 'react'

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
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: '1rem',
        marginBottom: '1.5rem',
        flexWrap: 'wrap',
      }}
    >
      <div>
        <h2 style={{ margin: 0, fontSize: '1.5rem' }}>{title}</h2>
        {subtitle && (
          <p style={{ margin: '0.35rem 0 0', opacity: 0.55, fontSize: '0.9rem' }}>
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div style={{ display: 'flex', gap: '0.5rem' }}>{actions}</div>}
    </div>
  )
}

// ---- Stat card ----
export function StatCard({
  label,
  value,
  hint,
}: {
  label: string
  value: React.ReactNode
  hint?: string
}) {
  return (
    <div className="stat-cell">
      <div className="stat-num" style={{ fontSize: '2rem' }}>
        {value}
      </div>
      <div className="stat-label">{label}</div>
      {hint && (
        <div style={{ marginTop: '0.35rem', fontSize: '0.75rem', opacity: 0.45 }}>
          {hint}
        </div>
      )}
    </div>
  )
}

export function StatGrid({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '1.25rem',
      }}
    >
      {children}
    </div>
  )
}

// ---- Panel (titled card, e.g. for charts) ----
export function Panel({
  title,
  right,
  children,
  style,
}: {
  title?: string
  right?: React.ReactNode
  children: React.ReactNode
  style?: React.CSSProperties
}) {
  return (
    <div className="card" style={{ padding: '1.25rem', ...style }}>
      {(title || right) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '0.9rem',
          }}
        >
          {title && (
            <p
              style={{
                margin: 0,
                opacity: 0.55,
                fontSize: '0.8rem',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              {title}
            </p>
          )}
          {right}
        </div>
      )}
      {children}
    </div>
  )
}
export type BadgeTone = 'default' | 'active' | 'warn' | 'danger'

export function Badge({ children, tone = 'default' }: { children: React.ReactNode; tone?: BadgeTone }) {
  const cls = tone === 'active' ? 'badge active' : tone === 'warn' ? 'badge warn' : tone === 'danger' ? 'badge danger' : 'badge'
  return <span className={cls}>{children}</span>
}

export function statusTone(status: string): BadgeTone {
  if (status === 'active' || status === 'paid') return 'active'
  if (status === 'suspended' || status === 'pending') return 'warn'
  if (status === 'banned' || status === 'failed') return 'danger'
  return 'default'
}

// ---- Table scroll wrapper (keeps wide tables responsive) ----
export function TableScroll({ children }: { children: React.ReactNode }) {
  return <div className="table-scroll">{children}</div>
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
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '1rem', justifyContent: 'flex-end' }}>
      <span style={{ opacity: 0.55, fontSize: '0.85rem', fontFamily: 'DM Mono, monospace' }}>
        {total} total · page {page}/{pages}
      </span>
      <button className="btn-ghost" style={{ padding: '6px 14px' }} disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Prev
      </button>
      <button className="btn-ghost" style={{ padding: '6px 14px' }} disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </button>
    </div>
  )
}

// ---- Empty state ----
export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="empty-state">{children}</div>
}

// ---- Skeleton ----
export function Skeleton({ height = 16, width = '100%', style }: { height?: number | string; width?: number | string; style?: React.CSSProperties }) {
  return <div className="skeleton" style={{ height, width, ...style }} />
}

export function CardSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="card">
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
    <label style={{ display: 'block' }}>
      <span className="admin-field-label">{label}</span>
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
  if (!open) return null
  return (
    <div className="dialog-overlay" onClick={onCancel}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ marginTop: 0 }}>{title}</h3>
        <p style={{ opacity: 0.75, fontSize: '0.92rem' }}>{message}</p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.25rem' }}>
          <button className="btn-ghost" onClick={onCancel}>
            Cancel
          </button>
          <button
            className="btn-primary"
            style={tone === 'danger' ? { background: 'var(--red)', boxShadow: 'none', color: '#fff' } : undefined}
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
 * screen-reader users get the semantics, not just the appearance.
 */
export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: TabDef[]
  active: string
  onChange: (id: string) => void
}) {
  return (
    <div
      role="tablist"
      aria-label="User sections"
      style={{
        display: 'flex',
        gap: '0.25rem',
        flexWrap: 'wrap',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        paddingBottom: 0,
      }}
    >
      {tabs.map((t) => {
        const selected = t.id === active
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(t.id)}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: `2px solid ${selected ? 'var(--green)' : 'transparent'}`,
              color: selected ? 'var(--green)' : 'inherit',
              opacity: selected ? 1 : 0.6,
              padding: '0.55rem 0.9rem',
              cursor: 'pointer',
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            {t.label}
            {t.badge != null && (
              <span style={{ fontSize: '0.72rem', opacity: 0.7 }}>{t.badge}</span>
            )}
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
