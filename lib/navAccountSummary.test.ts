jest.mock('./homeNavigation', () => ({
  readStoredRayuSession: jest.fn(() => null),
}))

import {
  clearNavAccountSummaryCache,
  formatNavCredits,
  getNavAccountSummary,
  readCachedNavAccountSummary,
  summarizeNavBillingOverview,
} from './navAccountSummary'

const overview = (planName: string, credits: Record<string, unknown> = {}, team?: unknown) => ({
  subscription: { planName },
  ...(team ? { team } : {}),
  credits: {
    subscriptionRemaining: 50000,
    paygBalance: 1200,
    totalAvailable: 51200,
    ...credits,
  },
})

describe('summarizeNavBillingOverview', () => {
  it('reads plan name, remaining credits and extra credit balance', () => {
    expect(summarizeNavBillingOverview(overview('Rayu Pro'))).toEqual({
      planName: 'Rayu Pro',
      creditsRemaining: 50000,
      extraCredits: 1200,
    })
  })

  it('prefers an active team plan name and falls back to total available', () => {
    expect(
      summarizeNavBillingOverview(
        overview('Free', { subscriptionRemaining: undefined }, { planName: 'Team Max' }),
      ),
    ).toEqual({
      planName: 'Team Max',
      creditsRemaining: 51200,
      extraCredits: 1200,
    })
  })

  it('skips malformed or empty payloads instead of inventing values', () => {
    expect(summarizeNavBillingOverview(null)).toBeNull()
    expect(summarizeNavBillingOverview({})).toBeNull()
    expect(
      summarizeNavBillingOverview({
        subscription: { planName: '   ' },
        credits: { subscriptionRemaining: 'nope', paygBalance: NaN },
      }),
    ).toBeNull()
  })
})

describe('nav account summary cache', () => {
  const originalFetch = global.fetch

  afterEach(() => {
    global.fetch = originalFetch
    clearNavAccountSummaryCache()
  })

  it('fetches once per token within the TTL and never reuses another token’s data', async () => {
    const fetchMock = jest.fn((_url: string, _init?: RequestInit) => {
      const auth = (_init?.headers as Record<string, string>)?.authorization ?? ''
      const plan = auth.includes('tok-a') ? 'Plan A' : 'Plan B'
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve(overview(plan)),
      } as Response)
    })
    global.fetch = fetchMock as unknown as typeof fetch

    const first = await getNavAccountSummary('tok-a')
    const second = await getNavAccountSummary('tok-a')
    expect(first?.planName).toBe('Plan A')
    expect(second).toEqual(first)
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(readCachedNavAccountSummary('tok-a')?.planName).toBe('Plan A')

    const other = await getNavAccountSummary('tok-b')
    expect(other?.planName).toBe('Plan B')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(readCachedNavAccountSummary('tok-a')).toBeNull()
    expect(readCachedNavAccountSummary('tok-b')?.planName).toBe('Plan B')
  })

  it('returns null gracefully when the read fails and does not cache failures', async () => {
    const fetchMock = jest.fn(() => Promise.resolve({ ok: false, json: () => Promise.resolve({}) } as Response))
    global.fetch = fetchMock as unknown as typeof fetch
    await expect(getNavAccountSummary('tok-fail')).resolves.toBeNull()
    expect(readCachedNavAccountSummary('tok-fail')).toBeNull()
    await getNavAccountSummary('tok-fail')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    await expect(getNavAccountSummary(null)).resolves.toBeNull()
  })
})

describe('formatNavCredits', () => {
  it('formats whole credits with grouping', () => {
    expect(formatNavCredits(12345.9)).toBe('12,345')
    expect(formatNavCredits(0)).toBe('0')
  })
})
