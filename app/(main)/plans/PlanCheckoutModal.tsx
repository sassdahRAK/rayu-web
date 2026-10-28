'use client'

import { useEffect, useRef, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { Plan, planPromo, formatPrice } from '@/lib/plans'
import { useRayuToken } from '@/lib/useRayuToken'
import { usePromoPreview } from '@/lib/usePromoPreview'
import { billingApi, type BillingOverview } from '@/lib/billingApi'
import { LOCAL_PAYMENT_TERMS_PATH } from '@/lib/terms'
import KhqrCard from '@/components/KhqrCard'

/** Statuses in which a paid plan still applies, so renewing now forfeits its time. */
const LIVE_SUBSCRIPTION_STATUSES = ['active', 'past_due', 'grace_period']

/**
 * Checkout modal opened directly from a pricing card on /plans, so the user
 * never has to re-select the plan on /billing. Stages:
 *
 *   not signed in  →  sign-in prompt
 *   signed in      →  promo code (auto-validated after a short pause; Apply is
 *                     a manual retry) → Confirm
 *   confirm        →  KHQR QR generated in the modal + status polling
 *   QR showing     →  Cancel + "already paid?" Telegram support button
 *   paid           →  success
 *
 * All requests reuse the same backend endpoints as the /billing page
 * (/payments/khqr, /payments/promo/preview, /payments/promo/claim,
 * /payments/{id}/status) — no backend changes.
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
}: {
  plan: Plan
  onClose: () => void
  /** Promo code from `/plans?promo=...` or the previously stored one. */
  initialPromo?: string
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
  const [khqr, setKhqr] = useState<KhqrResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  // Every action in this modal is a local payment (KHQR or a $0 promo claim), so
  // the same acceptance gate covers both buttons.
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  // Promo code state. The preview is validated automatically ~500ms after the
  // user stops typing; Apply (revalidatePromo) is the manual retry path.
  const [promoInput, setPromoInput] = useState(initialPromo ?? '')
  const {
    preview: promo,
    error: promoError,
    checking: promoChecking,
    revalidate: revalidatePromo,
  } = usePromoPreview({ token, planCode: plan.code, code: promoInput })
  // The $0 claim has its own busy/error state — the hook owns the preview only.
  const [claimBusy, setClaimBusy] = useState(false)
  const [claimError, setClaimError] = useState('')
  // The billing overview, fetched once the session is resolved, so a renew-early
  // purchase can be warned about before payment. Best-effort: checkout still works if
  // it fails, just without the warning.
  const [overview, setOverview] = useState<BillingOverview | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const planPrice = (plan.priceCents / 100).toFixed(2)
  const payAmount = promo ? (promo.finalCents / 100).toFixed(2) : planPrice
  // Cosmetic "was" anchor for the on-page promo; the DB price (what this modal
  // charges) is unchanged — see planPromo().
  const planSale = planPromo(plan)

  // Renewing early forfeits the current plan's remaining days but carries its unused
  // plan credits into the new plan — warn before the user pays.
  const liveSub = overview?.subscription
  const showRenewEarlyWarning =
    !!liveSub &&
    LIVE_SUBSCRIPTION_STATUSES.includes(liveSub.status) &&
    liveSub.planCode !== 'free'
  const remainingPlanCredits = overview?.credits.subscriptionRemaining ?? 0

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
          setStage('paid')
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
        body: JSON.stringify({ planCode: plan.code, code: promo.code }),
      })
      if (!res.ok) {
        const data = (await res.json()) as { message?: string }
        setClaimError(data.message ?? `Error ${res.status}`)
        return
      }
      setStage('paid')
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
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm px-4 py-8 overflow-y-auto"
      onClick={closeModal}
      role="dialog"
      aria-modal="true"
      aria-label={`Checkout — ${plan.name} plan`}
    >
      <div
        className="relative w-full max-w-[460px] bg-[var(--bg2)] border border-[var(--border-bright)] rounded-xl shadow-[0_20px_60px_rgba(0,0,0,0.7)] p-7 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <span className="font-[Times_New_Roman,monospace] text-[var(--green)] text-[0.85rem] uppercase tracking-[2px]">
              {'//_CHECKOUT'}
            </span>
            <h3 className="text-[1.5rem] font-bold mt-1">
              {plan.name}{' '}
              <span className="text-[var(--muted)] font-normal text-[1rem]">
                {planSale && (
                  <span className="plan-price-was mr-1.5">
                    {formatPrice(planSale.anchorCents)}
                  </span>
                )}
                {formatPrice(plan.priceCents)}/mo
              </span>
            </h3>
          </div>
          <button
            onClick={closeModal}
            aria-label="Close"
            className="shrink-0 w-9 h-9 flex items-center justify-center rounded-md border border-[var(--border)] text-[var(--muted)] hover:text-white hover:border-[rgba(255,255,255,0.3)] transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* ── Stage: checking session ── */}
        {!authReady && (
          <p className="text-center text-[var(--green)] py-8">Checking sign-in…</p>
        )}

        {/* ── Stage: not signed in ── */}
        {authReady && !token && (
          <div className="text-center py-4">
            <p className="text-[1.05rem] mb-2">You need to sign in first.</p>
            <p className="opacity-60 text-[0.9rem] mb-6">
              Sign in to continue upgrading to the <strong>{plan.name}</strong> plan — your
              selection will still be here.
            </p>
            <a
              href="/sign-in"
              className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-7 py-3 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)]"
            >
              Sign in →
            </a>
            {status === 'unauthenticated' && (
              <p className="mt-4 text-[0.8rem] opacity-50">
                New to Rayu? <a href="/sign-up" className="text-[var(--green)]">Create an account</a>
              </p>
            )}
          </div>
        )}

        {/* ── Stage: promo + confirm (signed in) ── */}
        {token && stage === 'checkout' && (
          <div>
            {showRenewEarlyWarning && (
              <div className="mb-4 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-[0.85rem] leading-relaxed">
                <p className="font-semibold text-amber-400 mb-1">Renewing early</p>
                <p className="opacity-80">
                  Your current plan&rsquo;s remaining days will be removed when the new plan
                  activates, but your unused plan credits (
                  {remainingPlanCredits.toLocaleString()}) will be added to your new
                  plan&rsquo;s credits.
                  {liveSub?.periodEnd
                    ? ` Your current period ends ${new Date(liveSub.periodEnd).toLocaleDateString()}.`
                    : ''}{' '}
                  If the payment does not complete, your current plan stays active and nothing
                  changes.
                </p>
              </div>
            )}
            <p className="m-0 mb-2 opacity-50 text-[0.8rem] uppercase">Promo code (optional)</p>
            <div className="flex gap-2 flex-wrap mb-2">
              <input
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
                className="flex-1 min-w-[160px] px-[0.8rem] py-[0.6rem] bg-[var(--surface)] border border-[var(--border)] rounded-md text-inherit text-[0.95rem]"
              />
              <button
                disabled={!promoInput.trim() || promoChecking}
                onClick={revalidatePromo}
                className="bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] text-[1rem] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center px-[1.4rem] py-0 hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {promoChecking ? 'Checking…' : 'Apply'}
              </button>
            </div>
            {(promoError || claimError) && (
              <p className="text-[var(--red)] text-[0.85rem] mb-2">{promoError || claimError}</p>
            )}
            {promo && (
              <div className="mt-2 mb-3 text-[0.9rem]">
                <div className="flex justify-between">
                  <span className="opacity-60">Original</span>
                  <span className="font-['DM_Mono',monospace]">
                    ${(promo.originalCents / 100).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--green)]">
                  <span>Discount ({promo.code})</span>
                  <span className="font-['DM_Mono',monospace]">
                    −${(promo.discountCents / 100).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between font-bold border-t border-[var(--border)] mt-1.5 pt-1.5">
                  <span>You pay</span>
                  <span className="font-['DM_Mono',monospace]">
                    {promo.isFree ? 'FREE' : `$${(promo.finalCents / 100).toFixed(2)}`}
                  </span>
                </div>
                {promo.rewardCredits > 0 && (
                  <p className="mt-1 text-[0.82rem] opacity-60">
                    You&apos;ll receive {promo.rewardCredits.toLocaleString()} credits after this
                    paid purchase.
                  </p>
                )}
              </div>
            )}

            {error && <p className="text-[var(--red)] text-[0.9rem] mb-3">{error}</p>}

            {/* Required acceptance for every local payment action below. */}
            <div className="mt-4 mb-3 rounded-md border border-[var(--border)] bg-[rgba(255,255,255,0.02)] p-3">
              <label
                htmlFor="accept-local-terms"
                className="flex items-start gap-2.5 text-[0.85rem] leading-relaxed cursor-pointer"
              >
                <input
                  id="accept-local-terms"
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

            {/* Action: claim for $0 or confirm → generate QR */}
            {promo?.isFree ? (
              <button
                disabled={claimBusy || !acceptedTerms}
                onClick={() => void claimFree()}
                className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-7 py-3 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center w-full shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0"
              >
                {claimBusy ? 'Claiming…' : 'Claim for $0 & activate →'}
              </button>
            ) : (
              <button
                disabled={loading || !acceptedTerms}
                onClick={() => void initiatePayment()}
                className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-7 py-3 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center w-full shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out] disabled:opacity-60"
              >
                {loading
                  ? 'Generating QR…'
                  : `Confirm & Pay $${payAmount} with ABA KHQR`}
              </button>
            )}
            <p className="mt-3 text-[0.8rem] opacity-50 text-center">
              Secure KHQR payment via ABA Bank. A fresh 30-day period starts on activation.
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
            <p className="mt-3 text-[0.8rem] opacity-60 text-center">
              Already scanned and paid? Keep this open — we confirm automatically within a few
              seconds.
            </p>
            {/* Already-paid escape hatch: users who paid but the QR is still
                showing need a direct line to support. */}
            <a
              href={TELEGRAM_SUPPORT_URL}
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

        {/* ── Stage: paid ── */}
        {token && stage === 'paid' && (
          <div className="text-center py-6">
            <div className="text-[2.2rem] mb-2">✓</div>
            <p className="text-[1.2rem] font-bold text-[var(--green)] mb-2">Payment Confirmed</p>
            <p className="opacity-70 mb-6">
              Your <strong>{plan.name}</strong> plan has been activated.
            </p>
            <a
              href="/dashboard"
              className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-7 py-3 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)]"
            >
              Go to Dashboard →
            </a>
          </div>
        )}

        {/* ── Stage: failed / expired ── */}
        {token && stage === 'failed' && (
          <div className="text-center py-6">
            <p className="text-[var(--red)] font-semibold mb-2">Payment failed or expired.</p>
            <p className="opacity-60 text-[0.9rem] mb-6">
              No money was moved for this attempt. You can try again.
            </p>
            <div className="flex gap-3 justify-center flex-wrap">
              <button
                onClick={cancelQr}
                className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-6 py-2.5 text-[1rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)]"
              >
                Try Again
              </button>
              <a
                href={TELEGRAM_SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-6 py-2.5 rounded-md border border-[rgba(255,255,255,0.12)] text-[0.95rem] text-[var(--text)] hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white transition-all"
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