'use client'

/**
 * The ONE session instance for the authenticated app shell.
 *
 * Mounted by app/(app)/layout.tsx between <Providers> (NextAuth
 * SessionProvider) and <CustomerShell>. It runs useRayuToken() exactly once —
 * so the destructive sessionStorage referral-claim read happens once, at most
 * one /auth/oauth/google exchange fires per load, and one proactive refresh
 * timer is scheduled — and shares the result through CustomerSessionContext.
 *
 * Everything below is the session-wrapping logic that used to live in
 * lib/useCustomer.ts as a plain hook; it is unchanged in behaviour, only in
 * position: a provider body instead of a per-page hook.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { apiUrl } from '@/lib/config'
import { clearReadCache } from '@/lib/clientReadCache'
import { isDevMockSessionEnabled } from '@/lib/devMockSession'
import { signOutToLanding } from '@/lib/homeNavigation'
import {
  CustomerSessionContext,
  type CustomerContext,
} from '@/lib/useCustomer'
import { RAYU_SESSION_KEY, useRayuToken, type RayuSession } from '@/lib/useRayuToken'

export default function CustomerProvider({ children }: { children: ReactNode }) {
  const {
    token: baseToken,
    rayuSession,
    authError,
    status,
    referralClaimable,
  } = useRayuToken()

  // A local mirror of a session re-read from localStorage, used only while
  // useRayuToken has not surfaced a token itself (e.g. sign-in happened in
  // another tab). An expired copy is inert — see liveOverride below.
  const [override, setOverride] = useState<RayuSession | null>(null)
  const liveOverride = override && override.expiresAt > Date.now() ? override : null

  const token = baseToken ?? liveOverride?.accessToken ?? null
  const me = rayuSession?.user ?? liveOverride?.user ?? null

  // "Not ready" means exactly one thing: the NextAuth session is still being
  // looked up AND no stored Rayu token has surfaced yet. Once a token exists,
  // or the lookup finishes, we render (and `!token` means signed-out).
  const ready = token != null || status !== 'loading'

  const tokenRef = useRef<string | null>(token)
  tokenRef.current = token

  /**
   * The tab-local read cache (lib/clientReadCache.ts) keys on the URL only, so
   * the bearer is not part of it. This is what keeps ownership straight: every
   * real change of the resolved token drops everything the previous one read, so
   * a sign-in, sign-out or account switch can never surface another account's
   * cached rollups.
   *
   * The first run is the mount, not a change, so it is skipped: the cache starts
   * empty, and child effects (which fire before this provider's) are what kick
   * off the first reads — clearing here would race them.
   */
  const cacheTokenRef = useRef<string | null>(token)
  useEffect(() => {
    if (cacheTokenRef.current === token) return
    cacheTokenRef.current = token
    clearReadCache()
  }, [token])

  // Mirrors app/admin/AdminProvider.tsx apiFetch: apiUrl(path), Bearer from a
  // ref (so the callback stays stable), JSON content-type when a body is set.
  const apiFetch = useCallback(async (path: string, init?: RequestInit): Promise<Response> => {
    const headers = new Headers(init?.headers)
    const t = tokenRef.current
    if (t) headers.set('Authorization', `Bearer ${t}`)
    if (init?.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
    return fetch(apiUrl(path), { ...init, headers })
  }, [])

  const logout = useCallback(() => {
    setOverride(null)
    // Never leave one account's rows readable by whatever renders next.
    clearReadCache()
    // Clears localStorage['rayu_session'] and the NextAuth cookie, then lands on
    // the marketing page itself instead of trusting NEXTAUTH_URL (see the helper).
    void signOutToLanding()
  }, [])

  const refresh = useCallback(() => {
    // A re-read can land on a different token (another tab signed in or out), so
    // the cached reads must not outlive it.
    clearReadCache()
    // Local preview: never read the browser's real stored credentials.
    if (isDevMockSessionEnabled()) return
    if (typeof window === 'undefined') return
    const raw = localStorage.getItem(RAYU_SESSION_KEY)
    if (!raw) {
      setOverride(null)
      return
    }
    try {
      const parsed = JSON.parse(raw) as RayuSession
      if (parsed?.accessToken && parsed?.expiresAt > Date.now()) {
        setOverride(parsed)
      } else {
        setOverride(null)
      }
    } catch {
      setOverride(null)
    }
  }, [])

  const value = useMemo<CustomerContext>(
    () => ({ token, me, ready, authError, apiFetch, logout, refresh, status, referralClaimable }),
    [token, me, ready, authError, apiFetch, logout, refresh, status, referralClaimable],
  )

  return (
    <CustomerSessionContext.Provider value={value}>
      {children}
    </CustomerSessionContext.Provider>
  )
}
