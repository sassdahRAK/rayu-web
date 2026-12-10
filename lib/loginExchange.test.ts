import {
  consumeAutoReauthAttempt,
  exchangeDeviceLoginCode,
} from './loginExchange'

function makeResponse(
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
): Response {
  const normalized = new Headers(headers)
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: normalized,
    json: async () => body,
  } as unknown as Response
}

describe('loginExchange', () => {
  it('signals reauthRequired when idToken is missing or backend returns HTTP 401', async () => {
    const missing = await exchangeDeviceLoginCode({
      url: 'https://api.rayucode.com/api/desktop/exchange',
      idToken: undefined,
      state: 'abcdef1234567890',
    })
    expect(missing).toEqual({
      ok: false,
      reauthRequired: true,
      status: 401,
      message: expect.stringMatching(/expired/i),
    })

    const fetchMock = jest.fn(async () =>
      makeResponse(401, { message: 'Google token expired' }),
    )
    const expired = await exchangeDeviceLoginCode({
      url: 'https://api.rayucode.com/api/vscode/exchange',
      idToken: 'stale-google-id-token',
      state: 'abcdef1234567890',
      fetchImpl: fetchMock,
      sleep: async () => {},
    })
    expect(expired.ok).toBe(false)
    if (!expired.ok) {
      expect(expired.reauthRequired).toBe(true)
      expect(expired.status).toBe(401)
    }
    // Must not waste retries on a rejected 401 token
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('retries transient HTTP 429 and 503 responses and succeeds on the same login attempt', async () => {
    const sleeps: number[] = []
    let calls = 0
    const fetchMock = jest.fn(async () => {
      calls += 1
      if (calls === 1) {
        return makeResponse(429, { message: 'Please retry shortly' }, { 'retry-after': '2' })
      }
      if (calls === 2) {
        return makeResponse(503, { message: 'Upstream busy' })
      }
      return makeResponse(200, { code: 'fresh_one_time_code' })
    })

    const result = await exchangeDeviceLoginCode({
      url: 'https://api.rayucode.com/api/desktop/exchange',
      idToken: 'valid-google-id-token',
      state: 'state_12345678',
      fetchImpl: fetchMock,
      sleep: async (ms) => {
        sleeps.push(ms)
      },
    })

    expect(result).toEqual({ ok: true, code: 'fresh_one_time_code' })
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(sleeps).toEqual([2000, 1200])
  })

  it('retries transient network errors and surfaces failure after maxAttempts', async () => {
    const fetchMock = jest.fn(async () => {
      throw new TypeError('Failed to fetch')
    })

    const result = await exchangeDeviceLoginCode({
      url: 'https://api.rayucode.com/api/vscode/exchange',
      idToken: 'valid-google-id-token',
      state: 'state_network_err',
      maxAttempts: 2,
      fetchImpl: fetchMock,
      sleep: async () => {},
    })

    expect(result).toEqual({
      ok: false,
      reauthRequired: false,
      status: 0,
      message: 'Failed to fetch',
    })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('bounds automatic Google re-authentication to once per login state', () => {
    const store = new Map<string, string>()
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v)
      },
    }

    expect(consumeAutoReauthAttempt('state_a', mockStorage)).toBe(true)
    expect(consumeAutoReauthAttempt('state_a', mockStorage)).toBe(false)
    // A brand-new sign-in attempt with a different state gets its own 1-shot allowance
    expect(consumeAutoReauthAttempt('state_b', mockStorage)).toBe(true)
  })
})
