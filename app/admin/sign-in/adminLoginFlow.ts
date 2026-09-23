// Pure response-classification for the admin sign-in flow. Kept dependency-free
// and side-effect-free so the branch that decides "signed in vs. Telegram 2FA
// vs. error" can be unit-tested without rendering the page or mocking fetch.

// The session key and the role check live in `@/lib/adminSession` (the single
// source of truth) and are re-exported here so existing consumers of this module
// keep importing them from `./adminLoginFlow` unchanged.
export { ADMIN_SESSION_KEY, isAdminRole } from '@/lib/adminSession'

export type AdminUser = {
  id: number
  email: string | null
  displayName: string | null
  role: string
}

// The accepted session payload: what gets written to localStorage.
export type AdminTokens = {
  accessToken: string
  refreshToken: string
  expiresAt: number
  user: AdminUser
}

// A Telegram 2FA challenge: a code was sent and this handle is used to verify it.
export type AdminTwoFactorChallenge = {
  challengeId: string
  expiresAt: number
  hint: string
}

export type AdminLoginClassification =
  | { kind: 'tokens'; tokens: AdminTokens }
  | { kind: 'twoFactor'; challenge: AdminTwoFactorChallenge }
  | { kind: 'error'; message: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readMessage(body: unknown): string | null {
  if (isRecord(body) && typeof body.message === 'string' && body.message.trim()) {
    return body.message
  }
  return null
}

function readTokens(body: Record<string, unknown>): AdminTokens | null {
  const accessToken = body.accessToken
  const user = body.user
  if (typeof accessToken !== 'string' || !accessToken || !isRecord(user)) {
    return null
  }
  return {
    accessToken,
    refreshToken: typeof body.refreshToken === 'string' ? body.refreshToken : '',
    expiresAt: typeof body.expiresAt === 'number' ? body.expiresAt : 0,
    user: {
      id: typeof user.id === 'number' ? user.id : 0,
      email: typeof user.email === 'string' ? user.email : null,
      displayName: typeof user.displayName === 'string' ? user.displayName : null,
      role: typeof user.role === 'string' ? user.role : '',
    },
  }
}

// Classifies a parsed `/admin-login` (or `/admin-login/verify`) body:
//   - a delivered 2FA challenge wins, since the admin must still enter a code;
//   - otherwise a token payload means the session can be established;
//   - anything else is an error, carrying the backend's message when present.
// A `twoFactorRequired` frame without a usable challengeId is an error, not a
// broken half-signed-in state.
export function classifyAdminLoginResponse(body: unknown): AdminLoginClassification {
  if (!isRecord(body)) {
    return { kind: 'error', message: 'Malformed login response.' }
  }

  if (body.twoFactorDeliveryFailed === true) {
    return {
      kind: 'error',
      message: readMessage(body) ?? 'Verification code could not be delivered.',
    }
  }

  if (body.twoFactorRequired === true) {
    const challengeId =
      typeof body.challengeId === 'string' ? body.challengeId.trim() : ''
    if (!challengeId) {
      return { kind: 'error', message: 'Login challenge was invalid. Please sign in again.' }
    }
    return {
      kind: 'twoFactor',
      challenge: {
        challengeId,
        expiresAt: typeof body.expiresAt === 'number' ? body.expiresAt : 0,
        hint: typeof body.hint === 'string' ? body.hint : '',
      },
    }
  }

  const tokens = readTokens(body)
  if (tokens) {
    return { kind: 'tokens', tokens }
  }

  return { kind: 'error', message: readMessage(body) ?? 'Invalid credentials' }
}
