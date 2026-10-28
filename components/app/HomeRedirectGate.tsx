'use client'

/**
 * Sends a signed-in visitor from the marketing landing page (`/`) to
 * `/dashboard`. Renders nothing and mounts only on `/` — no other route may
 * bounce a reader out of `/docs` or `/plans`.
 *
 * The opt-out is `?stay=1` (see lib/homeNavigation): every logo that must land
 * on the marketing page links there, and this gate leaves that URL alone.
 * Stateless by design — sessionStorage would let a stale flag pin a user onto
 * the landing page forever.
 *
 * # Why an expired access token still counts as signed in
 *
 * Access tokens live about an hour; refresh tokens live about thirty days
 * (`app.accessTokenTtlSeconds` / `app.refreshTokenTtlSeconds`). Treating only an
 * UNEXPIRED access token as signed-in meant that any user returning after an
 * hour — the common case — was shown the marketing page despite holding a valid
 * session, the opposite of "a signed-in visitor lands in the dashboard". So an
 * expired token is exchanged for a fresh pair here, and the refreshed session is
 * persisted for the dashboard to pick up (it would otherwise repeat the same
 * refresh a moment later).
 *
 * A refresh failure only clears the session when the backend actually rejected
 * it (401/403). A network blip leaves the session alone: signing someone out
 * because their connection dropped would be worse than showing them the
 * marketing page once.
 */
import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  DASHBOARD_PATH,
  isStayingOnHome,
  readStoredRayuSession,
  type StoredRayuSession,
} from '@/lib/homeNavigation'
import { RAYU_SESSION_KEY } from '@/lib/useRayuToken'
import { apiUrl } from '@/lib/config'

type RefreshOutcome =
  | { ok: true; tokens: { accessToken: string; refreshToken: string; expiresAt: number } }
  | { ok: false; reason: 'rejected' | 'unreachable' }

/** Exchange the stored refresh token, mirroring lib/useRayuToken's refresh path. */
async function refreshStoredSession(refreshToken: string): Promise<RefreshOutcome> {
  let res: Response
  try {
    res = await fetch(apiUrl('/cli/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
  } catch {
    return { ok: false, reason: 'unreachable' }
  }
  // Only an authoritative rejection kills the session; a 5xx is transient.
  if (res.status === 401 || res.status === 403) return { ok: false, reason: 'rejected' }
  if (!res.ok) return { ok: false, reason: 'unreachable' }

  const data = (await res.json().catch(() => null)) as Record<string, unknown> | null
  if (
    typeof data?.accessToken !== 'string' ||
    typeof data?.refreshToken !== 'string' ||
    typeof data?.expiresAt !== 'number'
  ) {
    return { ok: false, reason: 'unreachable' }
  }
  return {
    ok: true,
    tokens: {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      expiresAt: data.expiresAt,
    },
  }
}

export default function HomeRedirectGate() {
  const router = useRouter()
  // Guards against React 19 StrictMode running the effect twice in development:
  // without it the refresh exchange would fire twice and race to persist.
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true

    if (isStayingOnHome(window.location.search)) return

    void (async () => {
      const stored = readStoredRayuSession()
      if (!stored) return

      if (stored.expiresAt > Date.now()) {
        router.replace(DASHBOARD_PATH)
        return
      }

      const outcome = await refreshStoredSession(stored.refreshToken)
      if (!outcome.ok) {
        if (outcome.reason === 'rejected') {
          // Dead session: drop it so the marketing page reads as signed-out and
          // the dashboard never shows a stale identity.
          window.localStorage.removeItem(RAYU_SESSION_KEY)
        }
        return
      }

      // Keep `user` and any other preserved fields; replace only the tokens.
      const next: StoredRayuSession = { ...stored, ...outcome.tokens }
      window.localStorage.setItem(RAYU_SESSION_KEY, JSON.stringify(next))
      router.replace(DASHBOARD_PATH)
    })()
  }, [router])

  return null
}
