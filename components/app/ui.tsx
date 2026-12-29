'use client'

/**
 * Shared console primitives (The Relay, agent.md §5). Warm paper surfaces,
 * hairline rules, raised white cards, one violet action accent. Colours resolve
 * through the tokens declared in app/(app)/console.css.
 *
 * Client module because Dialog owns focus management; the other exports are
 * plain presentational components that render identically on the server.
 */
import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react'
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
  /** Short wayfinding label (e.g. "Workspace"); marked with a small action tick. */
  eyebrow?: ReactNode
}) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        {eyebrow ? (
          <div className="mb-2 flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
            <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--primary)]" />
            {eyebrow}
          </div>
        ) : null}
        <h1 className="text-balance text-[24px] font-semibold leading-[1.2] tracking-[-0.025em] text-[var(--ink-strong)] sm:text-[27px]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1.5 max-w-[64ch] text-[13.5px] leading-[1.6] text-[var(--body)]">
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
        'rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)]',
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
    <div className="rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-[18px]">
      <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
        {label}
      </div>
      <div
        className={cn(
          'mt-2 font-mono text-[22px] font-semibold leading-7 tabular-nums tracking-[-0.02em]',
          STAT_TONE_TEXT[tone],
        )}
      >
        {value}
      </div>
      {hint ? <div className="mt-1 text-[12px] leading-[1.45] text-[var(--mute)]">{hint}</div> : null}
    </div>
  )
}

export function StatRow({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3 sm:gap-4">{children}</div>
  )
}

/* --------------------------------------------------------------------- pills */

export type PillTone = 'default' | 'positive' | 'warning' | 'danger' | 'info'

const PILL_STYLES: Record<PillTone, { wrap: string; dot: string }> = {
  default: {
    wrap: 'border-[var(--hairline)] bg-[var(--canvas-3)] text-[var(--ink)]',
    dot: 'bg-[var(--mute)]',
  },
  positive: {
    wrap: 'border-[var(--success-line)] bg-[var(--success-tint)] text-[var(--success)]',
    dot: 'bg-[var(--success)]',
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
    wrap: 'border-[var(--primary-line)] bg-[var(--primary-tint)] text-[var(--primary-text)]',
    dot: 'bg-[var(--primary)]',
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
      {dot ? <span aria-hidden="true" className={cn('h-1.5 w-1.5 shrink-0 rounded-full', s.dot)} /> : null}
      {children}
    </span>
  )
}

/* --------------------------------------------------------------------- table */

/**
 * Hairline data table. `head` is the column-header row; `children` are the
 * `<tr>` body rows. The wrapper scrolls horizontally inside its card on narrow
 * screens so the page itself never overflows.
 */
export function DataTable({
  head,
  columnClass,
  children,
  className,
}: {
  head: ReactNode[]
  /** Optional per-column class for the header cell, e.g. `hidden sm:table-cell`. */
  columnClass?: (string | undefined)[]
  children: ReactNode
  /** Extra wrapper classes, e.g. `rc-cards` for the stacked phone layout. */
  className?: string
}) {
  return (
    <div
      className={cn(
        'w-full overflow-x-auto rounded-[12px] border border-[var(--hairline)] bg-[var(--canvas-soft)]',
        className,
      )}
    >
      <table className="m-0 w-full border-none bg-transparent text-[13px]">
        <thead>
          <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
            {head.map((col, i) => (
              <th
                key={i}
                className={cn(
                  'border-none bg-transparent px-4 py-2.5 text-left font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]',
                  columnClass?.[i],
                )}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="[&_tr]:border-b [&_tr]:border-[var(--hairline)] [&_tr:last-child]:border-b-0 [&_tr:hover]:bg-[var(--canvas)] [&_td]:border-none [&_td]:bg-transparent [&_td]:px-4 [&_td]:py-3 [&_td]:text-[13px] [&_td]:text-[color:var(--body)]">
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
    <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[var(--hairline-strong)] bg-[var(--canvas)] px-6 py-10 text-center">
      <span aria-hidden="true" className="mb-3 flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--canvas-soft)]" />
        <span className="h-[2px] w-8 bg-[var(--hairline-strong)]" />
        <span className="h-1.5 w-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--canvas-soft)]" />
      </span>
      <div className="text-[14px] font-medium text-[var(--ink)]">{title}</div>
      {description ? (
        <p className="mt-1.5 max-w-md text-[13px] leading-[1.55] text-[var(--mute)]">{description}</p>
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
      className={cn('animate-pulse rounded-[10px] bg-[var(--canvas-3)]', className)}
      style={{ height: typeof h === 'number' ? `${h}px` : h, width: typeof w === 'number' ? `${w}px` : w }}
    />
  )
}

/* -------------------------------------------------------------------- button */

export type ButtonVariant = 'primary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md'

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  // Action fill with its measured label colour (white light, ink dark).
  primary:
    'bg-[var(--primary)] text-[var(--on-primary-button)] hover:bg-[var(--primary-soft)] disabled:hover:bg-[var(--primary)]',
  // Raised paper button with a hairline border.
  outline:
    'border border-[var(--hairline)] bg-[var(--canvas-soft)] text-[var(--ink)] hover:border-[var(--hairline-soft)] hover:bg-[var(--canvas-3)]',
  // Borderless action-coloured text link.
  ghost: 'bg-transparent text-[var(--primary-text)] hover:bg-[var(--primary-tint)]',
  // Destructive action: solid danger fill with its measured label colour.
  danger:
    'bg-[var(--danger)] text-[var(--on-danger)] hover:opacity-90 disabled:hover:opacity-50',
}

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 gap-1.5 px-3 text-[12.5px]',
  md: 'h-11 gap-2 px-4 text-[13.5px]',
}

/** Class string for a link that should read as a button (use with next/link). */
export function actionClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md'): string {
  return cn(
    'inline-flex items-center justify-center whitespace-nowrap rounded-[10px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
    BUTTON_VARIANTS[variant],
    BUTTON_SIZES[size],
  )
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ref,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
  ref?: Ref<HTMLButtonElement>
}) {
  return (
    <button
      ref={ref}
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
      <span className="mb-1.5 block font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-[var(--mute)]">
        {label}
      </span>
      {children}
      {hint ? <span className="mt-1.5 block text-[12px] leading-[1.5] text-[var(--mute)]">{hint}</span> : null}
    </label>
  )
}

/* -------------------------------------------------------------------- dialog */

/**
 * Controlled modal. Parent owns `open`. Focus moves into the dialog on open
 * (the `[data-autofocus]` element when marked, otherwise the first control),
 * Tab is trapped, Escape closes, the page behind does not scroll, and focus
 * returns to the opener on close. Typing Escape is suppressed while a parent
 * ignores onClose (e.g. a mutation is in flight).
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
  const panelRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    const panel = panelRef.current
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusables = () =>
      Array.from(
        panel?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((el) => el.offsetParent !== null || el === document.activeElement)

    const initial = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[0] ?? panel
    initial?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        e.preventDefault()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const nodes = focusables()
      if (nodes.length === 0) {
        e.preventDefault()
        panel?.focus()
        return
      }
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      const active = document.activeElement
      if (!panel?.contains(active)) {
        e.preventDefault()
        first.focus()
        return
      }
      if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = prevOverflow
      opener?.focus?.()
    }
  }, [open])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-[var(--overlay)] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="max-h-[calc(100vh-32px)] w-full max-w-[520px] overflow-y-auto rounded-[16px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-6 shadow-[0_24px_48px_-24px_rgba(var(--sh),0.35)] outline-none"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-[18px] font-semibold leading-7 tracking-[-0.015em] text-[var(--ink-strong)]">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[var(--mute)] transition-colors hover:bg-[var(--canvas-3)] hover:text-[var(--ink)]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="mt-4 text-[13.5px] leading-[1.6] text-[var(--body)]">{children}</div>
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
