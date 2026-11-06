import { purchasablePlans, sortPlans, type Plan } from './plans'

/**
 * The personal catalog contract: a team plan must never reach the PERSONAL
 * upgrade picker, because that would sell a shared pool to one person.
 */
function plan(overrides: Partial<Plan> & { code: string }): Plan {
  return {
    id: 1,
    name: overrides.code,
    priceCents: 1000,
    availability: 'active',
    limits: { creditsPerPeriod: 30_000 },
    ...overrides,
  }
}

const INDIVIDUAL = [
  plan({ code: 'free', priceCents: 0 }),
  plan({ code: 'basic' }),
  plan({ code: 'pro' }),
]
const TEAM = [
  plan({ code: 'team', isTeamPlan: true }),
  plan({ code: 'team_plus', isTeamPlan: true }),
  plan({ code: 'team_max', isTeamPlan: true }),
]

describe('purchasablePlans', () => {
  it('never offers a team plan to an individual', () => {
    const codes = purchasablePlans([...INDIVIDUAL, ...TEAM]).map((p) => p.code)
    expect(codes).toEqual(['basic', 'pro'])
  })

  it('still excludes free and coming-soon tiers', () => {
    const codes = purchasablePlans([
      ...INDIVIDUAL,
      plan({ code: 'pro_plus', availability: 'coming_soon' }),
    ]).map((p) => p.code)
    expect(codes).not.toContain('free')
    expect(codes).not.toContain('pro_plus')
  })
})

describe('sortPlans', () => {
  it('keeps the canonical personal order', () => {
    const sorted = sortPlans([
      plan({ code: 'max' }),
      plan({ code: 'free', priceCents: 0 }),
      plan({ code: 'pro' }),
      plan({ code: 'enterprise' }),
    ]).map((p) => p.code)
    expect(sorted).toEqual(['free', 'pro', 'max', 'enterprise'])
  })
})
