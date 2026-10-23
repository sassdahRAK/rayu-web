'use client'

import { useEffect, useState } from 'react'
import { apiUrl } from './config'

export type ReferralPreviewStatus = 'idle' | 'checking' | 'valid' | 'invalid'

interface ReferralPreview {
  valid?: boolean
  referrerName?: string | null
}

/**
 * Debounced validation of a referral code against the public preview endpoint.
 * Shared by the sign-up field and the post-signup claim prompt so both behave
 * identically; the endpoint is deliberately unauthenticated (it returns only a
 * display name), so callers do not need a session to validate.
 */
export function useReferralPreview(rawCode: string): {
  status: ReferralPreviewStatus
  referrerName: string | null
} {
  // Uppercased to match how codes are stored (normalizeUpperCode on the backend).
  const code = rawCode.trim().toUpperCase()
  const [status, setStatus] = useState<ReferralPreviewStatus>('idle')
  const [referrerName, setReferrerName] = useState<string | null>(null)

  useEffect(() => {
    if (!code) {
      setStatus('idle')
      setReferrerName(null)
      return
    }
    setStatus('checking')
    let cancelled = false
    const timer = setTimeout(() => {
      void (async () => {
        let preview: ReferralPreview | null = null
        try {
          const res = await fetch(apiUrl(`/referrals/preview/${encodeURIComponent(code)}`))
          preview = res.ok ? ((await res.json()) as ReferralPreview) : null
        } catch {
          // Preview unavailable — reported as invalid, never as a hard failure.
        }
        if (cancelled) return
        if (preview?.valid) {
          setReferrerName(preview.referrerName ?? null)
          setStatus('valid')
        } else {
          setReferrerName(null)
          setStatus('invalid')
        }
      })()
    }, 500)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [code])

  return { status, referrerName }
}
