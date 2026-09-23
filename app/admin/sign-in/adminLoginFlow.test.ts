import { classifyAdminLoginResponse, isAdminRole } from './adminLoginFlow'

// The sign-in page branches on the /admin-login response: direct tokens, a
// Telegram 2FA challenge, or an error. Getting that branch wrong either locks
// admins out or, worse, half-signs them in, so the classifier is tested here
// away from the page.

describe('classifyAdminLoginResponse', () => {
  it('classifies a token payload as signed in', () => {
    const result = classifyAdminLoginResponse({
      accessToken: 'at_123',
      refreshToken: 'rt_456',
      expiresAt: 1_700_000_000_000,
      user: { id: 7, email: 'admin@rayucode.com', displayName: 'Root', role: 'admin' },
    })
    expect(result.kind).toBe('tokens')
    if (result.kind !== 'tokens') throw new Error('expected tokens')
    expect(result.tokens.accessToken).toBe('at_123')
    expect(result.tokens.refreshToken).toBe('rt_456')
    expect(result.tokens.expiresAt).toBe(1_700_000_000_000)
    expect(result.tokens.user.role).toBe('admin')
  })

  it('classifies a twoFactorRequired frame as a challenge', () => {
    const result = classifyAdminLoginResponse({
      twoFactorRequired: true,
      challengeId: 'chal_abc',
      expiresAt: 1_700_000_300_000,
      hint: 'Telegram ···3479',
    })
    expect(result.kind).toBe('twoFactor')
    if (result.kind !== 'twoFactor') throw new Error('expected twoFactor')
    expect(result.challenge.challengeId).toBe('chal_abc')
    expect(result.challenge.expiresAt).toBe(1_700_000_300_000)
    expect(result.challenge.hint).toBe('Telegram ···3479')
  })

  it('treats a missing challengeId as an error, not a sign-in', () => {
    const result = classifyAdminLoginResponse({
      twoFactorRequired: true,
      expiresAt: 1_700_000_300_000,
      hint: 'Telegram ···3479',
    })
    expect(result.kind).toBe('error')
  })

  it('treats a blank challengeId as an error', () => {
    const result = classifyAdminLoginResponse({
      twoFactorRequired: true,
      challengeId: '   ',
      expiresAt: 1_700_000_300_000,
      hint: 'Telegram ···3479',
    })
    expect(result.kind).toBe('error')
  })

  it('surfaces the backend message on an error body', () => {
    const result = classifyAdminLoginResponse({ message: 'Invalid credentials' })
    expect(result.kind).toBe('error')
    if (result.kind !== 'error') throw new Error('expected error')
    expect(result.message).toBe('Invalid credentials')
  })

  it('surfaces a delivery failure as an error even with 2FA required', () => {
    const result = classifyAdminLoginResponse({
      message: 'Could not reach Telegram',
      twoFactorDeliveryFailed: true,
    })
    expect(result.kind).toBe('error')
    if (result.kind !== 'error') throw new Error('expected error')
    expect(result.message).toBe('Could not reach Telegram')
  })

  it('treats a malformed body as an error', () => {
    expect(classifyAdminLoginResponse(null).kind).toBe('error')
    expect(classifyAdminLoginResponse({}).kind).toBe('error')
  })
})

describe('isAdminRole', () => {
  it('accepts admin and superadmin', () => {
    expect(isAdminRole('admin')).toBe(true)
    expect(isAdminRole('superadmin')).toBe(true)
  })

  it('rejects anything else', () => {
    expect(isAdminRole('user')).toBe(false)
    expect(isAdminRole(undefined)).toBe(false)
    expect(isAdminRole('')).toBe(false)
  })
})
