'use client'

import { useEffect, useRef, useState } from 'react'
import { apiUrl } from '@/lib/config'
import {
  BILLING_INTERVAL_META,
  Plan,
  formatPrice,
  intervalSavingsPercent,
  isAddonPlan,
  planPromo,
  resolvePlanBillingOption,
  type BillingInterval,
} from '@/lib/plans'
import BillingIntervalSwitcher from '@/components/BillingIntervalSwitcher'
import { cardTaxCents, formatBpsPercent } from '@/lib/cardTax'
import { useRayuToken } from '@/lib/useRayuToken'
import { usePromoPreview } from '@/lib/usePromoPreview'
import {
  billingApi,
  resolveCheckoutSlotContext,
  type BillingOverview,
} from '@/lib/billingApi'
import { LOCAL_PAYMENT_TERMS_PATH } from '@/lib/terms'
import { payWithCard, useCardRailsEnabled, type CardRail } from '@/lib/stripeCheckout'
import KhqrCard from '@/components/KhqrCard'
import Glyph from '../_home/Glyph'
import styles from './plans.module.css'
import { CreditCard, Send, X } from 'lucide-react'

/**
 * Checkout modal opened directly from a pricing card on /plans, so the user
 * never has to re-select the plan on /billing. Stages:
 *
 *   not signed in  →  sign-in prompt
 *   signed in      →  promo code (auto-validated after a short pause; Apply is
 *                     a manual retry) → pick a payment method
 *   card           →  redirect to the Dodo hosted checkout (Visa / Mastercard);
 *                     the return lands on the dashboard, whose return-poll
 *                     confirms the payment
 *   KHQR           →  QR generated in the modal + status polling
 *   QR showing     →  Cancel + "already paid?" Telegram support button
 *   paid           →  success
 *
 * All requests reuse the same backend endpoints as the /billing page
 * (/payments/khqr, /payments/promo/preview, /payments/promo/claim,
 * /payments/{id}/status) — no backend changes. The card rail posts
 * `method: 'dodo'` to /payments/khqr and is only offered when the deployment
 * has DODO_ENABLED on.
 */

const TELEGRAM_SUPPORT_URL = 'https://t.me/rayucode'

/** Shared with /plans (which writes the `?promo=` share-link value here). */
const PROMO_STORAGE_KEY = 'rayu_promo_code'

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
}

type Stage = 'checkout' | 'qr' | 'paid' | 'failed'

export default function PlanCheckoutModal({
  plan,
  onClose,
  initialPromo,
  initialInterval = 'monthly',
  companionPlans = [],
  onSelectPlan,
  onActivated,
}: {
  plan: Plan
  onClose: () => void
  /** Promo code from `/plans?promo=...` or the previously stored one. */
  initialPromo?: string
  /** Billing cycle chosen on the pricing page. */
  initialInterval?: BillingInterval
  /** Optional complementary plans (Add-ons after buying Base, or Base plans after buying an Add-on). */
  companionPlans?: Plan[]
  /** Open checkout for a complementary plan right after activating this one. */
  onSelectPlan?: (plan: Plan) => void
  /** Notify parent when payment confirms so active badges refresh immediately. */
  onActivated?: (planCode: string) => void
}) {
  const { token, status } = useRayuToken()
  // useRayuToken resolves the stored session asynchronously; give it a beat
  // before deciding the user is signed out, so the sign-in prompt never flashes
  // for a logged-in user.
  const [authReady, setAuthReady] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setAuthReady(true), 400)
    return () => clearTimeout(t)
  }, [])

  const [stage, setStage] = useState<Stage>('checkout')
  const [paidActivated, setPaidActivated] = useState(true)
  const [selectedInterval, setSelectedInterval] = useState<BillingInterval>(initialInterval)
  const [khqr, setKhqr] = useState<KhqrResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [cardBusy, setCardBusy] = useState<CardRail | null>(null)
  const [error, setError] = useState('')
  // Card rails are env-gated; offer Dodo and/or Stripe whenever enabled.
  const rails = useCardRailsEnabled(token)
  const hasAnyCardRail = rails.dodo === true || rails.stripe === true
  // Every action in this modal is a local payment (KHQR or a $0 promo claim), so
  // the same acceptance gate covers both buttons.
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  // Promo code state. The preview is validated automatically ~500ms after the
  // user stops typing; Apply (revalidatePromo) is the manual retry path.
  const { option: billingOption } = resolvePlanBillingOption(plan, selectedInterval)
  const activeInterval = billingOption.interval
  const intervalMeta = BILLING_INTERVAL_META[activeInterval]
  const cycleSavings = intervalSavingsPercent(plan, billingOption)

  const [promoInput, setPromoInput] = useState(initialPromo ?? '')
  const {
    preview: promo,
    error: promoError,
    checking: promoChecking,
    revalidate: revalidatePromo,
  } = usePromoPreview({
    token,
    planCode: plan.code,
    code: promoInput,
    billingInterval: activeInterval,
  })
  // The $0 claim has its own busy/error state — the hook owns the preview only.
  const [claimBusy, setClaimBusy] = useState(false)
  const [claimError, setClaimError] = useState('')
  // The billing overview, fetched once the session is resolved, so a renew-early
  // purchase can be warned about before payment. Best-effort: checkout still works if
  // it fails, just without the warning.
  const [overview, setOverview] = useState<BillingOverview | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const basePriceCents = billingOption.priceCents
  const planPrice = (basePriceCents / 100).toFixed(2)
  const payAmount = promo ? (promo.finalCents / 100).toFixed(2) : planPrice
  // Admin-set card tax (Dodo/Visa only) — display mirror of the server's charge
  // math, on the AFTER-PROMO subtotal. KHQR keeps the pre-tax amount; a $0 promo
  // claim is never taxed.
  const taxBps = plan.cardTaxBps ?? 0
  const subtotalCents = promo ? promo.finalCents : basePriceCents
  const taxCents = cardTaxCents(subtotalCents, taxBps)
  const totalCents = subtotalCents + taxCents
  const showCardTax = rails.dodo === true && taxBps > 0 && !promo?.isFree
  // Cosmetic "was" anchor for the on-page promo; the DB price (what this modal
  // charges) is unchanged — see planPromo().
  const planSale = planPromo(plan, activeInterval)

  // Slot-aware checkout context: buying a new Add-on stacks alongside Base without
  // replacing it, whereas replacing/renewing a live subscription in the SAME slot
  // forfeits that slot's remaining days while carrying over its unused credits.
  const slotCtx = resolveCheckoutSlotContext(plan, overview)
  const isAddon = isAddonPlan(plan)
  const restrictedModels = plan.restrictedModels ?? []

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }

  useEffect(() => () => stopPolling(), [])

  // Load the billing overview once the session is known so an active paid plan can be
  // detected for the renew-early warning.
  useEffect(() => {
    if (!token) return
    const ac = new AbortController()
    billingApi
      .overview(token, ac.signal)
      .then(setOverview)
      .catch(() => {
        /* warning is best-effort; the purchase flow must not depend on it */
      })
    return () => ac.abort()
  }, [token])

  // Remember a code the user typed so it pre-fills the next checkout. Clearing
  // the input deliberately leaves the stored value alone.
  useEffect(() => {
    const code = promoInput.trim()
    if (!code) return
    try {
      localStorage.setItem(PROMO_STORAGE_KEY, code)
    } catch {
      // Storage unavailable (private mode / disabled cookies): the code still
      // applies for this checkout.
    }
  }, [promoInput])

  function startPolling(paymentId: number) {
    stopPolling()
    pollRef.current = setInterval(async () => {
      if (!token) return
      try {
        const res = await fetch(apiUrl(`/payments/${paymentId}/status`), {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) return
        const data = (await res.json()) as PaymentStatus
        if (data.status === 'paid') {
          stopPolling()
          const isActivated = data.activated !== false
          setPaidActivated(isActivated)
          setStage('paid')
          if (isActivated) {
            onActivated?.(data.planCode || plan.code)
          }
        } else if (data.status !== 'pending') {
          stopPolling()
          setStage('failed')
        }
      } catch {
        /* keep polling through transient errors */
      }
    }, 3000)
  }

  // Confirm → generate the KHQR QR for the (discounted) amount.
  async function initiatePayment() {
    if (!token || !acceptedTerms) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(apiUrl('/payments/khqr'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          planCode: plan.code,
          method: 'aba',
          billingInterval: activeInterval,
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
      setStage('qr')
      startPolling(data.paymentId)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  // Card rail: create a Dodo or Stripe hosted checkout and redirect to it. The
  // return URL lands on the dashboard, whose shared return-poll confirms the
  // payment and activates the plan. The promo (if any and not $0) is passed so
  // the charged amount matches the preview.
  async function payByCard(rail: CardRail) {
    if (!token || !acceptedTerms) return
    setCardBusy(rail)
    setError('')
    try {
      await payWithCard(
        '/payments/khqr',
        {
          planCode: plan.code,
          billingInterval: activeInterval,
          ...(promo && !promo.isFree ? { promoCode: promo.code } : {}),
        },
        token,
        rail,
      )
      // On success payWithCard redirects the browser; if it ever returns, keep
      // the busy state so the button cannot be double-clicked.
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setCardBusy(null)
    }
  }

  // Claim a $0 (100%-off) plan — activates immediately, no QR needed.
  async function claimFree() {
    if (!token || !promo?.isFree || !acceptedTerms) return
    setClaimBusy(true)
    setClaimError('')
    setError('')
    try {
      const res = await fetch(apiUrl('/payments/promo/claim'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          planCode: plan.code,
          code: promo.code,
          billingInterval: activeInterval,
        }),
      })
      if (!res.ok) {
        const data = (await res.json()) as { message?: string }
        setClaimError(data.message ?? `Error ${res.status}`)
        return
      }
      setPaidActivated(true)
      setStage('paid')
      onActivated?.(plan.code)
    } catch (e) {
      setClaimError(e instanceof Error ? e.message : String(e))
    } finally {
      setClaimBusy(false)
    }
  }

  // Cancel the QR and go back to the confirm step.
  function cancelQr() {
    stopPolling()
    setKhqr(null)
    setStage('checkout')
  }

  function closeModal() {
    stopPolling()
    onClose()
  }

  return (
    <div
      className={styles.overlay}
      onClick={closeModal}
      role="dialog"
      aria-modal="true"
      aria-label={`Checkout — ${plan.name} ${isAddon ? 'add-on' : 'plan'}`}
    >
      <div className={styles.panel} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className={styles.mHead}>
          <div>
            <span className="label"><Glyph />{isAddon ? 'Add-on Checkout' : 'Checkout'}</span>
            <h2 className="d-sm">{plan.name}</h2>
            <span className={styles.mPrice}>
              {planSale && (
                <s><span className="sr-only">Was </span>{formatPrice(planSale.anchorCents)}</s>
              )}
              {formatPrice(basePriceCents)} {intervalMeta.suffix}
              {cycleSavings > 0 ? ` (save ${cycleSavings}%)` : ''}
            </span>
          </div>
          <button type="button" onClick={closeModal} aria-label="Close" className={styles.close}>
            <X size={15} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* ── Stage: checking session ── */}
        {!authReady && (
          <p className={`${styles.center} ${styles.muted}`} role="status">Checking sign-in…</p>
        )}

        {/* ── Stage: not signed in ── */}
        {authReady && !token && (
          <div className={styles.center}>
            <p className="t-md">You need to sign in first.</p>
            <p className={styles.bodyText}>
              Sign in to continue {isAddon ? 'getting the' : 'upgrading to the'}{' '}
              <strong>{plan.name}</strong> {isAddon ? 'add-on' : 'plan'}. Your selection will still
              be here.
            </p>
            <a href="/sign-in" className="hbtn hbtn-primary">Sign in</a>
            {status === 'unauthenticated' && (
              <p className={styles.muted} style={{ marginTop: 16 }}>
                New to Rayu? <a href="/sign-up" className={styles.linkInk}>Create an account</a>
              </p>
            )}
          </div>
        )}

        {/* ── Stage: promo + confirm (signed in) ── */}
        {token && stage === 'checkout' && (
          <div>
            <div className="mb-4">
              <BillingIntervalSwitcher
                plans={[plan]}
                value={activeInterval}
                onChange={setSelectedInterval}
                variant="app"
              />
            </div>
            {slotCtx.isStackingNewAddon && (
              <div className={styles.callout}>
                <strong>
                  {slotCtx.activeBaseSub ? 'Stackable Add-on' : 'Standalone Add-on'}
                </strong>
                {slotCtx.activeBaseSub
                  ? `Adds alongside your active ${slotCtx.activeBaseSub.planName} plan without replacing it, with its own dedicated monthly credit pool.`
                  : 'Works on its own — no paid base plan required. Includes its own dedicated monthly credit pool, and you can pair it with a base plan any time.'}
                {restrictedModels.length > 0
                  ? restrictedModels.some((m) => m.requiresPolicyAcceptance === true)
                    ? ` Includes ${restrictedModels.map((m) => m.name).join(', ')} without manual approval once payment confirms (one-time policy acceptance applies).`
                    : ` Unlocks ${restrictedModels.map((m) => m.name).join(', ')} automatically once payment confirms — no manual approval request needed.`
                  : ''}
              </div>
            )}
            {slotCtx.showRenewEarlyWarning && slotCtx.sameSlotLiveSub && (
              <div className={styles.callout}>
                <strong>
                  {slotCtx.isAddon ? `Renewing ${slotCtx.sameSlotLiveSub.planName} early` : 'Renewing early'}
                </strong>
                Your current {slotCtx.sameSlotLiveSub.planName} slot&rsquo;s remaining days will be
                replaced when the new term activates, and its unused credits (
                {slotCtx.sameSlotLiveSub.remainingCredits.toLocaleString()}) will carry over into
                the new period.
                {(slotCtx.sameSlotLiveSub.termEnd ?? slotCtx.sameSlotLiveSub.periodEnd)
                  ? ` Current term ends ${new Date((slotCtx.sameSlotLiveSub.termEnd ?? slotCtx.sameSlotLiveSub.periodEnd)!).toLocaleDateString()}.`
                  : ''}{' '}
                {slotCtx.isAddon
                  ? 'Your base plan and any other add-ons stay untouched. '
                  : ''}
                If the payment does not complete, nothing changes.
              </div>
            )}
            <label htmlFor="checkout-promo" className={`label ${styles.fieldLabel}`}>Promo code (optional)</label>
            <div className={styles.promoRow}>
              <input
                id="checkout-promo"
                value={promoInput}
                aria-busy={promoChecking}
                onChange={(e) => {
                  setPromoInput(e.target.value)
                  setClaimError('')
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    revalidatePromo()
                  }
                }}
                placeholder="e.g. rayu-cli"
                className={styles.input}
              />
              <button
                type="button"
                disabled={!promoInput.trim() || promoChecking}
                onClick={revalidatePromo}
                className="hbtn hbtn-white"
              >
                {promoChecking ? 'Checking…' : 'Apply'}
              </button>
            </div>
            {(promoError || claimError) && (
              <p className={styles.err} role="alert">{promoError || claimError}</p>
            )}
            {promo && (
              <div className={styles.summary}>
                <div>
                  <span>Original</span>
                  <span className={styles.num}>${(promo.originalCents / 100).toFixed(2)}</span>
                </div>
                <div className={styles.save}>
                  <span>Discount ({promo.code})</span>
                  <span className={styles.num}>−${(promo.discountCents / 100).toFixed(2)}</span>
                </div>
                <div className={styles.total}>
                  <span>You pay</span>
                  <span className={styles.num}>
                    {promo.isFree ? 'FREE' : `$${(promo.finalCents / 100).toFixed(2)}`}
                  </span>
                </div>
                {promo.rewardCredits > 0 && (
                  <p>
                    You&apos;ll receive {promo.rewardCredits.toLocaleString()} credits after this
                    paid purchase.
                  </p>
                )}
              </div>
            )}

            {error && <p className={styles.err} role="alert">{error}</p>}

            {/* Required acceptance for every local payment action below. */}
            <div className={styles.terms}>
              <label htmlFor="accept-local-terms">
                <input
                  id="accept-local-terms"
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                />
                <span>
                  I accept the{' '}
                  <a
                    href={LOCAL_PAYMENT_TERMS_PATH}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.linkInk}
                  >
                    Local Payment Terms
                  </a>
                </span>
              </label>
              <p>
                Your subscription does not renew automatically. Renew manually when you
                wish to continue.
              </p>
            </div>

            {/* Action: claim for $0, or pick a payment method (card / KHQR). */}
            {promo?.isFree ? (
              <button
                type="button"
                disabled={claimBusy || !acceptedTerms}
                onClick={() => void claimFree()}
                className={`hbtn hbtn-primary ${styles.wide}`}
              >
                {claimBusy ? 'Claiming…' : 'Claim for $0 and activate'}
              </button>
            ) : (
              <>
                {showCardTax && (
                  <div className={styles.summary}>
                    <div>
                      <span>Subtotal</span>
                      <span className={styles.num}>${(subtotalCents / 100).toFixed(2)}</span>
                    </div>
                    <div>
                      <span>Tax ({formatBpsPercent(taxBps)}%)</span>
                      <span className={styles.num}>${(taxCents / 100).toFixed(2)}</span>
                    </div>
                    <div className={styles.total}>
                      <span>Total</span>
                      <span className={styles.num}>${(totalCents / 100).toFixed(2)}</span>
                    </div>
                    <p>
                      Visa / Mastercard (Dodo) includes tax.{' '}
                      {rails.stripe === true ? 'Stripe and ABA KHQR are' : 'ABA KHQR is'} charged the
                      pre-tax amount.
                    </p>
                  </div>
                )}
                <div className={styles.payMethods}>
                  <button
                    type="button"
                    disabled={loading || cardBusy != null || !acceptedTerms}
                    onClick={() => void initiatePayment()}
                    className={`hbtn hbtn-primary ${styles.wide} ${styles.payPrimaryBtn}`}
                  >
                    <span className={styles.recBadge}>Recommended</span>
                    <span className={styles.payBtnInner}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- 20px static ABA mark */}
                      <img
                        src="/brand/aba-bank.png"
                        alt=""
                        width={20}
                        height={20}
                        className={styles.payLogo}
                        aria-hidden="true"
                      />
                      {loading
                        ? 'Generating QR…'
                        : `Pay $${payAmount} with ABA KHQR`}
                    </span>
                  </button>
                  {hasAnyCardRail && (
                    <div className={styles.orDivider} aria-hidden="true"><span>or pay by card</span></div>
                  )}
                  {rails.dodo === true && (
                    <button
                      type="button"
                      disabled={cardBusy != null || loading || !acceptedTerms}
                      onClick={() => void payByCard('dodo')}
                      className={`hbtn hbtn-white ${styles.wide}`}
                    >
                      <span className={styles.payBtnInner}>
                        <CreditCard size={17} strokeWidth={1.75} aria-hidden="true" />
                        {cardBusy === 'dodo'
                          ? 'Opening secure checkout…'
                          : `Pay $${showCardTax ? (totalCents / 100).toFixed(2) : payAmount} with Visa / Mastercard${rails.stripe === true ? ' (Dodo)' : ''}`}
                      </span>
                    </button>
                  )}
                  {rails.stripe === true && (
                    <button
                      type="button"
                      disabled={cardBusy != null || loading || !acceptedTerms}
                      onClick={() => void payByCard('stripe')}
                      className={`hbtn hbtn-white ${styles.wide}`}
                    >
                      <span className={styles.payBtnInner}>
                        <CreditCard size={17} strokeWidth={1.75} aria-hidden="true" />
                        {cardBusy === 'stripe'
                          ? 'Opening secure checkout…'
                          : `Pay $${payAmount} with card${rails.dodo === true ? ' (Stripe)' : ''}`}
                      </span>
                    </button>
                  )}
                </div>
              </>
            )}
            <p className={styles.fine}>
              {rails.dodo === true && rails.stripe === true
                ? `KHQR via ABA Bank, or secure card checkout (Dodo / Stripe). Activates a ${intervalMeta.termDays}-day term`
                : rails.dodo === true
                  ? `KHQR via ABA Bank, or secure card checkout (Visa / Mastercard) via Dodo Payments. Activates a ${intervalMeta.termDays}-day term`
                  : rails.stripe === true
                    ? `KHQR via ABA Bank, or secure card checkout via Stripe. Activates a ${intervalMeta.termDays}-day term`
                    : `Secure KHQR payment via ABA Bank. Activates a ${intervalMeta.termDays}-day term`}
              {activeInterval !== 'monthly'
                ? ' with your credit allowance refreshing automatically every 30 days.'
                : '.'}
            </p>
          </div>
        )}

        {/* ── Stage: QR generated, waiting for payment ── */}
        {token && stage === 'qr' && khqr && (
          <div>
            <KhqrCard
              merchant="CHOENG RAYU"
              amount={(khqr.amountCents / 100).toFixed(2)}
              currency={khqr.currency}
              qrValue={khqr.qr}
              onCancel={cancelQr}
              status="pending"
            />
            <p className={styles.fine} role="status">
              Already scanned and paid? Keep this open. We confirm automatically within a few
              seconds.
            </p>
            {/* Already-paid escape hatch: users who paid but the QR is still
                showing need a direct line to support. */}
            <a
              href={TELEGRAM_SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`hbtn hbtn-white ${styles.wide}`}
              style={{ marginTop: 12 }}
            >
              <Send size={15} strokeWidth={1.6} aria-hidden="true" />
              Already paid but still seeing this? Contact us on Telegram
            </a>
          </div>
        )}

        {/* ── Stage: paid ── */}
        {token && stage === 'paid' && (
          <div className={styles.center} role="status">
            <div className={styles.done}><Glyph kind="check" size={18} /></div>
            <p className="t-md">Payment confirmed</p>
            <p className={styles.bodyText}>
              {paidActivated ? (
                <>
                  Your <strong>{plan.name}</strong> {isAddon ? 'add-on' : 'plan'} has been activated.
                  {isAddon && !slotCtx.activeBaseSub
                    ? ' It works standalone right away — no paid base plan needed.'
                    : ''}
                </>
              ) : (
                <>
                  Payment received, but activation is pending reconciliation (a newer subscription
                  may already be active). Contact support if you need a refund or manual review.
                </>
              )}
            </p>
            <div className={styles.actions}>
              <a href="/dashboard" className="hbtn hbtn-primary">Go to dashboard</a>
              {!paidActivated && (
                <a
                  href={TELEGRAM_SUPPORT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hbtn hbtn-white"
                >
                  Contact support
                </a>
              )}
            </div>
            {paidActivated && onSelectPlan && companionPlans.length > 0 && (!isAddon || !slotCtx.activeBaseSub) && (
              <div className="mt-5 border-t border-[var(--hairline)] pt-4 text-left">
                <p className={styles.muted}>
                  {isAddon
                    ? 'Also want standard hosted models? Pair with a Base plan:'
                    : 'Want specialized or uncensored models too? Stack an Add-on:'}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {companionPlans.slice(0, 3).map((comp) => {
                    const { option } = resolvePlanBillingOption(comp, activeInterval)
                    const labelSuffix =
                      option.interval === 'monthly'
                        ? '/mo'
                        : `/${BILLING_INTERVAL_META[option.interval].shortLabel}`
                    return (
                      <button
                        key={comp.code}
                        type="button"
                        onClick={() => onSelectPlan(comp)}
                        className="hbtn hbtn-white"
                        style={{ height: 36, fontSize: 13, padding: '0 12px', marginTop: 0 }}
                      >
                        + {comp.name} ({formatPrice(option.priceCents)}{labelSuffix})
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Stage: failed / expired ── */}
        {token && stage === 'failed' && (
          <div className={styles.center} role="alert">
            <p className={styles.failTitle}>Payment failed or expired.</p>
            <p className={styles.bodyText}>
              No money was moved for this attempt. You can try again.
            </p>
            <div className={styles.actions}>
              <button type="button" onClick={cancelQr} className="hbtn hbtn-primary">
                Try again
              </button>
              <a
                href={TELEGRAM_SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hbtn hbtn-white"
              >
                Contact support
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
