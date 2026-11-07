/**
 * Tests for the team-plan CTA routing.
 *
 * Where this link goes is a money decision, not cosmetics: an account may only
 * hold one team, so sending a buyer who already has a team to "create a team"
 * would take a payment for a team that can never be created.
 */
import { purchasableTeamPlans, teamPlanCtaHref, type TeamPlan } from './teamPlans'

function plan(overrides: Partial<TeamPlan> = {}): TeamPlan {
  return {
    id: 1,
    code: 'team',
    name: 'Team',
    priceCents: 4900,
    availability: 'active',
    creditsPerPeriod: 100_000,
    creditsPerWeek: null,
    creditsPer5hPercent: null,
    topUpEnabled: false,
    seatCredits: 0,
    description: null,
    benefits: null,
    sortOrder: 1,
    ...overrides,
  }
}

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

describe('purchasableTeamPlans', () => {
  it('keeps only active, priced tiers in display order', () => {
    const list = purchasableTeamPlans([
      plan({ id: 3, code: 'c', sortOrder: 3 }),
      plan({ id: 1, code: 'a', sortOrder: 1 }),
      plan({ id: 2, code: 'free', priceCents: 0, sortOrder: 2 }),
      plan({ id: 4, code: 'soon', availability: 'coming_soon', sortOrder: 4 }),
      plan({ id: 5, code: 'b', sortOrder: 2 }),
    ])
    expect(list.map((p) => p.code)).toEqual(['a', 'b', 'c'])
  })
})
