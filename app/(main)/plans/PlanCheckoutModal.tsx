'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import { apiUrl } from '@/lib/config'
import {
  BILLING_INTERVAL_META,
  Plan,
  formatPrice,
  intervalSavingsPercent,
  isAddonPlan,
  planPromo,
  plansCheckoutAuthHref,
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
import { useRelayLang } from '../components/relayLang'
import styles from './plans.module.css'
import { Check, Clock, CreditCard, Send, X } from 'lucide-react'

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
type TraceState = 'done' | 'active' | 'pending'

const TRACE_STEPS = ['Plan', 'Pay', 'Activated'] as const
const TRACE_STEPS_KM = ['កញ្ចប់', 'បង់ប្រាក់', 'បានសកម្ម'] as const

const INTERVAL_SUFFIX_KM: Record<BillingInterval, string> = {
  monthly: '/ ខែ',
  quarterly: '/ 3 ខែ',
  semiannual: '/ 6 ខែ',
  yearly: '/ ឆ្នាំ',
}

const INTERVAL_SHORT_KM: Record<BillingInterval, string> = {
  monthly: 'ខែ',
  quarterly: '3 ខែ',
  semiannual: '6 ខែ',
  yearly: 'ឆ្នាំ',
}

function priceText(cents: number, km: boolean): string {
  const label = formatPrice(cents)
  return km && label === 'Free' ? 'ឥតគិតថ្លៃ' : label
}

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
  const { token } = useRayuToken()
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'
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
  // Ascertain close intent while a QR is actively polling, instead of dropping
  // the confirmation window on one stray Escape or backdrop click.
  const [confirmClose, setConfirmClose] = useState(false)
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
  const panelRef = useRef<HTMLDivElement | null>(null)
  const keepWaitingRef = useRef<HTMLButtonElement | null>(null)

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

  // Plan → Pay → Activated trace. Activation pending never reads as complete.
  const traceStates: [TraceState, TraceState, TraceState] =
    stage === 'paid'
      ? paidActivated
        ? ['done', 'done', 'active']
        : ['done', 'done', 'pending']
      : stage === 'qr'
        ? ['done', 'active', 'pending']
        : stage === 'failed'
          ? ['done', 'done', 'pending']
          : ['active', 'pending', 'pending']

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }

  useEffect(() => () => stopPolling(), [])

  // Modal focus contract: remember what had focus, lock body scroll, move focus
  // into the dialog, and hand focus back on close.
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const panel = panelRef.current
    const target = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel
    target?.focus()
    return () => {
      document.body.style.overflow = previousOverflow
      previous?.focus()
    }
  }, [])

  // When the close confirmation appears, put focus on the safe choice.
  useEffect(() => {
    if (confirmClose) keepWaitingRef.current?.focus()
  }, [confirmClose])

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
          setConfirmClose(false)
          setStage('paid')
          if (isActivated) {
            onActivated?.(data.planCode || plan.code)
          }
        } else if (data.status !== 'pending') {
          stopPolling()
          setConfirmClose(false)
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
        setError(err.message ?? (km ? `កំហុស ${res.status}` : `Error ${res.status}`))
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
        setClaimError(data.message ?? (km ? `កំហុស ${res.status}` : `Error ${res.status}`))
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
    setConfirmClose(false)
    setKhqr(null)
    setStage('checkout')
  }

  function closeModal() {
    stopPolling()
    onClose()
  }

  function requestClose() {
    if (stage === 'qr') {
      setConfirmClose(true)
      return
    }
    closeModal()
  }

  function onDialogKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      requestClose()
      return
    }
    if (event.key !== 'Tab') return
    const panel = panelRef.current
    if (!panel) return
    const focusable = Array.from(
      panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.getClientRects().length > 0 || el === document.activeElement)
    if (!focusable.length) {
      event.preventDefault()
      panel.focus()
      return
    }
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  // Guest auth links return to `/plans` with the chosen plan + interval so the
  // checkout modal reopens at the confirm step (no payment starts by itself).
  const checkoutIntentInput = {
    planCode: plan.code,
    interval: activeInterval,
    promo: promoInput.trim() || undefined,
  }
  const signInHref = plansCheckoutAuthHref('/sign-in', checkoutIntentInput)
  const signUpHref = plansCheckoutAuthHref('/sign-up', checkoutIntentInput)

  return (
    <div className={styles.overlay} onClick={requestClose}>
      <div
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onDialogKeyDown}
      >
        {/* Plan → Pay → Activated trace */}
        <ol className={styles.trace} aria-label={km ? 'វឌ្ឍនភាពនៃការទូទាត់ប្រាក់' : 'Checkout progress'}>
          {(km ? TRACE_STEPS_KM : TRACE_STEPS).map((label, i) => (
            <Fragment key={label}>
              {i > 0 && (
                <li
                  className={`${styles.traceLine}${traceStates[i - 1] === 'done' ? ` ${styles.traceLineDone}` : ''}`}
                  aria-hidden="true"
                />
              )}
              <li
                className={`${styles.traceItem}${traceStates[i] === 'done' ? ` ${styles.traceDone}` : traceStates[i] === 'active' ? ` ${styles.traceActive}` : ''}`}
                aria-current={traceStates[i] === 'active' ? 'step' : undefined}
              >
                <span className={styles.traceDot} aria-hidden="true" />
                <span className={styles.traceLabel}>{label}</span>
                <span className="sr-only">
                  {traceStates[i] === 'done'
                    ? (km ? ' (រួចរាល់)' : ' (done)')
                    : traceStates[i] === 'active'
                      ? (km ? ' (បច្ចុប្បន្ន)' : ' (current)')
                      : (km ? ' (កំពុងរង់ចាំ)' : ' (pending)')}
                </span>
              </li>
            </Fragment>
          ))}
        </ol>

        {/* Header */}
        <div className={styles.mHead}>
          <div>
            <span className={styles.eyebrow}><Glyph />{isAddon
              ? (km ? 'ទូទាត់ប្រាក់កញ្ចប់បន្ថែម' : 'Add-on Checkout')
              : (km ? 'ទូទាត់ប្រាក់' : 'Checkout')}</span>
            <h2 id="checkout-title" className={styles.mTitle}>{plan.name}</h2>
            <span className={styles.mPrice}>
              {planSale && (
                <s><span className="sr-only">{km ? 'តម្លៃដើម ' : 'Was '}</span>{formatPrice(planSale.anchorCents)}</s>
              )}
              {priceText(basePriceCents, km)} {km ? INTERVAL_SUFFIX_KM[activeInterval] : intervalMeta.suffix}
              {cycleSavings > 0 ? (km ? ` (សន្សំបាន ${cycleSavings}%)` : ` (save ${cycleSavings}%)`) : ''}
            </span>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label={km ? 'បិទ' : 'Close'}
            className={styles.close}
            data-autofocus
          >
            <X size={16} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Close confirmation while the QR is polling */}
        {confirmClose && stage === 'qr' && (
          <div className={styles.confirm} role="alert" aria-label={km ? 'ការបញ្ជាក់បិទការទូទាត់ប្រាក់' : 'Close checkout confirmation'}>
            <strong>{km ? 'ពិនិត្យផ្ទាំងគ្រប់គ្រងរបស់អ្នកមុននឹងបង់ប្រាក់ម្តងទៀត។' : 'Check your dashboard before paying again.'}</strong>
            <p>
              {km
                ? 'ប្រសិនបើអ្នកបានបង់ប្រាក់រួចហើយ សូមបន្តបើកបង្អួចនេះ ដើម្បីយើងបញ្ជាក់ដោយស្វ័យប្រវត្តិ។ ការបិទនឹងបញ្ឈប់ការពិនិត្យក្នុងបង្អួចនេះ។'
                : 'If you have already paid, keep this window open so we confirm automatically. Closing stops the check in this window.'}
            </p>
            <div className={styles.confirmActions}>
              <button
                type="button"
                ref={keepWaitingRef}
                className={styles.smallBtn}
                onClick={() => setConfirmClose(false)}
              >
                {km ? 'បន្តរង់ចាំ' : 'Keep waiting'}
              </button>
              <button type="button" className={styles.smallBtn} onClick={closeModal}>
                {km ? 'បិទការទូទាត់ប្រាក់' : 'Close checkout'}
              </button>
            </div>
          </div>
        )}

        {/* ── Stage: checking session ── */}
        {!authReady && (
          <p className={`${styles.center} ${styles.muted}`} role="status">{km ? 'កំពុងពិនិត្យការចូលគណនី…' : 'Checking sign-in…'}</p>
        )}

        {/* ── Stage: not signed in ── */}
        {authReady && !token && (
          <div className={styles.center}>
            <p className={styles.mTitle}>{km ? 'អ្នកត្រូវចូលគណនីជាមុនសិន។' : 'You need to sign in first.'}</p>
            <p className={styles.bodyText}>
              {km ? (
                isAddon
                  ? <>ចូលគណនីដើម្បីបន្តទិញកញ្ចប់បន្ថែម <strong>{plan.name}</strong>។ ជម្រើសរបស់អ្នកនឹងនៅតែមាននៅទីនេះ។</>
                  : <>ចូលគណនីដើម្បីបន្តដំឡើងទៅកញ្ចប់តម្លៃ <strong>{plan.name}</strong>។ ជម្រើសរបស់អ្នកនឹងនៅតែមាននៅទីនេះ។</>
              ) : (
                <>Sign in to continue {isAddon ? 'getting the' : 'upgrading to the'}{' '}
                  <strong>{plan.name}</strong> {isAddon ? 'add-on' : 'plan'}. Your selection will still be here.</>
              )}
            </p>
            <div className={styles.actions}>
              <a href={signInHref} className={styles.actionPrimary}>{km ? 'ចូលគណនី' : 'Sign in'}</a>
              <a href={signUpHref} className={styles.actionSecondary}>{km ? 'បង្កើតគណនី' : 'Create an account'}</a>
            </div>
          </div>
        )}

        {/* ── Stage: promo + confirm (signed in) ── */}
        {token && stage === 'checkout' && (
          <div>
            <div className={styles.interval} style={{ marginBottom: 16 }}>
              <BillingIntervalSwitcher
                plans={[plan]}
                value={activeInterval}
                onChange={setSelectedInterval}
                variant="app"
                km={km}
              />
            </div>
            {slotCtx.isStackingNewAddon && (
              <div className={styles.callout}>
                <strong>
                  {slotCtx.activeBaseSub
                    ? (km ? 'កញ្ចប់បន្ថែមអាចបញ្ចូលបាន' : 'Stackable Add-on')
                    : (km ? 'កញ្ចប់បន្ថែមដាច់ដោយឡែក' : 'Standalone Add-on')}
                </strong>
                {km
                  ? (slotCtx.activeBaseSub
                      ? `បន្ថែមជាមួយកញ្ចប់ ${slotCtx.activeBaseSub.planName} សកម្មរបស់អ្នក ដោយមិនជំនួសវា ហើយមានឥណទានប្រចាំខែដាច់ដោយឡែករបស់ខ្លួន។`
                      : 'ដំណើរការដោយខ្លួនឯង — មិនចាំបាច់មានកញ្ចប់មូលដ្ឋានបង់ប្រាក់ទេ។ រួមមានឥណទានប្រចាំខែដាច់ដោយឡែករបស់ខ្លួន ហើយអ្នកអាចភ្ជាប់វាជាមួយកញ្ចប់មូលដ្ឋានបានគ្រប់ពេល។')
                  : (slotCtx.activeBaseSub
                      ? `Adds alongside your active ${slotCtx.activeBaseSub.planName} plan without replacing it, with its own dedicated monthly credit pool.`
                      : 'Works on its own — no paid base plan required. Includes its own dedicated monthly credit pool, and you can pair it with a base plan any time.')}
                {restrictedModels.length > 0
                  ? restrictedModels.some((m) => m.requiresPolicyAcceptance === true)
                    ? (km
                        ? ` រួមមាន ${restrictedModels.map((m) => m.name).join(', ')} ដោយមិនចាំបាច់អនុម័តដោយដៃ នៅពេលការទូទាត់បានបញ្ជាក់ (ត្រូវយល់ព្រមលើគោលការណ៍ម្តងប៉ុណ្ណោះ)។`
                        : ` Includes ${restrictedModels.map((m) => m.name).join(', ')} without manual approval once payment confirms (one-time policy acceptance applies).`)
                    : (km
                        ? ` ដោះសោ ${restrictedModels.map((m) => m.name).join(', ')} ដោយស្វ័យប្រវត្តិនៅពេលការទូទាត់បានបញ្ជាក់ — មិនចាំបាច់ស្នើសុំអនុម័តដោយដៃទេ។`
                        : ` Unlocks ${restrictedModels.map((m) => m.name).join(', ')} automatically once payment confirms — no manual approval request needed.`)
                  : ''}
              </div>
            )}
            {slotCtx.showRenewEarlyWarning && slotCtx.sameSlotLiveSub && (
              <div className={styles.callout}>
                <strong>
                  {slotCtx.isAddon
                    ? (km ? `ការបន្ត ${slotCtx.sameSlotLiveSub.planName} មុនកាលកំណត់` : `Renewing ${slotCtx.sameSlotLiveSub.planName} early`)
                    : (km ? 'ការបន្តមុនកាលកំណត់' : 'Renewing early')}
                </strong>
                {km
                  ? `ថ្ងៃនៅសល់នៃកន្លែង ${slotCtx.sameSlotLiveSub.planName} បច្ចុប្បន្នរបស់អ្នក នឹងត្រូវបានជំនួសនៅពេលអាជ្ញាបណ្ណថ្មីចូលជាធរមាន ហើយឥណទានដែលមិនបានប្រើ (${slotCtx.sameSlotLiveSub.remainingCredits.toLocaleString()}) នឹងត្រូវបានផ្ទេរទៅរយៈពេលថ្មី។`
                  : <>Your current {slotCtx.sameSlotLiveSub.planName} slot&rsquo;s remaining days will be replaced when the new term activates, and its unused credits ({slotCtx.sameSlotLiveSub.remainingCredits.toLocaleString()}) will carry over into the new period.</>}
                {(slotCtx.sameSlotLiveSub.termEnd ?? slotCtx.sameSlotLiveSub.periodEnd)
                  ? (km
                      ? ` អាជ្ញាបណ្ណបច្ចុប្បន្នបញ្ចប់ ${new Date((slotCtx.sameSlotLiveSub.termEnd ?? slotCtx.sameSlotLiveSub.periodEnd)!).toLocaleDateString()}។`
                      : ` Current term ends ${new Date((slotCtx.sameSlotLiveSub.termEnd ?? slotCtx.sameSlotLiveSub.periodEnd)!).toLocaleDateString()}.`)
                  : ''}{' '}
                {slotCtx.isAddon
                  ? (km ? 'កញ្ចប់មូលដ្ឋាន និងកញ្ចប់បន្ថែមផ្សេងទៀតរបស់អ្នកមិនផ្លាស់ប្តូរទេ។ ' : 'Your base plan and any other add-ons stay untouched. ')
                  : ''}
                {km ? 'ប្រសិនបើការទូទាត់មិនបានសម្រេច គ្មានអ្វីផ្លាស់ប្តូរទេ។' : 'If the payment does not complete, nothing changes.'}
              </div>
            )}
            <label htmlFor="checkout-promo" className={styles.fieldLabel}>{km ? 'កូដបញ្ចុះតម្លៃ (ស្រេចចិត្ត)' : 'Promo code (optional)'}</label>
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
                placeholder={km ? 'ឧ. rayu-cli' : 'e.g. rayu-cli'}
                className={styles.input}
              />
              <button
                type="button"
                disabled={!promoInput.trim() || promoChecking}
                aria-busy={promoChecking}
                onClick={revalidatePromo}
                className={styles.applyBtn}
              >
                {promoChecking ? (km ? 'កំពុងពិនិត្យ…' : 'Checking…') : (km ? 'អនុវត្ត' : 'Apply')}
              </button>
            </div>
            {(promoError || claimError) && (
              <p className={styles.err} role="alert">{promoError || claimError}</p>
            )}
            {promo && (
              <div className={styles.summary}>
                <div>
                  <span>{km ? 'តម្លៃដើម' : 'Original'}</span>
                  <span className={styles.num}>${(promo.originalCents / 100).toFixed(2)}</span>
                </div>
                <div className={styles.save}>
                  <span>{km ? `បញ្ចុះតម្លៃ (${promo.code})` : `Discount (${promo.code})`}</span>
                  <span className={styles.num}>−${(promo.discountCents / 100).toFixed(2)}</span>
                </div>
                <div className={styles.total}>
                  <span>{km ? 'អ្នកត្រូវបង់' : 'You pay'}</span>
                  <span className={styles.num}>
                    {promo.isFree ? (km ? 'ឥតគិតថ្លៃ' : 'FREE') : `$${(promo.finalCents / 100).toFixed(2)}`}
                  </span>
                </div>
                {promo.rewardCredits > 0 && (
                  <p>
                    {km
                      ? `អ្នកនឹងទទួលបាន ${promo.rewardCredits.toLocaleString()} ឥណទាន បន្ទាប់ពីការទិញបង់ប្រាក់នេះ។`
                      : `You'll receive ${promo.rewardCredits.toLocaleString()} credits after this paid purchase.`}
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
                  {km ? 'ខ្ញុំទទួលយក ' : 'I accept the '}
                  <a
                    href={LOCAL_PAYMENT_TERMS_PATH}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.linkInk}
                  >
                    {km ? 'លក្ខខណ្ឌទូទាត់ក្នុងស្រុក' : 'Local Payment Terms'}
                  </a>
                </span>
              </label>
              <p>
                {km
                  ? 'ការជាវរបស់អ្នកមិនបន្តស្វ័យប្រវត្តិទេ។ សូមបន្តដោយដៃនៅពេលអ្នកចង់បន្ត។'
                  : 'Your subscription does not renew automatically. Renew manually when you wish to continue.'}
              </p>
            </div>

            {/* Action: claim for $0, or pick a payment method (card / KHQR). */}
            {promo?.isFree ? (
              <button
                type="button"
                disabled={claimBusy || !acceptedTerms}
                aria-busy={claimBusy}
                onClick={() => void claimFree()}
                className={`${styles.wide} ${styles.primaryBtn}`}
              >
                {claimBusy
                  ? (km ? 'កំពុងទាមទារ…' : 'Claiming…')
                  : (km ? 'ទាមទារដោយ $0 និងដាក់ឱ្យដំណើរការ' : 'Claim for $0 and activate')}
              </button>
            ) : (
              <>
                {showCardTax && (
                  <div className={styles.summary}>
                    <div>
                      <span>{km ? 'សរុបរង' : 'Subtotal'}</span>
                      <span className={styles.num}>${(subtotalCents / 100).toFixed(2)}</span>
                    </div>
                    <div>
                      <span>{km ? `ពន្ធ (${formatBpsPercent(taxBps)}%)` : `Tax (${formatBpsPercent(taxBps)}%)`}</span>
                      <span className={styles.num}>${(taxCents / 100).toFixed(2)}</span>
                    </div>
                    <div className={styles.total}>
                      <span>{km ? 'សរុប' : 'Total'}</span>
                      <span className={styles.num}>${(totalCents / 100).toFixed(2)}</span>
                    </div>
                    <p>
                      {km
                        ? <>Visa / Mastercard (Dodo) រួមមានពន្ធ។ {rails.stripe === true ? 'Stripe និង ABA KHQR' : 'ABA KHQR'} ត្រូវបានគិតថ្លៃតាមចំនួនមុនពន្ធ។</>
                        : <>Visa / Mastercard (Dodo) includes tax.{' '}{rails.stripe === true ? 'Stripe and ABA KHQR are' : 'ABA KHQR is'} charged the pre-tax amount.</>}
                    </p>
                  </div>
                )}
                <div className={styles.payMethods}>
                  <button
                    type="button"
                    disabled={loading || cardBusy != null || !acceptedTerms}
                    aria-busy={loading}
                    onClick={() => void initiatePayment()}
                    className={`${styles.wide} ${styles.primaryBtn} ${styles.payPrimaryBtn}`}
                  >
                    <span className={styles.recBadge}>{km ? 'ណែនាំ' : 'Recommended'}</span>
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
                        ? (km ? 'កំពុងបង្កើត QR…' : 'Generating QR…')
                        : (km ? `បង់ $${payAmount} ជាមួយ ABA KHQR` : `Pay $${payAmount} with ABA KHQR`)}
                    </span>
                  </button>
                  {hasAnyCardRail && (
                    <div className={styles.orDivider} aria-hidden="true"><span>{km ? 'ឬបង់ដោយកាត' : 'or pay by card'}</span></div>
                  )}
                  {rails.dodo === true && (
                    <button
                      type="button"
                      disabled={cardBusy != null || loading || !acceptedTerms}
                      aria-busy={cardBusy === 'dodo'}
                      onClick={() => void payByCard('dodo')}
                      className={`${styles.wide} ${styles.cardBtn}`}
                    >
                      <span className={styles.payBtnInner}>
                        <CreditCard size={17} strokeWidth={1.75} aria-hidden="true" />
                        {cardBusy === 'dodo'
                          ? (km ? 'កំពុងបើកការទូទាត់ប្រាក់សុវត្ថិភាព…' : 'Opening secure checkout…')
                          : (km
                              ? `បង់ $${showCardTax ? (totalCents / 100).toFixed(2) : payAmount} ជាមួយ Visa / Mastercard${rails.stripe === true ? ' (Dodo)' : ''}`
                              : `Pay $${showCardTax ? (totalCents / 100).toFixed(2) : payAmount} with Visa / Mastercard${rails.stripe === true ? ' (Dodo)' : ''}`)}
                      </span>
                    </button>
                  )}
                  {rails.stripe === true && (
                    <button
                      type="button"
                      disabled={cardBusy != null || loading || !acceptedTerms}
                      aria-busy={cardBusy === 'stripe'}
                      onClick={() => void payByCard('stripe')}
                      className={`${styles.wide} ${styles.cardBtn}`}
                    >
                      <span className={styles.payBtnInner}>
                        <CreditCard size={17} strokeWidth={1.75} aria-hidden="true" />
                        {cardBusy === 'stripe'
                          ? (km ? 'កំពុងបើកការទូទាត់ប្រាក់សុវត្ថិភាព…' : 'Opening secure checkout…')
                          : (km
                              ? `បង់ $${payAmount} ដោយកាត${rails.dodo === true ? ' (Stripe)' : ''}`
                              : `Pay $${payAmount} with card${rails.dodo === true ? ' (Stripe)' : ''}`)}
                      </span>
                    </button>
                  )}
                </div>
              </>
            )}
            <p className={styles.fine}>
              {km
                ? (rails.dodo === true && rails.stripe === true
                    ? `KHQR តាមរយៈ ABA Bank ឬការទូទាត់ប្រាក់ដោយកាតសុវត្ថិភាព (Dodo / Stripe)។ ដាក់ឱ្យដំណើរការអាជ្ញាបណ្ណ ${intervalMeta.termDays} ថ្ងៃ`
                    : rails.dodo === true
                      ? `KHQR តាមរយៈ ABA Bank ឬការទូទាត់ប្រាក់ដោយកាតសុវត្ថិភាព (Visa / Mastercard) តាមរយៈ Dodo Payments។ ដាក់ឱ្យដំណើរការអាជ្ញាបណ្ណ ${intervalMeta.termDays} ថ្ងៃ`
                      : rails.stripe === true
                        ? `KHQR តាមរយៈ ABA Bank ឬការទូទាត់ប្រាក់ដោយកាតសុវត្ថិភាព តាមរយៈ Stripe។ ដាក់ឱ្យដំណើរការអាជ្ញាបណ្ណ ${intervalMeta.termDays} ថ្ងៃ`
                        : `ការទូទាត់ប្រាក់ KHQR សុវត្ថិភាព តាមរយៈ ABA Bank។ ដាក់ឱ្យដំណើរការអាជ្ញាបណ្ណ ${intervalMeta.termDays} ថ្ងៃ`)
                : (rails.dodo === true && rails.stripe === true
                    ? `KHQR via ABA Bank, or secure card checkout (Dodo / Stripe). Activates a ${intervalMeta.termDays}-day term`
                    : rails.dodo === true
                      ? `KHQR via ABA Bank, or secure card checkout (Visa / Mastercard) via Dodo Payments. Activates a ${intervalMeta.termDays}-day term`
                      : rails.stripe === true
                        ? `KHQR via ABA Bank, or secure card checkout via Stripe. Activates a ${intervalMeta.termDays}-day term`
                        : `Secure KHQR payment via ABA Bank. Activates a ${intervalMeta.termDays}-day term`)}
              {activeInterval !== 'monthly'
                ? (km ? ' ដោយឥណទានរបស់អ្នកបន្ថែមស្វ័យប្រវត្តិរៀងរាល់ 30 ថ្ងៃ។' : ' with your credit allowance refreshing automatically every 30 days.')
                : (km ? '។' : '.')}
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
              km={km}
            />
            <p className={styles.fine} role="status">
              {km
                ? 'បានស្កេន និងបង់ប្រាក់រួចហើយ? សូមបន្តបើកវា។ យើងបញ្ជាក់ដោយស្វ័យប្រវត្តិក្នុងរយៈពេលប៉ុន្មានវិនាទី។'
                : 'Already scanned and paid? Keep this open. We confirm automatically within a few seconds.'}
            </p>
            {/* Already-paid escape hatch: users who paid but the QR is still
                showing need a direct line to support. */}
            <a
              href={TELEGRAM_SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.wide} ${styles.cardBtn}`}
              style={{ marginTop: 12 }}
            >
              <Send size={15} strokeWidth={1.6} aria-hidden="true" />
              {km ? 'បានបង់ប្រាក់ហើយ តែនៅតែឃើញវា? ទាក់ទងយើងនៅ Telegram' : 'Already paid but still seeing this? Contact us on Telegram'}
            </a>
          </div>
        )}

        {/* ── Stage: paid ── */}
        {token && stage === 'paid' && (
          <div className={styles.center} role="status">
            {paidActivated ? (
              <div className={styles.done}><Check size={20} strokeWidth={2} aria-hidden="true" /></div>
            ) : (
              <div className={styles.pendingIcon}><Clock size={20} strokeWidth={1.8} aria-hidden="true" /></div>
            )}
            <p className={styles.mTitle}>{km ? 'ការទូទាត់ប្រាក់ត្រូវបានបញ្ជាក់' : 'Payment confirmed'}</p>
            <p className={styles.bodyText}>
              {paidActivated ? (
                km ? (
                  <>
                    {isAddon
                      ? <>កញ្ចប់បន្ថែម <strong>{plan.name}</strong> របស់អ្នកត្រូវបានដាក់ឱ្យដំណើរការ។</>
                      : <>កញ្ចប់តម្លៃ <strong>{plan.name}</strong> របស់អ្នកត្រូវបានដាក់ឱ្យដំណើរការ។</>}
                    {isAddon && !slotCtx.activeBaseSub
                      ? ' វាដំណើរការដាច់ដោយឡែកភ្លាមៗ — មិនចាំបាច់មានកញ្ចប់មូលដ្ឋានបង់ប្រាក់ទេ។'
                      : ''}
                  </>
                ) : (
                  <>
                    Your <strong>{plan.name}</strong> {isAddon ? 'add-on' : 'plan'} has been activated.
                    {isAddon && !slotCtx.activeBaseSub
                      ? ' It works standalone right away — no paid base plan needed.'
                      : ''}
                  </>
                )
              ) : (
                km
                  ? <>បានទទួលការទូទាត់ប្រាក់ ប៉ុន្តែការដាក់ឱ្យដំណើរការកំពុងរង់ចាំការផ្ទៀងផ្ទាត់ (ការជាវថ្មីជាងអាចកំពុងដំណើរការរួចហើយ)។ ទាក់ទងជំនួយ ប្រសិនបើអ្នកត្រូវការសងប្រាក់វិញ ឬការពិនិត្យដោយដៃ។</>
                  : <>Payment received, but activation is pending reconciliation (a newer subscription may already be active). Contact support if you need a refund or manual review.</>
              )}
            </p>
            {!paidActivated && (
              <div className={styles.inlineLinks}>
                <a href="/refund-policy#section-6" className={styles.inlineLink}>
                  {km ? 'បានបង់ប្រាក់តែមិនបានដាក់ឱ្យដំណើរការ? អានអ្វីដែលត្រូវធ្វើជាមុន →' : 'Paid but not activated? Read what to do first →'}
                </a>
              </div>
            )}
            <div className={styles.actions}>
              {paidActivated ? (
                <a href="/dashboard" className={styles.actionPrimary}>{km ? 'ទៅផ្ទាំងគ្រប់គ្រង' : 'Go to dashboard'}</a>
              ) : (
                <>
                  <a
                    href={TELEGRAM_SUPPORT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.actionPrimary}
                  >
                    {km ? 'ទាក់ទងជំនួយ' : 'Contact support'}
                  </a>
                  <a href="/dashboard" className={styles.actionSecondary}>{km ? 'ទៅផ្ទាំងគ្រប់គ្រង' : 'Go to dashboard'}</a>
                </>
              )}
            </div>
            {paidActivated && onSelectPlan && companionPlans.length > 0 && (!isAddon || !slotCtx.activeBaseSub) && (
              <div className={styles.companions}>
                <p>
                  {isAddon
                    ? (km ? 'ចង់បានម៉ូដែលបង្ហោះស្តង់ដារផងដែរ? ផ្គូផ្គងជាមួយកញ្ចប់មូលដ្ឋាន៖' : 'Also want standard hosted models? Pair with a Base plan:')
                    : (km ? 'ចង់បានម៉ូដែលឯកទេស ឬគ្មានការត្រួតពិនិត្យផងដែរ? បញ្ចូលកញ្ចប់បន្ថែម៖' : 'Want specialized or uncensored models too? Stack an Add-on:')}
                </p>
                <div className={styles.companionRow}>
                  {companionPlans.slice(0, 3).map((comp) => {
                    const { option } = resolvePlanBillingOption(comp, activeInterval)
                    const labelSuffix =
                      option.interval === 'monthly'
                        ? (km ? '/ខែ' : '/mo')
                        : (km ? `/${INTERVAL_SHORT_KM[option.interval]}` : `/${BILLING_INTERVAL_META[option.interval].shortLabel}`)
                    return (
                      <button
                        key={comp.code}
                        type="button"
                        onClick={() => onSelectPlan(comp)}
                        className={styles.companionBtn}
                      >
                        + {comp.name} ({priceText(option.priceCents, km)}{labelSuffix})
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
            <p className={styles.failTitle}>{km ? 'ការទូទាត់ប្រាក់បរាជ័យ ឬផុតកំណត់។' : 'Payment failed or expired.'}</p>
            <p className={styles.bodyText}>
              {km ? 'គ្មានប្រាក់ត្រូវបានផ្ទេរសម្រាប់ការប៉ុនប៉ងនេះទេ។ អ្នកអាចព្យាយាមម្តងទៀត។' : 'No money was moved for this attempt. You can try again.'}
            </p>
            <div className={styles.inlineLinks}>
              <a href="/refund-policy#section-6" className={styles.inlineLink}>{km ? 'ប្រាក់ត្រូវបានកាត់? អានអ្វីដែលត្រូវធ្វើជាមុន →' : 'Money deducted? Read what to do first →'}</a>
              <a href="/refund-policy#section-3" className={styles.inlineLink}>{km ? 'លក្ខខណ្ឌសងប្រាក់វិញ →' : 'Refund eligibility →'}</a>
            </div>
            <div className={styles.actions}>
              <button type="button" onClick={cancelQr} className={styles.actionPrimary}>
                {km ? 'ព្យាយាមម្តងទៀត' : 'Try again'}
              </button>
              <a
                href={TELEGRAM_SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.actionSecondary}
              >
                {km ? 'ទាក់ទងជំនួយ' : 'Contact support'}
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
