'use client'
export const dynamic = 'force-dynamic'

/**
 * Credits: pay as you go balance, history, and top up.
 *
 * Composed from the existing surfaces, not copied from the old tabbed
 * dashboard:
 *  - `CreditsPanel`, `LedgerTable`, `PaygHistoryTable` render the v2 billing
 *    reads (`/billing/overview`, `/billing/ledger`, `/billing/payg/history`).
 *  - The top-up rail is the same contract the dashboard's top-up tab used:
 *    POST /payments/topup-khqr with `{ credits, method }`. `'aba'` returns a
 *    KHQR payload rendered by `KhqrCard`; the card rails reuse the same
 *    endpoint through `payWithCard` (method:'stripe' or 'dodo'). Either way
 *    the page polls GET /payments/:id/status every 3s until a terminal
 *    status, then refreshes the balances.
 *  - The rate row ($ per credits, minimum) comes from the gateway's live
 *    /v1/credits when reachable, falling back to GET /me/entitlements for the
 *    balance and monthly credit config.
 *
 * Auth: gate on `!token` only. `useCardRailsEnabled`/`useCardReturnPoll`
 * receive `token` directly (defect B-1: the old pages passed
 * `status === 'authenticated' ? token : null`, which is always null for
 * email/password users and silently disabled the card rail).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { apiUrl, gatewayUrl } from '@/lib/config'
import { cardTaxCents, formatBpsPercent } from '@/lib/cardTax'
import { useCustomer } from '@/lib/useCustomer'
import KhqrCard from '@/components/KhqrCard'
import {
  payWithCard,
  useCardRailsEnabled,
  useCardReturnPoll,
  type CardRail,
} from '@/lib/stripeCheckout'
import { LedgerTable, PaygHistoryTable } from '@/components/billing/BillingPanels'
import styles from './credits.module.css'
import {
  activeAddonSubscriptionsOf,
  billingApi,
  type BillingOverview,
  type LedgerRowV2,
  type PaygHistoryRow,
} from '@/lib/billingApi'
import {
  Button,
  EmptyState,
  PageHeader,
  Pill,
  Skeleton,
  Surface,
} from '@/components/app/ui'
import { TraceSteps } from '@/components/app/Relay'

/** POST /payments/topup-khqr (method 'aba'): same shape the dashboard tab parsed. */
interface TopupKhqr {
  paymentId: number
  credits: number
  amountCents: number
  currency: string
  qr: string
  md5: string
}

/** GET /me/entitlements: only the credit fields this page surfaces. */
interface Entitlements {
  plan: { code: string; name: string }
  creditAllowance: { creditsPerPeriod: number | null; topUpEnabled: boolean }
  creditConfig: { baselineCreditsPer1M: number; tokensPerCredit: number }
  topupBalance: number
}

/** Gateway /v1/credits: only the pricing/balance fields this page needs. */
interface GatewayPricing {
  topupBalance: number
  topUpEnabled: boolean
  creditsPerDollar: number
  minTopupCents: number
}

/** GET /payments/:id/status: only what the poll branches on. */
interface PaymentStatus {
  status: 'pending' | 'paid' | 'failed' | 'expired' | 'canceled' | 'refunded'
}

const PRESET_DOLLARS = [5, 10, 25, 50]
const FAILED_STATUSES = ['failed', 'expired', 'canceled', 'refunded']

const BODY = 'text-[13px] leading-[1.5] text-[var(--body)]'

export default function CreditsPage() {
  const { token, ready, authError } = useCustomer()

  // v2 billing reads (credits / ledger / purchases).
  const [overview, setOverview] = useState<BillingOverview | null>(null)
  const [ledger, setLedger] = useState<LedgerRowV2[]>([])
  const [purchases, setPurchases] = useState<PaygHistoryRow[]>([])
  const [billingError, setBillingError] = useState('')

  // Balance + pricing config.
  const [ent, setEnt] = useState<Entitlements | null>(null)
  const [pricing, setPricing] = useState<GatewayPricing | null>(null)

  // Top-up rail state.
  const [dollars, setDollars] = useState(5)
  const [khqr, setKhqr] = useState<TopupKhqr | null>(null)
  const [paid, setPaid] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // Admin-set card tax (Dodo/Visa only), in basis points. Display-only mirror of
  // the server's charge math; 0 until a top-up quote confirms a rate.
  const [cardTaxBps, setCardTaxBps] = useState(0)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const payButtonRef = useRef<HTMLButtonElement>(null)
  const khqrPanelRef = useRef<HTMLDivElement>(null)

  // Focus moves into the KHQR panel when the rail opens (the card is the next
  // action) and returns to the pay button when it is cancelled.
  useEffect(() => {
    if (khqr) khqrPanelRef.current?.focus()
  }, [khqr])

  // B-1: the token, not the NextAuth status, drives the card rails.
  const rails = useCardRailsEnabled(token)
  const cardReturn = useCardReturnPoll(token)

  // The tax rate lives in the backend's top-up quote (the gateway /v1/credits
  // does not carry it), so read it from the quote whenever the Dodo rail is on,
  // including when gateway pricing succeeded in loadBalances. Best effort: a
  // failed read just leaves the pre-tax display, and the server still charges
  // the correct total at checkout.
  useEffect(() => {
    if (!token || rails.dodo !== true) return
    let alive = true
    void (async () => {
      try {
        const res = await fetch(apiUrl('/payments/topup/quote'), {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok || !alive) return
        const q = (await res.json()) as { cardTaxBps?: number }
        if (alive) {
          setCardTaxBps(
            typeof q.cardTaxBps === 'number' && Number.isFinite(q.cardTaxBps)
              ? Math.max(0, q.cardTaxBps)
              : 0,
          )
        }
      } catch {
        /* display only: no tax line without a confirmed rate */
      }
    })()
    return () => {
      alive = false
    }
  }, [token, rails.dodo])

  const loadBalances = useCallback(async () => {
    if (!token) return
    const auth = { headers: { Authorization: `Bearer ${token}` } }
    // Best effort refresh: each source stands on its own so one flaky endpoint
    // cannot blank the rest of the page.
    try {
      const [o, l, p] = await Promise.all([
        billingApi.overview(token),
        billingApi.ledger(token, 50),
        billingApi.paygHistory(token, 50),
      ])
      setOverview(o)
      setLedger(l.rows)
      setPurchases(p.rows)
      setBillingError('')
    } catch (e) {
      setBillingError(e instanceof Error ? e.message : String(e))
    }
    let entData: Entitlements | null = null
    try {
      const entRes = await fetch(apiUrl('/me/entitlements'), auth)
      if (entRes.ok) {
        entData = (await entRes.json()) as Entitlements
        setEnt(entData)
      }
    } catch {
      /* silent: the balances above already render */
    }
    // Pricing: prefer the gateway's live rate. When it is unreachable (dev
    // without it, or an outage) fall back to the backend owned top-up quote so
    // the pay buttons stay usable instead of disabling the whole top-up flow.
    let priced = false
    try {
      const cr = await fetch(gatewayUrl('/v1/credits'), auth)
      if (cr.ok) {
        const g = (await cr.json()) as GatewayPricing
        setPricing({
          topupBalance: g.topupBalance,
          topUpEnabled: g.topUpEnabled,
          creditsPerDollar: g.creditsPerDollar,
          minTopupCents: g.minTopupCents,
        })
        priced = true
      }
    } catch {
      /* gateway unreachable: fall back to the backend quote below */
    }
    if (!priced) {
      try {
        const q = await fetch(apiUrl('/payments/topup/quote'), auth)
        if (q.ok) {
          const b = (await q.json()) as {
            enabled: boolean
            rateCreditsPerDollar: number
            minTopupCents: number
            cardTaxBps?: number
          }
          setPricing({
            topupBalance: entData?.topupBalance ?? 0,
            topUpEnabled: b.enabled,
            creditsPerDollar: b.rateCreditsPerDollar,
            minTopupCents: b.minTopupCents,
          })
          setCardTaxBps(
            typeof b.cardTaxBps === 'number' && Number.isFinite(b.cardTaxBps)
              ? Math.max(0, b.cardTaxBps)
              : 0,
          )
        } else {
          setPricing(null)
        }
      } catch {
        setPricing(null)
      }
    }
  }, [token])

  useEffect(() => {
    if (!token) return
    void loadBalances()
  }, [token, loadBalances])

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }
  useEffect(() => () => stopPolling(), [])

  // Card redirect return (Stripe or Dodo): the shared return poll resolves the
  // stashed paymentId on this page too. Confirm and refresh like the QR path does.
  useEffect(() => {
    if (cardReturn.status === 'paid') {
      setPaid(true)
      setKhqr(null)
      void loadBalances()
    } else if (cardReturn.status && FAILED_STATUSES.includes(cardReturn.status)) {
      setError(`Card payment ${cardReturn.status}. Please start a new payment.`)
      setKhqr(null)
    }
  }, [cardReturn.status, loadBalances])

  const creditsPerDollar = pricing?.creditsPerDollar ?? 0
  const minTopupCents = pricing?.minTopupCents ?? 100
  const minDollars = Math.max(0.01, minTopupCents / 100)
  const topupCredits = Math.floor(dollars * creditsPerDollar)
  const topupBalance = pricing?.topupBalance ?? ent?.topupBalance ?? 0
  const topUpEnabled = pricing?.topUpEnabled ?? ent?.creditAllowance.topUpEnabled ?? false
  // Card tax display math: the same formula the server charges on the Dodo rail.
  // KHQR (and Stripe) keep the pre-tax amount.
  const topupSubtotalCents = Math.round(dollars * 100)
  const topupTaxCents = cardTaxCents(topupSubtotalCents, cardTaxBps)
  const topupTotalCents = topupSubtotalCents + topupTaxCents
  const showCardTax = rails.dodo === true && cardTaxBps > 0
  const dodoLabel = showCardTax
    ? `Pay $${(topupTotalCents / 100).toFixed(2)} with card${rails.stripe ? ' (Dodo)' : ''}`
    : rails.stripe
      ? 'Pay with card (Dodo)'
      : 'Pay with card'

  function resetCheckout() {
    setError('')
    setKhqr(null)
    setPaid(false)
    stopPolling()
  }

  async function buyCreditsKhqr() {
    if (!token || topupCredits <= 0) return
    resetCheckout()
    setBusy(true)
    try {
      const res = await fetch(apiUrl('/payments/topup-khqr'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ credits: topupCredits, method: 'aba' }),
      })
      if (!res.ok) {
        const e = (await res.json()) as { message?: string }
        setError(e.message ?? `Error ${res.status}`)
        return
      }
      const data = (await res.json()) as TopupKhqr
      setKhqr(data)
      pollRef.current = setInterval(async () => {
        try {
          const sres = await fetch(apiUrl(`/payments/${data.paymentId}/status`), {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (!sres.ok) return
          const s = (await sres.json()) as PaymentStatus
          if (s.status === 'paid') {
            stopPolling()
            setPaid(true)
            setKhqr(null)
            void loadBalances()
          } else if (FAILED_STATUSES.includes(s.status)) {
            stopPolling()
            setKhqr(null)
            setError(`Payment ${s.status}. Please start a new ABA payment.`)
          }
        } catch {
          /* transient: keep polling */
        }
      }, 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  async function buyCreditsCard(rail: CardRail = 'stripe') {
    if (!token || topupCredits <= 0) return
    resetCheckout()
    setBusy(true)
    try {
      await payWithCard('/payments/topup-khqr', { credits: topupCredits }, token, rail)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  if (!ready) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Dashboard"
          title="Credits"
          description="Pay as you go balance, top ups, and credit history, separate from your plan credits."
        />
        <Skeleton h={120} />
        <Skeleton h={240} />
      </div>
    )
  }

  if (authError) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Dashboard" title="Credits" />
        <Surface className="p-4 sm:p-5">
          <p className="text-[13px] leading-[1.5] text-[var(--danger)]">{authError}</p>
        </Surface>
      </div>
    )
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Dashboard" title="Credits" />
        <Surface className="p-4 sm:p-5">
          <p className={BODY}>Please sign in to view your credits.</p>
        </Surface>
      </div>
    )
  }

  // Display-only proportions for the balance meter, derived from real reads.
  const planAllocated = overview?.credits.subscriptionAllocated ?? 0
  const planUsed = overview?.credits.subscriptionUsed ?? 0
  const planRemaining = overview?.credits.subscriptionRemaining ?? 0
  const paygBalance = overview?.credits.paygBalance ?? 0
  const planMeterPct =
    planAllocated > 0 ? Math.min(100, Math.max(0, (planUsed / planAllocated) * 100)) : 0
  const poolCapacity = planAllocated + paygBalance
  const usedShare = poolCapacity > 0 ? Math.min(100, (planUsed / poolCapacity) * 100) : 0
  const leftShare = poolCapacity > 0 ? Math.min(100, (planRemaining / poolCapacity) * 100) : 0
  const paygShare = poolCapacity > 0 ? Math.min(100, (paygBalance / poolCapacity) * 100) : 0
  const addonList = overview ? activeAddonSubscriptionsOf(overview) : []

  return (
    <div className={`${styles.page} space-y-6`}>
      <PageHeader
        eyebrow="Dashboard"
        title="Credits"
        description="Plan credits, top-up balance, and ledger."
        actions={<Pill tone={topUpEnabled ? 'positive' : 'default'} dot>{topUpEnabled ? 'Top up enabled' : 'Top up disabled'}</Pill>}
      />

      {/* Balance sheet: one number on top, then the two pools and the meter. */}
      {overview ? (
        <section className={styles.sheet} aria-label="Credit balance">
          <div className={styles.sheetGrid}>
            <div>
              <p className={styles.kicker}>Available now · {overview.subscription.planName}</p>
              <p className={styles.availRow}>
                <span className={styles.availNum}>
                  {overview.credits.totalAvailable.toLocaleString()}
                </span>
                <span className={styles.availUnit}>credits</span>
              </p>
              {poolCapacity > 0 && (
                <div
                  className={styles.meter}
                  role="img"
                  aria-label={`Plan credits: ${planUsed.toLocaleString()} used, ${planRemaining.toLocaleString()} left of ${planAllocated.toLocaleString()}. Top-up credits: ${paygBalance.toLocaleString()}.`}
                >
                  <span className={styles.segUsed} style={{ width: `${usedShare}%` }} />
                  <span className={styles.segPlan} style={{ width: `${leftShare}%` }} />
                  <span className={styles.segPayg} style={{ width: `${paygShare}%` }} />
                </div>
              )}
              <div className={styles.meterLegend}>
                <span>
                  <i className={`${styles.sw} ${styles.swUsed}`} aria-hidden="true" />
                  Plan used <b>{planUsed.toLocaleString()}</b>
                </span>
                <span>
                  <i className={`${styles.sw} ${styles.swPlan}`} aria-hidden="true" />
                  Plan left <b>{planRemaining.toLocaleString()}</b>
                </span>
                <span>
                  <i className={`${styles.sw} ${styles.swPayg}`} aria-hidden="true" />
                  Top-up <b>{paygBalance.toLocaleString()}</b>
                </span>
              </div>

              <dl className={styles.facts}>
                <div>
                  <dt>Rate</dt>
                  <dd>
                    {creditsPerDollar > 0 ? `${creditsPerDollar.toLocaleString()} / $1` : 'None'}
                    <span className={styles.factHint}>
                      {creditsPerDollar > 0 ? `min $${minDollars.toFixed(2)}` : 'Pricing unavailable'}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt>Monthly credits</dt>
                  <dd>
                    {ent?.creditAllowance.creditsPerPeriod?.toLocaleString() ?? 'None'}
                    <span className={styles.factHint}>per period</span>
                  </dd>
                </div>
                {ent && (
                  <div>
                    <dt>Credit size</dt>
                    <dd>
                      {ent.creditConfig.tokensPerCredit.toLocaleString()}
                      <span className={styles.factHint}>tokens per credit</span>
                    </dd>
                  </div>
                )}
                <div>
                  <dt>Top-up balance</dt>
                  <dd>
                    {topupBalance.toLocaleString()}
                    <span className={styles.factHint}>gateway</span>
                  </dd>
                </div>
              </dl>
            </div>

            <div className={styles.pools}>
              <div className={styles.pool}>
                <div className={styles.poolHead}>
                  <span className={styles.poolName}>
                    <i className={`${styles.sw} ${styles.swPlan}`} aria-hidden="true" />
                    Plan credits
                  </span>
                  <span className={styles.poolValue}>
                    {planRemaining.toLocaleString()} <span className={styles.poolUnit}>left</span>
                  </span>
                </div>
                <div className={styles.poolMeter}>
                  <span
                    style={{ width: `${planMeterPct}%` }}
                    data-warn={planMeterPct > 90 ? 'true' : undefined}
                  />
                </div>
                <p className={styles.poolNote}>
                  {planUsed.toLocaleString()} used of {planAllocated.toLocaleString()} · resets each period, no rollover
                </p>
              </div>

              <div className={styles.pool}>
                <div className={styles.poolHead}>
                  <span className={styles.poolName}>
                    <i className={`${styles.sw} ${styles.swPayg}`} aria-hidden="true" />
                    Top-up credits
                  </span>
                  <span className={styles.poolValue}>
                    {paygBalance.toLocaleString()} <span className={styles.poolUnit}>available</span>
                  </span>
                </div>
                <p className={styles.poolNote}>
                  {overview.credits.lifetimePaygPurchased.toLocaleString()} purchased ·{' '}
                  {overview.credits.lifetimePaygConsumed.toLocaleString()} used · never expire
                </p>
                {!overview.credits.paygEnabled && (
                  <p className={styles.poolWarn}>
                    Your current plan cannot buy more. Existing credits stay spendable.
                  </p>
                )}
              </div>

              <div className={styles.poolFoot}>
                <span>{addonList.length > 0 ? 'Base plan + top-up available' : 'Total available'}</span>
                <strong>{overview.credits.totalAvailable.toLocaleString()}</strong>
              </div>
              {addonList.length > 0 && (
                <p className={styles.poolNote}>
                  Add-on credit pools are tracked independently in your active add-ons section.
                </p>
              )}
            </div>
          </div>
        </section>
      ) : !billingError ? (
        <Skeleton h={180} />
      ) : null}

      {/* Cashier desk: the top-up ticket is first in the DOM (so phones meet it
          before the ledger) and moves to a sticky right column at lg. */}
      <div className={styles.desk}>

      {/* ------------------------------------------------------------------ top up */}
      {topUpEnabled && (
        <Surface className={`rc-ticket ${styles.deskRail} ${styles.cashier} p-4 sm:p-5`}>
          <h2 className={styles.cardTitle}>Top up</h2>
          <p className={styles.cardLead}>Bakong KHQR or card · your plan is unchanged.</p>

          <div className="mt-4">
            <TraceSteps
              label="Top up progress"
              steps={[
                { label: 'Amount', state: paid || khqr ? 'done' : 'current' },
                { label: 'Rail', state: paid ? 'done' : khqr ? 'current' : 'todo' },
                { label: 'Confirm', state: paid ? 'done' : 'todo' },
              ]}
            />
          </div>

          {paid && (
            <div
              role="status"
              className="mt-4 rounded-[12px] border border-[var(--success-line)] bg-[var(--success-tint)] p-3 text-[13px] font-medium leading-[1.5] text-[var(--success)]"
            >
              Payment confirmed. Your credits have been added.
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="mt-4 rounded-[12px] border border-[var(--danger-line)] bg-[var(--danger-tint)] p-3 text-[13px] leading-[1.5] text-[var(--danger)]"
            >
              {error}
            </div>
          )}

          <div className={`mt-5 ${styles.presets}`} role="group" aria-label="Top up amount">
            {PRESET_DOLLARS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setDollars(v)}
                aria-pressed={dollars === v}
                className={styles.preset}
              >
                ${v}
              </button>
            ))}
          </div>
          <label className="mt-2.5 flex items-center justify-between gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3">
            <span className="text-[12.5px] text-[var(--mute)]">Custom amount</span>
            <span className="flex items-center gap-1 font-mono text-[13px] text-[var(--ink)]">
              <span aria-hidden="true">$</span>
              <input
                type="number"
                min={minDollars}
                step={1}
                value={dollars}
                aria-label="Custom top up amount in dollars"
                onChange={(e) => setDollars(Math.max(minDollars, Number(e.target.value) || 0))}
                className="h-11 w-24 border-0 bg-transparent text-right font-mono text-[13px] text-[var(--ink)] outline-none"
              />
            </span>
          </label>

          <div className={styles.quote}>
            <div className={styles.quoteRow}>
              <span className={styles.quoteLabel}>You get</span>
              <span className={styles.quoteValue}>
                {creditsPerDollar > 0
                  ? `${topupCredits.toLocaleString()} credits`
                  : 'Pricing unavailable'}
              </span>
            </div>
            {creditsPerDollar > 0 && (
              <div className={styles.quoteRate}>
                at {creditsPerDollar.toLocaleString()} credits per $1 · min ${minDollars.toFixed(2)}
              </div>
            )}
            {showCardTax && (
              <div className="mt-3 space-y-1 border-t border-[var(--hairline)] pt-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[12px] text-[var(--mute)]">Subtotal</span>
                  <span className="font-mono text-[12.5px] tabular-nums text-[var(--body)]">
                    ${(topupSubtotalCents / 100).toFixed(2)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[12px] text-[var(--mute)]">
                    Tax ({formatBpsPercent(cardTaxBps)}%)
                  </span>
                  <span className="font-mono text-[12.5px] tabular-nums text-[var(--body)]">
                    ${(topupTaxCents / 100).toFixed(2)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-[var(--hairline)] pt-1.5">
                  <span className="text-[12px] font-semibold text-[var(--ink-strong)]">Total (card)</span>
                  <span className="font-mono text-[12.5px] font-semibold tabular-nums text-[var(--ink-strong)]">
                    ${(topupTotalCents / 100).toFixed(2)}
                  </span>
                </div>
                <p className="text-[11.5px] leading-[1.5] text-[var(--mute)]">
                  Cards include tax. Bakong KHQR is charged the amount before tax.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button
              ref={payButtonRef}
              className="w-full"
              onClick={() => void buyCreditsKhqr()}
              disabled={busy || creditsPerDollar <= 0 || topupCredits <= 0}
              aria-label={`Pay with Bakong KHQR ($${dollars.toFixed(2)})`}
            >
              {busy ? (
                'Working…'
              ) : (
                <>
                  <span className="hidden sm:inline">
                    Pay with Bakong KHQR (${dollars.toFixed(2)})
                  </span>
                  <span className="sm:hidden">Pay ${dollars.toFixed(2)}</span>
                </>
              )}
            </Button>
            {rails.stripe && (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => void buyCreditsCard()}
                disabled={busy || creditsPerDollar <= 0 || topupCredits <= 0}
              >
                Pay with card
              </Button>
            )}
            {rails.dodo === true && (
              <Button
                variant="outline"
                className="w-full"
                onClick={() => void buyCreditsCard('dodo')}
                disabled={busy || creditsPerDollar <= 0 || topupCredits <= 0}
                aria-label={dodoLabel}
              >
                <span className="inline-flex items-center gap-2">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="2" y="5" width="20" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M2 9.5h20" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M6 15h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                  <span className="hidden sm:inline">{dodoLabel}</span>
                  <span className="sm:hidden">Pay with card</span>
                </span>
              </Button>
            )}
            {cardReturn.pendingPaymentId != null && cardReturn.status !== 'paid' && !khqr && (
              <p className="flex items-center text-[13px] text-[var(--mute)]">
                {FAILED_STATUSES.includes(cardReturn.status ?? '')
                  ? 'Card payment was not completed.'
                  : 'Confirming your card payment…'}
              </p>
            )}
            {creditsPerDollar <= 0 && (
              <p className="flex items-center text-[13px] text-[var(--mute)]">
                Pricing is unavailable right now. Top up will resume when the rate is reachable.
              </p>
            )}
          </div>

          {khqr && (
            <div
              ref={khqrPanelRef}
              tabIndex={-1}
              aria-label="Bakong KHQR payment"
              className="mx-auto mt-5 max-w-[360px] rounded-[14px] outline-none"
            >
              <KhqrCard
                merchant="CHOENG RAYU"
                amount={(khqr.amountCents / 100).toFixed(2)}
                currency={khqr.currency}
                qrValue={khqr.qr}
                status="pending"
                onCancel={() => {
                  setKhqr(null)
                  stopPolling()
                  requestAnimationFrame(() => payButtonRef.current?.focus())
                }}
              />
            </div>
          )}
        </Surface>
      )}

      <div className={styles.deskMain}>
      {/* ---------------------------------------------------------------- add-ons */}
      {overview && addonList.length > 0 && (
        <>
            <Surface className={`${styles.panel} p-4 sm:p-5`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className={styles.cardTitle}>
                    Add-on credit pools ({addonList.length})
                  </h2>
                  <p className={styles.cardLead}>
                    Isolated monthly balances for their assigned models.
                  </p>
                </div>
                <Link
                  href="/dashboard/plan"
                  className="text-[13px] font-medium text-[var(--primary-text)] hover:underline"
                >
                  Manage add-ons →
                </Link>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {activeAddonSubscriptionsOf(overview).map((sub) => {
                  const pct =
                    sub.credits.allocated > 0
                      ? Math.min(100, (sub.credits.used / sub.credits.allocated) * 100)
                      : 0
                  return (
                    <div
                      key={sub.id}
                      className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-semibold text-[var(--ink-strong)]">
                          {sub.planName}
                        </span>
                        <Pill tone="positive">Add-on</Pill>
                      </div>
                      <div className="mt-1.5 flex items-baseline justify-between gap-2 font-mono text-[12px] tabular-nums">
                        <span className="font-semibold text-[var(--ink-strong)]">
                          {sub.credits.remaining.toLocaleString()} remaining
                        </span>
                        <span className="text-[var(--mute)]">
                          of {sub.credits.allocated.toLocaleString()} cr ({Math.round(pct)}% used)
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--canvas-3)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct}%`,
                            background: pct >= 90 ? 'var(--danger)' : 'var(--primary)',
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </Surface>
        </>
      )}
      {!overview && billingError && (
        <Surface className="p-4 sm:p-5">
          <p className="text-[13px] leading-[1.5] text-[var(--danger)]">
            Could not load billing: {billingError}
          </p>
          <Button variant="outline" className="mt-3" onClick={() => void loadBalances()}>
            Try again
          </Button>
        </Surface>
      )}

      {/* ----------------------------------------------------------------- history */}
      <Surface className={`${styles.panel} p-4 sm:p-5`}>
        <h2 className={styles.cardTitle}>Credit activity</h2>
        <div className="mt-4">
          {ledger.length === 0 ? (
            <EmptyState title="No credit activity yet" description="Grants, usage, and top ups appear here." />
          ) : (
            <LedgerTable rows={ledger} />
          )}
        </div>
      </Surface>

      <Surface className={`${styles.panel} p-4 sm:p-5`}>
        <h2 className={styles.cardTitle}>Purchases</h2>
        <div className="mt-4">
          {purchases.length === 0 ? (
            <EmptyState title="No purchases yet" description="Top ups and bonus credits appear here." />
          ) : (
            <PaygHistoryTable rows={purchases} />
          )}
        </div>
      </Surface>
      </div>
      </div>
    </div>
  )
}
