import { purchasablePlans, sortPlans, teamPlans, type Plan } from './plans'

/**
 * The team tiers are a SEPARATE product line. These tests pin the two ways they
 * could leak into the personal flow: the upgrade picker (which would sell a
 * shared pool to one person) and the display order (an unknown code used to sort
 * first, because `indexOf` returns -1).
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

describe('teamPlans', () => {
  it('returns only active, priced team plans in canonical order', () => {
    const codes = teamPlans([
      plan({ code: 'team_max', isTeamPlan: true }),
      ...INDIVIDUAL,
      plan({ code: 'team', isTeamPlan: true }),
      plan({ code: 'team_plus', isTeamPlan: true, availability: 'coming_soon' }),
    ]).map((p) => p.code)
    expect(codes).toEqual(['team', 'team_max'])
  })
})

describe('sortPlans', () => {
  it('ranks an unknown code LAST, not first', () => {
    const sorted = sortPlans([
      plan({ code: 'brand_new_plan' }),
      plan({ code: 'free', priceCents: 0 }),
      plan({ code: 'pro' }),
    ]).map((p) => p.code)
    expect(sorted[sorted.length - 1]).toBe('brand_new_plan')
    expect(sorted[0]).toBe('free')
  })

  it('orders the individual tiers, then the team tiers, then enterprise', () => {
    const sorted = sortPlans([
      plan({ code: 'enterprise' }),
      ...TEAM,
      ...INDIVIDUAL,
    ]).map((p) => p.code)
    expect(sorted).toEqual([
      'free',
      'basic',
      'pro',
      'team',
      'team_plus',
      'team_max',
      'enterprise',
    ])
  })
})
