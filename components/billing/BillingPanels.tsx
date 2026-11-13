'use client'

/**
 * The billing panels: subscription state, the two credit balances, and history.
 *
 * # Why the two balances are always shown separately
 *
 * Subscription credit resets every period and disappears when the period ends; PAYG
 * credit is permanent and survives cancellation, downgrade and expiry. Presenting one
 * merged "credits" number would hide the single most consequential fact about a user's
 * balance — which half they are about to lose. A combined total is shown too, labelled
 * as such, because it is what people ask for; it is never the only number on screen.
 */
import Link from 'next/link'
import type {
  BillingOverview,
  InvoiceRow,
  LedgerRowV2,
  PaygHistoryRow,
} from '@/lib/billingApi'

const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })
const money = (cents: number, currency = 'USD') =>
  `${currency === 'USD' ? '$' : `${currency} `}${(cents / 100).toFixed(2)}`
const date = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—'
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
 * still has full access — telling them "expired" or showing a red banner would make
 * them think they had already lost it, which is both wrong and likely to lose the
 * customer.
 */
function statusCopy(s: BillingOverview['subscription']): {
  label: string
  tone: 'ok' | 'warn' | 'bad'
  detail: string | null
} {
  switch (s.status) {
    case 'active':
      if (s.cancelAtPeriodEnd) {
        return {
          label: 'Active — ends at period end',
          tone: 'warn',
          detail: `You keep everything until ${date(s.periodEnd)}. Reactivate any time before then.`,
        }
      }
      // Nothing renews automatically any more, so an active plan is simply time-boxed: name the
      // date it lapses rather than letting "Active" imply it runs on by itself.
      return {
        label: 'Active',
        tone: 'ok',
        detail: s.periodEnd ? `Your current period ends ${date(s.periodEnd)}.` : null,
      }
    case 'past_due': {
      const left = daysUntil(s.graceUntil)
      return {
        label: 'Payment failed — retrying',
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

const toneColor = { ok: '#16a34a', warn: '#d97706', bad: '#dc2626' } as const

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
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">{s.planName}</h2>
        <span style={{ color: toneColor[copy.tone] }} className="text-sm font-medium">
          {copy.label}
        </span>
      </div>
      {copy.detail && <p className="mt-1 text-sm opacity-70">{copy.detail}</p>}

      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
        <div>
          <dt className="opacity-60">Price</dt>
          <dd>{s.priceCents > 0 ? `${money(s.priceCents)}/month` : 'Free'}</dd>
        </div>
        <div>
          <dt className="opacity-60">Billing period</dt>
          <dd>
            {date(s.periodStart)} – {date(s.periodEnd)}
          </dd>
        </div>
        <div>
          {/* Nothing renews automatically, so the period end is always an expiry. */}
          <dt className="opacity-60">Expires</dt>
          <dd>{date(s.periodEnd)}</dd>
        </div>
        <div>
          <dt className="opacity-60">Payment method</dt>
          <dd>
            {s.billingRail === 'stripe'
              ? 'Card'
              : s.billingRail === 'khqr'
                ? 'KHQR (renew manually)'
                : s.billingRail === 'aba'
                  ? 'ABA (renew manually)'
                  : s.billingRail === 'promo'
                    ? 'Promotional'
                    : '—'}
          </dd>
        </div>
        {s.pendingPlanCode && (
          <div>
            <dt className="opacity-60">Scheduled change</dt>
            <dd>
              → {s.pendingPlanCode} on {date(s.periodEnd)}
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
        <div className="mt-4 rounded border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          <p>
            You are scheduled to move to <strong>{s.pendingPlanCode}</strong> on{' '}
            {date(s.periodEnd)}. Until then you keep {s.planName} and all its credits.
          </p>
          <button
            type="button"
            onClick={onCancelPendingChange}
            disabled={busy}
            className="mt-2 underline disabled:opacity-50"
          >
            Keep {s.planName} instead
          </button>
        </div>
      )}

      {isPaid && s.planCode !== 'free' && (
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          {/*
            Early renewal: pay for the SAME plan again. The backend starts a fresh
            30-day period only once the payment confirms, so a failed or abandoned
            QR leaves the current period exactly as it is.
          */}
          <button
            type="button"
            onClick={onRenew}
            disabled={busy}
            className="rounded-md bg-[var(--primary)] px-4 py-1.5 font-semibold text-[var(--on-primary)] hover:bg-[var(--primary-soft)] disabled:opacity-50"
          >
            Renew plan
          </button>
          <span className="opacity-60">
            Pay now to start a new 30-day period. Nothing changes unless payment confirms.
          </span>
        </div>
      )}

      {isPaid && (
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          {s.cancelAtPeriodEnd ? (
            <button
              type="button"
              onClick={onReactivate}
              disabled={busy}
              className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-1.5 disabled:opacity-50"
            >
              Reactivate
            </button>
          ) : (
            <button
              type="button"
              onClick={onCancel}
              disabled={busy}
              className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-1.5 disabled:opacity-50"
            >
              Cancel at period end
            </button>
          )}
        </div>
      )}
    </section>
  )
}

export function CreditsPanel({ credits }: { credits: BillingOverview['credits'] }) {
  const pct =
    credits.subscriptionAllocated > 0
      ? Math.min(100, (credits.subscriptionUsed / credits.subscriptionAllocated) * 100)
      : 0

  return (
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5">
      <h2 className="text-lg font-semibold">Credits</h2>

      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        {/* Subscription credit — resets, and does not carry over. */}
        <div>
          <p className="text-sm opacity-60">Subscription credits</p>
          <p className="text-2xl font-semibold">{fmt(credits.subscriptionRemaining)}</p>
          <p className="text-xs opacity-60">
            of {fmt(credits.subscriptionAllocated)} this period
          </p>
          <div className="mt-2 h-1.5 w-full rounded bg-[var(--canvas-3)]">
            <div
              className="h-1.5 rounded"
              style={{ width: `${pct}%`, background: pct > 90 ? '#dc2626' : '#3b82f6' }}
            />
          </div>
          <p className="mt-2 text-xs opacity-50">
            Resets to your plan&rsquo;s full allowance each period. Unused credits do not
            carry over.
          </p>
        </div>

        {/* PAYG — permanent. */}
        <div>
          <p className="text-sm opacity-60">Pay-as-you-go credits</p>
          <p className="text-2xl font-semibold">{fmt(credits.paygBalance)}</p>
          <p className="text-xs opacity-60">
            {fmt(credits.lifetimePaygPurchased)} purchased ·{' '}
            {fmt(credits.lifetimePaygConsumed)} used
          </p>
          <p className="mt-2 text-xs opacity-50">
            Never expire. Unaffected by renewals, plan changes or cancellation, and used
            only once your subscription credits run out.
          </p>
          {!credits.paygEnabled && (
            <p className="mt-2 text-xs text-amber-500">
              Your current plan cannot buy more — existing credits stay spendable.
            </p>
          )}
        </div>
      </div>

      <p className="mt-4 border-t border-[var(--hairline)] pt-3 text-sm">
        <span className="opacity-60">Total available: </span>
        <strong>{fmt(credits.totalAvailable)}</strong>
      </p>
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
    return <p className="text-sm opacity-50">No credit activity yet.</p>
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="opacity-60">
          <tr>
            <th className="py-2 pr-4 font-normal">When</th>
            <th className="py-2 pr-4 font-normal">Activity</th>
            <th className="py-2 pr-4 font-normal">Type</th>
            <th className="py-2 pr-4 text-right font-normal">Change</th>
            <th className="py-2 text-right font-normal">Balance after</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-[var(--hairline)]">
              <td className="py-2 pr-4 whitespace-nowrap opacity-70">{dateTime(r.createdAt)}</td>
              <td className="py-2 pr-4">{TXN_LABELS[r.txnType] ?? r.txnType}</td>
              <td className="py-2 pr-4 opacity-60">
                {r.creditType === 'subscription'
                  ? 'Plan'
                  : r.creditType === 'promotional'
                    ? 'Bonus'
                    : 'Pay-as-you-go'}
              </td>
              <td
                className="py-2 pr-4 text-right tabular-nums"
                style={{ color: r.credits < 0 ? '#dc2626' : '#16a34a' }}
              >
                {r.credits > 0 ? '+' : ''}
                {fmt(r.credits)}
              </td>
              <td className="py-2 text-right tabular-nums opacity-70">{fmt(r.balanceAfter)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function PaygHistoryTable({ rows }: { rows: PaygHistoryRow[] }) {
  if (rows.length === 0) return <p className="text-sm opacity-50">No purchases yet.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="opacity-60">
          <tr>
            <th className="py-2 pr-4 font-normal">When</th>
            <th className="py-2 pr-4 font-normal">Credits</th>
            <th className="py-2 pr-4 font-normal">Paid</th>
            <th className="py-2 font-normal">Method</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-[var(--hairline)]">
              <td className="py-2 pr-4 whitespace-nowrap opacity-70">{dateTime(r.createdAt)}</td>
              <td className="py-2 pr-4 tabular-nums">
                {r.credits > 0 ? '+' : ''}
                {fmt(r.credits)}
              </td>
              <td className="py-2 pr-4">
                {r.promotional ? (
                  <span className="opacity-60">Bonus</span>
                ) : r.amountCents != null ? (
                  money(r.amountCents)
                ) : (
                  '—'
                )}
              </td>
              <td className="py-2 opacity-60">{r.source}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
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
  if (rows.length === 0) return <p className="text-sm opacity-50">No invoices yet.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="opacity-60">
          <tr>
            <th className="py-2 pr-4 font-normal">Number</th>
            <th className="py-2 pr-4 font-normal">Issued</th>
            <th className="py-2 pr-4 font-normal">For</th>
            <th className="py-2 pr-4 text-right font-normal">Amount</th>
            <th className="py-2 font-normal">Status</th>
            {onDownload && <th className="py-2 font-normal">Receipt</th>}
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
                  className="underline decoration-[var(--hairline-soft)] underline-offset-2 hover:text-[var(--primary-text)] hover:decoration-[var(--primary-text)]"
                >
                  {i.number}
                </Link>
              </td>
              <td className="py-2 pr-4 whitespace-nowrap opacity-70">{date(i.issuedAt)}</td>
              <td className="py-2 pr-4">
                {i.kind === 'credit_note'
                  ? 'Refund'
                  : i.kind === 'proration'
                    ? 'Plan upgrade'
                    : i.kind === 'payg'
                      ? 'Credit purchase'
                      : 'Subscription'}
              </td>
              <td className="py-2 pr-4 text-right tabular-nums">
                {/* A credit note is money going BACK, so it reads as negative even
                    though it is stored positive with the sign carried by `kind`. */}
                {i.kind === 'credit_note' ? '-' : ''}
                {money(i.totalCents, i.currency)}
              </td>
              <td className="py-2">
                <span
                  style={{
                    color:
                      i.status === 'paid'
                        ? '#16a34a'
                        : i.status === 'open'
                          ? '#d97706'
                          : i.status === 'refunded'
                            ? '#6b7280'
                            : '#dc2626',
                  }}
                >
                  {i.status}
                </span>
                {i.amountRefundedCents > 0 && i.status !== 'refunded' && (
                  <span className="ml-1 text-xs opacity-60">
                    ({money(i.amountRefundedCents, i.currency)} refunded)
                  </span>
                )}
              </td>
              {onDownload && (
                <td className="py-2">
                  <button
                    type="button"
                    onClick={() => onDownload(i)}
                    className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-2 py-0.5 text-xs text-[var(--ink)] hover:border-[var(--hairline-soft)]"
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
