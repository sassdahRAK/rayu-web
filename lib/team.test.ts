/**
 * Tests for the pure Team helpers.
 *
 * These are the strings and numbers the team page puts in front of an admin who
 * is deciding whether a team can spend (and, with owner funding, whose personal
 * plan is paying). A wrong label here is a money-display bug, so the wording for
 * the new `deleted` status and `owner` funding is pinned explicitly.
 */
import {
  allowanceSplit,
  billingSourceLabel,
  billingStatusLabel,
  fundingLabel,
  isTeamBillable,
  teamAllowance,
  type Team,
  type TeamPlan,
} from './team'

function plan(): TeamPlan {
  return {
    code: 'team-pro',
    name: 'Team Pro',
    priceCents: 4900,
    isTeamPlan: true,
    seatCredits: 100_000,
  }
}

function team(overrides: Partial<Team> = {}): Team {
  return {
    id: 1,
    name: 'Acme',
    slug: 'acme',
    ssoDomain: null,
    status: 'active',
    adminId: 7,
    createdAt: '2026-01-01T00:00:00Z',
    plan: null,
    subscription: null,
    creditPool: null,
    ...overrides,
  }
}

describe('billingStatusLabel · deleted', () => {
  it('says the team is deleted before anything else', () => {
    expect(
      billingStatusLabel(
        team({
          status: 'deleted',
          // Even a team that still looks funded must read as deleted.
          plan: plan(),
          subscription: { status: 'active', currentPeriodEnd: null },
          creditPool: {
            totalCredits: 1000,
            usedCredits: 0,
            remainingCredits: 1000,
            extraCredits: 500,
            periodEnd: null,
          },
        }),
      ),
    ).toBe('Team deleted')
  })
})

describe('billingStatusLabel · owner funding', () => {
  it('says the personal plan funds the team when a plan is present', () => {
    expect(
      billingStatusLabel(
        team({
          funding: 'owner',
          plan: plan(),
          subscription: { status: 'active', currentPeriodEnd: null },
        }),
      ),
    ).toBe('Funded by your personal plan')
  })

  it('does not suggest transferring a plan when the owner has none', () => {
    expect(billingStatusLabel(team({ funding: 'owner' }))).toBe(
      'No credits yet — your personal plan and PAYG fund this team',
    )
  })

  it('keeps the past-due warning for the owner-funded plan', () => {
    expect(
      billingStatusLabel(
        team({
          funding: 'owner',
          plan: plan(),
          subscription: { status: 'past_due', currentPeriodEnd: null },
        }),
      ),
    ).toBe('Payment past due — members cannot spend team credits')
  })

  it('uses personal wording when the owner plan has ended', () => {
    expect(
      billingStatusLabel(
        team({
          funding: 'owner',
          plan: plan(),
          subscription: {
            status: 'active',
            currentPeriodEnd: '2020-01-01T00:00:00Z',
          },
        }),
      ),
    ).toContain('Personal plan ended')
  })

  it('leaves legacy (team-funded) wording untouched', () => {
    expect(billingStatusLabel(team())).toBe(
      'No team plan yet — transfer a personal plan, buy a team plan, or add PAYG',
    )
  })
})

describe('fundingLabel', () => {
  it('names the personal plan for owner funding', () => {
    expect(fundingLabel({ funding: 'owner' })).toBe('Funded by your personal plan')
  })

  it('names the team pool for team funding and for legacy payloads', () => {
    expect(fundingLabel({ funding: 'team' })).toBe('Team credit pool')
    // Missing `funding` is an older backend — always the team-pool behaviour.
    expect(fundingLabel({})).toBe('Team credit pool')
  })
})

describe('billingSourceLabel', () => {
  it('describes the shared balance for an owner-funded team', () => {
    expect(billingSourceLabel('team', 'owner')).toEqual({
      title: "My team's credits",
      detail:
        "Your requests are billed to the team's shared balance (funded by the team owner's plan and PAYG).",
    })
  })

  it('describes the shared pool for a team-funded team', () => {
    expect(billingSourceLabel('team', 'team')).toEqual({
      title: "My team's credits",
      detail: "Your requests are billed to the team's shared credit pool.",
    })
  })

  it('describes personal billing', () => {
    expect(billingSourceLabel('personal', 'owner')).toEqual({
      title: 'My own credits',
      detail:
        'Your requests are billed to your own plan and PAYG, even while you are on this team.',
    })
  })

  it('treats a missing source as team, keeping the funding distinction', () => {
    expect(billingSourceLabel(undefined, 'team')).toEqual(billingSourceLabel('team', 'team'))
    expect(billingSourceLabel(undefined, 'owner')).toEqual(billingSourceLabel('team', 'owner'))
  })
})

describe('isTeamBillable · deleted', () => {
  it('is never billable once deleted, even with PAYG remaining', () => {
    expect(
      isTeamBillable(
        team({
          status: 'deleted',
          creditPool: {
            totalCredits: 1000,
            usedCredits: 0,
            remainingCredits: 1500,
            extraCredits: 500,
            periodEnd: null,
          },
        }),
      ),
    ).toBe(false)
  })
})

describe('team allowance · purchased PAYG counts', () => {
  it('adds extraCredits to the plan allowance', () => {
    expect(
      teamAllowance({
        totalCredits: 1000,
        usedCredits: 200,
        remainingCredits: 800,
        extraCredits: 500,
        periodEnd: null,
      }),
    ).toBe(1500)
  })

  it('splits the remainder between the plan and purchased credits', () => {
    expect(
      allowanceSplit({
        totalCredits: 1000,
        usedCredits: 200,
        remainingCredits: 800,
        extraCredits: 500,
        periodEnd: null,
      }),
    ).toEqual({ plan: 800, purchased: 500, total: 1300 })
  })

  it('spends purchase credits only after the plan allowance is gone', () => {
    expect(
      allowanceSplit({
        totalCredits: 1000,
        usedCredits: 1200,
        remainingCredits: 300,
        extraCredits: 500,
        periodEnd: null,
      }),
    ).toEqual({ plan: 0, purchased: 300, total: 300 })
  })
})
