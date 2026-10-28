/**
 * Home-navigation rules shared by the marketing page gate and every logo link.
 *
 * A signed-in visitor to `/` is sent to `/dashboard` (see
 * components/app/HomeRedirectGate). To keep that redirect escapable without any
 * stored state, a logo that must LAND on the marketing page links to
 * `/?stay=1` instead of `/`: the gate sees the `stay` param and does nothing.
 * Stateless and predictable — no sessionStorage that can pin a user out of the
 * redirect forever.
 *
 * The opt-out link is only ever used for a visitor who actually holds a
 * session (see `hasStoredSession`). Signed-out visitors and crawlers keep
 * pointing at the canonical `/`, so the site's primary internal link to its
 * homepage never becomes a query-string URL.
 */
import { signOut } from 'next-auth/react'
import { RAYU_SESSION_KEY } from './useRayuToken'

export const HOME_PATH = '/'
export const STAY_ON_HOME_PARAM = 'stay'
/** Where a resolved session belongs. */
export const DASHBOARD_PATH = '/dashboard'

/** Link target for a logo that must land on the marketing page, not the dashboard. */
export function homeLink(): string {
  return `${HOME_PATH}?${STAY_ON_HOME_PARAM}=1`
}

/** True when the current URL opts out of the auto-redirect. */
export function isStayingOnHome(search: string): boolean {
  return new URLSearchParams(search).has(STAY_ON_HOME_PARAM)
}

/** The persisted Rayu session, as far as navigation needs to know about it. */
export interface StoredRayuSession {
  accessToken: string
  refreshToken: string
  /** Access-token expiry (epoch ms). The REFRESH token outlives this by ~30 days. */
  expiresAt: number
  [key: string]: unknown
}

/**
 * Parse `localStorage['rayu_session']`, or null when absent/malformed.
 *
 * Deliberately does NOT require an unexpired `expiresAt`: an expired access
 * token is not a signed-out user, it is a user whose 1-hour token needs the
 * 30-day refresh token exchanged. Callers decide what to do about that.
 *
 * Reading raw storage (rather than `useRayuToken`) is intentional everywhere in
 * this module: that hook destructively consumes the one-shot referral-claim
 * flag and may fire a Google OAuth exchange. Navigation must never steal either
 * from the app shell.
 */
export function readStoredRayuSession(): StoredRayuSession | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(RAYU_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Record<string, unknown>
    if (typeof parsed?.accessToken !== 'string') return null
    if (typeof parsed?.refreshToken !== 'string') return null
    if (typeof parsed?.expiresAt !== 'number') return null
    return parsed as StoredRayuSession
  } catch {
    return null
  }
}

/** True when this browser holds a Rayu session at all (expired access token included). */
export function hasStoredSession(): boolean {
  return readStoredRayuSession() !== null
}

/** Bound so an unresponsive NextAuth round-trip cannot strand the user. */
const SIGN_OUT_TIMEOUT_MS = 1500

/**
 * Sign out of BOTH halves of a session and land on the marketing page.
 *
 * # Why we navigate instead of letting NextAuth do it
 *
 * `signOut({ callbackUrl })` resolves that callback against `NEXTAUTH_URL`, a
 * deploy-time value. Any mismatch — a dev server on a different port than env
 * `NEXTAUTH_URL`, a preview deployment, a stale env file — sends sign-out to a
 * host that is not the one being browsed, so the user's last click lands on
 * "site can't be reached" with their session already gone. Reproduced on a dev
 * server on :3002 with `NEXTAUTH_URL=http://localhost:3000`.
 *
 * So: clear the Rayu session (the authoritative credential for every dashboard
 * call), ask NextAuth to clear its cookie WITHOUT navigating (`redirect: false`),
 * then navigate ourselves. The NextAuth round-trip is capped so a backend that
 * does not answer cannot leave the user stuck on a dashboard they already left.
 */
export async function signOutToLanding(): Promise<void> {
  if (typeof window !== 'undefined') window.localStorage.removeItem(RAYU_SESSION_KEY)

  await Promise.race([
    signOut({ redirect: false }).catch(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, SIGN_OUT_TIMEOUT_MS)),
  ])

  if (typeof window !== 'undefined') window.location.assign(HOME_PATH)
}
