'use client'

import { useEffect, useState } from 'react'
import { apiUrl } from './config'

/**
 * Shared pay-by-card helpers for the card checkout surfaces (billing, dashboard
 * top-up, team dashboard). TWO rails speak the same hosted-checkout contract:
 * Stripe (`method: 'stripe'`) and Dodo Payments (`method: 'dodo'`). Both return
 * `{ checkoutUrl, paymentId }` — no QR — so the redirect + return-poll contract
 * lives in ONE place and the pages do not each re-implement it per rail.
 *
 * FLOW
 *  1. payWithCard POSTs to a payments endpoint with `method: rail`. The backend
 *     mints a hosted checkout session and returns `{ checkoutUrl, paymentId }`.
 *  2. The paymentId is stashed in sessionStorage under a PER-RAIL key and the
 *     browser is redirected to the hosted checkout page.
 *  3. The rail returns the buyer to its success URL (a deployment-wide env).
 *     That URL SHOULD land back on this site; on mount, useCardReturnPoll
 *     checks sessionStorage for a stashed paymentId (either rail — only one
 *     checkout can be in flight at a time) and polls its status until paid /
 *     expired / canceled, then clears the stash it read.
 *
 * A redirect is NOT proof of payment — the buyer can close the hosted page
 * before the charge lands, or the success URL can fire before the webhook
 * settles. Polling the status endpoint (which waits for the rail's webhook to
 * flip the row) is what confirms the grant.
 */

/** The hosted-checkout card rails the payments endpoints accept as `method`. */
export type CardRail = 'stripe' | 'dodo'

const PENDING_KEYS: Record<CardRail, string> = {
  stripe: 'rayu_stripe_pending_payment',
  dodo: 'rayu_dodo_pending_payment',
}

/** The sessionStorage stash key holding a rail's in-flight paymentId. */
function pendingKey(rail: CardRail): string {
  return PENDING_KEYS[rail]
}

interface CardCreateResponse {
  paymentId: number
  checkoutUrl?: string
  // The KHQR fields are absent for card rails; included only so the type matches
  // the discriminated union the backend returns without forcing a narrow cast here.
  method?: string
}

/**
 * Create a hosted card checkout (Stripe by default, Dodo with rail='dodo') and
 * redirect the browser to it. The default rail keeps every pre-Dodo call site
 * working unchanged.
 */
export async function payWithCard(
  endpoint: string,
  body: Record<string, unknown>,
  token: string,
  rail: CardRail = 'stripe',
): Promise<void> {
  const res = await fetch(apiUrl(endpoint), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ ...body, method: rail }),
  })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { message?: string }
    throw new Error(err.message ?? `Error ${res.status}`)
  }
  const data = (await res.json()) as CardCreateResponse
  if (!data.checkoutUrl) {
    throw new Error('The server did not return a Checkout URL.')
  }
  // Stash the paymentId so useCardReturnPoll can resume polling on return.
  try {
    sessionStorage.setItem(pendingKey(rail), String(data.paymentId))
  } catch {
    // sessionStorage may be unavailable (private mode); the redirect still
    // works, the return-poll just cannot resume — the user can refresh the
    // dashboard to see the paid state once the webhook lands.
  }
  window.location.href = data.checkoutUrl
}

/**
 * On mount, if a hosted card checkout was in flight (we redirected away and
 * came back), poll its payment status until resolved. Checks BOTH rails' stash
 * keys — only one checkout can be in flight at a time, so it takes whichever is
 * present. Returns the polling state so the page can render a "Confirming your
 * card payment…" panel.
 */
export function useCardReturnPoll(
  token: string | null,
  pollIntervalMs = 3000,
): {
  pendingPaymentId: number | null
  status: 'pending' | 'paid' | 'failed' | 'expired' | 'canceled' | 'refunded' | null
  // Carried from the settled status payload so a caller can offer the receipt.
  // null until the payment is paid (and null for any pre-invoice status).
  planCode: string | null
  activated: boolean
  invoiceId: number | null
  invoiceNumber: string | null
} {
  const [pendingPaymentId, setPendingPaymentId] = useState<number | null>(null)
  const [status, setStatus] = useState<
    'pending' | 'paid' | 'failed' | 'expired' | 'canceled' | 'refunded' | null
  >(null)
  const [planCode, setPlanCode] = useState<string | null>(null)
  const [activated, setActivated] = useState<boolean>(false)
  const [invoiceId, setInvoiceId] = useState<number | null>(null)
  const [invoiceNumber, setInvoiceNumber] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    let stored: string | null = null
    let stashKey: string = PENDING_KEYS.stripe
    try {
      for (const rail of ['stripe', 'dodo'] as const) {
        const value = sessionStorage.getItem(pendingKey(rail))
        if (value) {
          stored = value
          stashKey = pendingKey(rail)
          break
        }
      }
    } catch {
      stored = null
    }
    if (!stored) return
    const paymentId = Number.parseInt(stored, 10)
    if (!Number.isFinite(paymentId) || paymentId <= 0) return
    setPendingPaymentId(paymentId)
    let alive = true
    let timer: ReturnType<typeof setInterval> | null = null
    const poll = async (): Promise<void> => {
      try {
        const res = await fetch(apiUrl(`/payments/${paymentId}/status`), {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) return
        const data = (await res.json()) as {
          status: string
          planCode?: string | null
          activated?: boolean
          invoiceId?: number | null
          invoiceNumber?: string | null
        }
        if (!alive) return
        if (data.status === 'paid') {
          setStatus('paid')
          setPlanCode(typeof data.planCode === 'string' && data.planCode ? data.planCode : null)
          setActivated(data.activated !== false)
          setInvoiceId(data.invoiceId ?? null)
          setInvoiceNumber(data.invoiceNumber ?? null)
          clearPending(stashKey)
          if (timer) clearInterval(timer)
          return
        }
        if (['failed', 'expired', 'canceled', 'refunded'].includes(data.status)) {
          setStatus(data.status as 'failed' | 'expired' | 'canceled' | 'refunded')
          setPlanCode(typeof data.planCode === 'string' && data.planCode ? data.planCode : null)
          setActivated(false)
          clearPending(stashKey)
          if (timer) clearInterval(timer)
          return
        }
        setStatus('pending')
      } catch {
        // Transient — keep polling.
      }
    }
    void poll()
    timer = setInterval(() => void poll(), pollIntervalMs)
    return () => {
      alive = false
      if (timer) clearInterval(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  return { pendingPaymentId, status, planCode, activated, invoiceId, invoiceNumber }
}

function clearPending(key: string): void {
  try {
    sessionStorage.removeItem(key)
  } catch {
    // ignore
  }
}

/**
 * Fetch BOTH card rails' availability in parallel, once. Used to hide each
 * "Pay with card" button on deployments where that rail is off. Each rail is
 * independent and fail closed: null while loading, false on a fetch failure
 * (a button that 501s is worse than a missing button).
 */
export function useCardRailsEnabled(token: string | null): {
  stripe: boolean | null
  dodo: boolean | null
} {
  const [stripe, setStripe] = useState<boolean | null>(null)
  const [dodo, setDodo] = useState<boolean | null>(null)
  useEffect(() => {
    if (!token) return
    let alive = true
    const check = async (
      rail: CardRail,
      setEnabled: (value: boolean | null) => void,
    ): Promise<void> => {
      try {
        const res = await fetch(apiUrl(`/payments/${rail}/enabled`), {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!alive || !res.ok) return
        const data = (await res.json()) as { enabled: boolean }
        if (alive) setEnabled(data.enabled)
      } catch {
        if (alive) setEnabled(false)
      }
    }
    void check('stripe', setStripe)
    void check('dodo', setDodo)
    return () => {
      alive = false
    }
  }, [token])
  return { stripe, dodo }
}

/**
 * Backward-compatible alias for useCardReturnPoll. Kept so existing importers
 * keep working; new code should use the generalized name.
 */
export const useStripeReturnPoll = useCardReturnPoll

/**
 * Backward-compatible wrapper: the Stripe slice of useCardRailsEnabled. Kept so
 * existing importers keep working; new code should use useCardRailsEnabled.
 */
export function useStripeEnabled(token: string | null): boolean | null {
  return useCardRailsEnabled(token).stripe
}
