'use client'

/**
 * Customer session context for the /dashboard app shell.
 *
 * There is EXACTLY ONE useRayuToken() instance per app shell: it runs inside
 * <CustomerProvider> (components/app/CustomerProvider.tsx, mounted by
 * app/(app)/layout.tsx) and every dashboard surface reads that one instance
 * through useCustomer() below. Before this was a context, every page ran its
 * own useRayuToken(): each instance destructively consumed the one-shot
 * sessionStorage referral-claim flag, could fire its own /auth/oauth/google
 * exchange, and scheduled its own proactive refresh timer.
 *
 * HARD RULE: never gate on NextAuth `status === 'unauthenticated'`. An
 * email/password user holds a Rayu token with NO NextAuth cookie, so
 * "unauthenticated" is not "signed out" here — only `!token` is.
 * (`status === 'loading'` is just the transient resolving state, and the
 * `status` field below exists only for such transient checks, never as an
 * auth gate by itself.)
 */
import { createContext, useContext } from 'react'
import type { RayuSession } from './useRayuToken'

export interface CustomerContext {
  /** Active Rayu access token, or null once resolution finished signed-out. */
  token: string | null
  /** The Rayu session user, or null while signed out. */
  me: RayuSession['user'] | null
  /** False ONLY while the session is still resolving (NextAuth loading and no stored token yet). */
  ready: boolean
  /** Message from a failed OAuth→Rayu exchange, if any. */
  authError: string
  /** Fetch against the backend with Bearer auth + JSON content-type (mirrors AdminProvider.apiFetch). */
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  /** Clear the stored Rayu session and sign out of NextAuth. */
  logout: () => void
  /** Re-read the stored session from localStorage (after sign-in in another tab, a top-up flow, etc.). */
  refresh: () => void
  /** The NextAuth session status — informational; never gate on it alone (see HARD RULE above). */
  status: 'authenticated' | 'unauthenticated' | 'loading'
  /**
   * One-shot flag: this session's account was created by an exchange that did
   * not land on a referral code (or a claim was stashed by /sign-in|/sign-up).
   * Produced once by the provider's single useRayuToken instance, so the
   * first-run claim prompt is neither missed nor duplicated.
   */
  referralClaimable: boolean
}

export const CustomerSessionContext = createContext<CustomerContext | null>(null)

/** Read the shared app-shell session. Throws when used outside <CustomerProvider>. */
export function useCustomer(): CustomerContext {
  const ctx = useContext(CustomerSessionContext)
  if (!ctx) {
    throw new Error(
      'useCustomer() must be used inside <CustomerProvider>. Pages under app/(app) are wrapped by the provider mounted in app/(app)/layout.tsx; surfaces outside the app shell (marketing, sign-in) should use useRayuToken() directly instead.',
    )
  }
  return ctx
}
