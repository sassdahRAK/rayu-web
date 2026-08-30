/**
 * Tests for the API key display helpers.
 *
 * These decide what a user is told about a credential's state, and the rotation work
 * added a case they have to get right: a predecessor inside its grace window is still
 * ACTIVE and still authenticating. Rendering it as expired would tell the user their old
 * key is dead while their CI is still successfully using it.
 */
import {
  formatLastUsed,
  isExpired,
  keyStatus,
  spendPercent,
  statusColor,
  type ApiKeyRow,
} from './apiKeys'

const key = (over: Partial<ApiKeyRow> = {}): ApiKeyRow => ({
  id: 1,
  name: 'laptop',
  maskedKey: 'rayu_a••••••••bcde(56)',
  status: 'active',
  creditLimit: null,
  allowedModels: null,
  rateLimitRpm: null,
  lastUsedAt: null,
  revokedAt: null,
  expiresAt: null,
  createdAt: new Date().toISOString(),
  rotatedFromId: null,
  rotatedAt: null,
  ...over,
})

describe('keyStatus', () => {
  it('reports an ordinary live key as active', () => {
    expect(keyStatus(key())).toBe('active')
  })

  it('lets revoked win over everything', () => {
    // A key revoked before its expiry is revoked, not expired: a person did it.
    expect(
      keyStatus(key({ status: 'revoked', expiresAt: new Date(Date.now() + 86_400_000).toISOString() })),
    ).toBe('revoked')
  })

  it('reports a key past its expiry as expired even before the sweep runs', () => {
    // The status column is flipped by a cron, so the UI must not wait for it — otherwise
    // a dead key reads as live for up to an hour.
    expect(keyStatus(key({ expiresAt: new Date(Date.now() - 1000).toISOString() }))).toBe(
      'expired',
    )
  })

  it('keeps a rotation predecessor ACTIVE inside its grace window', () => {
    // The case rotation introduced. This key has an expiry set and is still working;
    // calling it expired would contradict what the gateway is doing.
    const predecessor = key({
      status: 'active',
      expiresAt: new Date(Date.now() + 60 * 60_000).toISOString(),
    })
    expect(isExpired(predecessor)).toBe(false)
    expect(keyStatus(predecessor)).toBe('active')
  })

  it('treats a key with no expiry as never expiring', () => {
    expect(isExpired(key({ expiresAt: null }))).toBe(false)
  })
})

describe('spendPercent', () => {
  it('is zero when there is no cap, rather than dividing by zero', () => {
    // An uncapped key must not render a progress bar at all, and NaN would render as an
    // empty one — indistinguishable from unused.
    expect(spendPercent(500, null)).toBe(0)
    expect(spendPercent(500, undefined)).toBe(0)
    expect(spendPercent(500, 0)).toBe(0)
  })

  it('scales linearly within the cap', () => {
    expect(spendPercent(0, 100)).toBe(0)
    expect(spendPercent(25, 100)).toBe(25)
    expect(spendPercent(100, 100)).toBe(100)
  })

  it('clamps rather than overflowing the bar', () => {
    // Overspend is possible: the cap is enforced at reserve time against an ESTIMATE.
    expect(spendPercent(250, 100)).toBe(100)
    expect(spendPercent(-5, 100)).toBe(0)
  })
})

describe('formatLastUsed', () => {
  it('says Never rather than showing an epoch date', () => {
    expect(formatLastUsed(null)).toBe('Never')
    expect(formatLastUsed(undefined)).toBe('Never')
    expect(formatLastUsed('not a date')).toBe('Never')
  })

  it('uses relative wording for recent use', () => {
    expect(formatLastUsed(new Date(Date.now() - 5_000).toISOString())).toBe('Just now')
    expect(formatLastUsed(new Date(Date.now() - 15 * 60_000).toISOString())).toBe('15m ago')
  })
})

describe('statusColor', () => {
  it('gives each state a distinct class, so status is not conveyed by text alone', () => {
    const colours = new Set([
      statusColor('active'),
      statusColor('revoked'),
      statusColor('expired'),
    ])
    expect(colours.size).toBe(3)
  })
})
