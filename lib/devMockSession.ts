/**
 * Mock customer session for the local preview (`npm run dev:mock`) and the
 * isolated Vercel preview build of the `mock-preview` branch.
 *
 * Local: NODE_ENV=development, NEXT_PUBLIC_RAYU_MOCK=1 and both API URLs at
 * `/api/dev-mock`. Isolated preview: next.config.mjs compiles
 * RAYU_ISOLATED_DEMO_BUILD=1 and the forced mock URLs into both browser and
 * server bundles; every other build compiles the constant to '0', so production
 * keeps real auth even if public mock flags are present.
 *
 * If the isolated preview runs with runtime VERCEL_ENV=production (e.g. after
 * promotion), the server check below fails closed so SSR and /api/dev-mock stop
 * serving the demo; the compiled URLs remain `/api/dev-mock` only, so there is
 * no fallback to the real API.
 *
 * The session is in-memory only: the mock paths never read, write, or clear
 * localStorage['rayu_session'] or NextAuth state, so real credentials in the
 * same browser are neither used nor replaced.
 */
import type { RayuSession } from './useRayuToken'

export const DEV_MOCK_API_BASE = '/api/dev-mock'

export function isDevMockSessionEnabled(): boolean {
  const mockEndpointsActive =
    process.env.NEXT_PUBLIC_RAYU_MOCK === '1' &&
    process.env.NEXT_PUBLIC_RAYU_API_URL === DEV_MOCK_API_BASE &&
    process.env.NEXT_PUBLIC_RAYU_GATEWAY_URL === DEV_MOCK_API_BASE

  if (!mockEndpointsActive) return false

  if (process.env.RAYU_ISOLATED_DEMO_BUILD === '1') {
    // Build-time constant from next.config.mjs; runtime safeguard when
    // VERCEL_ENV reports production (promoted preview).
    if (process.env.VERCEL_ENV === 'production') return false
    return true
  }

  return process.env.NODE_ENV === 'development'
}

/** Fixed mock identity consumed by the dashboard and shared account menus. */
export const DEV_MOCK_SESSION = {
  accessToken: 'mock-customer',
  refreshToken: 'mock-customer',
  // Far future: the mock never refreshes, and the hook skips its refresh timer.
  expiresAt: Number.MAX_SAFE_INTEGER,
  user: {
    id: 10001,
    email: 'alex@example.test',
    displayName: 'Alex Morgan (Demo)',
    avatarUrl: null,
    role: 'user',
  },
} satisfies RayuSession
