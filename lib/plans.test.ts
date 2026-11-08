import {
  previousTier,
  purchasablePlans,
  purchasableTeamTiers,
  sortLadder,
  sortPlans,
  teamPlanCtaHref,
  type Plan,
} from './plans'

/**
 * The catalog contract: one `Plan` type for personal and team tiers, ordered by
 * the global `tier` ladder. A team plan must never reach the PERSONAL upgrade
 * picker, because that would sell a shared pool to one person.
 */
function plan(overrides: Partial<Plan> & { code: string }): Plan {
  return {
    name: overrides.code,
    tier: 0,
    isTeamPlan: false,
    priceCents: 1000,
    availability: 'active',
    limits: { creditsPerPeriod: 30_000 },
    ...overrides,
  }
}

const INDIVIDUAL = [
  plan({ code: 'free', tier: 0, priceCents: 0 }),
  plan({ code: 'basic', tier: 1 }),
  plan({ code: 'pro', tier: 2 }),
]
const TEAM = [
  plan({ code: 'team', tier: 5, isTeamPlan: true }),
  plan({ code: 'team_plus', tier: 6, isTeamPlan: true }),
  plan({ code: 'team_max', tier: 7, isTeamPlan: true }),
]

describe('purchasablePlans', () => {
  it('never offers a team plan to an individual', () => {
    const codes = purchasablePlans([...INDIVIDUAL, ...TEAM]).map((p) => p.code)
    expect(codes).toEqual(['basic', 'pro'])
  })

  it('still excludes free and coming-soon tiers', () => {
    const codes = purchasablePlans([
      ...INDIVIDUAL,
      plan({ code: 'pro_plus', tier: 3, availability: 'coming_soon' }),
    ]).map((p) => p.code)
    expect(codes).not.toContain('free')
    expect(codes).not.toContain('pro_plus')
  })
})

describe('sortPlans', () => {
  it('keeps the canonical personal order', () => {
    const sorted = sortPlans([
      plan({ code: 'max', tier: 4 }),
      plan({ code: 'free', tier: 0, priceCents: 0 }),
      plan({ code: 'pro', tier: 2 }),
      plan({ code: 'enterprise', tier: 100 }),
    ]).map((p) => p.code)
    expect(sorted).toEqual(['free', 'pro', 'max', 'enterprise'])
  })
})

describe('sortLadder', () => {
  it('orders personal and team tiers on ONE ladder', () => {
    const sorted = sortLadder([
      plan({ code: 'team_max', tier: 7, isTeamPlan: true }),
      plan({ code: 'max', tier: 4 }),
      plan({ code: 'free', tier: 0, priceCents: 0 }),
      plan({ code: 'team', tier: 5, isTeamPlan: true }),
      plan({ code: 'basic', tier: 1 }),
      plan({ code: 'enterprise', tier: 100 }),
    ]).map((p) => p.code)
    expect(sorted).toEqual(['free', 'basic', 'max', 'team', 'team_max', 'enterprise'])
  })

  it('falls back to the known code when an older payload omits tier', () => {
    const legacy = { ...plan({ code: 'pro' }), tier: undefined } as unknown as Plan
    expect(sortLadder([plan({ code: 'free', tier: 0 }), legacy]).map((p) => p.code))
      .toEqual(['free', 'pro'])
  })
})

describe('previousTier', () => {
  const plans = [
    plan({ code: 'free', tier: 0, priceCents: 0 }),
    plan({ code: 'max', tier: 4 }),
    plan({ code: 'team', tier: 5, isTeamPlan: true }),
  ]

  it("a team tier's previous tier is Max, not another team tier", () => {
    const team = plans.find((p) => p.code === 'team')!
    expect(previousTier(team, plans)?.code).toBe('max')
  })

  it('is null at the bottom of the ladder', () => {
    const free = plans.find((p) => p.code === 'free')!
    expect(previousTier(free, plans)).toBeNull()
  })
})

/**
 * Where a team-plan CTA goes is a money decision, not cosmetics: an account may
 * only hold one team, so sending a buyer who already has one to "create a team"
 * would take a payment for a team that can never be created.
 */
describe('teamPlanCtaHref', () => {
  it('sends a signed-out visitor to sign-up', () => {
    expect(teamPlanCtaHref('team', { signedIn: false })).toBe('/sign-up')
    expect(teamPlanCtaHref('team', { signedIn: false, teamSlug: 'acme' })).toBe('/sign-up')
  })

  it('sends a buyer with no team to the create form', () => {
    expect(teamPlanCtaHref('team', { signedIn: true })).toBe('/dashboard/team/new?plan=team')
    expect(teamPlanCtaHref('team', { signedIn: true, teamSlug: null })).toBe(
      '/dashboard/team/new?plan=team',
    )
  })

  it('sends a buyer who already has a team to that team, never to create', () => {
    expect(teamPlanCtaHref('team', { signedIn: true, teamSlug: 'acme-corp' })).toBe(
      '/dashboard/team/acme-corp?plan=team',
    )
  })

  it('encodes the tier and the slug', () => {
    expect(teamPlanCtaHref('team pro', { signedIn: true, teamSlug: 'acme/corp' })).toBe(
      '/dashboard/team/acme%2Fcorp?plan=team%20pro',
    )
  })
})

describe('purchasableTeamTiers', () => {
  it('keeps only active, priced team tiers in ladder order', () => {
    const list = purchasableTeamTiers([
      plan({ code: 'team_max', tier: 7, isTeamPlan: true }),
      plan({ code: 'team', tier: 5, isTeamPlan: true }),
      plan({ code: 'free', tier: 0, priceCents: 0 }),
      plan({ code: 'pro', tier: 2 }),
      plan({ code: 'soon', tier: 6, isTeamPlan: true, availability: 'coming_soon' }),
      plan({ code: 'team_plus', tier: 6, isTeamPlan: true }),
    ])
    expect(list.map((p) => p.code)).toEqual(['team', 'team_plus', 'team_max'])
  })
})
