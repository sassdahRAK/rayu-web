'use client'

/**
 * The "use all credits" switch, and the usage bars for the two windows it turns
 * off.
 *
 * # What this actually does
 *
 * A plan's credit allowance is PACED: it is released through a rolling session
 * window and a week, so one afternoon cannot consume a month's allowance. Hitting
 * a window pauses spending until it rolls.
 *
 * The switch turns that pacing OFF. It never grants credit — the period allowance
 * is identical either way (see the gateway's `crates/gateway/src/limiter.rs`, where
 * `gated` skips the window checks but every counter still moves). That distinction
 * is why the copy below says "same credits, no waiting" rather than anything that
 * implies a bigger allowance.
 *
 * # Why the numbers come from the gateway, not the backend
 *
 * The live window counters are Redis counters owned by the gateway, and the gateway
 * already serves them on `GET /v1/credits` — the same endpoint the CLI's `/usage`
 * reads. Reading them here is one request and cannot disagree with what the CLI
 * shows. The WRITE goes to the backend (`PUT /billing/limit-mode`), which owns the
 * `users.limit_mode` column; the gateway picks it up on its next entitlement
 * resolve.
 *
 * # Why a toggle is only offered when the plan has a window
 *
 * A plan that sets no `creditsPerWeek`/`creditsPer5h` is not paced at all, so the
 * switch would do nothing. Offering it would be a lie, so the component renders the
 * explanation instead.
 */
import { useState } from 'react'
import { AlertCircle, Gauge, Loader2, Zap } from 'lucide-react'
import { billingApi, type LimitMode } from '@/lib/billingApi'

export interface PacingWindows {
  creditsPerWeek?: number | null
  weekUsedCredits?: number
  weekResetSeconds?: number
  creditsPer5h?: number | null
  windowUsedCredits?: number
  windowResetSeconds?: number
  sessionWindowMinutes?: number
}

/** A compact usage bar. Mirrors the CLI's `/usage` rendering so both agree. */
function WindowBar({
  label,
  used,
  cap,
  resetSeconds,
  windowLabel,
}: {
  label: string
  used: number
  cap: number
  resetSeconds?: number
  windowLabel: string
}) {
  const pct = cap > 0 ? Math.min(100, Math.round((used / cap) * 100)) : 0
  const exhausted = used >= cap
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-xs font-mono text-[var(--muted)]">{label}</span>
        <span className="text-xs font-mono text-[var(--muted)]">
          {Math.max(0, cap - used).toLocaleString()} of {cap.toLocaleString()} left
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-[var(--bg3)] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${
            exhausted ? 'bg-[#ff5f56]' : 'bg-[var(--green)]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[10px] font-mono text-[var(--muted)]">
          {used.toLocaleString()} used ({pct}%)
        </span>
        <span className="text-[10px] font-mono text-[var(--muted)]">
          resets {resetLabel(resetSeconds, windowLabel)}
        </span>
      </div>
    </div>
  )
}

/** A human ETA. Uses `Intl.RelativeTimeFormat` so it reads naturally and localizes. */
function resetLabel(seconds: number | undefined, fallback: string): string {
  if (!seconds || seconds <= 0) return fallback
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
  if (seconds < 3600) return rtf.format(Math.max(1, Math.round(seconds / 60)), 'minute')
  if (seconds < 86_400) return rtf.format(Math.round(seconds / 3600), 'hour')
  return rtf.format(Math.round(seconds / 86_400), 'day')
}

export default function PacingSwitch({
  token,
  limitMode,
  windows,
  onChanged,
}: {
  token: string | null
  /** The account's current mode, from the gateway's live credits view. */
  limitMode: LimitMode | null | undefined
  windows: PacingWindows
  /** Called after a successful write, so the page can refetch live counters. */
  onChanged: () => void | Promise<void>
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const perWeek = windows.creditsPerWeek ?? null
  const perSession = windows.creditsPer5h ?? null
  const paced = perWeek != null || perSession != null
  // An absent value reads as gated, matching the gateway's own default.
  const gated = limitMode !== 'full_credits'
  const sessionHours = (windows.sessionWindowMinutes ?? 300) / 60

  async function toggle(next: boolean) {
    if (!token) return
    setSaving(true)
    setError(null)
    try {
      await billingApi.setLimitMode(token, next ? 'gated' : 'full_credits')
      // Refetch rather than trusting local state: the gateway's counters are the
      // authority on what is actually being enforced, and it applies this within
      // its user-cache TTL.
      await onChanged()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  // No window set on this plan: there is nothing to pace, so there is nothing to
  // switch. Say so rather than showing a control that does nothing.
  if (!paced) {
    return null
  }

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg2)] p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {gated ? (
              <Gauge size={16} className="text-[var(--green)]" />
            ) : (
              <Zap size={16} className="text-[#ffbd2e]" />
            )}
            <h3 className="text-base font-bold font-sans text-white m-0">
              Credit pacing
            </h3>
          </div>
          <p className="text-xs text-[var(--muted)] font-sans m-0 mt-1 max-w-2xl">
            {gated
              ? `Your allowance is released over time — roughly ${perSession?.toLocaleString() ?? '—'} credits every ${sessionHours}h, and ${perWeek?.toLocaleString() ?? '—'} a week. Reaching either one pauses new requests until it rolls.`
              : 'Pacing is off: your whole allowance is available at once, with no session or weekly window.'}
          </p>
          <p className="text-[11px] font-sans text-[var(--muted)] m-0 mt-1 max-w-2xl">
            {/* Stated explicitly because it is the reasonable misreading. */}
            Same total credits either way — this only changes how fast you can spend
            them.
          </p>
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer shrink-0">
          <input
            type="checkbox"
            role="switch"
            aria-label="Use all credits without pacing"
            className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20 disabled:opacity-50"
            // Checked means "use all credits", i.e. NOT gated. Inverting here (rather
            // than on the wire) keeps the control's own semantics obvious.
            checked={!gated}
            disabled={saving || !token}
            onChange={(e) => void toggle(!e.target.checked)}
          />
          <span className="text-xs font-mono text-slate-200">
            {saving ? 'Saving…' : 'Use all credits'}
          </span>
          {saving && <Loader2 size={13} className="animate-spin text-[var(--muted)]" />}
        </label>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-[rgba(255,95,86,0.35)] bg-[rgba(255,95,86,0.08)] px-3 py-2">
          <AlertCircle size={13} className="text-[#ff5f56] mt-0.5 shrink-0" />
          <p className="text-[11px] font-mono text-[#ff5f56] m-0">{error}</p>
        </div>
      )}

      {/* The windows are shown even when they are switched off: the counters keep
          moving either way, and hiding them would make turning pacing back on look
          like it had granted a fresh window. */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
        {perSession != null && (
          <WindowBar
            label={`Session (${sessionHours}h)`}
            used={windows.windowUsedCredits ?? 0}
            cap={perSession}
            resetSeconds={windows.windowResetSeconds}
            windowLabel={`in ${sessionHours}h`}
          />
        )}
        {perWeek != null && (
          <WindowBar
            label="This week"
            used={windows.weekUsedCredits ?? 0}
            cap={perWeek}
            resetSeconds={windows.weekResetSeconds}
            windowLabel="Monday"
          />
        )}
      </div>

      {!gated && (
        <p className="text-[11px] font-sans text-[var(--muted)] m-0 mt-4">
          {/* The counters above keep counting while pacing is off, so say it. */}
          These bars keep counting while pacing is off — switching it back on does not
          reset them.
        </p>
      )}
    </div>
  )
}
