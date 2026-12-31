import {
  DEV_MOCK_CREDIT_HISTORY,
  DEV_MOCK_MODELS,
  DEV_MOCK_PAYG,
  DEV_MOCK_PLAN,
  DEV_MOCK_PLAN_MODELS,
  DEV_MOCK_PLANS,
  devMockModelCredits,
} from './devMockFixtures'
import {
  fetchEligiblePlans,
  fetchPublicPlanSettings,
  fetchTeamTiers,
  hasPaidBillingOption,
  normalizePlan,
  sortLadder,
} from './plans'
import { loadPublicFacts } from './publicFacts'
import { fetchPublicModelCatalog, fetchPublicModelCatalogCached } from './publicModels'

const originalEnv = process.env
const originalFetch = global.fetch

function enableMockEnv(): void {
  process.env = {
    ...originalEnv,
    NODE_ENV: 'development',
    NEXT_PUBLIC_RAYU_MOCK: '1',
    NEXT_PUBLIC_RAYU_API_URL: '/api/dev-mock',
    NEXT_PUBLIC_RAYU_GATEWAY_URL: '/api/dev-mock',
  } as NodeJS.ProcessEnv
}

afterEach(() => {
  process.env = originalEnv
  global.fetch = originalFetch
})

describe('synthetic mock fixtures', () => {
  it('keeps the model catalog and demo ledger arithmetic consistent', () => {
    const ids = DEV_MOCK_MODELS.map((model) => model.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const row of DEV_MOCK_CREDIT_HISTORY) {
      expect(ids).toContain(row.modelCode)
      expect(devMockModelCredits(row.modelCode, row.inTokens, row.outTokens)).toBeGreaterThan(0)
    }
    expect(
      DEV_MOCK_CREDIT_HISTORY.map((row) =>
        devMockModelCredits(row.modelCode, row.inTokens, row.outTokens),
      ),
    ).toEqual([52.5, 30, 37.5, 39.6, 50, 74, 75, 85, 59.4, 50])
  })

  it('normalizes a consistent plan ladder and plan-model catalog', () => {
    const plans = sortLadder(
      DEV_MOCK_PLANS.map((row) => normalizePlan(row)).filter((plan) => plan != null),
    )
    expect(plans.map((plan) => plan.code)).toEqual([
      'free',
      'basic',
      'pro',
      'pro_plus',
      'max',
      'team',
      'team_plus',
      'team_max',
      'enterprise',
    ])

    const pro = plans.find((plan) => plan.code === 'pro')
    expect(pro).toMatchObject({
      name: DEV_MOCK_PLAN.name,
      priceCents: DEV_MOCK_PLAN.priceCents,
      tier: DEV_MOCK_PLAN.tier,
      availability: 'active',
    })
    expect(pro?.limits).toMatchObject({
      creditsPerPeriod: DEV_MOCK_PLAN.creditsPerPeriod,
      creditsPerWeek: DEV_MOCK_PLAN.creditsPerWeek,
    })

    for (const plan of plans.filter(hasPaidBillingOption)) {
      expect(plan.billingOptions?.map((option) => option.interval)).toEqual([
        'monthly',
        'quarterly',
        'semiannual',
        'yearly',
      ])
    }

    const modelIds = new Set(DEV_MOCK_MODELS.map((model) => model.id))
    for (const [code, rows] of Object.entries(DEV_MOCK_PLAN_MODELS)) {
      expect(plans.some((plan) => plan.code === code)).toBe(true)
      for (const row of rows) expect(modelIds.has(row.id)).toBe(true)
    }
    expect(DEV_MOCK_PLAN_MODELS.pro?.map((row) => row.id)).toEqual(
      DEV_MOCK_MODELS.map((model) => model.id),
    )
    expect(DEV_MOCK_PAYG.creditsPerDollar).toBe(DEV_MOCK_PLAN.creditsPerDollar)
    expect((DEV_MOCK_PLAN.creditsPerPeriod / DEV_MOCK_PAYG.creditsPerDollar) * 100).toBe(
      DEV_MOCK_PLAN.priceCents,
    )
  })

  it('feeds public and dashboard loaders without any network fetch', async () => {
    enableMockEnv()
    const fetchSpy = jest.fn(() => {
      throw new Error('mock preview loaders must not fetch')
    })
    global.fetch = fetchSpy as unknown as typeof fetch

    expect((await fetchPublicModelCatalogCached()).models).toHaveLength(DEV_MOCK_MODELS.length)
    expect((await fetchPublicModelCatalog()).models).toHaveLength(DEV_MOCK_MODELS.length)
    const facts = await loadPublicFacts()
    expect(facts.plans?.find((plan) => plan.code === 'pro')?.limits?.creditsPerPeriod).toBe(
      DEV_MOCK_PLAN.creditsPerPeriod,
    )
    expect(facts.models).toHaveLength(DEV_MOCK_MODELS.length)
    expect(facts.payg).toMatchObject({
      enabled: true,
      creditsPerDollar: DEV_MOCK_PAYG.creditsPerDollar,
      minTopupCents: DEV_MOCK_PAYG.minTopupCents,
    })
    expect((await fetchEligiblePlans('mock-customer')).map((plan) => plan.code)).toContain('pro')
    expect((await fetchTeamTiers('mock-customer')).map((plan) => plan.code)).toEqual([
      'team',
      'team_plus',
      'team_max',
    ])
    expect((await fetchPublicPlanSettings()).payg?.creditsPerDollar).toBe(
      DEV_MOCK_PAYG.creditsPerDollar,
    )
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('keeps the live fetch path when the mock gate is off', async () => {
    process.env = { ...originalEnv }
    const fetchSpy = jest.fn(async () => ({
      ok: true,
      json: async () => ({ models: DEV_MOCK_MODELS }),
    }))
    global.fetch = fetchSpy as unknown as typeof fetch
    const catalog = await fetchPublicModelCatalog()
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    expect(String((fetchSpy.mock.calls[0] as unknown[])[0])).toMatch(/\/models$/)
    expect(catalog.models).toHaveLength(DEV_MOCK_MODELS.length)
  })
})
