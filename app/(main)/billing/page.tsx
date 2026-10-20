'use client'
export const dynamic = 'force-dynamic'

import { useEffect, useRef, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { useRayuToken } from '@/lib/useRayuToken'
import { Plan, purchasablePlans } from '@/lib/plans'
import { LOCAL_PAYMENT_TERMS_PATH } from '@/lib/terms'
import KhqrCard from '@/components/KhqrCard'
import { payWithCard, useStripeEnabled, useStripeReturnPoll } from '@/lib/stripeCheckout'
import {
  billingApi,
  downloadInvoicePdf,
  type BillingOverview,
  type InvoiceDetail,
} from '@/lib/billingApi'
import { saveBlob } from '@/lib/download'
import InvoiceDocument from '@/components/billing/InvoiceDocument'
import BillingOverviewSection from './BillingOverviewSection'

/** Statuses in which a paid plan still applies, so renewing now forfeits its time. */
const LIVE_SUBSCRIPTION_STATUSES = ['active', 'past_due', 'grace_period']

const PAID_PLAN_CODES = ['basic', 'pro', 'pro_plus', 'max'] as const
type PaidPlanCode = typeof PAID_PLAN_CODES[number]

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
  creditAllowance: { creditsPerPeriod: number | null; topUpEnabled: boolean }
  topupBalance: number
}

// Result of POST /payments/promo/preview — the discounted price for a plan.
interface PromoPreview {
  code: string
  originalCents: number
  discountCents: number
  finalCents: number
  isFree: boolean
  currency: string
}

export default function BillingPage() {
  const { token, authError, status } = useRayuToken()
  const [plans, setPlans] = useState<Plan[]>([])
  const [selectedPlan, setSelectedPlan] = useState<PaidPlanCode | ''>('')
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
  // Promo code state.
  const [promoInput, setPromoInput] = useState('')
  const [promo, setPromo] = useState<PromoPreview | null>(null)
  const [promoBusy, setPromoBusy] = useState(false)
  const [promoError, setPromoError] = useState('')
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
  // Card rail availability + return-poll for a Stripe Checkout in flight.
  const stripeEnabled = useStripeEnabled(status === 'authenticated' ? token : null)
  const stripeReturn = useStripeReturnPoll(status === 'authenticated' ? token : null)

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
  const deepLinkedPlan = useRef(false)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const plan = params.get('plan')
    if (plan && (PAID_PLAN_CODES as readonly string[]).includes(plan)) {
      deepLinkedPlan.current = true
      setSelectedPlan(plan as PaidPlanCode)
    }
  }, [])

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

  // Stripe redirects away from the page, so its shared return poll cannot reuse
  // startPolling above. Refresh every billing view when the webhook confirms it.
  useEffect(() => {
    const paymentId = stripeReturn.pendingPaymentId
    if (!token || stripeReturn.status !== 'paid' || paymentId == null) return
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
        invoiceId: stripeReturn.invoiceId ?? null,
        invoiceNumber: stripeReturn.invoiceNumber ?? null,
      })
      setBillingRefreshKey((key) => key + 1)
      // Same post-settlement race as the QR poll: the card is charged before
      // the invoice row is issued, so the returned payload can be id-less.
      if (stripeReturn.invoiceId == null) {
        chaseInvoiceId(paymentId, INVOICE_ID_RETRY_ATTEMPTS)
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    stripeReturn.pendingPaymentId,
    stripeReturn.status,
    stripeReturn.invoiceId,
    stripeReturn.invoiceNumber,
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

  // Card rail: POST /payments/khqr with method:'stripe' and redirect to the
  // hosted Checkout page. The promo (non-free) is forwarded so the discounted
  // amount is what the card is charged. A redirect is not proof of payment —
  // useStripeReturnPoll resumes polling the status endpoint on return.
  async function initiateCardPayment() {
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
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  // Validate a promo code for the selected plan and show its discounted price.
  async function applyPromo() {
    if (!token || !selectedPlan || !promoInput.trim()) return
    setPromoBusy(true)
    setPromoError('')
    setPromo(null)
    try {
      const res = await fetch(apiUrl('/payments/promo/preview'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ planCode: selectedPlan, code: promoInput.trim() }),
      })
      const data = await res.json()
      if (!res.ok) {
        setPromoError((data as { message?: string }).message ?? `Error ${res.status}`)
        return
      }
      setPromo(data as PromoPreview)
    } catch (e) {
      setPromoError(e instanceof Error ? e.message : String(e))
    } finally {
      setPromoBusy(false)
    }
  }

  // Claim a $0 (100%-off) plan — activates immediately, no QR/payment.
  async function claimFree() {
    if (!token || !selectedPlan || !promo?.isFree || !acceptedTerms) return
    setPromoBusy(true)
    setPromoError('')
    setError('')
    try {
      const res = await fetch(apiUrl('/payments/promo/claim'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ planCode: selectedPlan, code: promo.code }),
      })
      const data = await res.json()
      if (!res.ok) {
        setPromoError((data as { message?: string }).message ?? `Error ${res.status}`)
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
      setPromoError(e instanceof Error ? e.message : String(e))
    } finally {
      setPromoBusy(false)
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
    if (!(PAID_PLAN_CODES as readonly string[]).includes(code)) return
    retry()
    setSelectedPlan(code as PaidPlanCode)
    setPromo(null)
    setPromoError('')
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

  // Auth here is a valid `rayu_session` in localStorage (see lib/useRayuToken):
  // an email/password user has one but no NextAuth cookie, so NextAuth's
  // `unauthenticated` status must NOT gate this page. Wait for the session
  // lookup to resolve, then only gate on the actual Rayu token.
  if (status === 'loading') {
    return (
      <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
        <span className="font-[Times_New_Roman,monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">
          BILLING
        </span>
        <h1 className="mt-2">Upgrade Your Plan</h1>
        <p className="opacity-60">Loading…</p>
      </main>
    )
  }

  if (authError) {
    return (
      <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
        <span className="font-[Times_New_Roman,monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">
          BILLING
        </span>
        <h1 className="mt-2">Upgrade Your Plan</h1>
        <p className="text-[var(--red)]">{authError}</p>
      </main>
    )
  }

  if (!token) {
    return (
      <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
        <span className="font-[Times_New_Roman,monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">
          BILLING
        </span>
        <h1 className="mt-2">Upgrade Your Plan</h1>
        <p className="opacity-60">Please sign in to upgrade your plan.</p>
      </main>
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
  const selectedPlanName = plans.find((p) => p.code === selectedPlan)?.name ?? ''

  return (
    <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
      <div className="mb-12">
        <span className="font-[Times_New_Roman,monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">
          BILLING
        </span>
        <h1 className="mt-2">Upgrade Your Plan</h1>
        <p className="opacity-60">Pay securely with ABA. Each plan purchase starts a fresh 30-day period.</p>
      </div>

      {/*
        The v2 billing state: subscription, both credit balances, and history. Kept as
        its own component because everything below it is CHECKOUT (KHQR, Stripe, promo
        codes), which is a separate concern that should not have to be re-tested to
        change how a balance is displayed.
      */}
      <div className="mb-12">
        <BillingOverviewSection
          token={token}
          refreshKey={billingRefreshKey}
          onOverview={setOverview}
          onRenew={renewPlan}
        />
      </div>


      {me && (
        <div className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 mb-8 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
          <p className="m-0 mb-3 opacity-50 text-[0.8rem] uppercase">Current plan</p>
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div>
              <div className="text-[1.4rem] font-bold">{me.plan.name}</div>
              <div className="opacity-60 text-[0.85rem]">
                {me.plan.currentPeriodEnd
                  ? `Active until ${new Date(me.plan.currentPeriodEnd).toLocaleDateString()}`
                  : 'No active paid period'}
              </div>
            </div>
            <div className="text-right">
              <div className="font-['DM_Mono',monospace] text-[0.9rem]">
                Top-up balance: {me.topupBalance.toLocaleString()} credits
              </div>
              <a href="/credits" className="text-[0.85rem] text-[var(--green)]">View credits &amp; usage →</a>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="relative overflow-hidden bg-[rgba(255,51,102,0.05)] border border-[var(--red)] rounded-xl p-6 mb-8">
          <p className="text-[var(--red)] m-0 font-semibold">{error}</p>
        </div>
      )}

      {/* Success state */}
      {pollStatus?.status === 'paid' && (
        <div className="relative overflow-hidden bg-[rgba(39,201,63,0.05)] border border-[#27c93f] rounded-xl mb-8 text-center p-12">
          <div className="text-[3rem] mb-4">Payment Confirmed</div>
          <p className="opacity-70 mb-6">
            Your <strong>{pollStatus.planCode}</strong> plan has been activated.
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <a
              href="/plans"
              className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-7 py-3 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-block shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out]"
            >
              Go to Dashboard
            </a>
            {/* Hidden until the settled payload carries an invoice id. Kept as the
                fallback while the document below is loading or could not be fetched;
                once it renders, the document carries the same download action. */}
            {pollStatus.invoiceId != null && !invoiceDetail && (
              <button
                type="button"
                onClick={() => void downloadReceipt()}
                disabled={receiptBusy}
                className="bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] px-7 py-3 text-[1.08rem] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white disabled:opacity-50"
              >
                {receiptBusy ? 'Preparing…' : 'Download receipt'}
              </button>
            )}
          </div>

          {pollStatus.invoiceId != null && (
            <div className="mt-8 text-left">
              {invoiceLoading && <p className="text-sm opacity-60">Loading your receipt…</p>}
              {invoiceError && (
                <p className="text-sm text-[var(--red)]">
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
        </div>
      )}

      {/* Failed state */}
      {pollStatus && !['pending', 'paid'].includes(pollStatus.status) && (
        <div className="relative overflow-hidden bg-[rgba(255,51,102,0.05)] border border-[var(--red)] rounded-xl mb-8 text-center p-8">
          <p className="text-[var(--red)] font-semibold mb-4">Payment failed or expired.</p>
          <button
            onClick={retry}
            className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-6 py-2.5 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out]"
          >
            Try Again
          </button>
        </div>
      )}

      {/* QR state */}
      {khqr && !pollStatus?.status && (
        <div className="max-w-[420px] mx-auto mb-8">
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
            className="mt-3 w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md border border-[rgba(255,255,255,0.12)] text-[0.95rem] text-[var(--text)] hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white transition-all"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M21.9 4.6c.2-1.1-.8-2-1.9-1.6L2.7 9.7c-1.2.5-1.1 2.2.1 2.6l4.6 1.4 1.7 5.4c.3 1 1.6 1.3 2.3.5l2.4-2.5 4.7 3.5c.9.7 2.2.2 2.4-.9l3-14.9zM8.8 12.7l9.3-5.8-7.5 6.9-.2 3.1-1.6-4.2z" />
            </svg>
            Already paid but still seeing this? Contact us on Telegram
          </a>
        </div>
      )}

      {/* QR state with pending poll */
      }
      {khqr && pollStatus?.status === 'pending' && (
        <div className="max-w-[420px] mx-auto mb-8">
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
            className="mt-3 w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md border border-[rgba(255,255,255,0.12)] text-[0.95rem] text-[var(--text)] hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white transition-all"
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
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 mb-8 text-[0.95rem]">
          <p className="font-semibold text-amber-400 mb-1">Renewing early</p>
          <p className="opacity-80 leading-relaxed">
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
        <div
          id="plan-checkout"
          className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 mb-8 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]"
        >
          <p className="m-0 mb-4 opacity-50 text-[0.8rem] uppercase">
            {isRenewal ? 'Renew your plan' : 'Select a Plan'}
          </p>
          {plans.length === 0 && !token && <p className="opacity-40">Loading plans...</p>}
          {plans.length === 0 && token && <p className="opacity-40">No paid plans are currently available.</p>}
          <div className="grid gap-4 mb-6 [grid-template-columns:repeat(auto-fit,minmax(180px,1fr))]">
            {plans.map((p) => (
              <button
                key={p.code}
                onClick={() => { setSelectedPlan(p.code as PaidPlanCode); setPromo(null); setPromoError('') }}
                className={
                  selectedPlan === p.code
                    ? "relative overflow-hidden bg-[var(--green)] text-[#030507] border-none text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] p-4 flex flex-col gap-1 text-left shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out]"
                    : "bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] text-[1.08rem] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] p-4 flex flex-col gap-1 text-left hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white"
                }
              >
                <span className="font-bold flex items-center gap-2 flex-wrap">
                  {p.name}
                  {p.code === currentPlanCode && (
                    <span className="text-[0.65rem] font-semibold uppercase tracking-[0.08em] opacity-80 border border-current rounded px-1.5 py-0.5">
                      Current
                    </span>
                  )}
                </span>
                <span className="text-[0.85rem] opacity-70">${(p.priceCents / 100).toFixed(0)}/mo</span>
              </button>
            ))}
          </div>
          {/* Promo / discount code */}
          <div className="mb-6">
            <p className="m-0 mb-2 opacity-50 text-[0.8rem] uppercase">Promo code (optional)</p>
            <div className="flex gap-2 flex-wrap">
              <input
                value={promoInput}
                onChange={(e) => { setPromoInput(e.target.value); setPromo(null); setPromoError('') }}
                placeholder="e.g. rayu-cli"
                className="flex-1 min-w-[160px] px-[0.8rem] py-[0.6rem] bg-[var(--surface)] border border-[var(--border)] rounded-md text-inherit text-[0.95rem]"
              />
              <button
                disabled={!selectedPlan || !promoInput.trim() || promoBusy}
                onClick={() => void applyPromo()}
                className="bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] text-[1.08rem] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center px-[1.4rem] py-0 hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white"
              >
                {promoBusy ? 'Checking…' : 'Apply'}
              </button>
            </div>
            {!selectedPlan && <p className="opacity-40 text-[0.8rem] mt-1.5">Select a plan first.</p>}
            {promoError && <p className="text-[var(--red)] text-[0.85rem] mt-1.5">{promoError}</p>}
            {promo && (
              <div className="mt-3 text-[0.9rem] max-w-[320px]">
                <div className="flex justify-between">
                  <span className="opacity-60">Original</span>
                  <span className="font-['DM_Mono',monospace]">${(promo.originalCents / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[var(--green)]">
                  <span>Discount ({promo.code})</span>
                  <span className="font-['DM_Mono',monospace]">−${(promo.discountCents / 100).toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold border-t border-[var(--border)] mt-1.5 pt-1.5">
                  <span>You pay</span>
                  <span className="font-['DM_Mono',monospace]">{promo.isFree ? 'FREE' : `$${(promo.finalCents / 100).toFixed(2)}`}</span>
                </div>
              </div>
            )}
          </div>

          {/* Required acceptance for every local payment action below. The terms
              open in a new tab so the checkout state (plan, promo) is preserved. */}
          <div className="mb-6 rounded-md border border-[var(--border)] bg-[rgba(255,255,255,0.02)] p-3">
            <label
              htmlFor="billing-accept-local-terms"
              className="flex items-start gap-2.5 text-[0.85rem] leading-relaxed cursor-pointer"
            >
              <input
                id="billing-accept-local-terms"
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-[0.2rem] h-4 w-4 shrink-0 accent-[var(--green)] cursor-pointer"
              />
              <span>
                I accept the{' '}
                <a
                  href={LOCAL_PAYMENT_TERMS_PATH}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--green)] underline decoration-dashed underline-offset-2 hover:opacity-80"
                >
                  Local Payment Terms
                </a>
              </span>
            </label>
            <p className="mt-2 pl-[1.6rem] text-[0.78rem] leading-relaxed opacity-50">
              Your subscription does not renew automatically. Renew manually when you
              wish to continue.
            </p>
          </div>

          {/* Action: claim for $0 (100%-off) or pay the (discounted) amount. */}
          {promo?.isFree ? (
            <button
              disabled={promoBusy || !acceptedTerms}
              onClick={() => void claimFree()}
              className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-7 py-3 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              {promoBusy ? 'Claiming…' : 'Claim for $0 & activate →'}
            </button>
          ) : (
            <div className="flex gap-3 flex-wrap">
              <button
                disabled={!selectedPlan || loading || !acceptedTerms}
                onClick={() => void initiatePayment()}
                className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-7 py-3 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
              >
                {loading
                  ? 'Generating QR...'
                  : promo
                    ? `${isRenewal ? 'Renew' : 'Pay'} $${(promo.finalCents / 100).toFixed(2)} with ABA KHQR`
                    : isRenewal
                      ? 'Renew with ABA KHQR'
                      : 'Pay with ABA KHQR'}
              </button>
              {stripeEnabled && (
                <button
                  disabled={!selectedPlan || loading || !acceptedTerms}
                  onClick={() => void initiateCardPayment()}
                  className="bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] text-[1.08rem] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center px-7 py-3 hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loading
                    ? 'Redirecting…'
                    : promo
                      ? `${isRenewal ? 'Renew' : 'Pay'} $${(promo.finalCents / 100).toFixed(2)} with card`
                      : isRenewal
                        ? 'Renew with card'
                        : 'Pay with card'}
                </button>
              )}
            </div>
          )}
          {isRenewal && !promo?.isFree && (
            <p className="mt-3 text-[0.85rem] opacity-60 leading-relaxed">
              This starts a fresh 30-day {selectedPlanName} period when the payment confirms.
              If the payment is not completed, your current plan and credits are unchanged.
            </p>
          )}
        </div>
      )}

      {/* Stripe Checkout return — confirming the card payment that just
          redirected away and back. A redirect is not proof of payment; this
          polls the status endpoint until the webhook flips the row to paid. */}
      {stripeReturn.pendingPaymentId != null && stripeReturn.status !== 'paid' && (
        <div className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl max-w-[420px] mx-auto mb-8 text-center p-8 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
          <p className="font-semibold mb-2">
            {['failed', 'expired', 'canceled', 'refunded'].includes(stripeReturn.status ?? '')
              ? 'Card payment was not completed.'
              : 'Confirming your card payment…'}
          </p>
          <p className="opacity-60 text-[0.9rem]">
            {['failed', 'expired', 'canceled', 'refunded'].includes(stripeReturn.status ?? '')
              ? 'The checkout expired or was canceled. Try again to start a new one.'
              : 'We are waiting for Stripe to confirm the charge. This usually takes a few seconds after you complete the hosted page.'}
          </p>
        </div>
      )}

      {/* Payment history */}
      {history.length > 0 && (
        <div className="mt-12">
          <h2 className="mb-6">Payment History</h2>
          <table className="w-full border-separate border-spacing-0 mt-6 bg-[var(--bg2)] border border-[var(--border)] rounded-xl overflow-hidden">
            <thead>
              <tr>
                <th className="bg-[var(--bg3)] text-[var(--text)] font-[Times_New_Roman,serif] text-[0.96rem] tracking-[1px] font-semibold uppercase px-5 py-4 text-left border-b border-[var(--border)]">ID</th>
                <th className="bg-[var(--bg3)] text-[var(--text)] font-[Times_New_Roman,serif] text-[0.96rem] tracking-[1px] font-semibold uppercase px-5 py-4 text-left border-b border-[var(--border)]">Plan</th>
                <th className="bg-[var(--bg3)] text-[var(--text)] font-[Times_New_Roman,serif] text-[0.96rem] tracking-[1px] font-semibold uppercase px-5 py-4 text-left border-b border-[var(--border)]">Amount</th>
                <th className="bg-[var(--bg3)] text-[var(--text)] font-[Times_New_Roman,serif] text-[0.96rem] tracking-[1px] font-semibold uppercase px-5 py-4 text-left border-b border-[var(--border)]">Status</th>
                <th className="bg-[var(--bg3)] text-[var(--text)] font-[Times_New_Roman,serif] text-[0.96rem] tracking-[1px] font-semibold uppercase px-5 py-4 text-left border-b border-[var(--border)]">Date</th>
              </tr>
            </thead>
            <tbody>
              {history.map((p, i) => {
                const isLast = i === history.length - 1
                const cell = `text-[1.08rem] text-[var(--text)] px-5 py-4 text-left${isLast ? '' : ' border-b border-[var(--border)]'}`
                return (
                  <tr key={p.id} className="hover:[&>td]:bg-[rgba(255,255,255,0.02)]">
                    <td className={`${cell} font-['DM_Mono',monospace]`}>{p.id}</td>
                    <td className={cell}>{p.planCode ?? '—'}</td>
                    <td className={`${cell} font-['DM_Mono',monospace]`}>${(p.amountCents / 100).toFixed(2)} {p.currency}</td>
                    <td className={cell}>
                      <span
                        className={
                          'inline-flex items-center font-[Times_New_Roman,monospace] text-[0.9rem] px-3 py-1 rounded border font-medium ' +
                          (p.status === 'paid'
                            ? 'bg-[rgba(0,255,136,0.08)] text-[var(--green)] border-[var(--border-bright)]'
                            : p.status === 'failed'
                              ? 'bg-[rgba(255,255,255,0.04)] text-[var(--red)] border-[rgba(255,51,102,0.2)]'
                              : 'bg-[rgba(255,255,255,0.04)] text-[var(--text)] border-[var(--border)]')
                        }
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className={`${cell} font-['DM_Mono',monospace] text-[0.8rem]`}>{new Date(p.createdAt).toLocaleDateString()}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
