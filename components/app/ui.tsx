/**
 * Hairline UI primitives for the customer app shell (DESIGN.md language):
 * 1px `--hairline` borders on `--canvas`/`--canvas-soft` surfaces, no shadows,
 * no glow, 6px buttons / 8px cards / pill status tags. Colors resolve through
 * the DESIGN.md tokens declared in app/globals.css.
 *
 * Deliberately hook-free (no 'use client' needed): every export renders in both
 * Server and Client Components. Later dashboard pages are client components
 * that pass event handlers through props as usual.
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/* ------------------------------------------------------------------ surfaces */

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  /** Optional 10px mono overline that mirrors the console breadcrumb. */
  eyebrow?: ReactNode
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
      <div className="min-w-0">
        {eyebrow ? (
          <div className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
            {eyebrow}
          </div>
        ) : null}
        <h1 className="font-display text-[22px] font-semibold leading-7 tracking-[-0.022em] text-[var(--ink-strong)]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-[13.5px] leading-[1.55] text-[var(--body)]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}

export function Surface({
  children,
  className,
  padded = true,
}: {
  children: ReactNode
  className?: string
  /** Card padding: 16px on phones, 20px from sm up. Off for dense tables. */
  padded?: boolean
}) {
  return (
    <section
      className={cn(
        'rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)]',
        padded && 'p-4 sm:p-5',
        className,
      )}
    >
      {children}
    </section>
  )
}

/* -------------------------------------------------------------------- stats */

type Tone = 'default' | 'positive' | 'warning' | 'danger'

const STAT_TONE_TEXT: Record<Tone, string> = {
  default: 'text-[var(--ink-strong)]',
  positive: 'text-[var(--primary-text)]',
  warning: 'text-[var(--warn)]',
  danger: 'text-[var(--danger)]',
}

export function Stat({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: ReactNode
  value: ReactNode
  hint?: ReactNode
  tone?: Tone
}) {
  return (
    <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4">
      <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
        {label}
      </div>
      <div
        className={cn(
          'mt-2 font-mono text-[20px] font-semibold leading-6 tabular-nums',
          STAT_TONE_TEXT[tone],
        )}
      >
        {value}
      </div>
      {hint ? <div className="mt-1 text-[11.5px] leading-4 text-[var(--mute)]">{hint}</div> : null}
    </div>
  )
}

export function StatRow({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">{children}</div>
  )
}

/* --------------------------------------------------------------------- pills */

export type PillTone = 'default' | 'positive' | 'warning' | 'danger' | 'info'

const PILL_STYLES: Record<PillTone, { wrap: string; dot: string }> = {
  default: {
    wrap: 'border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)]',
    dot: 'bg-[var(--mute)]',
  },
  positive: {
    wrap: 'border-[var(--primary-line)] bg-[var(--primary-tint)] text-[var(--primary-text)]',
    dot: 'bg-[var(--primary)]',
  },
  warning: {
    wrap: 'border-[var(--warn-line)] bg-[var(--warn-tint)] text-[var(--warn)]',
    dot: 'bg-[var(--warn)]',
  },
  danger: {
    wrap: 'border-[var(--danger-line)] bg-[var(--danger-tint)] text-[var(--danger)]',
    dot: 'bg-[var(--danger)]',
  },
  info: {
    wrap: 'border-[var(--hairline)] bg-[var(--canvas-soft)] text-[var(--body)]',
    dot: 'bg-[var(--hairline-soft)]',
  },
}

export function Pill({
  children,
  tone = 'default',
  dot,
}: {
  children: ReactNode
  tone?: PillTone
  /** Leading 6px status dot, tinted with the tone. */
  dot?: boolean
}) {
  const s = PILL_STYLES[tone]
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium',
        s.wrap,
      )}
    >
      {dot ? <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', s.dot)} /> : null}
      {children}
    </span>
  )
}

/* --------------------------------------------------------------------- table */

/**
 * Hairline data table. `head` is the column-header row; `children` are the
 * `<tr>` body rows. The wrapper scrolls horizontally on narrow screens.
 */
export function DataTable({
  head,
  columnClass,
  children,
}: {
  head: ReactNode[]
  /** Optional per-column class for the header cell, e.g. `hidden sm:table-cell`. */
  columnClass?: (string | undefined)[]
  children: ReactNode
}) {
  return (
    <div className="w-full overflow-x-auto rounded-lg border border-[var(--hairline)]">
      <table className="m-0 w-full border-none bg-transparent text-[13px]">
        <thead>
          <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
            {head.map((col, i) => (
              <th
                key={i}
                className={cn(
                  'border-none bg-transparent px-3.5 py-2.5 text-left font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]',
                  columnClass?.[i],
                )}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_tr]:border-b [&_tr]:border-[var(--hairline)] [&_tr:last-child]:border-b-0 [&_td]:border-none [&_td]:bg-transparent [&_td]:px-3.5 [&_td]:py-2.5 [&_td]:text-[13px] [&_td]:text-[color:var(--body)]">
          {children}
        </tbody>
      </table>
    </div>
  )
}

/* --------------------------------------------------------------- empty state */

export function EmptyState({
  title,
  description,
  action,
}: {
  title: ReactNode
  description?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[var(--hairline)] px-6 py-10 text-center">
      <div className="text-[13.5px] font-medium text-[var(--ink)]">{title}</div>
      {description ? (
        <p className="mt-1.5 max-w-md text-[13px] leading-[1.5] text-[var(--mute)]">{description}</p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ skeleton */

export function Skeleton({
  h = 16,
  w,
  className,
}: {
  /** Height in px. */
  h?: number
  /** Width as a number (px) or any CSS width, e.g. '60%'. */
  w?: number | string
  className?: string
}) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={cn('animate-pulse rounded-md bg-[var(--canvas-3)]', className)}
      style={{ height: typeof h === 'number' ? `${h}px` : h, width: typeof w === 'number' ? `${w}px` : w }}
    />
  )
}

/* -------------------------------------------------------------------- button */

export type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md'

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  // DESIGN.md button-primary: brand purple fill, contrasting label.
  primary:
    'bg-[var(--primary)] text-[var(--on-primary-button)] hover:bg-[var(--primary-soft)] disabled:hover:bg-[var(--primary)]',
  // DESIGN.md button-outline: hairline border on the canvas.
  outline:
    'border border-[var(--hairline)] bg-[var(--canvas-soft)] text-[var(--ink)] hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]',
  // DESIGN.md button-ghost-green: borderless green label.
  ghost: 'bg-transparent text-[var(--primary-text)] hover:bg-[var(--primary-tint)]',
  // Destructive action, kept in the hairline language (tinted, not glowing).
  danger:
    'border border-[var(--danger-line)] bg-[var(--danger-tint)] text-[var(--danger)]',
}

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-3 text-[12px]',
  md: 'h-9 gap-2 px-3.5 text-[13px]',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
}) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap rounded-[10px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      {...rest}
    />
  )
}

/* -------------------------------------------------------------- form field */

export function Field({
  label,
  hint,
  children,
}: {
  label: ReactNode
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-mono text-xs font-medium uppercase tracking-[0.06em] text-[var(--mute)]">
        {label}
      </span>
      {children}
      {hint ? <span className="mt-1.5 block text-xs leading-5 text-[var(--mute)]">{hint}</span> : null}
    </label>
  )
}

/* -------------------------------------------------------------------- dialog */

/**
 * Controlled modal: the parent owns `open` (and Escape handling where it
 * matters). Backdrop click and the close affordance call `onClose`. Kept
 * hook-free so the file stays server-component-safe; the modal itself is
 * meaningless without a client parent, which every dialog caller is.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  footer?: ReactNode
}) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-[var(--overlay)] p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        className="w-full max-w-[520px] rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-lg font-semibold leading-7 text-[var(--ink-strong)]">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="-mr-1 -mt-1 shrink-0 rounded-md p-1 text-[var(--mute)] transition-colors hover:bg-[var(--canvas-3)] hover:text-[var(--ink)]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="mt-4 text-sm leading-6 text-[var(--body)]">{children}</div>
        {footer ? <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div> : null}
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- formatters */

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

/** Cents to a USD string: `money(1234)` → `"$12.34"`. */
export function money(cents: number): string {
  return usd.format((cents ?? 0) / 100)
}

const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const DATETIME = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

function toDate(value: string | number | Date | null | undefined): Date | null {
  if (value == null || value === '') return null
  const d = value instanceof Date ? value : new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

/** "Oct 28, 2026", or "None" for null or invalid input. */
export function fmtDate(value: string | number | Date | null | undefined): string {
  const d = toDate(value)
  return d ? DAY.format(d) : 'None'
}

/** "Oct 28, 2026, 3:04 PM", or "None" for null or invalid input. */
export function fmtDateTime(value: string | number | Date | null | undefined): string {
  const d = toDate(value)
  return d ? DATETIME.format(d) : 'None'
}
