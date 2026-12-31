/**
 * Local-preview customer session.
 *
 * Enabled ONLY when all conditions hold: a development build, the explicit
 * NEXT_PUBLIC_RAYU_MOCK=1 opt-in, and both client API URLs pointing at the
 * mock route (`/api/dev-mock`). Any other combination leaves real auth alone.
 *
 * The session is in-memory only: the mock paths never read, write, or clear
 * localStorage['rayu_session'] or NextAuth state, so real credentials in the
 * same browser are neither used nor replaced.
 */
import type { RayuSession } from './useRayuToken'

export const DEV_MOCK_API_BASE = '/api/dev-mock'

export function isDevMockSessionEnabled(): boolean {
  return (
    process.env.NODE_ENV === 'development' &&
    process.env.NEXT_PUBLIC_RAYU_MOCK === '1' &&
    process.env.NEXT_PUBLIC_RAYU_API_URL === DEV_MOCK_API_BASE &&
    process.env.NEXT_PUBLIC_RAYU_GATEWAY_URL === DEV_MOCK_API_BASE
  )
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
    displayName: 'Alex Morgan',
    avatarUrl: null,
    role: 'user',
  },
} satisfies RayuSession
