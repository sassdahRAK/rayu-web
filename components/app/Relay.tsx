/**
 * The Relay, in the console: small presentational pieces shared by dashboard
 * pages. No hooks and no state, so both Server and Client Components can import
 * them. Styles live in app/(app)/console.css under `.rt*` and `.rc-meter*`.
 */
import type { ReactNode } from 'react'
import { Check } from 'lucide-react'

export type TraceState = 'done' | 'current' | 'todo' | 'warn' | 'danger'

export interface TraceStop {
  label: ReactNode
  detail?: ReactNode
  state: TraceState
}

/**
 * One thin trace through real states or steps. A done stop gets an ink node
 * and check, the current stop takes the action accent, and the segment
 * arriving at the current stop draws once (180ms; removed under reduced
 * motion). Never use it for decoration: every stop must be a real stage.
 */
export function TraceSteps({
  steps,
  label,
  vertical = false,
  className,
}: {
  steps: TraceStop[]
  /** Accessible name for the ordered list, e.g. "Device sign-in progress". */
  label: string
  vertical?: boolean
  className?: string
}) {
  return (
    <ol className={`rt${vertical ? ' rt-v' : ''}${className ? ` ${className}` : ''}`} aria-label={label}>
      {steps.map((step, i) => (
        <li
          key={i}
          className="rt-stop"
          data-state={step.state}
          aria-current={step.state === 'current' ? 'step' : undefined}
        >
          <span className="rt-node" aria-hidden="true">
            {step.state === 'done' ? <Check size={10} strokeWidth={2.6} /> : i + 1}
          </span>
          <span className="rt-label">
            {step.label}
            {step.state === 'done' && <span className="sr-only"> (done)</span>}
          </span>
          {step.detail ? <span className="rt-detail">{step.detail}</span> : null}
        </li>
      ))}
    </ol>
  )
}

/**
 * The Overview credit meter: one trace from Used through Remaining to Resets.
 * The bar steps to warning at 75% and danger at 90% — the same thresholds the
 * page has always used — and the stops repeat the same numbers as text so the
 * progressbar is never the only reading.
 */
export function CreditMeter({
  used,
  total,
  remaining,
  resetLabel,
  ariaLabel = 'Monthly credits used',
}: {
  used: number
  total: number
  remaining: number
  resetLabel: string | null
  ariaLabel?: string
}) {
  const pct = total > 0 ? Math.min(100, Math.max(0, (used / total) * 100)) : 0
  const tone = pct >= 90 ? 'danger' : pct >= 75 ? 'warn' : 'active'
  return (
    <div
      className="rc-meter"
      data-tone={tone}
      style={{ ['--meter-pct' as string]: `${pct}%` }}
    >
      <div className="rc-meter-head">
        <span className="rc-meter-figure">
          {used.toLocaleString()} <span>/ {total.toLocaleString()} credits used</span>
        </span>
        <span className="rc-meter-pct">{pct.toFixed(0)}%</span>
      </div>
      <div
        className="rc-meter-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-label={ariaLabel}
      >
        <span className="rc-meter-fill" />
      </div>
      <TraceSteps
        label="Credit period"
        steps={[
          {
            label: 'Used',
            detail: `${used.toLocaleString()} cr`,
            state: 'done',
          },
          {
            label: 'Remaining',
            detail: `${remaining.toLocaleString()} cr`,
            state: 'current',
          },
          {
            label: 'Resets',
            detail: resetLabel ? resetLabel : 'Soon',
            state: 'todo',
          },
        ]}
      />
    </div>
  )
}
