'use client'

/**
 * The billing panels: subscription state, the two credit balances, and history.
 *
 * # Why the two balances are always shown separately
 *
 * Subscription credit resets every period and disappears when the period ends; pay as
 * you go credit is permanent and survives cancellation, downgrade and expiry. Presenting
 * one merged "credits" number would hide the single most consequential fact about a
 * user's balance: which half they are about to lose. A combined total is shown too,
 * labelled as such, because it is what people ask for; it is never the only number on
 * screen.
 */
import Link from 'next/link'
import { BILLING_INTERVAL_META, normalizeBillingInterval } from '@/lib/plans'
import type {
  BillingOverview,
  BillingSubscriptionItem,
  InvoiceRow,
  LedgerRowV2,
  PaygHistoryRow,
} from '@/lib/billingApi'
import PacingSwitch from './PacingSwitch'

const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })
const money = (cents: number, currency = 'USD') =>
  `${currency === 'USD' ? '$' : `${currency} `}${(cents / 100).toFixed(2)}`
const date = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : 'None'
const dateTime = (iso: string) => new Date(iso).toLocaleString()

/** Days between now and an ISO date, floored at 0. */
function daysUntil(iso: string | null): number | null {
  if (!iso) return null
  const ms = Date.parse(iso) - Date.now()
  return Number.isNaN(ms) ? null : Math.max(0, Math.ceil(ms / 86_400_000))
}

/**
 * Turn a subscription status into something a customer can act on.
 *
 * The wording matters more than it looks. `past_due` and `grace_period` mean the user
 * still has full access. Telling them "expired" or showing a red banner would make
 * them think they had already lost it, which is both wrong and likely to lose the
 * customer.
 */
function statusCopy(s: BillingOverview['subscription']): {
  label: string
  tone: 'ok' | 'warn' | 'bad'
  detail: string | null
} {
  const effectiveEnd = s.termEnd ?? s.periodEnd
  switch (s.status) {
    case 'active':
      if (s.cancelAtPeriodEnd) {
        return {
          label: 'Active, ends at period end',
          tone: 'warn',
          detail: `You keep everything until ${date(effectiveEnd)}. Reactivate any time before then.`,
        }
      }
      // Nothing renews automatically any more, so an active plan is simply time-boxed: name the
      // date it lapses rather than letting "Active" imply it runs on by itself.
      return {
        label: 'Active',
        tone: 'ok',
        detail: effectiveEnd
          ? (s.billingMonths ?? 1) > 1
            ? `Your ${BILLING_INTERVAL_META[normalizeBillingInterval(s.billingInterval)].label.toLowerCase()} term ends ${date(effectiveEnd)}.`
            : `Your current period ends ${date(effectiveEnd)}.`
          : null,
      }
    case 'past_due': {
      const left = daysUntil(s.graceUntil)
      return {
        label: 'Payment failed, retrying',
        tone: 'warn',
        detail:
          'Your plan and credits are unaffected while we retry.' +
          (left != null ? ` You have ${left} day${left === 1 ? '' : 's'} to update payment.` : ''),
      }
    }
    case 'grace_period': {
      const left = daysUntil(s.graceUntil)
      return {
        label: 'Awaiting payment',
        tone: 'warn',
        detail:
          'You still have full access.' +
          (left != null
            ? ` Pay within ${left} day${left === 1 ? '' : 's'} to keep your plan.`
            : ''),
      }
    }
    case 'expired':
      return {
        label: 'Expired',
        tone: 'bad',
        detail: 'You are on the Free plan. Your purchased pay-as-you-go credits are unaffected.',
      }
    case 'canceled':
      return { label: 'Canceled', tone: 'bad', detail: 'Your purchased credits remain available.' }
    default:
      return { label: s.status, tone: 'warn', detail: null }
  }
}

const toneColor = {
  ok: 'var(--primary-text)',
  warn: 'var(--warn)',
  bad: 'var(--danger)',
} as const

export function SubscriptionPanel({
  overview,
  busy,
  onCancel,
  onReactivate,
  onCancelPendingChange,
  onRenew,
}: {
  overview: BillingOverview
  busy: boolean
  onCancel: () => void
  onReactivate: () => void
  onCancelPendingChange: () => void
  /** Jump to checkout with this plan pre-selected; payment is what extends the period. */
  onRenew: () => void
}) {
  const s = overview.subscription
  const copy = statusCopy(s)
  // Paid is a property of the PLAN, not of the balance: Free grants a monthly
  // credit allowance too, and counting it here offered Free users subscription
  // controls (cancel/reactivate) that do not apply to them.
  const isPaid = s.tier > 0

  return (
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
          {s.planName}
        </h2>
        <span
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] px-2 py-0.5 font-mono text-[11px] font-medium"
          style={{ color: toneColor[copy.tone] }}
        >
          <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
          {copy.label}
        </span>
      </div>
      {copy.detail && (
        <p className="mt-1.5 text-[13px] leading-[1.5] text-[var(--body)]">{copy.detail}</p>
      )}

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-[13px] sm:grid-cols-3">
        <div>
          <dt className="text-[var(--mute)]">Price</dt>
          <dd className="mt-0.5 text-[var(--ink)]">
            {s.priceCents > 0
              ? `${money(s.priceCents)}/month`
              : isPaid
                ? BILLING_INTERVAL_META[normalizeBillingInterval(s.billingInterval)].label
                : 'Free'}
          </dd>
        </div>
        {isPaid && (s.billingMonths ?? 1) > 1 && (
          <div>
            <dt className="text-[var(--mute)]">Billing cycle</dt>
            <dd className="mt-0.5 text-[var(--ink)]">
              {BILLING_INTERVAL_META[normalizeBillingInterval(s.billingInterval)].label} ({s.billingMonths} months)
            </dd>
          </div>
        )}
        <div>
          <dt className="text-[var(--mute)]">Billing period</dt>
          <dd className="mt-0.5 text-[var(--ink)]">
            {date(s.periodStart)} to {date(s.termEnd ?? s.periodEnd)}
          </dd>
        </div>
        <div>
          {/* Nothing renews automatically, so the term end is always an expiry. */}
          <dt className="text-[var(--mute)]">
            {(s.billingMonths ?? 1) > 1 ? 'Term ends' : 'Expires'}
          </dt>
          <dd className="mt-0.5 text-[var(--ink)]">{date(s.termEnd ?? s.periodEnd)}</dd>
        </div>
        {isPaid && (s.billingMonths ?? 1) > 1 && s.creditCycleEnd && (
          <div>
            <dt className="text-[var(--mute)]">Next credit refresh</dt>
            <dd className="mt-0.5 text-[var(--ink)]">{date(s.creditCycleEnd)}</dd>
          </div>
        )}
        <div>
          <dt className="text-[var(--mute)]">Payment method</dt>
          <dd className="mt-0.5 text-[var(--ink)]">
            {s.billingRail === 'stripe'
              ? 'Card'
              : s.billingRail === 'khqr'
                ? 'KHQR (renew manually)'
                : s.billingRail === 'aba'
                  ? 'ABA (renew manually)'
                  : s.billingRail === 'promo'
                    ? 'Promotional'
                    : 'None'}
          </dd>
        </div>
        {s.pendingPlanCode && (
          <div>
            <dt className="text-[var(--mute)]">Scheduled change</dt>
            <dd className="mt-0.5 text-[var(--ink)]">
              {s.pendingPlanCode} on {date(s.termEnd ?? s.periodEnd)}
            </dd>
          </div>
        )}
      </dl>

      {/*
        A pending downgrade is shown as its own dismissible notice rather than a
        field, because it is the one piece of state a user is most likely to have
        forgotten agreeing to.
      */}
      {s.pendingPlanCode && (
        <div className="mt-4 rounded-lg border border-[var(--warn-line)] bg-[var(--warn-tint)] p-3">
          <p className="text-[13px] leading-[1.5] text-[var(--body)]">
            You are scheduled to move to <strong className="text-[var(--ink-strong)]">{s.pendingPlanCode}</strong> on{' '}
            {date(s.termEnd ?? s.periodEnd)}. Until then you keep {s.planName} and all its credits.
          </p>
          <button
            type="button"
            onClick={onCancelPendingChange}
            disabled={busy}
            className="mt-1 inline-flex h-9 items-center rounded-[10px] px-3.5 text-[13px] font-medium text-[var(--primary-text)] transition-colors hover:bg-[var(--primary-tint)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Keep {s.planName} instead
          </button>
        </div>
      )}

      {isPaid && s.planCode !== 'free' && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {/*
            Early renewal: pay for the SAME plan again. The backend starts a fresh
            30-day period only once the payment confirms, so a failed or abandoned
            QR leaves the current period exactly as it is.
          */}
          <button
            type="button"
            onClick={onRenew}
            disabled={busy}
            className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Renew plan
          </button>
          <span className="text-[13px] leading-[1.5] text-[var(--mute)]">
            Pay now to start a fresh billing term. Nothing changes unless payment confirms.
          </span>
        </div>
      )}

      {isPaid && (
        <div className="mt-2 flex flex-wrap gap-2">
          {s.cancelAtPeriodEnd ? (
            <button
              type="button"
              onClick={onReactivate}
              disabled={busy}
              className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Reactivate
            </button>
          ) : (
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel at period end
            </button>
          )}
        </div>
      )}
    </section>
  )
}

export function AddonSubscriptionsPanel({
  addons,
  token,
  busy,
  onCancel,
  onReactivate,
  onCancelPendingChange,
  onRenew,
  onRefresh,
}: {
  addons: BillingSubscriptionItem[]
  token: string | null
  busy: boolean
  onCancel: (subscriptionId: number) => void
  onReactivate: (subscriptionId: number) => void
  onCancelPendingChange: (subscriptionId: number) => void
  onRenew: (planCode: string, billingInterval: string) => void
  onRefresh: () => void | Promise<void>
}) {
  if (addons.length === 0) return null

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
            Active add-ons ({addons.length})
          </h2>
          <p className="mt-0.5 text-[12.5px] leading-[1.5] text-[var(--mute)]">
            Each add-on works standalone or alongside a base plan, with its own dedicated monthly credit pool and billing cycle.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {addons.map((sub) => {
          const copy = statusCopy(sub)
          const pct =
            sub.credits.allocated > 0
              ? Math.min(100, (sub.credits.used / sub.credits.allocated) * 100)
              : 0
          const effectiveEnd = sub.termEnd ?? sub.periodEnd

          return (
            <article
              key={sub.id}
              className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
                    {sub.planName}
                  </h3>
                  <span className="rounded-full border border-[var(--primary-line)] bg-[var(--primary-tint)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--primary-text)]">
                    Add-on
                  </span>
                </div>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] px-2 py-0.5 font-mono text-[11px] font-medium"
                  style={{ color: toneColor[copy.tone] }}
                >
                  <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
                  {copy.label}
                </span>
              </div>

              {copy.detail && (
                <p className="mt-1.5 text-[13px] leading-[1.5] text-[var(--body)]">{copy.detail}</p>
              )}

              {/* Isolated add-on credit pool */}
              <div className="mt-4 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-3.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                    Dedicated add-on credits
                  </span>
                  <span className="font-mono text-[12px] tabular-nums text-[var(--mute)]">
                    {fmt(sub.credits.used)} used ({Math.round(pct)}%)
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-2">
                  <span className="font-mono text-[18px] font-semibold leading-6 tabular-nums text-[var(--ink-strong)]">
                    {fmt(sub.credits.remaining)}
                  </span>
                  <span className="text-[12.5px] text-[var(--mute)]">
                    of {fmt(sub.credits.allocated)} remaining this period
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--canvas-3)]">
                  <div
                    className="h-1.5 rounded-full"
                    style={{
                      width: `${pct}%`,
                      background: pct > 90 ? 'var(--danger)' : 'var(--primary)',
                    }}
                  />
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-[13px] sm:grid-cols-3">
                <div>
                  <dt className="text-[var(--mute)]">Price</dt>
                  <dd className="mt-0.5 text-[var(--ink)]">
                    {sub.priceCents > 0
                      ? `${money(sub.priceCents)}/month`
                      : BILLING_INTERVAL_META[normalizeBillingInterval(sub.billingInterval)].label}
                  </dd>
                </div>
                {(sub.billingMonths ?? 1) > 1 && (
                  <div>
                    <dt className="text-[var(--mute)]">Billing cycle</dt>
                    <dd className="mt-0.5 text-[var(--ink)]">
                      {BILLING_INTERVAL_META[normalizeBillingInterval(sub.billingInterval)].label} ({sub.billingMonths} months)
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-[var(--mute)]">
                    {(sub.billingMonths ?? 1) > 1 ? 'Term ends' : 'Expires'}
                  </dt>
                  <dd className="mt-0.5 text-[var(--ink)]">{date(effectiveEnd)}</dd>
                </div>
                {(sub.billingMonths ?? 1) > 1 && sub.creditCycleEnd && (
                  <div>
                    <dt className="text-[var(--mute)]">Next credit refresh</dt>
                    <dd className="mt-0.5 text-[var(--ink)]">{date(sub.creditCycleEnd)}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-[var(--mute)]">Payment method</dt>
                  <dd className="mt-0.5 text-[var(--ink)]">
                    {sub.billingRail === 'stripe'
                      ? 'Card'
                      : sub.billingRail === 'khqr'
                        ? 'KHQR (renew manually)'
                        : sub.billingRail === 'aba'
                          ? 'ABA (renew manually)'
                          : sub.billingRail === 'promo'
                            ? 'Promotional'
                            : 'None'}
                  </dd>
                </div>
              </dl>

              {sub.pendingPlanCode && (
                <div className="mt-4 rounded-lg border border-[var(--warn-line)] bg-[var(--warn-tint)] p-3">
                  <p className="text-[13px] leading-[1.5] text-[var(--body)]">
                    Scheduled to change to <strong className="text-[var(--ink-strong)]">{sub.pendingPlanCode}</strong> on{' '}
                    {date(effectiveEnd)}.
                  </p>
                  <button
                    type="button"
                    onClick={() => onCancelPendingChange(sub.id)}
                    disabled={busy}
                    className="mt-1 inline-flex h-9 items-center rounded-[10px] px-3.5 text-[13px] font-medium text-[var(--primary-text)] transition-colors hover:bg-[var(--primary-tint)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Keep {sub.planName} instead
                  </button>
                </div>
              )}

              {/* Independent add-on pacing control (renders only if the add-on sets weekly/session caps) */}
              {(sub.pacing?.creditsPerWeek != null || sub.pacing?.creditsPer5h != null) && (
                <div className="mt-4">
                  <PacingSwitch
                    token={token}
                    subscriptionId={sub.id}
                    title={`${sub.planName} pacing`}
                    limitMode={sub.limitMode}
                    lockedUntil={sub.limitModeLockedUntil}
                    periodEnd={sub.creditCycleEnd ?? sub.periodEnd}
                    canDisable={true}
                    windows={{
                      creditsPerWeek: sub.pacing.creditsPerWeek,
                      creditsPer5h: sub.pacing.creditsPer5h,
                      sessionWindowMinutes: sub.pacing.sessionWindowMinutes,
                    }}
                    preview={sub.pacing.fullCreditsPreview ?? null}
                    onChanged={onRefresh}
                  />
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRenew(sub.planCode, sub.billingInterval)}
                  disabled={busy}
                  className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Renew add-on
                </button>
                {sub.cancelAtPeriodEnd ? (
                  <button
                    type="button"
                    onClick={() => onReactivate(sub.id)}
                    disabled={busy}
                    className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Reactivate add-on
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onCancel(sub.id)}
                    disabled={busy}
                    className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel at period end
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

export function CreditsPanel({
  credits,
  addonCount = 0,
}: {
  credits: BillingOverview['credits']
  addonCount?: number
}) {
  const pct =
    credits.subscriptionAllocated > 0
      ? Math.min(100, (credits.subscriptionUsed / credits.subscriptionAllocated) * 100)
      : 0

  return (
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5">
      <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
        Credits
      </h2>

      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        {/* Subscription credit: resets, and does not carry over. */}
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
            Subscription credits
          </p>
          <p className="mt-1.5 font-mono text-[20px] font-semibold leading-6 tabular-nums text-[var(--ink-strong)]">
            {fmt(credits.subscriptionRemaining)}
          </p>
          <p className="mt-0.5 text-[13px] leading-[1.5] text-[var(--mute)]">
            of {fmt(credits.subscriptionAllocated)} this period
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--canvas-3)]">
            <div
              className="h-1.5 rounded-full"
              style={{
                width: `${pct}%`,
                background: pct > 90 ? 'var(--danger)' : 'var(--primary)',
              }}
            />
          </div>
          <p className="mt-2 text-[12px] leading-[1.5] text-[var(--mute)]">
            Resets to your plan&rsquo;s full allowance each period. Unused credits do not
            carry over.
          </p>
        </div>

        {/* Pay as you go: permanent. */}
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
            Pay as you go credits
          </p>
          <p className="mt-1.5 font-mono text-[20px] font-semibold leading-6 tabular-nums text-[var(--ink-strong)]">
            {fmt(credits.paygBalance)}
          </p>
          <p className="mt-0.5 text-[13px] leading-[1.5] text-[var(--mute)]">
            {fmt(credits.lifetimePaygPurchased)} purchased,{' '}
            {fmt(credits.lifetimePaygConsumed)} used
          </p>
          <p className="mt-2 text-[12px] leading-[1.5] text-[var(--mute)]">
            Never expire. Unaffected by renewals, plan changes or cancellation, and used
            only once your subscription credits run out.
          </p>
          {!credits.paygEnabled && (
            <p className="mt-2 text-[12px] leading-[1.5] text-[var(--warn)]">
              Your current plan cannot buy more. Existing credits stay spendable.
            </p>
          )}
        </div>
      </div>

      <p className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--hairline)] pt-3 text-[13px] leading-[1.5]">
        <span className="text-[var(--mute)]">
          {addonCount > 0 ? 'Base plan + PAYG available' : 'Total available'}
        </span>
        <strong className="font-mono font-semibold tabular-nums text-[var(--ink-strong)]">
          {fmt(credits.totalAvailable)}
        </strong>
      </p>
      {addonCount > 0 && (
        <p className="mt-1 text-[12px] leading-[1.5] text-[var(--mute)]">
          Add-on credit pools are tracked independently in your active add-ons section.
        </p>
      )}
    </section>
  )
}

/** Human wording for a ledger verb. The raw enum is developer-facing. */
const TXN_LABELS: Record<string, string> = {
  subscription_credit_granted: 'Plan credits granted',
  subscription_credit_reset: 'Plan credits renewed',
  subscription_credit_consumed: 'Used on AI requests',
  subscription_credit_expired: 'Unused plan credits expired',
  subscription_credit_upgraded: 'Extra credits from upgrade',
  subscription_expired: 'Subscription ended',
  payg_credit_purchased: 'Credits purchased',
  payg_credit_consumed: 'Used on AI requests',
  payg_credit_refunded: 'Credits refunded',
  team_credit_allocated: 'Team credits allocated',
  team_credit_consumed: 'Team credits used',
  credit_adjustment: 'Manual adjustment',
  refund: 'Refund',
  promotional_credit: 'Bonus credits',
}

export function LedgerTable({ rows }: { rows: LedgerRowV2[] }) {
  if (rows.length === 0) {
    return <p className="text-[13px] leading-[1.5] text-[var(--mute)]">No credit activity yet.</p>
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b border-[var(--hairline)]">
            <th className="py-2 pr-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              When
            </th>
            <th className="py-2 pr-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Activity
            </th>
            <th className="py-2 pr-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Type
            </th>
            <th className="py-2 pr-4 text-right font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Change
            </th>
            <th className="py-2 text-right font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Balance after
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-[var(--hairline)]">
              <td className="whitespace-nowrap py-2 pr-4 text-[var(--mute)]">
                {dateTime(r.createdAt)}
              </td>
              <td className="py-2 pr-4 text-[var(--body)]">{TXN_LABELS[r.txnType] ?? r.txnType}</td>
              <td className="py-2 pr-4 text-[var(--mute)]">
                {r.creditType === 'subscription'
                  ? 'Plan'
                  : r.creditType === 'promotional'
                    ? 'Bonus'
                    : 'Pay as you go'}
              </td>
              <td
                className="py-2 pr-4 text-right font-mono tabular-nums"
                style={{ color: r.credits < 0 ? 'var(--danger)' : 'var(--primary-text)' }}
              >
                {r.credits > 0 ? '+' : ''}
                {fmt(r.credits)}
              </td>
              <td className="py-2 text-right font-mono tabular-nums text-[var(--body)]">
                {fmt(r.balanceAfter)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function PaygHistoryTable({ rows }: { rows: PaygHistoryRow[] }) {
  if (rows.length === 0)
    return <p className="text-[13px] leading-[1.5] text-[var(--mute)]">No purchases yet.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b border-[var(--hairline)]">
            <th className="py-2 pr-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              When
            </th>
            <th className="py-2 pr-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Credits
            </th>
            <th className="py-2 pr-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Paid
            </th>
            <th className="py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Method
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-[var(--hairline)]">
              <td className="whitespace-nowrap py-2 pr-4 text-[var(--mute)]">
                {dateTime(r.createdAt)}
              </td>
              <td className="py-2 pr-4 font-mono tabular-nums text-[var(--body)]">
                {r.credits > 0 ? '+' : ''}
                {fmt(r.credits)}
              </td>
              <td className="py-2 pr-4 text-[var(--body)]">
                {r.promotional ? (
                  <span className="text-[var(--mute)]">Bonus</span>
                ) : r.amountCents != null ? (
                  money(r.amountCents)
                ) : (
                  'None'
                )}
              </td>
              <td className="py-2 text-[var(--mute)]">{r.source}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Status colors for an invoice row, in tokens only. */
function invoiceStatusColor(status: string): string {
  switch (status) {
    case 'paid':
      return 'var(--primary-text)'
    case 'open':
      return 'var(--warn)'
    case 'refunded':
      return 'var(--mute)'
    default:
      return 'var(--danger)'
  }
}

export function InvoicesTable({
  rows,
  onDownload,
}: {
  rows: InvoiceRow[]
  /**
   * When provided, a Receipt column is added with a per-row "Download" button.
   * The table stays presentational: it hands the row straight back rather than
   * knowing how the PDF is fetched.
   */
  onDownload?: (invoice: InvoiceRow) => void
}) {
  if (rows.length === 0)
    return <p className="text-[13px] leading-[1.5] text-[var(--mute)]">No invoices yet.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <thead>
          <tr className="border-b border-[var(--hairline)]">
            <th className="py-2 pr-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Number
            </th>
            <th className="py-2 pr-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Issued
            </th>
            <th className="py-2 pr-4 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              For
            </th>
            <th className="py-2 pr-4 text-right font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Amount
            </th>
            <th className="py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Status
            </th>
            {onDownload && (
              <th className="py-2 text-right font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                Receipt
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((i) => (
            <tr key={i.id} className="border-t border-[var(--hairline)]">
              <td className="py-2 pr-4 font-mono text-xs">
                {/* The document itself is a page now; the download button beside
                    it stays optional for people who want the PDF immediately. */}
                <Link
                  href={`/dashboard/invoices/${i.id}`}
                  className="text-[var(--ink)] underline decoration-[var(--hairline-soft)] underline-offset-2 hover:text-[var(--primary-text)] hover:decoration-[var(--primary-text)]"
                >
                  {i.number}
                </Link>
              </td>
              <td className="whitespace-nowrap py-2 pr-4 text-[var(--mute)]">
                {date(i.issuedAt)}
              </td>
              <td className="py-2 pr-4 text-[var(--body)]">
                {i.kind === 'credit_note'
                  ? 'Refund'
                  : i.kind === 'proration'
                    ? 'Plan upgrade'
                    : i.kind === 'payg'
                      ? 'Credit purchase'
                      : 'Subscription'}
              </td>
              <td className="py-2 pr-4 text-right font-mono tabular-nums text-[var(--ink)]">
                {/* A credit note is money going BACK, so it reads as negative even
                    though it is stored positive with the sign carried by `kind`. */}
                {i.kind === 'credit_note' ? '-' : ''}
                {money(i.totalCents, i.currency)}
              </td>
              <td className="py-2">
                <span
                  className="font-mono text-xs capitalize"
                  style={{ color: invoiceStatusColor(i.status) }}
                >
                  {i.status}
                </span>
                {i.amountRefundedCents > 0 && i.status !== 'refunded' && (
                  <span className="ml-1 text-[var(--mute)]">
                    ({money(i.amountRefundedCents, i.currency)} refunded)
                  </span>
                )}
              </td>
              {onDownload && (
                <td className="py-2 text-right">
                  <button
                    type="button"
                    onClick={() => onDownload(i)}
                    className="inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
                  >
                    Download
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
