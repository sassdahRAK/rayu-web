const ENV_KEYS = [
  'RAYU_BOT_IP_WINDOW_LIMIT',
  'RAYU_BOT_IP_WINDOW_MINUTES',
  'RAYU_BOT_IP_DAILY_LIMIT',
  'RAYU_BOT_GLOBAL_DAILY_LIMIT',
  'RAYU_BOT_DAILY_LIMIT',
]

const NOW = Date.UTC(2026, 0, 15, 12, 0, 0)

function load(): typeof import('./rateLimit') {
  jest.resetModules()
  return require('./rateLimit') as typeof import('./rateLimit')
}

function clearEnv() {
  for (const key of ENV_KEYS) delete process.env[key]
}

beforeEach(clearEnv)
afterEach(clearEnv)

describe('consumeIp', () => {
  it('allows the configured number of requests per window, then blocks', () => {
    const { consumeIp } = load()
    const ip = '203.0.113.1'

    for (let i = 0; i < 6; i++) {
      const result = consumeIp(ip, NOW)
      expect(result.ok).toBe(true)
      expect(result.remaining).toBe(5 - i)
    }

    const blocked = consumeIp(ip, NOW)
    expect(blocked.ok).toBe(false)
    expect(blocked.remaining).toBe(0)
    expect(blocked.retryAfterSec).toBeGreaterThan(0)
    expect(blocked.resetAt).toBe(NOW + 10 * 60_000)
  })

  it('resets after the sliding window passes', () => {
    const { consumeIp } = load()
    const ip = '203.0.113.2'

    for (let i = 0; i < 6; i++) expect(consumeIp(ip, NOW).ok).toBe(true)
    expect(consumeIp(ip, NOW).ok).toBe(false)
    expect(consumeIp(ip, NOW + 10 * 60_000 + 1).ok).toBe(true)
  })

  it('enforces the per-IP daily cap even when the window allows it', () => {
    process.env.RAYU_BOT_IP_WINDOW_LIMIT = '100'
    process.env.RAYU_BOT_IP_DAILY_LIMIT = '2'
    const { consumeIp } = load()
    const ip = '203.0.113.3'

    expect(consumeIp(ip, NOW).ok).toBe(true)
    expect(consumeIp(ip, NOW).ok).toBe(true)
    const blocked = consumeIp(ip, NOW)
    expect(blocked.ok).toBe(false)
    expect(blocked.resetAt).toBe(Date.UTC(2026, 0, 16, 0, 0, 0))

    expect(consumeIp(ip, Date.UTC(2026, 0, 16, 0, 0, 1)).ok).toBe(true)
  })

  it('clamps a nonsensical env value to at least one', () => {
    process.env.RAYU_BOT_IP_WINDOW_LIMIT = '0'
    process.env.RAYU_BOT_IP_DAILY_LIMIT = '-4'
    const { consumeIp } = load()
    const ip = '203.0.113.4'

    expect(consumeIp(ip, NOW).ok).toBe(true)
    expect(consumeIp(ip, NOW).ok).toBe(false)
  })
})

describe('consumeGlobal', () => {
  it('enforces the global UTC-day cap and resets at midnight', () => {
    process.env.RAYU_BOT_GLOBAL_DAILY_LIMIT = '2'
    const { consumeGlobal } = load()

    expect(consumeGlobal(NOW).ok).toBe(true)
    expect(consumeGlobal(NOW).ok).toBe(true)
    const blocked = consumeGlobal(NOW)
    expect(blocked.ok).toBe(false)
    expect(blocked.retryAfterSec).toBeGreaterThan(0)

    expect(consumeGlobal(Date.UTC(2026, 0, 16, 0, 0, 1)).ok).toBe(true)
  })

  it('falls back to RAYU_BOT_DAILY_LIMIT when the global name is unset', () => {
    process.env.RAYU_BOT_DAILY_LIMIT = '2'
    const { consumeGlobal } = load()

    expect(consumeGlobal(NOW).ok).toBe(true)
    expect(consumeGlobal(NOW).ok).toBe(true)
    expect(consumeGlobal(NOW).ok).toBe(false)
  })
})
