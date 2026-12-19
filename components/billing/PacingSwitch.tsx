'use client'

/**
 * The "use all credits" switch, and the usage bars for the two windows it turns
 * off.
 *
 * # What this actually does
 *
 * A plan's monthly credits are PACED: they are released through a rolling
 * session window and a week, so one afternoon cannot consume a month of
 * credits. Hitting a window pauses spending until it rolls over.
 *
 * The switch turns that pacing OFF. It never grants credit. The period total
 * is identical either way (see the gateway's `crates/gateway/src/limiter.rs`,
 * where `gated` skips the window checks but every counter still moves). That
 * distinction is why the copy below says "same credits, no waiting" rather
 * than anything that implies a bigger total.
 *
 * # Why the numbers come from the gateway and the switch does not
 *
 * The live window COUNTERS are Redis counters owned by the gateway, and the
 * gateway already serves them on `GET /v1/credits`, the same endpoint the CLI's
 * `/usage` reads. Reading them here is one request and cannot disagree with
 * what the CLI shows.
 *
 * The MODE and its lock come from the backend instead (`GET /me/entitlements`,
 * written by `PUT /billing/limit-mode`), because the backend owns both columns.
 * Both responses are read in the same page batch, so pairing the mode with the
 * counters from one service and the lock from the other would let the UI render
 * a switch the write path refuses.
 *
 * # One way until the weekly reset
 *
 * Pacing can be turned OFF at any time, but only back ON once the lock expires.
 * The counters never stop moving, so re-enabling mid-week would immediately
 * re-gate a user against usage they had been told to ignore, possibly blocking
 * them outright. The lock ends at the weekly boundary, exactly when the window
 * it protects resets, and buying a new plan lifts it early. Hence the
 * confirmation below.
 *
 * # Why the switch is present but inert on Free
 *
 * Free has no hosted credits and no windows, so there is nothing for it to turn
 * off. The switch still renders, because it is the control people reach for,
 * but clicking it explains that turning pacing off needs Basic instead of
 * writing. Every PAID plan is unaffected: `canDisable` is only ever false for
 * Free.
 *
 * # Why a PAID plan with no window gets no card
 *
 * A paid plan that sets no `creditsPerWeek` or `creditsPer5h` is not paced at
 * all, so the switch would do nothing. Offering it would be a lie, so nothing
 * renders.
 */
import { useState } from 'react'
import Link from 'next/link'
import { AlertCircle, Gauge, Loader2, Zap } from 'lucide-react'
import {
  billingApi,
  isPacingEnforced,
  type FullCreditsSwitchPreview,
  type LimitMode,
} from '@/lib/billingApi'

/**
 * Shared breakdown panel rendered inside BOTH the personal (`PacingSwitch`) and
 * team (`team/[slug]`) confirmation dialogs before switching to `full_credits`.
 * One component so the formula explanation and formatting never drift.
 */
export function FullCreditsPreviewBreakdown({
  preview,
  scope = 'personal',
}: {
  preview: FullCreditsSwitchPreview
  scope?: 'personal' | 'team'
}) {
  const pastDeduction = preview.pastWeeks * preview.weeklyCap
  return (
    <div className="mt-3 space-y-1.5 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-3 font-mono text-[11.5px] tabular-nums text-[var(--body)]">
      <div className="flex items-baseline justify-between gap-3 text-[var(--mute)]">
        <span>Current billing week</span>
        <span>Week {preview.weekNumber} of 4</span>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span>{scope === 'team' ? 'Monthly team pool' : 'Monthly plan allowance'}</span>
        <span>{preview.totalMonthly.toLocaleString()} cr</span>
      </div>
      {preview.pastWeeks > 0 && (
        <div className="flex items-baseline justify-between gap-3 text-[var(--mute)]">
          <span>
            Past {preview.pastWeeks} week{preview.pastWeeks === 1 ? '' : 's'} ({preview.pastWeeks} ×{' '}
            {preview.weeklyCap.toLocaleString()})
          </span>
          <span>−{pastDeduction.toLocaleString()} cr</span>
        </div>
      )}
      <div className="flex items-baseline justify-between gap-3 text-[var(--mute)]">
        <span>Used this week</span>
        <span>−{preview.currentWeekUsed.toLocaleString()} cr</span>
      </div>
      <div className="flex items-baseline justify-between gap-3 border-t border-[var(--hairline)] pt-1.5 font-semibold text-[var(--ink-strong)]">
        <span>Remaining if you switch now</span>
        <span
          className={
            preview.remainingMonthlyIfSwitched <= 0
              ? 'text-[var(--danger)]'
              : 'text-[var(--primary-text)]'
          }
        >
          {preview.remainingMonthlyIfSwitched.toLocaleString()} cr
        </span>
      </div>
    </div>
  )
}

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
        <span className="font-mono text-[12px] text-[var(--mute)]">{label}</span>
        <span className="font-mono text-[12px] tabular-nums text-[var(--mute)]">
          {Math.max(0, cap - used).toLocaleString()} of {cap.toLocaleString()} left
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--canvas-3)]">
        <div
          className={`h-full rounded-full transition-all ${
            exhausted ? 'bg-[var(--danger)]' : 'bg-[var(--primary)]'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-mono text-[10px] tabular-nums text-[var(--mute)]">
          {used.toLocaleString()} used ({pct}%)
        </span>
        <span className="font-mono text-[10px] text-[var(--mute)]">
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
  periodEnd,
  canDisable,
  windows,
  preview,
  subscriptionId,
  title = 'Credit pacing',
  onChanged,
}: {
  token: string | null
  limitMode: LimitMode | null | undefined
  lockedUntil: string | null
  /** Subscription renewal date (`periodEnd`), shown in the lock warning before switching. */
  periodEnd?: string | null
  canDisable?: boolean
  windows: PacingWindows
  /** Live server-computed preview of remaining monthly credits if switched to `full_credits`. */
  preview?: FullCreditsSwitchPreview | null
  /** Target subscription ID when pacing an Add-on pool independently from Base. */
  subscriptionId?: number
  /** Optional heading override (e.g. "Add-on credit pacing"). */
  title?: string
  /** Called after a successful write, so the page can refetch live counters. */
  onChanged: () => void | Promise<void>
}) {
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  // Set when a Free account clicks the switch: the explanation opens instead of
  // a write. Never set for a paid account.
  const [info, setInfo] = useState(false)

  const perWeek = windows.creditsPerWeek ?? null
  const perSession = windows.creditsPer5h ?? null
  const paced = perWeek != null || perSession != null
  const gated = isPacingEnforced(limitMode)
  const sessionHours = (windows.sessionWindowMinutes ?? 300) / 60

  // The lock only bites in the direction it was set: it stops a switch BACK ON.
  const locked = !gated && lockedUntil != null && new Date(lockedUntil).getTime() > Date.now()
  const lockDate = locked ? new Date(lockedUntil).toISOString().slice(0, 10) : null
  const renewalIso = preview?.lockedUntil ?? periodEnd ?? lockedUntil
  const renewalDate = renewalIso ? new Date(renewalIso).toISOString().slice(0, 10) : null

  async function apply(next: boolean) {
    if (!token) return
    setSaving(true)
    setError(null)
    try {
      await billingApi.setLimitMode(token, next ? 'gated' : 'full_credits', subscriptionId)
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

  // FREE ONLY. A Free account keeps the switch on screen, because it is the
  // control people reach for, but clicking it opens the explanation below
  // instead of writing. `canDisable` is only ever false when the active plan is
  // Free, so no paid account reaches this path.
  const blocked = canDisable === false
  // The switch reads as ON only when it is genuinely available AND pacing is
  // off. A blocked switch always shows OFF, because nothing has been turned off.
  const visuallyOn = !gated && !blocked

  // A PAID plan that sets no window is not paced at all, so the switch would do
  // nothing. Free is covered by `blocked` above and still renders.
  if (!paced && !blocked) {
    return null
  }

  return (
    <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5">
      {/* Two rows on purpose. The title and the switch share the header row so
          the switch sits top-right, level with "Credit pacing", at every width
          where they fit. The copy spans the card below it, which is why its
          `max-w-2xl` no longer pushes the switch onto a line of its own. */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-2">
          {gated ? (
            <Gauge size={16} className="text-[var(--primary-text)]" aria-hidden />
          ) : (
            <Zap size={16} className="text-[var(--warn)]" aria-hidden />
          )}
          <h3 className="m-0 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
            {title}
          </h3>
        </div>

        {/* A drawn switch, not a bare native checkbox. The reason is legibility:
            the unchecked default meant "pacing is ON", so a grey empty box read as
            a disabled feature rather than a control awaiting a click. Drawing the
            track, naming the state in words, and making the whole pill the hit
            target removes that ambiguity. */}
        <button
          type="button"
          role="switch"
          aria-checked={visuallyOn}
          aria-label="Use all credits without pacing"
          // ON means "use all credits", i.e. NOT gated, the same inversion the
          // checkbox carried, kept so the control's own semantics stay obvious:
          // on = the windows are off.
          //
          // A BLOCKED (Free) switch is deliberately still clickable: clicking is
          // how a Free user finds out the control needs Basic. It opens the
          // explanation and writes nothing.
          onClick={() => (blocked ? setInfo(true) : requestToggle(!gated))}
          // Locked disables the control in BOTH positions: the mode cannot change
          // until the weekly reset, so leaving it live would only produce a 400.
          // Not applied when blocked, since there is nothing to lock for an
          // account that cannot switch at all.
          disabled={saving || !token || (locked && !blocked)}
          className={`group flex min-h-9 shrink-0 items-center gap-3 rounded-[10px] border px-3 py-2 text-left transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--warn-line)] disabled:cursor-not-allowed disabled:opacity-50 ${
            visuallyOn
              ? 'border-[var(--warn-line)] bg-[var(--warn-tint)] hover:border-[var(--warn)]'
              : 'border-[var(--hairline)] bg-[var(--canvas-3)] hover:border-[var(--hairline-soft)]'
          }`}
        >
          <span
            className={`relative inline-flex h-7 w-[52px] shrink-0 items-center rounded-full border transition-colors duration-200 ${
              visuallyOn
                ? 'border-[var(--warn)] bg-[var(--warn)]'
                : 'border-[var(--hairline)] bg-[var(--canvas)]'
            }`}
          >
            <span
              className={`absolute left-[3px] h-5 w-5 rounded-full transition-transform duration-200 ${
                visuallyOn
                  ? 'translate-x-[26px] bg-[var(--canvas)]'
                  : 'translate-x-0 bg-[var(--mute)]'
              }`}
            />
          </span>

          <span className="min-w-0">
            {/* The long label is for roomier screens. On a phone the one-line
                sub-label below carries the state, so nothing is lost. */}
            <span className="hidden items-center gap-1.5 text-[12px] font-mono font-semibold text-[var(--ink-strong)] sm:flex">
              {saving ? 'Saving…' : 'Use all credits'}
              {saving && <Loader2 size={12} className="animate-spin text-[var(--mute)]" />}
            </span>
            <span className="block text-[10px] font-mono text-[var(--mute)] sm:mt-0.5">
              {/* Naming both states in words is what stops the switch position from
                  having to be decoded, including why it is unavailable. */}
              {blocked
                ? 'Needs Basic'
                : locked
                  ? `Locked until ${lockDate}`
                  : gated
                    ? 'Pacing on, resets weekly'
                    : 'Pacing off, spend freely'}
              {saving && <Loader2 size={12} className="ml-1 inline animate-spin sm:hidden" />}
            </span>
          </span>
        </button>
      </div>

      {/* The copy spans the card beneath the header row, so it can use the full
          width without competing with the switch for the same line. */}
      <p className="m-0 mt-2 max-w-2xl text-[13px] leading-[1.5] text-[var(--mute)]">
        {blocked
          ? 'Free uses your own API keys, so there are no monthly credits to pace. Turning pacing off comes with Basic and higher.'
          : gated
            ? `Weekly pacing is on.${
                perSession != null
                  ? ` Up to ${perSession.toLocaleString()} credits every ${sessionHours}h.`
                  : ''
              }${perWeek != null ? ` ${perWeek.toLocaleString()} credits every 7-day week.` : ''} Reaching either limit pauses new requests until it resets.`
            : 'Use all credits mode is on. Your remaining monthly allowance is available at once with no session or weekly limits.'}
      </p>
      {paced && (
        <p className="m-0 mt-1 hidden max-w-2xl text-[12px] leading-[1.45] text-[var(--mute)] sm:block">
          {gated
            ? 'Weekly mode resets every 7 days from your billing start date. Switching to Use all credits moves you onto your remaining monthly credits until renewal.'
            : 'Weekly and session pacing will resume automatically on your next renewal.'}
        </p>
      )}

      {/* Confirmation dialog before switching to full_credits (one-way until next renewal). */}
      {confirming && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pacing-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5">
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-[var(--warn)]" aria-hidden />
              <h3
                id="pacing-confirm-title"
                className="m-0 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]"
              >
                Switch to Use all credits?
              </h3>
            </div>
            <p className="m-0 mt-2 text-[13px] leading-[1.5] text-[var(--mute)]">
              Your 5-hour session and weekly limits will stop applying, and your account
              will use your remaining monthly credits calculated from your elapsed billing
              weeks and current week usage.
            </p>
            {preview && <FullCreditsPreviewBreakdown preview={preview} scope="personal" />}
            <p className="m-0 mt-3 text-[13px] leading-[1.5] text-[var(--warn)]">
              Warning: you cannot switch back to weekly pacing until your next renewal
              {renewalDate ? ` (${renewalDate})` : ''}. Buying or renewing a plan resets
              this immediately.
            </p>
            {error && (
              <p className="m-0 mt-3 font-mono text-[11px] text-[var(--danger)]">{error}</p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--body)] transition-colors hover:border-[var(--hairline-soft)] disabled:opacity-50"
                disabled={saving}
                onClick={() => setConfirming(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)] disabled:opacity-50"
                disabled={saving}
                onClick={() => void apply(false)}
              >
                {saving ? 'Saving…' : 'Yes, use all credits'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* A Free account clicked the switch. Nothing was written: this says what
          the control needs, and offers the way to get it. Rendered from the same
          component so there is no second copy of the card to keep in step. */}
      {info && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pacing-info-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5">
            <div className="flex items-center gap-2">
              <Gauge size={16} className="text-[var(--primary-text)]" aria-hidden />
              <h3
                id="pacing-info-title"
                className="m-0 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]"
              >
                Needs Basic or higher
              </h3>
            </div>
            <p className="m-0 mt-2 text-[13px] leading-[1.5] text-[var(--mute)]">
              This switch turns credit pacing off so you can spend your whole total at
              once. Free uses your own API keys and has no monthly credits, so there is
              no window to switch off. Free cannot use all credits this way.
            </p>
            <p className="m-0 mt-3 text-[13px] leading-[1.5] text-[var(--mute)]">
              Your Free plan is unchanged, including the 50 turns a day limit.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--body)] transition-colors hover:border-[var(--hairline-soft)]"
                onClick={() => setInfo(false)}
              >
                Got it
              </button>
              <Link
                href="/plans"
                className="inline-flex h-9 items-center justify-center gap-1 rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
              >
                See plans <span aria-hidden>→</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] px-3 py-2">
          <AlertCircle size={13} className="mt-0.5 shrink-0 text-[var(--danger)]" aria-hidden />
          <p className="m-0 font-mono text-[11px] text-[var(--danger)]">{error}</p>
        </div>
      )}

      {/* The windows are shown even when they are switched off: the counters keep
          moving either way, and hiding them would make turning pacing back on look
          like it had granted a fresh window. */}
      <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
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
            label={
              preview?.weekNumber
                ? `This week (Week ${preview.weekNumber} of 4)`
                : 'This week'
            }
            used={windows.weekUsedCredits ?? 0}
            cap={perWeek}
            resetSeconds={windows.weekResetSeconds}
            windowLabel="next week"
          />
        )}
      </div>

      {!gated && (
        <p className="m-0 mt-4 text-[12px] leading-[1.45] text-[var(--mute)]">
          Weekly pacing is locked off
          {lockDate
            ? ` until your next renewal on ${lockDate}.`
            : ' until your next renewal.'}
        </p>
      )}
    </div>
  )
}
