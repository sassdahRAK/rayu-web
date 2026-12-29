'use client'
export const dynamic = 'force-dynamic'

/**
 * Plan and checkout, ported from `app/(main)/billing/page.tsx`.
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
import { Download } from 'lucide-react'
import { apiUrl } from '@/lib/config'
import { useCustomer } from '@/lib/useCustomer'
import { usePromoPreview } from '@/lib/usePromoPreview'
import {
  BILLING_INTERVAL_META,
  Plan,
  fetchEligiblePlans,
  fetchPublicPlanSettings,
  intervalSavingsPercent,
  isAddonPlan,
  isPrivatePlan,
  normalizeBillingInterval,
  purchasablePlans,
  resolvePlanBillingOption,
  type BillingInterval,
} from '@/lib/plans'
import BillingIntervalSwitcher from '@/components/BillingIntervalSwitcher'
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
  activeAddonSubscriptionsOf,
  activePlanCodesOf,
  billingApi,
  downloadInvoicePdf,
  resolveCheckoutSlotContext,
  type BillingOverview,
  type InvoiceDetail,
} from '@/lib/billingApi'
import { saveBlob } from '@/lib/download'
import InvoiceDocument from '@/components/billing/InvoiceDocument'
import BillingOverviewSection from './BillingOverviewSection'
import { TraceSteps } from '@/components/app/Relay'
import { actionClass, Button, money, PageHeader, Pill, Skeleton, Surface } from '@/components/app/ui'

/**
 * The invoice row is issued in a follow-up step after the payment flips to
 * `paid`, so the status endpoint can briefly report a settled payment with
 * `invoiceId: null`. Keep asking for a bounded time, then stop: the success
 * panel stays, and the receipt appears only if an id actually arrives.
 */
const INVOICE_ID_RETRY_ATTEMPTS = 5
const INVOICE_ID_RETRY_DELAY_MS = 2000

const CARD_TITLE =
  'text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]'
const OVERLINE =
  'font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]'
const SUMMARY_LABEL = 'text-[12.5px] text-[var(--mute)]'
const SUMMARY_VALUE = 'font-mono text-[13px] tabular-nums text-[var(--body)]'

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
  /** The EFFECTIVE plan, which is the team tier when it outranks the personal one. */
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
  'h-11 min-w-0 flex-1 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3 text-[13px] text-[var(--ink)] transition-colors focus:border-[var(--primary)]'

const linkButtonClass = actionClass('primary', 'md')

export default function PlanPage() {
  const { token, authError, ready } = useCustomer()
  const [plans, setPlans] = useState<Plan[]>([])
  const [addonDescription, setAddonDescription] = useState<string | null>(null)
  const [planTab, setPlanTab] = useState<'all' | 'base' | 'addon'>('all')
  const [selectedPlan, setSelectedPlan] = useState('')
  const [billingInterval, setBillingInterval] = useState<BillingInterval>('monthly')
  const [khqr, setKhqr] = useState<KhqrResponse | null>(null)
  const [pollStatus, setPollStatus] = useState<PaymentStatus | null>(null)
  const khqrPanelRef = useRef<HTMLDivElement>(null)
  const payCtaRef = useRef<HTMLButtonElement>(null)
  const hadKhqrRef = useRef(false)

  // Move focus to the QR card when it opens; when the customer cancels it,
  // return to the pay button that opened it.
  useEffect(() => {
    if (khqr) {
      hadKhqrRef.current = true
      khqrPanelRef.current?.focus()
      return
    }
    if (hadKhqrRef.current && !pollStatus) {
      hadKhqrRef.current = false
      requestAnimationFrame(() => payCtaRef.current?.focus())
    }
  }, [khqr, pollStatus])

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
  const selectedPlanForPromo = plans.find((p) => p.code === selectedPlan) ?? null
  const activeIntervalForPromo: BillingInterval = selectedPlanForPromo
    ? resolvePlanBillingOption(selectedPlanForPromo, billingInterval).option.interval
    : billingInterval
  const [promoInput, setPromoInput] = useState('')
  const {
    preview: promo,
    error: promoError,
    checking: promoChecking,
    revalidate: revalidatePromo,
  } = usePromoPreview({
    token,
    planCode: selectedPlan,
    code: promoInput,
    billingInterval: activeIntervalForPromo,
  })
  // The $0 claim has its own busy/error state. The hook owns the preview only.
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
  // Card rail availability (Stripe + Dodo) plus the return poll for a hosted card
  // checkout in flight. B-1: pass `token` directly, because email/password users
  // have no NextAuth session.
  const rails = useCardRailsEnabled(token)
  const cardReturn = useCardReturnPoll(token)

  // Load plans and payment history once token is ready
  useEffect(() => {
    if (!token) return
    const ac = new AbortController()
    void (async () => {
      const [eligible, publicSettings, historyRes] = await Promise.all([
        fetchEligiblePlans(token, ac.signal).catch(() => [] as Plan[]),
        fetchPublicPlanSettings({ signal: ac.signal }),
        fetch(apiUrl('/payments/mine'), {
          headers: { Authorization: `Bearer ${token}` },
          signal: ac.signal,
        }).catch(() => null),
      ])
      if (ac.signal.aborted) return
      setAddonDescription(publicSettings.addonDescription)
      if (eligible.length > 0) {
        setPlans(purchasablePlans(eligible))
      }
      if (historyRes?.ok) {
        const data = (await historyRes.json()) as { items: PaymentHistoryItem[] }
        if (!ac.signal.aborted) setHistory(data.items)
      }
      const entRes = await fetch(apiUrl('/me/entitlements'), {
        headers: { Authorization: `Bearer ${token}` },
        signal: ac.signal,
      }).catch(() => null)
      if (entRes?.ok && !ac.signal.aborted) setMe((await entRes.json()) as Entitlements)
    })()
    return () => ac.abort()
  }, [token])

  // Pre-select plan from query param (e.g. the dashboard's "Renew Plan" button).
  // The ref marks this as a deep link so the page scrolls to the checkout once it
  // renders, landing the user on the pay button instead of the overview above it.
  // The code is validated against the CATALOG once it loads, never against a
  // hard-coded list, so a new personal tier works without a code change.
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
            // The status can flip before the invoice row exists, so without this
            // the receipt would never load even though the payment settled.
            if (status.invoiceId == null) {
              chaseInvoiceId(status.paymentId, INVOICE_ID_RETRY_ATTEMPTS)
            }
          }
          // Refresh both history and entitlements so the fresh 30-day plan and
          // the full admin-configured monthly credits appear immediately after
          // settlement.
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
  // shared return poll cannot reuse startPolling above. Render the paid
  // confirmation IMMEDIATELY from `/payments/:id/status` (using its exact
  // `planCode` and `activated` fields — never overwriting an Add-on with Base),
  // and refresh history + entitlements independently with per-request error
  // isolation so a transient refresh failure can never block the receipt panel.
  useEffect(() => {
    const paymentId = cardReturn.pendingPaymentId
    if (!token || cardReturn.status !== 'paid' || paymentId == null) return

    const initialPlanCode = cardReturn.planCode ?? ''
    setPollStatus({
      paymentId,
      status: 'paid',
      planCode: initialPlanCode,
      activated: cardReturn.activated,
      invoiceId: cardReturn.invoiceId ?? null,
      invoiceNumber: cardReturn.invoiceNumber ?? null,
    })
    setBillingRefreshKey((key) => key + 1)
    // Same post-settlement race as the QR poll: the card is charged before
    // the invoice row is issued, so the returned payload can be id-less.
    if (cardReturn.invoiceId == null) {
      chaseInvoiceId(paymentId, INVOICE_ID_RETRY_ATTEMPTS)
    }

    void (async () => {
      const [histOutcome, entOutcome] = await Promise.allSettled([
        fetch(apiUrl('/payments/mine'), { headers: { Authorization: `Bearer ${token}` } }),
        fetch(apiUrl('/me/entitlements'), { headers: { Authorization: `Bearer ${token}` } }),
      ])
      if (histOutcome.status === 'fulfilled' && histOutcome.value.ok) {
        try {
          const items = ((await histOutcome.value.json()) as { items: PaymentHistoryItem[] }).items
          setHistory(items)
          const rowPlanCode = items.find((item) => item.id === paymentId)?.planCode ?? ''
          if (!initialPlanCode && rowPlanCode) {
            setPollStatus((prev) =>
              prev && prev.paymentId === paymentId && !prev.planCode
                ? { ...prev, planCode: rowPlanCode }
                : prev,
            )
          }
        } catch {
          /* best-effort history refresh */
        }
      }
      if (entOutcome.status === 'fulfilled' && entOutcome.value.ok) {
        try {
          const next = (await entOutcome.value.json()) as Entitlements
          setMe(next)
        } catch {
          /* best-effort entitlements refresh */
        }
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    cardReturn.pendingPaymentId,
    cardReturn.status,
    cardReturn.planCode,
    cardReturn.activated,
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
          billingInterval: activeIntervalForPromo,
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
  // is what the card is charged. A redirect is not proof of payment, so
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
          billingInterval: activeIntervalForPromo,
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

  // Claim a $0 (100% off) plan. Activates immediately, with no QR or payment.
  async function claimFree() {
    if (!token || !selectedPlan || !promo?.isFree || !acceptedTerms) return
    setClaimBusy(true)
    setClaimError('')
    setError('')
    try {
      const res = await fetch(apiUrl('/payments/promo/claim'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          planCode: selectedPlan,
          code: promo.code,
          billingInterval: activeIntervalForPromo,
        }),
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

  // Renew early: preselect the plan the customer already holds (Base OR Add-on)
  // and jump to the checkout on this page. Nothing here touches the subscription
  // until payment confirms.
  function renewPlan(planCode?: string, interval?: string) {
    const code = planCode || overview?.subscription.planCode || me?.plan.code || ''
    // Only a plan this catalog actually sells can be renewed from here.
    if (!plans.some((p) => p.code === code)) return
    retry()
    setPlanTab('all')
    setSelectedPlan(code)
    const targetInterval = interval ?? overview?.subscription.billingInterval
    if (targetInterval) {
      setBillingInterval(normalizeBillingInterval(targetInterval))
    }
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
  // it to resolve (`ready`), then gate ONLY on the token, never on NextAuth's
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
        <Surface className="p-4 sm:p-5">
          <p className="text-[13px] leading-[1.5] text-[var(--danger)]">{authError}</p>
        </Surface>
      </div>
    )
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Workspace" title="Plan" />
        <Surface className="p-4 sm:p-5">
          <p className="text-[13px] leading-[1.5] text-[var(--body)]">
            Please sign in to upgrade your plan.
          </p>
        </Surface>
      </div>
    )
  }

  // Slot-aware checkout context: buying a new Add-on stacks alongside Base without
  // replacing it, whereas replacing/renewing a live subscription in the SAME slot
  // forfeits that slot's remaining days while carrying over its unused credits.
  const activePlanCodes = activePlanCodesOf(overview)
  if (me?.plan.code && activePlanCodes.size === 0) activePlanCodes.add(me.plan.code)
  const activeAddons = activeAddonSubscriptionsOf(overview)
  const basePlans = plans.filter((p) => !isAddonPlan(p))
  const addonPlans = plans.filter((p) => isAddonPlan(p))
  const selectedPlanRow = plans.find((p) => p.code === selectedPlan) ?? null
  const slotCtx = resolveCheckoutSlotContext(selectedPlanRow, overview)
  const isRenewal = slotCtx.isSameSlotRenewal
  const selectedPlanName = selectedPlanRow?.name ?? ''
  const selectedBilling = selectedPlanRow
    ? resolvePlanBillingOption(selectedPlanRow, billingInterval)
    : null
  const selectedBillingInterval: BillingInterval =
    selectedBilling?.option.interval ?? billingInterval
  const basePriceCents = selectedBilling?.option.priceCents ?? selectedPlanRow?.priceCents ?? 0
  // Admin-set card tax (Dodo/Visa only), a display mirror of the server's charge
  // math, on the AFTER-PROMO subtotal. KHQR and Stripe keep the pre-tax amount; a
  // $0 promo claim is never taxed.
  const taxBps = selectedPlanRow?.cardTaxBps ?? 0
  const subtotalCents = promo ? promo.finalCents : basePriceCents
  const taxCents = cardTaxCents(subtotalCents, taxBps)
  const totalCents = subtotalCents + taxCents
  const showCardTax = rails.dodo === true && taxBps > 0 && !!selectedPlan && !promo?.isFree

  const qrPending = khqr && (!pollStatus || pollStatus.status === 'pending')
  const cardReturnFailed = ['failed', 'expired', 'canceled', 'refunded'].includes(
    cardReturn.status ?? '',
  )
  // Long labels for desktop; the phone gets a shorter label so the pay button
  // still fits without dropping the amount.
  const payVerb = isRenewal ? 'Renew' : 'Pay'
  const payAmount = money(promo ? promo.finalCents : subtotalCents)
  const khqrLabel = promo
    ? `${payVerb} ${money(promo.finalCents)} with Bakong KHQR`
    : isRenewal
      ? 'Renew with Bakong KHQR'
      : 'Pay with Bakong KHQR'
  const khqrLabelShort = `${payVerb} ${payAmount}`
  const stripeLabel = promo
    ? `${payVerb} ${money(promo.finalCents)} with card`
    : isRenewal
      ? 'Renew with card'
      : 'Pay with card'
  const dodoLabel = showCardTax
    ? `${payVerb} ${money(totalCents)} with card${rails.stripe ? ' (Dodo)' : ''}`
    : rails.stripe
      ? 'Pay with card (Dodo)'
      : stripeLabel

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace"
        title="Plan"
        description="Subscription, billing, promo codes, and payment history."
      />

      {/* A member of a team with a live plan sees which plan they actually get. */}
      <TeamFeatureNotice token={token} />

      {/*
        The billing state: subscription, both credit balances, and history. Kept as
        its own component because everything below it is CHECKOUT (KHQR, card
        rails, promo codes), which is a separate concern that should not have to
        be re-tested to change how a balance is displayed.
      */}
      <BillingOverviewSection
        token={token}
        refreshKey={billingRefreshKey}
        onOverview={setOverview}
        onRenew={renewPlan}
      />

      {me && (
        <Surface className="p-4 sm:p-5">
          <div className={OVERLINE}>Current plan</div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
            <div>
              {/* The EFFECTIVE plan: a team buyer's personal subscription stays
                  Free by design, so showing me.plan alone told a Team Max buyer
                  they were on Free. The team tier is what they actually hold. */}
              <div className={CARD_TITLE}>
                {me.effectivePlan?.viaTeam ? me.effectivePlan.name : me.plan.name}
                {me.effectivePlan?.viaTeam && (
                  <span className="ml-2 align-middle text-[12px] font-medium text-[var(--primary-text)]">
                    via team
                  </span>
                )}
              </div>
              <div className="mt-0.5 text-[13px] leading-[1.5] text-[var(--body)]">
                {(me.effectivePlan?.viaTeam
                  ? me.effectivePlan.currentPeriodEnd
                  : me.plan.currentPeriodEnd)
                  ? `Active until ${new Date(
                      (me.effectivePlan?.viaTeam
                        ? me.effectivePlan.currentPeriodEnd
                        : me.plan.currentPeriodEnd)!,
                    ).toLocaleDateString()}`
                  : activeAddons.length > 0
                    ? 'Base plan: Free · Active standalone add-on subscription(s) below'
                    : 'No active paid period'}
              </div>
              {me.effectivePlan?.viaTeam && me.plan.code === 'free' && (
                <div className="mt-0.5 hidden text-[12px] leading-[1.5] text-[var(--mute)] sm:block">
                  Personal plan: Free. Your team plan pays for hosted usage.
                </div>
              )}
              {activeAddons.length > 0 && (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {activeAddons.map((addon) => (
                    <Pill key={addon.id} tone="positive">
                      Add-on: {addon.planName}
                    </Pill>
                  ))}
                </div>
              )}
            </div>
            <div className="text-right">
              <div className="font-mono text-[13px] text-[var(--ink)]">
                Top up balance: {me.topupBalance.toLocaleString()} credits
              </div>
              <Link
                href="/dashboard/credits"
                aria-label="View credits and usage"
                className="mt-1 inline-flex h-10 items-center gap-1 rounded-lg px-1 text-[13px] font-medium text-[var(--primary-text)] hover:underline"
              >
                <span className="hidden sm:inline">View credits &amp; usage</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </Surface>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[12px] border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-[13px] font-medium leading-[1.5] text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      {/* Success state */}
      {pollStatus?.status === 'paid' && (() => {
        const activatedPlanRow = pollStatus.planCode
          ? plans.find((p) => p.code === pollStatus.planCode) ?? null
          : null
        const activatedLabel = activatedPlanRow?.name ?? pollStatus.planCode
        const activatedKind = activatedPlanRow && isAddonPlan(activatedPlanRow) ? 'add-on' : 'plan'
        return (
          <Surface className="border-[var(--success-line)] p-4 text-center sm:p-5">
            <div role="status">
            <div className={CARD_TITLE}>Payment confirmed</div>
            <p className="mt-2 text-[13px] leading-[1.5] text-[var(--body)]">
              {pollStatus.activated === false ? (
                <>
                  Payment received, but activation is pending reconciliation (a newer subscription may
                  already be active). Contact support if you need a refund or manual review.
                </>
              ) : activatedLabel ? (
                <>
                  Your <strong className="text-[var(--ink-strong)]">{activatedLabel}</strong>{' '}
                  {activatedKind} is active.
                </>
              ) : (
                <>Your subscription is active.</>
              )}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link href="/dashboard" className={linkButtonClass}>
                Go to dashboard
              </Link>
              {/* Hidden until the settled payload carries an invoice id. Kept as the
                  fallback while the document below is loading or could not be fetched;
                  once it renders, the document carries the same download action. */}
              {pollStatus.invoiceId != null && !invoiceDetail && (
                <Button
                  variant="outline"
                  onClick={() => void downloadReceipt()}
                  disabled={receiptBusy}
                  aria-label="Download receipt"
                >
                  <Download size={15} aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {receiptBusy ? 'Preparing…' : 'Download receipt'}
                  </span>
                </Button>
              )}
            </div>

            {pollStatus.invoiceId != null && (
              <div className="rc-sheet mt-8 text-left">
                {invoiceLoading && (
                  <p className="text-[13px] leading-[1.5] text-[var(--mute)]">
                    Loading your receipt…
                  </p>
                )}
                {invoiceError && (
                  <p className="text-[13px] leading-[1.5] text-[var(--danger)]">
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
          </Surface>
        )
      })()}

      {/* Failed state */}
      {pollStatus && !['pending', 'paid'].includes(pollStatus.status) && (
        <div
          role="alert"
          className="rounded-[14px] border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-center sm:p-5"
        >
          <p className="m-0 text-[13px] font-semibold leading-[1.5] text-[var(--danger)]">
            Payment failed or expired.
          </p>
          <Button className="mt-4" onClick={retry}>
            Try again
          </Button>
        </div>
      )}

      {/* QR state (also while the poll is still pending, same card and actions) */}
      {qrPending && (
        <div
          ref={khqrPanelRef}
          tabIndex={-1}
          aria-label="Bakong KHQR payment"
          className="mx-auto max-w-[420px] rounded-[14px] outline-none"
        >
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
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 py-2 text-[13px] leading-[1.5] text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M21.9 4.6c.2-1.1-.8-2-1.9-1.6L2.7 9.7c-1.2.5-1.1 2.2.1 2.6l4.6 1.4 1.7 5.4c.3 1 1.6 1.3 2.3.5l2.4-2.5 4.7 3.5c.9.7 2.2.2 2.4-.9l3-14.9zM8.8 12.7l9.3-5.8-7.5 6.9-.2 3.1-1.6-4.2z" />
            </svg>
            <span className="hidden sm:inline">
              Already paid but still seeing this? Contact us on Telegram
            </span>
            <span className="sm:hidden">Contact us on Telegram</span>
          </a>
        </div>
      )}

      {/* Stacking / standalone notice for a new Add-on slot (does NOT replace Base). */}
      {!khqr && !pollStatus && !!selectedPlan && slotCtx.isStackingNewAddon && (
        <div className="rounded-[14px] border border-[var(--primary-line)] bg-[var(--primary-tint)] p-4 text-[13px] sm:p-5">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--primary-text)]">
            {slotCtx.activeBaseSub ? 'Stackable Add-on' : 'Standalone Add-on'}
          </p>
          <p className="mt-1 leading-[1.5] text-[var(--body)]">
            {slotCtx.activeBaseSub
              ? `${selectedPlanName} adds alongside your active ${slotCtx.activeBaseSub.planName} plan without replacing it. It comes with its own dedicated monthly credit pool.`
              : `${selectedPlanName} works on its own — no paid base plan required. It comes with its own dedicated monthly credit pool, and you can also add a base plan any time without replacing it.`}
          </p>
        </div>
      )}

      {/* Renew-early warning: only when replacing/renewing a live paid subscription
          in the EXACT same slot (Base or that specific Add-on slot). */}
      {!khqr && !pollStatus && !!selectedPlan && slotCtx.showRenewEarlyWarning && slotCtx.sameSlotLiveSub && (
        <div className="rounded-[14px] border border-[var(--warn-line)] bg-[var(--warn-tint)] p-4 text-[13px] sm:p-5">
          <p className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--warn)]">
            {slotCtx.isAddon ? `Renewing ${slotCtx.sameSlotLiveSub.planName} early` : 'Renewing early'}
          </p>
          <p className="mt-1 leading-[1.5] text-[var(--body)]">
            Your current {slotCtx.sameSlotLiveSub.planName} slot&rsquo;s remaining days will be
            removed when the new term activates, and its unused credits (
            {slotCtx.sameSlotLiveSub.remainingCredits.toLocaleString()}) will carry over into your
            new period.
            {(slotCtx.sameSlotLiveSub.termEnd ?? slotCtx.sameSlotLiveSub.periodEnd)
              ? ` Current term ends ${new Date((slotCtx.sameSlotLiveSub.termEnd ?? slotCtx.sameSlotLiveSub.periodEnd)!).toLocaleDateString()}.`
              : ''}{' '}
            {slotCtx.isAddon ? 'Your base plan and other add-ons stay untouched. ' : ''}
            If you cancel or the payment does not complete, your current plan and credits stay
            exactly as they are.
          </p>
        </div>
      )}

      {/* Plan picker: only show when no active QR */}
      {!khqr && !pollStatus && (
        <Surface className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              id="plan-checkout"
              className={OVERLINE}
            >
              {isRenewal ? 'Renew your plan' : 'Select a plan'}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {basePlans.length > 0 && addonPlans.length > 0 && (
                <div className="inline-flex rounded-[12px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-1 text-[12px]">
                  {(
                    [
                      ['all', 'All'],
                      ['base', 'Personal'],
                      ['addon', `Add-ons (${addonPlans.length})`],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPlanTab(key)}
                      className={`h-10 rounded-[9px] px-3 font-medium transition-colors ${
                        planTab === key
                          ? 'bg-[var(--primary)] text-[var(--on-primary-button)]'
                          : 'text-[var(--mute)] hover:bg-[var(--canvas-3)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <BillingIntervalSwitcher
                plans={
                  planTab === 'addon'
                    ? addonPlans
                    : planTab === 'base'
                      ? basePlans
                      : plans
                }
                value={billingInterval}
                onChange={setBillingInterval}
                variant="app"
              />
            </div>
          </div>
          <div className="mt-4 border-b border-[var(--hairline)] pb-4">
            <TraceSteps
              label="Checkout progress"
              steps={[
                { label: 'Plan', state: selectedPlan ? 'done' : 'current' },
                {
                  label: 'Terms',
                  state: acceptedTerms ? 'done' : selectedPlan ? 'current' : 'todo',
                },
                { label: 'Pay', state: 'todo' },
              ]}
            />
          </div>
          {plans.length === 0 && (
            <p className="mt-3 text-[13px] leading-[1.5] text-[var(--mute)]">
              No paid plans are available right now.
            </p>
          )}
          {(() => {
            const renderPlanTile = (p: Plan, isAddonTile: boolean) => {
              const { option, fallbackToMonthly } = resolvePlanBillingOption(p, billingInterval)
              const meta = BILLING_INTERVAL_META[option.interval]
              const savedPct = intervalSavingsPercent(p, option)
              const rawCredits =
                p.limits && typeof p.limits === 'object'
                  ? (p.limits as { creditsPerPeriod?: unknown }).creditsPerPeriod
                  : null
              const creditsPerMo =
                typeof rawCredits === 'number' && Number.isFinite(rawCredits) && rawCredits > 0
                  ? rawCredits
                  : null
              const restrictedNames = (p.restrictedModels ?? []).map((m) => m.name)
              const customDesc = isAddonTile ? (p.description?.trim() || null) : null
              return (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => { setSelectedPlan(p.code); setClaimError('') }}
                  aria-pressed={selectedPlan === p.code}
                  className={
                    'flex min-h-[64px] items-start justify-between gap-2 rounded-[12px] border px-3.5 py-3 text-left text-[13px] transition-colors ' +
                    (selectedPlan === p.code
                      ? 'border-[var(--primary)] bg-[var(--primary-tint)] text-[var(--ink-strong)]'
                      : 'border-[var(--hairline)] bg-[var(--canvas)] text-[var(--ink)] hover:border-[var(--hairline-strong)]')
                  }
                >
                  <span className="min-w-0 space-y-1">
                    <span className="flex min-w-0 items-center gap-1.5 flex-wrap">
                      <span className="truncate font-medium">{p.name}</span>
                      {isAddonTile && <Pill tone="info">Add-on</Pill>}
                      {isPrivatePlan(p) && <Pill tone="info">Custom</Pill>}
                      {activePlanCodes.has(p.code) && (
                        <Pill tone="positive">{isAddonTile ? 'Active' : 'Current'}</Pill>
                      )}
                    </span>
                    {(creditsPerMo || restrictedNames.length > 0 || isAddonTile) && (
                      <span className="block truncate font-mono text-[11px] text-[var(--mute)]">
                        {creditsPerMo ? `${creditsPerMo.toLocaleString()} cr/mo` : 'Dedicated pool'}
                        {restrictedNames.length > 0
                          ? ` · ${restrictedNames.slice(0, 2).join(', ')}${restrictedNames.length > 2 ? ` +${restrictedNames.length - 2}` : ''}`
                          : isAddonTile && !customDesc
                            ? ' · Standalone or stackable'
                            : ''}
                      </span>
                    )}
                    {customDesc && (
                      <span className="block line-clamp-2 text-[11.5px] leading-snug text-[var(--mute)]">
                        {customDesc}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-right font-mono text-[12px] text-[var(--mute)]">
                    <span>
                      {money(option.priceCents)}/{meta.shortLabel}
                    </span>
                    {savedPct > 0 && (
                      <span className="ml-1 text-[10.5px] text-[var(--primary-text)]">
                        -{savedPct}%
                      </span>
                    )}
                    {fallbackToMonthly && (
                      <span className="block text-[10px]">monthly only</span>
                    )}
                  </span>
                </button>
              )
            }
            const showBase = planTab === 'all' || planTab === 'base'
            const showAddon = planTab === 'all' || planTab === 'addon'
            return (
              <>
                {showBase && basePlans.length > 0 && (
                  <div className="mt-4">
                    {addonPlans.length > 0 && (
                      <div className={`mb-2 ${OVERLINE}`}>Personal base plans</div>
                    )}
                    <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
                      {basePlans.map((p) => renderPlanTile(p, false))}
                    </div>
                  </div>
                )}
                {showAddon && addonPlans.length > 0 && (
                  <div className={showBase && basePlans.length > 0 ? 'mt-5' : 'mt-4'}>
                    <div className={`mb-2 ${OVERLINE}`}>
                      Add-on plans
                    </div>
                    <p className="mb-2.5 text-[12px] leading-[1.5] text-[var(--mute)]">
                      {addonDescription ||
                        'Buy standalone (no base plan needed) or stack with a base plan.'}
                    </p>
                    <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
                      {addonPlans.map((p) => renderPlanTile(p, true))}
                    </div>
                  </div>
                )}
                <p className="mt-3 text-[12px] leading-[1.5] text-[var(--mute)]">
                  Looking for a shared team pool?{' '}
                  <Link href="/dashboard/team" className="font-medium text-[var(--primary-text)] hover:underline">
                    Manage Team plans →
                  </Link>
                </p>
              </>
            )
          })()}
          {selectedBilling && selectedBilling.option.interval !== 'monthly' && (
            <p className="mt-2.5 text-[12px] leading-[1.5] text-[var(--mute)]">
              Activates a {BILLING_INTERVAL_META[selectedBilling.option.interval].termDays}-day{' '}
              {selectedPlanName} term for {money(selectedBilling.option.priceCents)}. Your credit
              allowance refreshes automatically every 30 days.
            </p>
          )}

          {/* Promo / discount code */}
          <div className="mt-6">
            <div className={`mb-2 ${OVERLINE}`}>Promo code (optional)</div>
            <div className="flex flex-wrap gap-2">
              <input
                value={promoInput}
                aria-busy={promoChecking}
                aria-label="Promo code"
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
            {!selectedPlan && (
              <p className="mt-1.5 text-[12px] leading-[1.5] text-[var(--mute)]">
                Select a plan first.
              </p>
            )}
            {(promoError || claimError) && (
              <p className="mt-1.5 text-[12px] leading-[1.5] text-[var(--danger)]">
                {promoError || claimError}
              </p>
            )}
            {promo && (
              <div className="mt-3 max-w-[340px] space-y-1 rounded-[12px] border border-[var(--hairline)] bg-[var(--canvas)] p-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className={SUMMARY_LABEL}>Original</span>
                  <span className={SUMMARY_VALUE}>{money(promo.originalCents)}</span>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <span className={SUMMARY_LABEL}>Discount ({promo.code})</span>
                  <span className="font-mono text-[13px] tabular-nums text-[var(--primary-text)]">
                    −{money(promo.discountCents)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-[var(--hairline)] pt-1.5">
                  <span className="text-[12.5px] font-semibold text-[var(--ink-strong)]">You pay</span>
                  <span className="font-mono text-[13px] font-semibold tabular-nums text-[var(--ink-strong)]">
                    {promo.isFree ? 'FREE' : money(promo.finalCents)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Required acceptance for every local payment action below. The terms
              open in a new tab so the checkout state (plan, promo) is preserved. */}
          <div className="mt-6 rounded-[12px] border border-[var(--hairline)] bg-[var(--canvas)] p-3.5">
            <label
              htmlFor="billing-accept-local-terms"
              className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-[1.5] text-[var(--body)]"
            >
              <input
                id="billing-accept-local-terms"
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[var(--primary)]"
              />
              <span>
                I accept the{' '}
                <a
                  href={LOCAL_PAYMENT_TERMS_PATH}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--primary-text)] underline decoration-dashed underline-offset-2 hover:opacity-80"
                >
                  Local Payment Terms
                </a>
              </span>
            </label>
            <p className="mt-2 hidden pl-[1.6rem] text-[12px] leading-[1.5] text-[var(--mute)] sm:block">
              Your subscription does not renew automatically. Renew manually when you
              wish to continue.
            </p>
          </div>

          {showCardTax && (
            <div className="mt-4 max-w-[320px] space-y-1">
              <div className="flex items-baseline justify-between gap-3">
                <span className={SUMMARY_LABEL}>Subtotal</span>
                <span className={SUMMARY_VALUE}>{money(subtotalCents)}</span>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <span className="whitespace-nowrap text-[12.5px] text-[var(--mute)]">
                  Tax ({formatBpsPercent(taxBps)}%)
                </span>
                <span className={SUMMARY_VALUE}>{money(taxCents)}</span>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-[var(--hairline)] pt-1.5">
                <span className="text-[12.5px] font-semibold text-[var(--ink-strong)]">Total (card)</span>
                <span className="font-mono text-[13px] font-semibold tabular-nums text-[var(--ink-strong)]">
                  {money(totalCents)}
                </span>
              </div>
              <p className="text-[12px] leading-[1.5] text-[var(--mute)]">
                Cards include tax. Bakong KHQR is charged the amount before tax.
              </p>
            </div>
          )}

          {/* Action: claim for $0 (100% off) or pay the (discounted) amount. */}
          <div className="mt-6">
            {promo?.isFree ? (
              <Button disabled={claimBusy || !acceptedTerms} onClick={() => void claimFree()}>
                {claimBusy ? 'Claiming…' : 'Claim for $0'}
              </Button>
            ) : (
            <div className="flex flex-wrap gap-3">
              <Button
                ref={payCtaRef}
                disabled={!selectedPlan || loading || !acceptedTerms}
                  onClick={() => void initiatePayment()}
                  aria-label={khqrLabel}
                >
                  {loading ? (
                    'Generating QR…'
                  ) : (
                    <>
                      <span className="hidden sm:inline">{khqrLabel}</span>
                      <span className="sm:hidden">{khqrLabelShort}</span>
                    </>
                  )}
                </Button>
                {rails.stripe && (
                  <Button
                    variant="outline"
                    disabled={!selectedPlan || loading || !acceptedTerms}
                    onClick={() => void initiateCardPayment()}
                    aria-label={stripeLabel}
                  >
                    {loading ? (
                      'Redirecting…'
                    ) : (
                      <>
                        <span className="hidden sm:inline">{stripeLabel}</span>
                        <span className="sm:hidden">Pay by card</span>
                      </>
                    )}
                  </Button>
                )}
                {rails.dodo === true && (
                  <Button
                    variant="outline"
                    disabled={!selectedPlan || loading || !acceptedTerms}
                    onClick={() => void initiateCardPayment('dodo')}
                    aria-label={dodoLabel}
                  >
                    {loading ? (
                      'Redirecting…'
                    ) : (
                      <>
                        <span className="hidden sm:inline">{dodoLabel}</span>
                        <span className="sm:hidden">Pay with Dodo</span>
                      </>
                    )}
                  </Button>
                )}
              </div>
            )}
            {isRenewal && !promo?.isFree && (
              <p className="mt-3 hidden text-[13px] leading-[1.5] text-[var(--mute)] sm:block">
                This starts a fresh {BILLING_INTERVAL_META[selectedBillingInterval].termDays}-day {selectedPlanName} term when the payment confirms.
                If the payment is not completed, your current plan and credits are unchanged.
              </p>
            )}
          </div>
        </Surface>
      )}

      {/* Card checkout return (Stripe or Dodo): confirming the card payment
          that just redirected away and back. A redirect is not proof of
          payment; this polls the status endpoint until the webhook flips the
          row to paid. */}
      {cardReturn.pendingPaymentId != null && cardReturn.status !== 'paid' && (
        <div className="mx-auto max-w-[420px] rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 text-center sm:p-5">
          <p className="text-[13px] font-semibold leading-[1.5] text-[var(--ink-strong)]">
            {cardReturnFailed
              ? 'Card payment was not completed.'
              : 'Confirming your card payment…'}
          </p>
          <p className="mt-1 text-[13px] leading-[1.5] text-[var(--mute)]">
            {cardReturnFailed
              ? 'The checkout expired or was canceled. Try again to start a new one.'
              : 'We are waiting for the card payment to be confirmed. This usually takes a few seconds after you complete the hosted page.'}
          </p>
        </div>
      )}

      {/* Payment history */}
      {history.length > 0 && (
        <section className="rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5">
          <h2 className={CARD_TITLE}>Payment history</h2>
          <div className="rc-cards mt-4 w-full overflow-x-auto rounded-[12px] border border-[var(--hairline)]">
            <table className="w-full border-none text-[13px]">
              <thead>
                <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
                  <th className="hidden px-4 py-2.5 text-left font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)] sm:table-cell">
                    ID
                  </th>
                  <th className="px-4 py-2.5 text-left font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
                    Plan
                  </th>
                  <th className="px-4 py-2.5 text-left font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
                    Amount
                  </th>
                  <th className="px-4 py-2.5 text-left font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
                    Status
                  </th>
                  <th className="hidden px-4 py-2.5 text-left font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)] sm:table-cell">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody className="[&_tr]:border-b [&_tr]:border-[var(--hairline)] [&_tr:last-child]:border-b-0 [&_td]:px-4 [&_td]:py-3 [&_td]:text-[color:var(--body)]">
                {history.map((p) => (
                  <tr key={p.id}>
                    <td className="hidden font-mono sm:table-cell" data-label="ID">{p.id}</td>
                    <td data-label="Plan">{p.planCode ?? 'None'}</td>
                    <td className="font-mono tabular-nums" data-label="Amount">
                      {money(p.amountCents)} {p.currency}
                    </td>
                    <td data-label="Status">
                      <Pill tone={p.status === 'paid' ? 'positive' : p.status === 'failed' ? 'danger' : 'default'} dot>
                        {p.status}
                      </Pill>
                    </td>
                    <td className="hidden font-mono text-[12px] sm:table-cell" data-label="Date">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
