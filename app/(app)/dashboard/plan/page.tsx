'use client'
export const dynamic = 'force-dynamic'

/**
 * Plan & checkout — ported from `app/(main)/billing/page.tsx`.
 *
 * The logic is unchanged: GET /plans, GET /payments/mine, GET /me/entitlements,
 * POST /payments/khqr (KHQR and, via payWithCard, the same endpoint with
 * method:'stripe' or 'dodo'), POST /payments/promo/claim, GET /payments/:id/status polled
 * every 3s until terminal, the bounded invoice-id chase (5 retries x 2s), and
 * the embedded BillingOverviewSection (which owns /billing/* reads and the
 * cancel/reactivate/plan-change mutations). Only the page chrome was replaced
 * with the DESIGN.md hairline primitives.
 *
 * DEFECT B-1 (fixed here): the old page passed
 * `status === 'authenticated' ? token : null` to useStripeEnabled and
 * useStripeReturnPoll, which hid the card rail and broke return confirmation
 * for email/password users (they hold a Rayu token and no NextAuth cookie).
 * Both now receive `token` directly; the only auth gate on this page is
 * `!token`.
 */
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { apiUrl } from '@/lib/config'
import { useCustomer } from '@/lib/useCustomer'
import { usePromoPreview } from '@/lib/usePromoPreview'
import { Plan, purchasablePlans } from '@/lib/plans'
import { cardTaxCents, formatBpsPercent } from '@/lib/cardTax'
import TeamFeatureNotice from '@/components/TeamFeatureNotice'
import { LOCAL_PAYMENT_TERMS_PATH } from '@/lib/terms'
import KhqrCard from '@/components/KhqrCard'
import {
  payWithCard,
  useCardRailsEnabled,
  useCardReturnPoll,
  type CardRail,
} from '@/lib/stripeCheckout'
import {
  billingApi,
  downloadInvoicePdf,
  type BillingOverview,
  type InvoiceDetail,
} from '@/lib/billingApi'
import { saveBlob } from '@/lib/download'
import InvoiceDocument from '@/components/billing/InvoiceDocument'
import BillingOverviewSection from './BillingOverviewSection'
import {
  Button,
  DataTable,
  money,
  PageHeader,
  Pill,
  Skeleton,
  Surface,
} from '@/components/app/ui'

/** Statuses in which a paid plan still applies, so renewing now forfeits its time. */
const LIVE_SUBSCRIPTION_STATUSES = ['active', 'past_due', 'grace_period']

/**
 * The invoice row is issued in a follow-up step after the payment flips to
 * `paid`, so the status endpoint can briefly report a settled payment with
 * `invoiceId: null`. Keep asking for a bounded time, then stop: the success
 * panel stays, and the receipt appears only if an id actually arrives.
 */
const INVOICE_ID_RETRY_ATTEMPTS = 5
const INVOICE_ID_RETRY_DELAY_MS = 2000

interface KhqrResponse {
  paymentId: number
  planCode: string
  amountCents: number
  currency: string
  qr: string
  md5: string
}

interface PaymentStatus {
  paymentId: number
  status: 'pending' | 'paid' | 'failed' | 'expired' | 'canceled' | 'refunded'
  planCode: string
  activated: boolean
  /** Set once the payment settled and an invoice row exists; null before that. */
  invoiceId?: number | null
  invoiceNumber?: string | null
}

interface PaymentHistoryItem {
  id: number
  planCode: string | null
  provider: string
  amountCents: number
  currency: string
  status: string
  createdAt: string
  paidAt: string | null
}

interface Entitlements {
  plan: { code: string; name: string; priceCents: number; currentPeriodEnd: string | null }
  /** The EFFECTIVE plan — the team tier when it outranks the personal one. */
  effectivePlan?: {
    code: string
    name: string
    priceCents: number
    tier: number
    viaTeam: boolean
    currentPeriodEnd: string | null
  }
  creditAllowance: { creditsPerPeriod: number | null; topUpEnabled: boolean }
  topupBalance: number
}

const inputClass =
  'min-w-0 flex-1 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--primary)]'

const linkButtonClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--canvas)] transition-colors hover:bg-[var(--primary-soft)]'

export default function PlanPage() {
  const { token, authError, ready } = useCustomer()
  const [plans, setPlans] = useState<Plan[]>([])
  const [selectedPlan, setSelectedPlan] = useState('')
  const [khqr, setKhqr] = useState<KhqrResponse | null>(null)
  const [pollStatus, setPollStatus] = useState<PaymentStatus | null>(null)
  const [history, setHistory] = useState<PaymentHistoryItem[]>([])
  const [me, setMe] = useState<Entitlements | null>(null)
  // Populated by the embedded BillingOverviewSection, so the renew-early warning can
  // read the current subscription and remaining credits without a second round-trip.
  const [overview, setOverview] = useState<BillingOverview | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [billingRefreshKey, setBillingRefreshKey] = useState(0)
  // Promo code state. The preview is validated automatically ~500ms after the
  // user stops typing; Apply (revalidatePromo) is the manual retry path.
  const [promoInput, setPromoInput] = useState('')
  const {
    preview: promo,
    error: promoError,
    checking: promoChecking,
    revalidate: revalidatePromo,
  } = usePromoPreview({ token, planCode: selectedPlan, code: promoInput })
  // The $0 claim has its own busy/error state — the hook owns the preview only.
  const [claimBusy, setClaimBusy] = useState(false)
  const [claimError, setClaimError] = useState('')
  // Required acceptance for every local payment action in this inline checkout.
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [receiptBusy, setReceiptBusy] = useState(false)
  // The document for the just-settled payment. Fetched independently of the PDF so
  // a failed detail request can never hide the success panel or its download.
  const [invoiceDetail, setInvoiceDetail] = useState<InvoiceDetail | null>(null)
  const [invoiceLoading, setInvoiceLoading] = useState(false)
  const [invoiceError, setInvoiceError] = useState('')
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const invoiceRetryRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Guards the bounded retry so a timer that fires after navigation cannot
  // update state on an unmounted page.
  const unmountedRef = useRef(false)
  // Card rail availability (Stripe + Dodo) + return-poll for a hosted card
  // checkout in flight. B-1: pass `token` directly — email/password users have
  // no NextAuth session.
  const rails = useCardRailsEnabled(token)
  const cardReturn = useCardReturnPoll(token)

  // Load plans and payment history once token is ready
  useEffect(() => {
    if (!token) return
    void (async () => {
      const [plansRes, historyRes] = await Promise.all([
        fetch(apiUrl('/plans')),
        fetch(apiUrl('/payments/mine'), { headers: { Authorization: `Bearer ${token}` } }),
      ])
      if (plansRes.ok) {
        const data = (await plansRes.json()) as Plan[]
        setPlans(purchasablePlans(data))
      }
      if (historyRes.ok) {
        const data = (await historyRes.json()) as { items: PaymentHistoryItem[] }
        setHistory(data.items)
      }
      const entRes = await fetch(apiUrl('/me/entitlements'), {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (entRes.ok) setMe((await entRes.json()) as Entitlements)
    })()
  }, [token])

  // Pre-select plan from query param (e.g. the dashboard's "Renew Plan" button).
  // The ref marks this as a deep link so the page scrolls to the checkout once it
  // renders, landing the user on the pay button instead of the overview above it.
  // The code is validated against the CATALOG once it loads — never against a
  // hard-coded list — so a new personal tier works without a code change.
  const deepLinkedPlan = useRef(false)
  const requestedPlan = useRef('')
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    requestedPlan.current = params.get('plan')?.trim() ?? ''
  }, [])
  useEffect(() => {
    const code = requestedPlan.current
    if (!code || plans.length === 0) return
    if (!plans.some((p) => p.code === code)) {
      requestedPlan.current = ''
      return
    }
    deepLinkedPlan.current = true
    setSelectedPlan(code)
    requestedPlan.current = ''
  }, [plans])

  // The overview above the checkout loads asynchronously and pushes it down, so
  // scroll once it is on the page: re-running on `overview` keeps the target in
  // view instead of leaving the user scrolled to where the box used to be.
  useEffect(() => {
    if (!deepLinkedPlan.current || !selectedPlan || !token) return
    const el = document.getElementById('plan-checkout')
    if (!el) return
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    if (overview) deepLinkedPlan.current = false
  }, [selectedPlan, token, overview])

  function stopPolling() {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
    if (invoiceRetryRef.current) { clearTimeout(invoiceRetryRef.current); invoiceRetryRef.current = null }
  }

  /**
   * Re-check a settled payment until its invoice id exists.
   *
   * Deliberately bounded: after `INVOICE_ID_RETRY_ATTEMPTS` the panel simply
   * keeps showing what it has and no download appears. Every await is followed
   * by an unmount check, and `stopPolling` clears the pending timer, so leaving
   * the page cancels the whole chain.
   */
  function chaseInvoiceId(paymentId: number, attemptsLeft: number) {
    if (!token || unmountedRef.current || attemptsLeft <= 0) return
    invoiceRetryRef.current = setTimeout(async () => {
      invoiceRetryRef.current = null
      if (!token || unmountedRef.current) return
      try {
        const res = await fetch(apiUrl(`/payments/${paymentId}/status`), {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (unmountedRef.current) return
        if (!res.ok) {
          chaseInvoiceId(paymentId, attemptsLeft - 1)
          return
        }
        const next = (await res.json()) as PaymentStatus
        if (unmountedRef.current) return
        // Merge only the invoice identity: the paid confirmation already on
        // screen must not be replaced by a narrower payload.
        setPollStatus((prev) =>
          prev && prev.paymentId === next.paymentId
            ? {
                ...prev,
                invoiceId: next.invoiceId ?? prev.invoiceId,
                invoiceNumber: next.invoiceNumber ?? prev.invoiceNumber,
              }
            : next,
        )
        if (next.invoiceId == null && attemptsLeft > 1) {
          chaseInvoiceId(paymentId, attemptsLeft - 1)
        }
      } catch {
        if (!unmountedRef.current && attemptsLeft > 1) {
          chaseInvoiceId(paymentId, attemptsLeft - 1)
        }
      }
    }, INVOICE_ID_RETRY_DELAY_MS)
  }

  function startPolling(paymentId: number) {
    stopPolling()
    pollRef.current = setInterval(async () => {
      if (!token) return
      try {
        const res = await fetch(apiUrl(`/payments/${paymentId}/status`), {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) return
        const status = (await res.json()) as PaymentStatus
        setPollStatus(status)
        if (status.status !== 'pending') {
          stopPolling()
          if (status.status === 'paid') {
            setBillingRefreshKey((key) => key + 1)
            // The status can flip before the invoice row exists; without this
            // the receipt would never load even though the payment settled.
            if (status.invoiceId == null) {
              chaseInvoiceId(status.paymentId, INVOICE_ID_RETRY_ATTEMPTS)
            }
          }
          // Refresh both history and entitlements so the fresh 30-day plan and
          // full admin-configured allowance appear immediately after settlement.
          const [histRes, entRes] = await Promise.all([
            fetch(apiUrl('/payments/mine'), { headers: { Authorization: `Bearer ${token}` } }),
            fetch(apiUrl('/me/entitlements'), { headers: { Authorization: `Bearer ${token}` } }),
          ])
          if (histRes.ok) {
            const data = (await histRes.json()) as { items: PaymentHistoryItem[] }
            setHistory(data.items)
          }
          if (entRes.ok) setMe((await entRes.json()) as Entitlements)
        }
      } catch { /* silent */ }
    }, 3000)
  }

  useEffect(() => {
    unmountedRef.current = false
    return () => {
      unmountedRef.current = true
      stopPolling()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // The card checkout (Stripe or Dodo) redirects away from the page, so its
  // shared return poll cannot reuse startPolling above. Refresh every billing
  // view when the webhook confirms it.
  useEffect(() => {
    const paymentId = cardReturn.pendingPaymentId
    if (!token || cardReturn.status !== 'paid' || paymentId == null) return
    void (async () => {
      const [histRes, entRes] = await Promise.all([
        fetch(apiUrl('/payments/mine'), { headers: { Authorization: `Bearer ${token}` } }),
        fetch(apiUrl('/me/entitlements'), { headers: { Authorization: `Bearer ${token}` } }),
      ])
      // History and entitlements are a best-effort refresh. The paid confirmation
      // below must NOT depend on either succeeding: the webhook already settled the
      // charge and the return-poll has stopped, so a transient failure here would
      // otherwise hide the success panel and the receipt button for good.
      let planCode = ''
      if (histRes.ok) {
        const items = ((await histRes.json()) as { items: PaymentHistoryItem[] }).items
        setHistory(items)
        // Fallback plan code from the settled payment row, so the confirmation is
        // never blank just because the entitlements call failed.
        planCode = items.find((item) => item.id === paymentId)?.planCode ?? ''
      }
      if (entRes.ok) {
        const next = (await entRes.json()) as Entitlements
        setMe(next)
        planCode = next.plan.code
      }
      setPollStatus({
        paymentId,
        status: 'paid',
        planCode,
        activated: true,
        invoiceId: cardReturn.invoiceId ?? null,
        invoiceNumber: cardReturn.invoiceNumber ?? null,
      })
      setBillingRefreshKey((key) => key + 1)
      // Same post-settlement race as the QR poll: the card is charged before
      // the invoice row is issued, so the returned payload can be id-less.
      if (cardReturn.invoiceId == null) {
        chaseInvoiceId(paymentId, INVOICE_ID_RETRY_ATTEMPTS)
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    cardReturn.pendingPaymentId,
    cardReturn.status,
    cardReturn.invoiceId,
    cardReturn.invoiceNumber,
    token,
  ])

  // Show the receipt, do not merely offer it. The invoice id arrives only once the
  // backend has issued the row, so this shares the Download receipt gate below.
  // A failure here is non-fatal: the success panel and the PDF download stay usable.
  useEffect(() => {
    const invoiceId = pollStatus?.status === 'paid' ? (pollStatus.invoiceId ?? null) : null
    if (!token || invoiceId == null) {
      setInvoiceDetail(null)
      setInvoiceLoading(false)
      setInvoiceError('')
      return
    }
    const ac = new AbortController()
    setInvoiceDetail(null)
    setInvoiceLoading(true)
    setInvoiceError('')
    void billingApi
      .invoiceDetail(token, invoiceId, ac.signal)
      .then((detail) => {
        if (!ac.signal.aborted) setInvoiceDetail(detail)
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted) return
        setInvoiceError(e instanceof Error ? e.message : String(e))
      })
      .finally(() => {
        if (!ac.signal.aborted) setInvoiceLoading(false)
      })
    return () => ac.abort()
  }, [token, pollStatus?.status, pollStatus?.invoiceId])

  async function initiatePayment() {
    if (!token || !selectedPlan || !acceptedTerms) return
    setLoading(true)
    setError('')
    setKhqr(null)
    setPollStatus(null)
    stopPolling()
    try {
      const res = await fetch(apiUrl('/payments/khqr'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          planCode: selectedPlan,
          method: 'aba',
          // Apply a validated, non-free promo so the QR is for the discounted amount.
          ...(promo && !promo.isFree ? { promoCode: promo.code } : {}),
        }),
      })
      if (!res.ok) {
        const err = (await res.json()) as { message?: string }
        setError(err.message ?? `Error ${res.status}`)
        return
      }
      const data = (await res.json()) as KhqrResponse
      setKhqr(data)
      startPolling(data.paymentId)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  // Card rail: POST /payments/khqr with method:rail and redirect to the hosted
  // checkout page. The promo (non-free) is forwarded so the discounted amount
  // is what the card is charged. A redirect is not proof of payment —
  // useCardReturnPoll resumes polling the status endpoint on return.
  async function initiateCardPayment(rail: CardRail = 'stripe') {
    if (!token || !selectedPlan || !acceptedTerms) return
    setLoading(true)
    setError('')
    try {
      await payWithCard(
        '/payments/khqr',
        {
          planCode: selectedPlan,
          ...(promo && !promo.isFree ? { promoCode: promo.code } : {}),
        },
        token,
        rail,
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  // Claim a $0 (100%-off) plan — activates immediately, no QR/payment.
  async function claimFree() {
    if (!token || !selectedPlan || !promo?.isFree || !acceptedTerms) return
    setClaimBusy(true)
    setClaimError('')
    setError('')
    try {
      const res = await fetch(apiUrl('/payments/promo/claim'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ planCode: selectedPlan, code: promo.code }),
      })
      const data = await res.json()
      if (!res.ok) {
        setClaimError((data as { message?: string }).message ?? `Error ${res.status}`)
        return
      }
      // Reuse the paid-success UI.
      setPollStatus({
        paymentId: (data as { paymentId: number }).paymentId,
        status: 'paid',
        planCode: selectedPlan,
        activated: true,
        invoiceId: (data as { invoiceId?: number | null }).invoiceId ?? null,
        invoiceNumber: (data as { invoiceNumber?: string | null }).invoiceNumber ?? null,
      })
      const [histRes, entRes] = await Promise.all([
        fetch(apiUrl('/payments/mine'), { headers: { Authorization: `Bearer ${token}` } }),
        fetch(apiUrl('/me/entitlements'), { headers: { Authorization: `Bearer ${token}` } }),
      ])
      if (histRes.ok) setHistory(((await histRes.json()) as { items: PaymentHistoryItem[] }).items)
      if (entRes.ok) setMe((await entRes.json()) as Entitlements)
      setBillingRefreshKey((key) => key + 1)
    } catch (e) {
      setClaimError(e instanceof Error ? e.message : String(e))
    } finally {
      setClaimBusy(false)
    }
  }

  function retry() {
    setKhqr(null)
    setPollStatus(null)
    stopPolling()
  }

  // Renew early: preselect the plan the customer already holds and jump to the
  // checkout that is already on this page. Nothing here touches the subscription —
  // the backend only starts the new 30-day period once a payment confirms, so an
  // abandoned QR or a failed card charge leaves the current plan untouched.
  function renewPlan() {
    const code = overview?.subscription.planCode ?? me?.plan.code ?? ''
    // Only a plan this catalog actually sells can be renewed from here.
    if (!plans.some((p) => p.code === code)) return
    retry()
    setSelectedPlan(code)
    setClaimError('')
    setPromoInput('')
    requestAnimationFrame(() => {
      document.getElementById('plan-checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  // Post-payment receipt: the invoice id arrives on the settled status payload,
  // so the button only exists once the backend has generated the invoice row.
  async function downloadReceipt() {
    if (!token || pollStatus?.invoiceId == null) return
    setReceiptBusy(true)
    setError('')
    try {
      const blob = await downloadInvoicePdf(token, pollStatus.invoiceId)
      saveBlob(blob, `${pollStatus.invoiceNumber ?? `receipt-${pollStatus.invoiceId}`}.pdf`)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setReceiptBusy(false)
    }
  }

  // Gating: a valid `rayu_session` in localStorage is the auth truth. Wait for
  // it to resolve (`ready`), then gate ONLY on the token — never on NextAuth's
  // `unauthenticated` status, which email/password users always have.
  if (!ready) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Workspace"
          title="Plan"
          description="Subscription, billing, promo codes, and payment history."
        />
        <Skeleton h={160} />
        <Skeleton h={220} />
      </div>
    )
  }

  if (authError) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Workspace" title="Plan" />
        <Surface>
          <p className="text-sm text-[var(--danger)]">{authError}</p>
        </Surface>
      </div>
    )
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Workspace" title="Plan" />
        <Surface>
          <p className="text-sm text-[var(--body)]">Please sign in to upgrade your plan.</p>
        </Surface>
      </div>
    )
  }

  // Renewing early forfeits the current plan's remaining days but carries its unused
  // plan credits into the new plan, so warn before the user starts paying.
  const liveSub = overview?.subscription
  const currentPlanCode = liveSub?.planCode ?? me?.plan.code ?? ''
  const showRenewEarlyWarning =
    !!liveSub &&
    LIVE_SUBSCRIPTION_STATUSES.includes(liveSub.status) &&
    liveSub.planCode !== 'free'
  const remainingPlanCredits = overview?.credits.subscriptionRemaining ?? 0
  // Buying the plan you already hold is a renewal, not an upgrade — label the
  // checkout so the user knows the click extends the current plan.
  const isRenewal = !!selectedPlan && selectedPlan === currentPlanCode
  const selectedPlanRow = plans.find((p) => p.code === selectedPlan) ?? null
  const selectedPlanName = selectedPlanRow?.name ?? ''
  // Admin-set card tax (Dodo/Visa only) — display mirror of the server's charge
  // math, on the AFTER-PROMO subtotal. KHQR/Stripe keep the pre-tax amount; a
  // $0 promo claim is never taxed.
  const taxBps = selectedPlanRow?.cardTaxBps ?? 0
  const subtotalCents = promo ? promo.finalCents : selectedPlanRow?.priceCents ?? 0
  const taxCents = cardTaxCents(subtotalCents, taxBps)
  const totalCents = subtotalCents + taxCents
  const showCardTax = rails.dodo === true && taxBps > 0 && !!selectedPlan && !promo?.isFree

  const qrPending = khqr && (!pollStatus || pollStatus.status === 'pending')

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Plan"
        description="Subscription, billing, promo codes, and payment history."
      />

      {/* A member of a team with a live plan sees which plan they actually get. */}
      <TeamFeatureNotice token={token} />

      {/*
        The v2 billing state: subscription, both credit balances, and history. Kept as
        its own component because everything below it is CHECKOUT (KHQR, Stripe, promo
        codes), which is a separate concern that should not have to be re-tested to
        change how a balance is displayed.
      */}
      <BillingOverviewSection
        token={token}
        refreshKey={billingRefreshKey}
        onOverview={setOverview}
        onRenew={renewPlan}
      />

      {me && (
        <Surface>
          <div className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--mute)]">
            Current plan
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <div>
              {/* The EFFECTIVE plan: a team buyer's personal subscription stays
                  Free by design, so showing me.plan alone told a Team Max buyer
                  they were on Free. The team tier is what they actually hold. */}
              <div className="text-lg font-semibold text-[var(--ink-strong)]">
                {me.effectivePlan?.viaTeam ? me.effectivePlan.name : me.plan.name}
                {me.effectivePlan?.viaTeam && (
                  <span className="ml-2 align-middle text-xs font-medium text-[var(--primary)]">
                    via team
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-sm text-[var(--body)]">
                {(me.effectivePlan?.viaTeam
                  ? me.effectivePlan.currentPeriodEnd
                  : me.plan.currentPeriodEnd)
                  ? `Active until ${new Date(
                      (me.effectivePlan?.viaTeam
                        ? me.effectivePlan.currentPeriodEnd
                        : me.plan.currentPeriodEnd)!,
                    ).toLocaleDateString()}`
                  : 'No active paid period'}
              </div>
              {me.effectivePlan?.viaTeam && me.plan.code === 'free' && (
                <div className="mt-0.5 text-xs text-[var(--mute)]">
                  Personal plan: Free — your team plan pays for hosted usage.
                </div>
              )}
            </div>
            <div className="text-right">
              <div className="font-mono text-sm text-[var(--ink)]">
                Top-up balance: {me.topupBalance.toLocaleString()} credits
              </div>
              <Link href="/dashboard/credits" className="mt-1 inline-block text-sm text-[var(--primary)] hover:underline">
                View credits &amp; usage →
              </Link>
            </div>
          </div>
        </Surface>
      )}

      {error && (
        <div className="rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-sm font-medium text-[var(--danger)]">
          {error}
        </div>
      )}

      {/* Success state */}
      {pollStatus?.status === 'paid' && (
        <Surface className="text-center">
          <div className="text-lg font-semibold text-[var(--primary)]">Payment Confirmed</div>
          <p className="mt-2 text-sm text-[var(--body)]">
            Your <strong className="text-[var(--ink-strong)]">{pollStatus.planCode}</strong> plan has
            been activated.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link href="/plans" className={linkButtonClass}>
              Go to Dashboard
            </Link>
            {/* Hidden until the settled payload carries an invoice id. Kept as the
                fallback while the document below is loading or could not be fetched;
                once it renders, the document carries the same download action. */}
            {pollStatus.invoiceId != null && !invoiceDetail && (
              <Button variant="outline" onClick={() => void downloadReceipt()} disabled={receiptBusy}>
                {receiptBusy ? 'Preparing…' : 'Download receipt'}
              </Button>
            )}
          </div>

          {pollStatus.invoiceId != null && (
            <div className="mt-8 text-left">
              {invoiceLoading && <p className="text-sm text-[var(--mute)]">Loading your receipt…</p>}
              {invoiceError && (
                <p className="text-sm text-[var(--danger)]">
                  Could not load the receipt ({invoiceError}). You can still download the PDF.
                </p>
              )}
              {invoiceDetail && (
                <InvoiceDocument
                  detail={invoiceDetail}
                  onDownload={() => void downloadReceipt()}
                  downloadBusy={receiptBusy}
                />
              )}
            </div>
          )}
        </Surface>
      )}

      {/* Failed state */}
      {pollStatus && !['pending', 'paid'].includes(pollStatus.status) && (
        <div className="rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] p-6 text-center">
          <p className="text-sm font-semibold text-[var(--danger)]">Payment failed or expired.</p>
          <Button className="mt-4" onClick={retry}>
            Try Again
          </Button>
        </div>
      )}

      {/* QR state (also while the poll is still pending — same card, same actions) */}
      {qrPending && (
        <div className="mx-auto max-w-[420px]">
          <KhqrCard
            merchant="CHOENG RAYU"
            amount={(khqr.amountCents / 100).toFixed(2)}
            currency={khqr.currency}
            qrValue={khqr.qr}
            onCancel={retry}
            status="pending"
          />
          <a
            href="https://t.me/rayucode"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md border border-[var(--hairline)] px-4 py-2.5 text-sm text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M21.9 4.6c.2-1.1-.8-2-1.9-1.6L2.7 9.7c-1.2.5-1.1 2.2.1 2.6l4.6 1.4 1.7 5.4c.3 1 1.6 1.3 2.3.5l2.4-2.5 4.7 3.5c.9.7 2.2.2 2.4-.9l3-14.9zM8.8 12.7l9.3-5.8-7.5 6.9-.2 3.1-1.6-4.2z" />
            </svg>
            Already paid but still seeing this? Contact us on Telegram
          </a>
        </div>
      )}

      {/* Renew-early warning — only once the user has actually chosen a plan to
          buy (or arrived pre-selected via ?plan=), never on page load with a
          merely-active subscription. Hidden during QR/Stripe checkout as before. */}
      {!khqr && !pollStatus && !!selectedPlan && showRenewEarlyWarning && (
        <div className="rounded-lg border border-[var(--warn-line)] bg-[var(--warn-tint)] p-5 text-sm">
          <p className="font-semibold text-[var(--warn)]">Renewing early</p>
          <p className="mt-1 leading-6 text-[var(--body)]">
            Your current plan&rsquo;s remaining days will be removed when the new plan
            activates, but your unused plan credits ({remainingPlanCredits.toLocaleString()})
            will be added to your new plan&rsquo;s credits.
            {liveSub?.periodEnd
              ? ` Your current period ends ${new Date(liveSub.periodEnd).toLocaleDateString()}.`
              : ''}{' '}
            If you cancel or the payment does not complete, your current plan and credits stay
            exactly as they are.
          </p>
        </div>
      )}

      {/* Plan picker — only show when no active QR */}
      {!khqr && !pollStatus && (
        <Surface>
          <div
            id="plan-checkout"
            className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--mute)]"
          >
            {isRenewal ? 'Renew your plan' : 'Select a Plan'}
          </div>
          {plans.length === 0 && <p className="mt-3 text-sm text-[var(--mute)]">No paid plans are currently available.</p>}
          <div className="mt-4 grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]">
            {plans.map((p) => (
              <button
                key={p.code}
                type="button"
                onClick={() => { setSelectedPlan(p.code); setClaimError('') }}
                aria-pressed={selectedPlan === p.code}
                className={
                  'flex flex-col items-start gap-1 rounded-md p-4 text-left transition-colors ' +
                  (selectedPlan === p.code
                    ? 'border border-[var(--primary)] bg-[var(--primary-tint)] text-[var(--ink-strong)]'
                    : 'border border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)] hover:border-[var(--hairline-soft)]')
                }
              >
                <span className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  {p.name}
                  {p.code === currentPlanCode && <Pill tone="positive">Current</Pill>}
                </span>
                <span className="font-mono text-xs text-[var(--mute)]">{money(p.priceCents)}/mo</span>
              </button>
            ))}
          </div>

          {/* Promo / discount code */}
          <div className="mt-6">
            <div className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--mute)]">
              Promo code (optional)
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                value={promoInput}
                aria-busy={promoChecking}
                onChange={(e) => { setPromoInput(e.target.value); setClaimError('') }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    revalidatePromo()
                  }
                }}
                placeholder="e.g. rayu-cli"
                className={inputClass}
              />
              <Button
                variant="outline"
                disabled={!selectedPlan || !promoInput.trim() || promoChecking}
                onClick={revalidatePromo}
              >
                {promoChecking ? 'Checking…' : 'Apply'}
              </Button>
            </div>
            {!selectedPlan && <p className="mt-1.5 text-xs text-[var(--mute)]">Select a plan first.</p>}
            {(promoError || claimError) && (
              <p className="mt-1.5 text-xs text-[var(--danger)]">{promoError || claimError}</p>
            )}
            {promo && (
              <div className="mt-3 max-w-[320px] space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--mute)]">Original</span>
                  <span className="font-mono text-[var(--body)]">{money(promo.originalCents)}</span>
                </div>
                <div className="flex justify-between text-[var(--primary)]">
                  <span>Discount ({promo.code})</span>
                  <span className="font-mono">−{money(promo.discountCents)}</span>
                </div>
                <div className="flex justify-between border-t border-[var(--hairline)] pt-1.5 font-semibold text-[var(--ink-strong)]">
                  <span>You pay</span>
                  <span className="font-mono">{promo.isFree ? 'FREE' : money(promo.finalCents)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Required acceptance for every local payment action below. The terms
              open in a new tab so the checkout state (plan, promo) is preserved. */}
          <div className="mt-6 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] p-3">
            <label
              htmlFor="billing-accept-local-terms"
              className="flex cursor-pointer items-start gap-2.5 text-sm leading-6 text-[var(--body)]"
            >
              <input
                id="billing-accept-local-terms"
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)] cursor-pointer"
              />
              <span>
                I accept the{' '}
                <a
                  href={LOCAL_PAYMENT_TERMS_PATH}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--primary)] underline decoration-dashed underline-offset-2 hover:opacity-80"
                >
                  Local Payment Terms
                </a>
              </span>
            </label>
            <p className="mt-2 pl-[1.6rem] text-xs leading-5 text-[var(--mute)]">
              Your subscription does not renew automatically. Renew manually when you
              wish to continue.
            </p>
          </div>

          {showCardTax && (
            <div className="mt-4 max-w-[320px] space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--mute)]">Subtotal</span>
                <span className="font-mono text-[var(--body)]">{money(subtotalCents)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--mute)]">Tax ({formatBpsPercent(taxBps)}%)</span>
                <span className="font-mono text-[var(--body)]">{money(taxCents)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--hairline)] pt-1.5 font-semibold text-[var(--ink-strong)]">
                <span>Total (card)</span>
                <span className="font-mono">{money(totalCents)}</span>
              </div>
              <p className="text-xs leading-5 text-[var(--mute)]">
                Visa / Mastercard includes tax. ABA KHQR is charged the pre-tax amount.
              </p>
            </div>
          )}

          {/* Action: claim for $0 (100%-off) or pay the (discounted) amount. */}
          <div className="mt-6">
            {promo?.isFree ? (
              <Button disabled={claimBusy || !acceptedTerms} onClick={() => void claimFree()}>
                {claimBusy ? 'Claiming…' : 'Claim for $0 & activate →'}
              </Button>
            ) : (
              <div className="flex flex-wrap gap-3">
                <Button disabled={!selectedPlan || loading || !acceptedTerms} onClick={() => void initiatePayment()}>
                  {loading
                    ? 'Generating QR…'
                    : promo
                      ? `${isRenewal ? 'Renew' : 'Pay'} ${money(promo.finalCents)} with ABA KHQR`
                      : isRenewal
                        ? 'Renew with ABA KHQR'
                        : 'Pay with ABA KHQR'}
                </Button>
                {rails.stripe && (
                  <Button
                    variant="outline"
                    disabled={!selectedPlan || loading || !acceptedTerms}
                    onClick={() => void initiateCardPayment()}
                  >
                    {loading
                      ? 'Redirecting…'
                      : promo
                        ? `${isRenewal ? 'Renew' : 'Pay'} ${money(promo.finalCents)} with card`
                        : isRenewal
                          ? 'Renew with card'
                          : 'Pay with card'}
                  </Button>
                )}
                {rails.dodo === true && (
                  <Button
                    variant="outline"
                    disabled={!selectedPlan || loading || !acceptedTerms}
                    onClick={() => void initiateCardPayment('dodo')}
                  >
                    {loading
                      ? 'Redirecting…'
                      : showCardTax
                        ? `${isRenewal ? 'Renew' : 'Pay'} ${money(totalCents)} with card${rails.stripe ? ' (Dodo)' : ''}`
                        : rails.stripe
                          ? 'Pay with card (Dodo)'
                          : promo
                            ? `${isRenewal ? 'Renew' : 'Pay'} ${money(promo.finalCents)} with card`
                            : isRenewal
                              ? 'Renew with card'
                              : 'Pay with card'}
                  </Button>
                )}
              </div>
            )}
            {isRenewal && !promo?.isFree && (
              <p className="mt-3 text-sm leading-6 text-[var(--mute)]">
                This starts a fresh 30-day {selectedPlanName} period when the payment confirms.
                If the payment is not completed, your current plan and credits are unchanged.
              </p>
            )}
          </div>
        </Surface>
      )}

      {/* Card checkout return (Stripe or Dodo) — confirming the card payment
          that just redirected away and back. A redirect is not proof of
          payment; this polls the status endpoint until the webhook flips the
          row to paid. */}
      {cardReturn.pendingPaymentId != null && cardReturn.status !== 'paid' && (
        <div className="mx-auto max-w-[420px] rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-6 text-center">
          <p className="text-sm font-semibold text-[var(--ink-strong)]">
            {['failed', 'expired', 'canceled', 'refunded'].includes(cardReturn.status ?? '')
              ? 'Card payment was not completed.'
              : 'Confirming your card payment…'}
          </p>
          <p className="mt-1 text-sm text-[var(--mute)]">
            {['failed', 'expired', 'canceled', 'refunded'].includes(cardReturn.status ?? '')
              ? 'The checkout expired or was canceled. Try again to start a new one.'
              : 'We are waiting for the card payment to be confirmed. This usually takes a few seconds after you complete the hosted page.'}
          </p>
        </div>
      )}

      {/* Payment history */}
      {history.length > 0 && (
        <div>
          <h2 className="mb-4 font-display text-lg font-semibold text-[var(--ink-strong)]">Payment History</h2>
          <DataTable head={['ID', 'Plan', 'Amount', 'Status', 'Date']}>
            {history.map((p) => (
              <tr key={p.id}>
                <td className="font-mono">{p.id}</td>
                <td>{p.planCode ?? '—'}</td>
                <td className="font-mono">
                  {money(p.amountCents)} {p.currency}
                </td>
                <td>
                  <Pill tone={p.status === 'paid' ? 'positive' : p.status === 'failed' ? 'danger' : 'default'} dot>
                    {p.status}
                  </Pill>
                </td>
                <td className="font-mono text-xs">{new Date(p.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </DataTable>
        </div>
      )}
    </div>
  )
}
