'use client'
export const dynamic = 'force-dynamic'

/**
 * Credits — pay-as-you-go balance, history, and top-up.
 *
 * Composed from the existing surfaces, not copied from the old tabbed
 * dashboard:
 *  - `CreditsPanel`, `LedgerTable`, `PaygHistoryTable` render the v2 billing
 *    reads (`/billing/overview`, `/billing/ledger`, `/billing/payg/history`).
 *  - The top-up rail is the same contract the dashboard's top-up tab used:
 *    POST /payments/topup-khqr with `{ credits, method }` — `'aba'` returns a
 *    KHQR payload rendered by `KhqrCard`; the card rails reuse the same
 *    endpoint through `payWithCard` (method:'stripe' or 'dodo'). Either way
 *    the page polls GET /payments/:id/status every 3s until a terminal
 *    status, then refreshes the balances.
 *  - The rate row ($ per credits, minimum) comes from the gateway's live
 *    /v1/credits when reachable, falling back to GET /me/entitlements for the
 *    balance and allowance config.
 *
 * Auth: gate on `!token` only. `useCardRailsEnabled`/`useCardReturnPoll`
 * receive `token` directly (defect B-1 — the old pages passed
 * `status === 'authenticated' ? token : null`, which is always null for
 * email/password users and silently disabled the card rail).
 */
import { useCallback, useEffect, useRef, useState } from 'react'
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
import { CreditsPanel, LedgerTable, PaygHistoryTable } from '@/components/billing/BillingPanels'
import {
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
  Stat,
  StatRow,
  Surface,
} from '@/components/app/ui'

/** POST /payments/topup-khqr (method 'aba') — same shape the dashboard tab parsed. */
interface TopupKhqr {
  paymentId: number
  credits: number
  amountCents: number
  currency: string
  qr: string
  md5: string
}

/** GET /me/entitlements — only the credit fields this page surfaces. */
interface Entitlements {
  plan: { code: string; name: string }
  creditAllowance: { creditsPerPeriod: number | null; topUpEnabled: boolean }
  creditConfig: { baselineCreditsPer1M: number; tokensPerCredit: number }
  topupBalance: number
}

/** Gateway /v1/credits — only the pricing/balance fields this page needs. */
interface GatewayPricing {
  topupBalance: number
  topUpEnabled: boolean
  creditsPerDollar: number
  minTopupCents: number
}

/** GET /payments/:id/status — only what the poll branches on. */
interface PaymentStatus {
  status: 'pending' | 'paid' | 'failed' | 'expired' | 'canceled' | 'refunded'
}

const PRESET_DOLLARS = [5, 10, 25, 50]
const FAILED_STATUSES = ['failed', 'expired', 'canceled', 'refunded']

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

  // B-1: the token, not the NextAuth status, drives the card rails.
  const rails = useCardRailsEnabled(token)
  const cardReturn = useCardReturnPoll(token)

  // The tax rate lives in the backend's top-up quote — the gateway /v1/credits
  // does not carry it — so read it from the quote whenever the Dodo rail is on,
  // including when gateway pricing succeeded in loadBalances. Best-effort: a
  // failed read just leaves the pre-tax display (and the server still charges
  // the correct total at checkout).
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
        /* display-only — no tax line without a confirmed rate */
      }
    })()
    return () => {
      alive = false
    }
  }, [token, rails.dodo])

  const loadBalances = useCallback(async () => {
    if (!token) return
    const auth = { headers: { Authorization: `Bearer ${token}` } }
    // Best-effort refresh: each source stands on its own so one flaky endpoint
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
      /* silent — balances above already render */
    }
    // Pricing: prefer the gateway's live rate. When it is unreachable (dev
    // without it, or an outage) fall back to the backend-owned top-up quote so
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
      /* gateway unreachable — fall back to the backend quote below */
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

  // Card redirect return (Stripe or Dodo): the shared return-poll resolves the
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
  // Card-tax display math — same formula the server charges on the Dodo rail.
  // KHQR (and Stripe) keep the pre-tax amount.
  const topupSubtotalCents = Math.round(dollars * 100)
  const topupTaxCents = cardTaxCents(topupSubtotalCents, cardTaxBps)
  const topupTotalCents = topupSubtotalCents + topupTaxCents
  const showCardTax = rails.dodo === true && cardTaxBps > 0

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
          /* transient — keep polling */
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
          eyebrow="Workspace"
          title="Credits"
          description="Pay-as-you-go balance, top-ups, and credit history, separate from subscription credits."
        />
        <Skeleton h={120} />
        <Skeleton h={240} />
      </div>
    )
  }

  if (authError) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Workspace" title="Credits" />
        <Surface>
          <p className="text-sm text-[var(--danger)]">{authError}</p>
        </Surface>
      </div>
    )
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Workspace" title="Credits" />
        <Surface>
          <p className="text-sm text-[var(--body)]">Please sign in to view your credits.</p>
        </Surface>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Credits"
        description="Pay-as-you-go balance, top-ups, and credit history, separate from subscription credits."
        actions={<Pill tone={topUpEnabled ? 'positive' : 'default'} dot>{topUpEnabled ? 'Top-up enabled' : 'Top-up disabled'}</Pill>}
      />

      <StatRow>
        <Stat label="PAYG Balance" value={topupBalance.toLocaleString()} hint="credits" tone="positive" />
        <Stat
          label="Rate"
          value={creditsPerDollar > 0 ? creditsPerDollar.toLocaleString() : '—'}
          hint={creditsPerDollar > 0 ? `credits per $1 (min ${minDollars.toFixed(2)})` : 'pricing unavailable'}
        />
        <Stat
          label="Plan Allowance"
          value={ent?.creditAllowance.creditsPerPeriod?.toLocaleString() ?? '—'}
          hint="credits per period"
        />
        {ent && (
          <Stat
            label="Credit Config"
            value={`${ent.creditConfig.tokensPerCredit.toLocaleString()} tok`}
            hint={`per credit · ${ent.creditConfig.baselineCreditsPer1M.toLocaleString()} cr / 1M baseline`}
          />
        )}
      </StatRow>

      {/* ------------------------------------------------------------------ top-up */}
      {topUpEnabled && (
        <Surface>
          <h2 className="font-display text-base font-semibold text-[var(--ink-strong)]">
            Add Pay-As-You-Go Credits
          </h2>
          <p className="mt-1 text-sm leading-6 text-[var(--mute)]">
            Deposit compute credits with KHQR or card. Your subscription is untouched.
          </p>

          {paid && (
            <div className="mt-4 rounded-md border border-[var(--primary-line)] bg-[var(--primary-tint)] p-3 text-sm text-[var(--primary-text)]">
              Payment confirmed — your credits have been added.
            </div>
          )}
          {error && (
            <div className="mt-4 rounded-md border border-[var(--danger-line)] bg-[var(--danger-tint)] p-3 text-sm text-[var(--danger)]">
              {error}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {PRESET_DOLLARS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setDollars(v)}
                aria-pressed={dollars === v}
                className={
                  'rounded-md border px-4 py-2 text-center font-mono text-sm transition-colors ' +
                  (dollars === v
                    ? 'border-[var(--primary)] bg-[var(--primary-tint)] text-[var(--ink-strong)]'
                    : 'border-[var(--hairline)] bg-[var(--canvas)] text-[var(--body)] hover:border-[var(--hairline-soft)]')
                }
              >
                ${v}
                {creditsPerDollar > 0 && (
                  <span className="ml-1.5 text-xs text-[var(--mute)]">
                    = {(v * creditsPerDollar).toLocaleString()} cr
                  </span>
                )}
              </button>
            ))}
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-[var(--mute)]">Custom:</span>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-[var(--mute)]">$</span>
                <input
                  type="number"
                  min={minDollars}
                  step={1}
                  value={dollars}
                  onChange={(e) => setDollars(Math.max(minDollars, Number(e.target.value) || 0))}
                  className="w-28 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] py-2 pl-6 pr-2 font-mono text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--primary)]"
                />
              </div>
            </div>
            {creditsPerDollar > 0 && (
              <span className="font-mono text-sm text-[var(--ink)]">= {topupCredits.toLocaleString()} credits</span>
            )}
          </div>

          {showCardTax && (
            <div className="mt-4 max-w-[320px] space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--mute)]">Subtotal</span>
                <span className="font-mono text-[var(--body)]">${(topupSubtotalCents / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--mute)]">Tax ({formatBpsPercent(cardTaxBps)}%)</span>
                <span className="font-mono text-[var(--body)]">${(topupTaxCents / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--hairline)] pt-1.5 font-semibold text-[var(--ink-strong)]">
                <span>Total (card)</span>
                <span className="font-mono">${(topupTotalCents / 100).toFixed(2)}</span>
              </div>
              <p className="text-xs leading-5 text-[var(--mute)]">
                Visa / Mastercard includes tax. ABA KHQR is charged the pre-tax amount.
              </p>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-3">
            <Button onClick={() => void buyCreditsKhqr()} disabled={busy || creditsPerDollar <= 0 || topupCredits <= 0}>
              {busy ? 'Working…' : `Pay with ABA KHQR ($${dollars.toFixed(2)})`}
            </Button>
            {rails.stripe && (
              <Button
                variant="outline"
                onClick={() => void buyCreditsCard()}
                disabled={busy || creditsPerDollar <= 0 || topupCredits <= 0}
              >
                Pay with Card
              </Button>
            )}
            {rails.dodo === true && (
              <Button
                variant="outline"
                onClick={() => void buyCreditsCard('dodo')}
                disabled={busy || creditsPerDollar <= 0 || topupCredits <= 0}
              >
                <span className="inline-flex items-center gap-2">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="2" y="5" width="20" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M2 9.5h20" stroke="currentColor" strokeWidth="1.6" />
                    <path d="M6 15h4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                  {showCardTax
                    ? `Pay $${(topupTotalCents / 100).toFixed(2)} with Visa / Mastercard${rails.stripe ? ' (Dodo)' : ''}`
                    : rails.stripe
                      ? 'Pay with Visa / Mastercard (Dodo)'
                      : 'Pay with Visa / Mastercard'}
                </span>
              </Button>
            )}
            {cardReturn.pendingPaymentId != null && cardReturn.status !== 'paid' && !khqr && (
              <p className="flex items-center text-sm text-[var(--mute)]">
                {FAILED_STATUSES.includes(cardReturn.status ?? '')
                  ? 'Card payment was not completed.'
                  : 'Confirming your card payment…'}
              </p>
            )}
            {creditsPerDollar <= 0 && (
              <p className="flex items-center text-sm text-[var(--mute)]">
                Pricing is unavailable right now — top-up will resume once the rate is reachable.
              </p>
            )}
          </div>

          {khqr && (
            <div className="mx-auto mt-6 max-w-[420px]">
              <KhqrCard
                merchant="CHOENG RAYU"
                amount={(khqr.amountCents / 100).toFixed(2)}
                currency={khqr.currency}
                qrValue={khqr.qr}
                status="pending"
                onCancel={() => {
                  setKhqr(null)
                  stopPolling()
                }}
              />
            </div>
          )}
        </Surface>
      )}

      {/* ---------------------------------------------------------------- balances */}
      {overview ? (
        <CreditsPanel credits={overview.credits} />
      ) : billingError ? (
        <Surface>
          <p className="text-sm text-[var(--danger)]">Could not load billing: {billingError}</p>
          <Button variant="outline" className="mt-3" onClick={() => void loadBalances()}>
            Try again
          </Button>
        </Surface>
      ) : (
        <Skeleton h={180} />
      )}

      {/* ----------------------------------------------------------------- history */}
      <Surface>
        <h2 className="font-display text-base font-semibold text-[var(--ink-strong)]">Credit Activity</h2>
        <div className="mt-4">
          {ledger.length === 0 ? (
            <EmptyState title="No credit activity yet" description="Grants, consumption, and top-ups appear here." />
          ) : (
            <LedgerTable rows={ledger} />
          )}
        </div>
      </Surface>

      <Surface>
        <h2 className="font-display text-base font-semibold text-[var(--ink-strong)]">Purchases</h2>
        <div className="mt-4">
          {purchases.length === 0 ? (
            <EmptyState title="No purchases yet" description="Top-ups and bonus credits appear here." />
          ) : (
            <PaygHistoryTable rows={purchases} />
          )}
        </div>
      </Surface>
    </div>
  )
}
