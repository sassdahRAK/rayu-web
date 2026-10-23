'use client'

/**
 * Hand-off for the one-shot "were you invited?" prompt.
 *
 * POST /auth/oauth/google answers with `referralClaimable`, but the pages that
 * run that exchange (/sign-in, /sign-up) navigate to /dashboard immediately, so
 * the response cannot reach the dashboard component. The flag therefore waits in
 * sessionStorage: it survives the redirect, dies with the tab, and reading it is
 * destructive — so the prompt appears at most once per signup, never again on a
 * later visit. The backend additionally refuses claims from accounts older than
 * its freshness window.
 */
const CLAIM_FLAG_KEY = 'rayu_referral_claimable'

/** Stash the flag for the page we are about to navigate to. */
export function stashReferralClaimable(): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(CLAIM_FLAG_KEY, '1')
  } catch {
    // Storage disabled (private mode / quota). The prompt is a nicety — signup
    // itself already succeeded, so this must never throw.
  }
}

/** Read AND clear the stashed flag. Returns false when there is none. */
export function consumeReferralClaimable(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const pending = window.sessionStorage.getItem(CLAIM_FLAG_KEY) === '1'
    if (pending) window.sessionStorage.removeItem(CLAIM_FLAG_KEY)
    return pending
  } catch {
    return false
  }
}
