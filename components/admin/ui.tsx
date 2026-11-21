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
    <div className="flex items-start sm:items-end justify-between gap-4 mb-6 flex-wrap pb-2 border-b border-[var(--border)]">
      <div>
        <h2 className="m-0 text-xl sm:text-2xl font-bold tracking-tight text-white font-sans">{title}</h2>
        {subtitle && (
          <p className="m-0 mt-1 text-sm text-[var(--muted)] font-sans">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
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
  const toneClasses: Record<StatTone, { card: string; icon: string }> = {
    default: {
      card: 'border-[var(--border)] hover:border-[var(--border-bright)] hover:shadow-[0_4px_24px_rgba(0,0,0,0.4)]',
      icon: 'text-[var(--text)] opacity-70 bg-white/5 border border-white/5',
    },
    green: {
      card: 'border-[rgba(0,255,136,0.18)] hover:border-[var(--green)] hover:shadow-[0_0_24px_rgba(0,255,136,0.12)]',
      icon: 'text-[var(--green)] bg-[rgba(0,255,136,0.08)] border border-[rgba(0,255,136,0.2)]',
    },
    blue: {
      card: 'border-[rgba(54,197,255,0.18)] hover:border-[#36c5ff] hover:shadow-[0_0_24px_rgba(54,197,255,0.12)]',
      icon: 'text-[#36c5ff] bg-[rgba(54,197,255,0.08)] border border-[rgba(54,197,255,0.2)]',
    },
    purple: {
      card: 'border-[rgba(155,140,255,0.18)] hover:border-[#9b8cff] hover:shadow-[0_0_24px_rgba(155,140,255,0.12)]',
      icon: 'text-[#9b8cff] bg-[rgba(155,140,255,0.08)] border border-[rgba(155,140,255,0.2)]',
    },
    amber: {
      card: 'border-[rgba(255,189,46,0.18)] hover:border-[#ffbd2e] hover:shadow-[0_0_24px_rgba(255,189,46,0.12)]',
      icon: 'text-[#ffbd2e] bg-[rgba(255,189,46,0.08)] border border-[rgba(255,189,46,0.2)]',
    },
    rose: {
      card: 'border-[rgba(255,51,102,0.18)] hover:border-[var(--red)] hover:shadow-[0_0_24px_rgba(255,51,102,0.12)]',
      icon: 'text-[var(--red)] bg-[rgba(255,51,102,0.08)] border border-[rgba(255,51,102,0.2)]',
    },
  }

  const { card, icon: iconStyle } = toneClasses[tone] || toneClasses.default

  return (
    <div
      className={`stat-cell group relative overflow-hidden bg-[var(--bg2)] rounded-xl p-5 border transition-all duration-200 ${card}`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <span className="stat-label text-xs uppercase tracking-wider text-[var(--muted)] font-mono font-medium">
          {label}
        </span>
        {icon && (
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${iconStyle}`}>
            {icon}
          </div>
        )}
      </div>
      <div className="stat-num text-lg sm:text-xl font-bold font-sans tabular-nums tracking-tight text-white mb-1.5 break-all">
        {value}
      </div>
      <div className="flex items-center gap-2 flex-wrap text-xs">
        {trend && (
          <span
            className={`inline-flex items-center px-1.5 py-0.5 rounded font-mono font-medium ${
              trend.positive
                ? 'text-[var(--green)] bg-[rgba(0,255,136,0.1)]'
                : 'text-[var(--red)] bg-[rgba(255,51,102,0.1)]'
            }`}
          >
            {trend.positive ? '↑ ' : '↓ '}
            {trend.value}
          </span>
        )}
        {hint && <span className="opacity-55 text-[var(--text)]">{hint}</span>}
      </div>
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
    <div
      className={`card relative bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-5 transition-all duration-200 hover:border-[var(--border-bright)] shadow-sm ${className}`}
      style={style}
    >
      {(title || right) && (
        <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-[var(--border)]">
          <div>
            {title && (
              <h3 className="m-0 text-xs uppercase tracking-wider font-mono font-semibold text-[var(--text)]">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="m-0 mt-0.5 text-xs text-[var(--muted)] font-sans">{subtitle}</p>
            )}
          </div>
          {right && <div className="flex items-center gap-2">{right}</div>}
        </div>
      )}
      {children}
    </div>
  )
}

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
  const toneClasses: Record<BadgeTone, string> = {
    default: 'bg-white/5 text-[var(--text)] border-white/10',
    active: 'bg-[rgba(0,255,136,0.1)] text-[var(--green)] border-[rgba(0,255,136,0.25)] shadow-[0_0_10px_rgba(0,255,136,0.1)]',
    warn: 'bg-[rgba(255,189,46,0.1)] text-[#ffbd2e] border-[rgba(255,189,46,0.25)]',
    danger: 'bg-[rgba(255,51,102,0.1)] text-[var(--red)] border-[rgba(255,51,102,0.25)]',
    info: 'bg-[rgba(54,197,255,0.1)] text-[#36c5ff] border-[rgba(54,197,255,0.25)]',
    purple: 'bg-[rgba(155,140,255,0.1)] text-[#9b8cff] border-[rgba(155,140,255,0.25)]',
  }

  const cls = toneClasses[tone] || toneClasses.default

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-sans font-semibold tracking-wide border whitespace-nowrap ${cls}`}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />}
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
      className="flex items-center gap-1 flex-wrap border-b border-white/10 pb-0"
    >
      {tabs.map((t) => {
        const selected = t.id === active
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-mono font-medium transition-all border-b-2 -mb-[1px] cursor-pointer ${
              selected
                ? 'border-[var(--green)] text-[var(--green)] bg-emerald-500/[0.08] font-bold shadow-[inset_0_-2px_0_var(--green)]'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-white/20'
            }`}
          >
            <span>{t.label}</span>
            {t.badge != null && (
              <span className="text-[11px] px-1.5 py-0.2 rounded bg-white/10 text-slate-300 font-normal">
                {t.badge}
              </span>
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
