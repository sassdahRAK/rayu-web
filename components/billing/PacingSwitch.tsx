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
 * # Why the numbers come from the gateway and the switch does not
 *
 * The live window COUNTERS are Redis counters owned by the gateway, and the gateway
 * already serves them on `GET /v1/credits` — the same endpoint the CLI's `/usage`
 * reads. Reading them here is one request and cannot disagree with what the CLI
 * shows.
 *
 * The MODE and its lock come from the backend instead (`GET /me/entitlements`,
 * written by `PUT /billing/limit-mode`), because the backend owns both columns. Both
 * responses are read in the same page batch, so pairing the mode with the counters
 * from one service and the lock from the other would let the UI render a switch the
 * write path refuses.
 *
 * # One-way until the weekly reset
 *
 * Pacing can be turned OFF at any time, but only back ON once the lock expires. The
 * counters never stop moving, so re-enabling mid-week would immediately re-gate a
 * user against usage they had been told to ignore — possibly blocking them outright.
 * The lock ends at the weekly boundary, i.e. exactly when the window it protects
 * resets, and buying a new plan lifts it early. Hence the confirmation below.
 *
 * # Why a toggle is only offered when the plan has a window
 *
 * A plan that sets no `creditsPerWeek`/`creditsPer5h` is not paced at all, so the
 * switch would do nothing. Offering it would be a lie, so the component renders the
 * explanation instead.
 */
import { useState } from 'react'
import Link from 'next/link'
import { AlertCircle, Gauge, Loader2, Zap } from 'lucide-react'
import { billingApi, isPacingEnforced, type LimitMode } from '@/lib/billingApi'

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
      <div className="h-1.5 w-full rounded-full bg-[var(--canvas-3)] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${
            exhausted ? 'bg-[var(--danger)]' : 'bg-[var(--primary)]'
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
  lockedUntil,
  canDisable,
  teamScope,
  windows,
  onChanged,
}: {
  token: string | null
  /**
   * The account's current mode, from the BACKEND — the service that owns
   * `users.limit_mode`. (The gateway's `/v1/credits` reports its own cached copy,
   * which is what paces requests; reading the mode here and the lock below from one
   * response keeps the switch's state internally consistent.)
   */
  limitMode: LimitMode | null | undefined
  /**
   * ISO instant before which pacing cannot be re-enabled, or `null`. Enforced by
   * `PUT /billing/limit-mode`; read here so the control is disabled with a date
   * instead of letting the user toggle it into a 400.
   */
  lockedUntil: string | null
  /**
   * Whether this account may switch pacing off at all, from
   * `GET /me/entitlements` (`pacing.canDisable`). Free is `false`: it has no
   * hosted allowance to pace, so the control is an upgrade rather than a switch.
   * The write path refuses it too, so this only decides what to render.
   *
   * `undefined` (an older backend) keeps the previous behaviour of hiding the
   * card when the plan sets no window.
   */
  canDisable?: boolean
  /**
   * True when the counters below are a TEAM's shared allowance, not this user's
   * own. The gateway flags that with `scope: "team"`, and there the pacing mode
   * belongs to the organization (`org.limit_mode`), so the switch is the admin's
   * decision even when this member's own plan would allow it.
   */
  teamScope?: boolean
  windows: PacingWindows
  /** Called after a successful write, so the page can refetch live counters. */
  onChanged: () => void | Promise<void>
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  const perWeek = windows.creditsPerWeek ?? null
  const perSession = windows.creditsPer5h ?? null
  const paced = perWeek != null || perSession != null
  const gated = isPacingEnforced(limitMode)
  const sessionHours = (windows.sessionWindowMinutes ?? 300) / 60

  // The lock only bites in the direction it was set: it stops a switch BACK ON.
  const locked = !gated && lockedUntil != null && new Date(lockedUntil).getTime() > Date.now()
  const lockDate = locked ? new Date(lockedUntil).toISOString().slice(0, 10) : null

  async function apply(next: boolean) {
    if (!token) return
    setSaving(true)
    setError(null)
    try {
      await billingApi.setLimitMode(token, next ? 'gated' : 'full_credits')
      // Refetch rather than trusting local state: the backend returns the stored
      // mode AND the lock it just set, and the gateway applies the mode within its
      // user-cache TTL.
      await onChanged()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
      setConfirming(false)
    }
  }

  function requestToggle(next: boolean) {
    // Turning pacing OFF is the one-way move, so it is the one that asks. Turning
    // it back ON is refused by the backend until the lock expires, so there is
    // nothing to confirm there.
    if (!next) {
      setConfirming(true)
      return
    }
    void apply(true)
  }

  // A TEAM member spends the team's shared allowance, and the gateway reports the
  // ORGANIZATION's mode — so the switch is not theirs, whoever's plan they hold.
  // Checked before the Free notice: a Free member with a live team plan does have
  // credits to pace, and telling them otherwise would be wrong.
  if (teamScope) {
    return (
      <div className="rc-card-shadow rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {gated ? (
                <Gauge size={16} className="text-[var(--primary)]" />
              ) : (
                <Zap size={16} className="text-[var(--warn)]" />
              )}
              <h3 className="m-0 font-sans text-base font-semibold text-[var(--ink-strong)]">
                Credit pacing
              </h3>
            </div>
            <p className="text-xs text-[var(--muted)] font-sans m-0 mt-1 max-w-2xl">
              {gated && paced
                ? `This is your team's shared allowance — roughly ${perSession?.toLocaleString() ?? '—'} credits every ${sessionHours}h, and ${perWeek?.toLocaleString() ?? '—'} a week.`
                : 'Your team is not paced: its whole allowance is available at once.'}{' '}
              Pacing for a team is set by its admin, not by a member.
            </p>
          </div>
          <Link
            href="/dashboard/team"
            className="shrink-0 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2.5 font-mono text-xs font-semibold text-[var(--primary)] transition-colors hover:border-[var(--hairline-soft)] hover:underline"
          >
            Your team →
          </Link>
        </div>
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
      </div>
    )
  }

  // Free cannot switch pacing off. It has no hosted credit allowance and no
  // windows, so there is no switch to offer — but staying silent left Free users
  // with no way to learn the control exists, so state it and point at the plans
  // page. `PUT /billing/limit-mode` refuses the same write.
  if (canDisable === false) {
    return (
      <div className="rc-card-shadow rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Gauge size={16} className="text-[var(--muted)]" />
              <h3 className="m-0 font-sans text-base font-semibold text-[var(--ink-strong)]">
                Credit pacing
              </h3>
            </div>
            <p className="text-xs text-[var(--muted)] font-sans m-0 mt-1 max-w-2xl">
              Free is bring-your-own-key: there is no hosted credit allowance to pace,
              so the “Use all credits” switch is not available. Pacing controls, and the
              ability to switch them off, come with Basic and higher.
            </p>
          </div>
          <Link
            href="/plans"
            className="shrink-0 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2.5 font-mono text-xs font-semibold text-[var(--primary)] transition-colors hover:border-[var(--hairline-soft)] hover:underline"
          >
            See plans →
          </Link>
        </div>
      </div>
    )
  }

  // A paid plan that sets no window is not paced at all, so the switch would do
  // nothing. Say nothing rather than showing a control that does nothing.
  if (!paced) {
    return null
  }

  return (
    <div className="rc-card-shadow rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {gated ? (
              <Gauge size={16} className="text-[var(--primary)]" />
            ) : (
              <Zap size={16} className="text-[var(--warn)]" />
            )}
            <h3 className="m-0 font-sans text-base font-semibold text-[var(--ink-strong)]">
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

        {/* A drawn switch, not a bare native checkbox. The reason is legibility: the
            unchecked default meant "pacing is ON", so a grey empty box read as a
            disabled feature rather than a control awaiting a click. Drawing the
            track, naming the state in words, and making the whole pill the hit
            target removes that ambiguity. */}
        <button
          type="button"
          role="switch"
          aria-checked={!gated}
          aria-label="Use all credits without pacing"
          // ON means "use all credits", i.e. NOT gated — the same inversion the
          // checkbox carried, kept so the control's own semantics stay obvious:
          // on = the windows are off.
          onClick={() => requestToggle(!gated)}
          // Locked disables the control in BOTH positions: the mode cannot change
          // until the weekly reset, so leaving it live would only produce a 400.
          disabled={saving || !token || locked}
          className={`group flex shrink-0 items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warn-line)] disabled:cursor-not-allowed disabled:opacity-50 ${
            gated
              ? 'border-[var(--hairline)] bg-[var(--canvas-3)] hover:border-[var(--hairline-soft)]'
              : 'border-[var(--warn-line)] bg-[var(--warn-tint)] hover:border-[var(--warn)]'
          }`}
        >
          <span
            className={`relative inline-flex h-7 w-[52px] shrink-0 items-center rounded-full border transition-colors duration-200 ${
              gated
                ? 'border-[var(--hairline)] bg-[var(--canvas)]'
                : 'border-[var(--warn)] bg-[var(--warn)]'
            }`}
          >
            <span
              className={`absolute left-[3px] h-5 w-5 rounded-full transition-transform duration-200 ${
                gated
                  ? 'translate-x-0 bg-[var(--mute)]'
                  : 'translate-x-[26px] bg-[var(--canvas)]'
              }`}
            />
          </span>

          <span className="min-w-0">
            <span className="flex items-center gap-1.5 text-xs font-mono font-semibold text-[var(--ink-strong)]">
              {saving ? 'Saving…' : 'Use all credits'}
              {saving && <Loader2 size={12} className="animate-spin text-[var(--muted)]" />}
            </span>
            <span className="mt-0.5 block text-[10px] font-mono text-[var(--muted)]">
              {/* Naming both states in words is what stops the switch position from
                  having to be decoded — including why it is unavailable. */}
              {locked
                ? `Locked until ${lockDate}`
                : gated
                ? 'Pacing on — resets weekly'
                : 'Pacing off — spending freely'}
            </span>
          </span>
        </button>
      </div>

      {/* The confirmation. Switching pacing off is one-way until the weekly reset,
          because the gateway's window counters keep running while it is off — so
          re-enabling it mid-week would re-gate the user against usage they were told
          to ignore. Saying so BEFORE the switch is the whole point; afterwards would
          be too late. */}
      {confirming && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pacing-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-6 shadow-xl">
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-[var(--warn)]" />
              <h3
                id="pacing-confirm-title"
                className="m-0 font-sans text-base font-semibold text-[var(--ink-strong)]"
              >
                Use all credits at once?
              </h3>
            </div>
            <p className="mt-2 text-xs text-[var(--mute)]">
              Your session and weekly limits stop applying, so you can spend your whole
              allowance without waiting. Your total credits do not change.
            </p>
            <p className="mt-3 text-xs text-[var(--warn)]">
              This cannot be undone until the next weekly reset
              {lockDate ? ` (${lockDate})` : ''}. Buying a new plan lifts it
              immediately.
            </p>
            {error && (
              <p className="mt-3 font-mono text-[11px] text-[var(--danger)]">{error}</p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-1.5 font-mono text-xs text-[var(--body)] transition-colors hover:border-[var(--hairline-soft)] disabled:opacity-50"
                disabled={saving}
                onClick={() => setConfirming(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="rounded-lg bg-[var(--primary)] px-3 py-1.5 font-mono text-xs font-semibold text-[var(--on-primary)] transition-colors hover:bg-[var(--primary-soft)] disabled:opacity-50"
                disabled={saving}
                onClick={() => void apply(false)}
              >
                {saving ? 'Saving…' : 'Yes, use all credits'}
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] px-3 py-2">
          <AlertCircle size={13} className="mt-0.5 shrink-0 text-[var(--danger)]" />
          <p className="m-0 font-mono text-[11px] text-[var(--danger)]">{error}</p>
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
          {/* The counters above keep counting while pacing is off, so say it. This is
              also WHY switching back is locked: re-enabling pacing would re-gate the
              user against usage they were told to ignore. */}
          These bars keep counting while pacing is off
          {lockDate
            ? `, and pacing cannot be switched back on until the weekly reset on ${lockDate}.`
            : ' — switching it back on does not reset them.'}
        </p>
      )}
    </div>
  )
}
