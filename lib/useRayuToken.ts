'use client'

import { useSession } from 'next-auth/react'
import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from './config'
import { DEV_MOCK_SESSION, isDevMockSessionEnabled } from './devMockSession'
import { consumeReferralClaimable } from './referralClaimFlag'

export interface RayuSession {
  accessToken: string
  refreshToken: string
  expiresAt: number
  user: {
    id: number
    email: string | null
    displayName: string | null
    avatarUrl: string | null
    role: string
  }
}

export const RAYU_SESSION_KEY = 'rayu_session'
// Key the sign-up/sign-in pages use to carry a referral code across the Google
// OAuth round-trip. Read here and forwarded only on the fresh-OAuth exchange
// below, so a brand-new Google signup that lands on /dashboard still credits
// the referrer (the sign-up page's own exchange never runs for that visitor).
const REFERRAL_CODE_KEY = 'rayu_referral_code'
// Refresh this far ahead of the access-token expiry so a request never leaves
// with a token that expires in-flight.
const REFRESH_SKEW_MS = 60_000

function readStoredSession(): RayuSession | null {
  // Local preview: the fixed mock session is in-memory only; never read real
  // stored credentials.
  if (isDevMockSessionEnabled()) return null
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(RAYU_SESSION_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as RayuSession
    if (!parsed?.accessToken || !parsed?.refreshToken || !parsed?.expiresAt) {
      localStorage.removeItem(RAYU_SESSION_KEY)
      return null
    }
    return parsed
  } catch {
    localStorage.removeItem(RAYU_SESSION_KEY)
    return null
  }
}

/** Fields the exchange returns that describe THIS request, not the account. */
export type TransientExchangeFields = { referralClaimable?: boolean }

function writeStoredSession(s: RayuSession): void {
  // Local preview: auth handoffs and refreshes must never overwrite a real
  // stored session.
  if (isDevMockSessionEnabled()) return
  if (typeof window === 'undefined') return
  localStorage.setItem(RAYU_SESSION_KEY, JSON.stringify(s))
}

function withoutTransientFields(raw: RayuSession & TransientExchangeFields): RayuSession {
  const { referralClaimable: _claimable, ...session } = raw
  return session
}

/**
 * Persist an exchange response. Every caller that receives a Rayu session from
 * POST /auth/oauth/google goes through this, so exchange-only flags can never
 * leak into localStorage and re-fire on a later load.
 */
export function persistRayuSession(raw: RayuSession & TransientExchangeFields): void {
  writeStoredSession(withoutTransientFields(raw))
}

function clearStoredSession(): void {
  // Local preview: never clear real stored credentials.
  if (isDevMockSessionEnabled()) return
  if (typeof window === 'undefined') return
  localStorage.removeItem(RAYU_SESSION_KEY)
}

/**
 * Exchange a refresh token for a fresh access token via the backend's
 * /cli/refresh endpoint (same endpoint the CLI uses). Returns the new session
 * or null if the refresh token is no longer valid.
 */
async function refreshSession(s: RayuSession): Promise<RayuSession | null> {
  try {
    const res = await fetch(apiUrl('/cli/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: s.refreshToken }),
    })
    if (!res.ok) return null
    const tokens = (await res.json()) as {
      accessToken: string
      refreshToken: string
      expiresAt: number
    }
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: tokens.expiresAt,
      user: s.user,
    }
  } catch {
    return null
  }
}

/**
 * Refreshes currently in flight, keyed by the refresh token being exchanged.
 * The backend invalidates the presented refresh token, so two callers that
 * rotate the same one concurrently would sign the other out; sharing the
 * promise makes the second caller observe the same result instead.
 */
const refreshInFlight = new Map<string, Promise<RayuSession | null>>()

function dedupedRefreshSession(s: RayuSession): Promise<RayuSession | null> {
  const key = s.refreshToken
  const existing = refreshInFlight.get(key)
  if (existing) return existing
  const pending = refreshSession(s).finally(() => {
    if (refreshInFlight.get(key) === pending) refreshInFlight.delete(key)
  })
  refreshInFlight.set(key, pending)
  return pending
}

/**
 * Return `s` unchanged while it stays valid for at least REFRESH_SKEW_MS;
 * otherwise exchange its refresh token for a new session.
 *
 * `clearOnFailure` decides what a dead refresh token means. Inside the app shell
 * (the hook) the answer is "sign the user out", which has always been the
 * behaviour. On the PUBLIC site the only reason we read the session is to target
 * a pop message, and a decorative announcement must never wipe a session as a
 * side effect — so that path leaves storage alone and simply reports "no
 * identity for this page load".
 */
async function ensureFreshSession(
  s: RayuSession,
  clearOnFailure: boolean,
): Promise<RayuSession | null> {
  if (s.expiresAt - REFRESH_SKEW_MS > Date.now()) return s
  const refreshed = await dedupedRefreshSession(s)
  if (!refreshed) {
    if (clearOnFailure) clearStoredSession()
    return null
  }
  writeStoredSession(refreshed)
  return refreshed
}

/**
 * Read the stored Rayu session and refresh it if it is near expiry, without
 * mounting the hook. Deliberately performs no referral/OAuth side effects: the
 * public site needs the visitor's identity for pop-message targeting, not a
 * second Google exchange.
 *
 * Deliberately does NOT delete a session whose refresh fails: visiting a
 * marketing page must not sign anybody out.
 */
export async function getFreshStoredSession(): Promise<RayuSession | null> {
  if (isDevMockSessionEnabled()) return DEV_MOCK_SESSION
  const stored = readStoredSession()
  if (!stored) return null
  return ensureFreshSession(stored, false)
}

/**
 * Returns the active Rayu session, sourcing it from:
 * 1. A previously stored session in localStorage (Google OAuth exchange)
 * 2. A Google OAuth session exchanged via POST /auth/oauth/google
 *
 * Sessions persist across browser restarts (localStorage) and are silently
 * refreshed before the access token expires using the stored refresh token
 * (30-day lifetime, issued by the backend). Falls back to a fresh Google
 * OAuth exchange if no stored session exists or the refresh token has expired.
 */
export function useRayuToken() {
  const { data: session, status } = useSession()
  const [token, setToken] = useState<string | null>(() =>
    isDevMockSessionEnabled() ? DEV_MOCK_SESSION.accessToken : null,
  )
  const [authError, setAuthError] = useState('')
  const [rayuSession, setRayuSession] = useState<RayuSession | null>(() =>
    isDevMockSessionEnabled() ? DEV_MOCK_SESSION : null,
  )
  // One-shot: set only by an exchange that CREATED the account without ending up
  // attributed to a code (backend `referralClaimable`). Deliberately transient —
  // never written to localStorage, so the prompt cannot reappear on a later visit.
  const [referralClaimable, setReferralClaimable] = useState(false)

  /**
   * If the access token is still valid for at least REFRESH_SKEW_MS, return
   * the session unchanged. Otherwise try to refresh using the stored refresh
   * token; on failure, drop the session (the caller can re-exchange via OAuth).
   */
  // The app shell keeps the long-standing "dead refresh token signs you out"
  // behaviour; only the public-site reader opts out (see getFreshStoredSession).
  const ensureFresh = useCallback(
    (s: RayuSession): Promise<RayuSession | null> => ensureFreshSession(s, true),
    [],
  )

  useEffect(() => {
    // Local preview: the fixed in-memory session is already set by the state
    // initializers; skip every real auth path and never touch storage.
    if (isDevMockSessionEnabled()) return
    // A claim flag stashed by /sign-in or /sign-up before redirecting here.
    // Consumed exactly once, regardless of which session path resolves below.
    if (consumeReferralClaimable()) setReferralClaimable(true)
    void (async () => {
      // 1. Prefer an existing stored Rayu session (prior OAuth exchange).
      const stored = readStoredSession()
      if (stored) {
        const fresh = await ensureFresh(stored)
        if (fresh) {
          setToken(fresh.accessToken)
          setRayuSession(fresh)
          return
        }
        // ensureFresh returned null — refresh token invalid; fall through to a
        // fresh Google OAuth exchange so the user isn't stuck with no session.
      }

      // 2. Exchange a Google ID token for a Rayu session.
      if (status !== 'authenticated' || !session?.idToken) return
      try {
        // For a first-time Google signup this is the exchange that actually
        // runs (the sign-up page's own exchange is skipped once next-auth
        // redirects to /dashboard). Forward the referral code the user typed
        // on /sign-up, read from localStorage, and only when non-empty so other
        // auth flows are unaffected. The backend is fail-open on it.
        const referralCode =
          typeof window !== 'undefined'
            ? localStorage.getItem(REFERRAL_CODE_KEY)?.trim() || ''
            : ''
        const res = await fetch(apiUrl('/auth/oauth/google'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idToken: session.idToken,
            ...(referralCode ? { referralCode } : {}),
          }),
        })
        if (!res.ok) throw new Error(`Session failed (${res.status})`)
        const data = (await res.json()) as RayuSession & TransientExchangeFields
        persistRayuSession(data)
        setToken(data.accessToken)
        setRayuSession(withoutTransientFields(data))
        // Only ever turn the prompt ON: a later re-run must not be able to
        // retract an offer the user is currently looking at.
        if (data.referralClaimable) setReferralClaimable(true)
        // Exchange succeeded — consume the referral code so a stale one can't
        // be forwarded on a later signup by a different person on this browser.
        if (typeof window !== 'undefined') localStorage.removeItem(REFERRAL_CODE_KEY)
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : String(err))
      }
    })()
  }, [status, session, ensureFresh])

  // Schedule a proactive refresh REFRESH_SKEW_MS before the access token
  // expires, so the user never sees a stale-token 401 on a dashboard page.
  useEffect(() => {
    if (isDevMockSessionEnabled()) return
    if (!rayuSession) return
    const msUntilRefresh = rayuSession.expiresAt - Date.now() - REFRESH_SKEW_MS
    if (msUntilRefresh <= 0) return
    const id = setTimeout(() => {
      void (async () => {
        // Deduped so the background refresh and getFreshStoredSession() cannot
        // rotate the same refresh token at once.
        const refreshed = await dedupedRefreshSession(rayuSession)
        if (!refreshed) {
          clearStoredSession()
          setToken(null)
          setRayuSession(null)
          return
        }
        writeStoredSession(refreshed)
        setToken(refreshed.accessToken)
        setRayuSession(refreshed)
      })()
    }, msUntilRefresh)
    return () => clearTimeout(id)
  }, [rayuSession])

  return { token, rayuSession, authError, status, referralClaimable }
}