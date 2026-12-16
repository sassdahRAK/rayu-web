'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { apiUrl } from './config'

/** Result of POST /payments/promo/preview — the discounted price for a plan. */
export interface PromoPreview {
  code: string
  originalCents: number
  discountCents: number
  finalCents: number
  isFree: boolean
  currency: string
  /**
   * Credits the buyer receives after a real paid purchase (0 for a $0/free
   * claim, and 0 when the caller owns the promo code — self-use earns nothing).
   */
  rewardCredits: number
}

/** Quiet period after the last keystroke before the code is validated. */
export const PROMO_PREVIEW_DEBOUNCE_MS = 500

/**
 * A result is only ever shown while it still matches the code/plan currently in
 * the input. The NUL separator keeps a plan/code pair from colliding with a
 * different split of the same characters.
 */
function resultKey(planCode: string, code: string, billingInterval: string): string {
  return `${planCode}\u0000${billingInterval}\u0000${code}`
}

interface PreviewResult {
  key: string
  preview: PromoPreview | null
  error: string
}

/**
 * Debounced validation of a promo code against POST /payments/promo/preview.
 *
 * Shared by the plan checkout modal and the billing page so both validate
 * identically and without a duplicated debounce implementation. The code is
 * checked automatically ~500ms after the user stops typing; `revalidate()` runs
 * the same request immediately and is the manual Apply/retry path.
 *
 * Cancellation: every effect re-run and cleanup clears the debounce timer and
 * aborts the in-flight request, so a slow response for an older code can never
 * overwrite the newer state. Results are additionally keyed by plan+code, so a
 * result disappears the moment the input changes.
 */
export function usePromoPreview(options: {
  token: string | null
  planCode: string
  code: string
  billingInterval?: string
}): {
  preview: PromoPreview | null
  error: string
  checking: boolean
  revalidate: () => void
} {
  const { token, planCode, code, billingInterval = 'monthly' } = options
  // Trimmed up front: a whitespace-only edit must not trigger a new request,
  // and it must not change the result key either.
  const trimmed = code.trim()

  const [result, setResult] = useState<PreviewResult | null>(null)
  const [checking, setChecking] = useState(false)
  // Bumped by revalidate() to re-run the effect even when (planCode, code) is
  // unchanged; the flag tells that run to skip the debounce.
  const [nonce, setNonce] = useState(0)
  const immediateRef = useRef(false)
  // Monotonic id of the newest started request. A late completion from an
  // older request must not touch the state of a newer one.
  const requestIdRef = useRef(0)

  const revalidate = useCallback(() => {
    // Read (and reset) inside the effect, so a flag left over from a request
    // that never ran cannot bypass a later debounce.
    immediateRef.current = true
    setNonce((n) => n + 1)
  }, [])

  useEffect(() => {
    const immediate = immediateRef.current
    immediateRef.current = false

    const requestKey = resultKey(planCode, trimmed, billingInterval)

    let timer: ReturnType<typeof setTimeout> | null = null
    let controller: AbortController | null = null

    const start = () => {
      const ac = new AbortController()
      controller = ac
      const requestId = ++requestIdRef.current
      const signal = ac.signal
      setChecking(true)
      void (async () => {
        let next: PreviewResult
        try {
          const res = await fetch(apiUrl('/payments/promo/preview'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              planCode,
              code: trimmed,
              ...(billingInterval && billingInterval !== 'monthly' ? { billingInterval } : {}),
            }),
            signal,
          })
          if (signal.aborted) return
          if (!res.ok) {
            const data = await res.json().catch(() => ({}) as { message?: string | string[] })
            if (signal.aborted) return
            const msg = Array.isArray(data?.message)
              ? data.message.join(', ')
              : data?.message
            next = { key: requestKey, preview: null, error: msg || `Error ${res.status}` }
          } else {
            const data = (await res.json()) as PromoPreview
            if (signal.aborted) return
            next = { key: requestKey, preview: data, error: '' }
          }
        } catch (e) {
          if (signal.aborted) return
          next = { key: requestKey, preview: null, error: e instanceof Error ? e.message : String(e) }
        }
        if (signal.aborted) return
        // A newer request has since started — its own result wins.
        if (requestId !== requestIdRef.current) return
        setResult(next)
        setChecking(false)
      })()
    }

    if (!token || !planCode || !trimmed) {
      // Nothing to validate: no request, no busy state.
      setChecking(false)
    } else if (immediate) {
      start()
    } else {
      timer = setTimeout(start, PROMO_PREVIEW_DEBOUNCE_MS)
    }

    return () => {
      if (timer) clearTimeout(timer)
      // Abort the request this effect started, so a slow response for an older
      // code can never overwrite the newer state.
      if (controller) {
        controller.abort()
      }
      // The aborted request will never clear the busy flag itself.
      setChecking(false)
    }
  }, [token, planCode, trimmed, billingInterval, nonce])

  // Only a result that still matches the current plan + interval + code is surfaced, so
  // editing the input or switching billing cycles hides a stale discount/error immediately.
  const currentKey = resultKey(planCode, trimmed, billingInterval)
  const active = !!token && !!planCode && !!trimmed
  const visible = active && result && result.key === currentKey ? result : null

  return {
    preview: visible ? visible.preview : null,
    error: visible ? visible.error : '',
    checking,
    revalidate,
  }
}
