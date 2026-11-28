/**
 * Tests for the pure Team helpers.
 *
 * These are the strings and numbers the team page puts in front of an admin who
 * is deciding whether a team can spend (and, with owner funding, whose personal
 * plan is paying). A wrong label here is a money-display bug, so the wording for
 * the new `deleted` status and `owner` funding is pinned explicitly.
 */
import type { Plan } from './plans'
import {
  allowanceSplit,
  billingSourceLabel,
  billingStatusLabel,
  fundingLabel,
  isTeamBillable,
  teamAllowance,
  teamCreditNotice,
  teamTransferNotice,
  type Team,
} from './team'

function plan(): Plan {
  return {
    code: 'team',
    name: 'Team',
    tier: 5,
    priceCents: 4900,
    availability: 'active',
    isTeamPlan: true,
    seatCredits: 100_000,
    limits: { creditsPerPeriod: 100_000 },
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
      'No credits yet. Your personal plan and pay as you go credits fund this team.',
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
    ).toBe('Payment is past due. Members cannot spend team credits.')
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
      'No team plan yet. Transfer a personal plan, buy a team plan, or add pay as you go credits.',
    )
  })
})

describe('fundingLabel', () => {
  it('names the personal plan for owner funding', () => {
    expect(fundingLabel({ funding: 'owner' })).toBe('Funded by your personal plan')
  })

  it('names the team as the funder for team funding and for legacy payloads', () => {
    expect(fundingLabel({ funding: 'team' })).toBe('Funded by the team')
    // Missing `funding` is an older backend, always the team-funded behaviour.
    expect(fundingLabel({})).toBe('Funded by the team')
  })
})

describe('billingSourceLabel', () => {
  it('describes the shared credits for an owner-funded team', () => {
    expect(billingSourceLabel('team', 'owner')).toEqual({
      title: "My team's credits",
      detail:
        "Your requests are billed to the team's shared credits, funded by the team owner's plan and pay as you go credits.",
    })
  })

  it('describes the shared credits for a team-funded team', () => {
    expect(billingSourceLabel('team', 'team')).toEqual({
      title: "My team's credits",
      detail: "Your requests are billed to the team's shared credits.",
    })
  })

  it('describes personal billing', () => {
    expect(billingSourceLabel('personal', 'owner')).toEqual({
      title: 'My own credits',
      detail:
        'Your requests are billed to your own plan and pay as you go credits, even while you are on this team.',
    })
  })

  it('treats a missing source as team, keeping the funding distinction', () => {
    expect(billingSourceLabel(undefined, 'team')).toEqual(billingSourceLabel('team', 'team'))
    expect(billingSourceLabel(undefined, 'owner')).toEqual(billingSourceLabel('team', 'owner'))
  })
})

describe('teamTransferNotice', () => {
  it('names the personal plan when plan credit moves', () => {
    expect(teamTransferNotice(12_500, 'Max')).toBe(
      '12,500 credits from your Max move into this team and come back if you remove the team plan.',
    )
  })

  it('says pay as you go when only that balance moves (Free owner)', () => {
    expect(teamTransferNotice(3_000, null)).toBe(
      '3,000 credits from your pay as you go balance move into this team and come back if you remove the team plan.',
    )
  })

  it('is null when nothing moves', () => {
    expect(teamTransferNotice(0, 'Max')).toBeNull()
  })
})

describe('teamCreditNotice', () => {
  it('keeps the no-credit line when nothing purchased is left', () => {
    expect(
      teamCreditNotice(false, {
        totalCredits: 1000,
        usedCredits: 1000,
        remainingCredits: 0,
        extraCredits: 0,
        periodEnd: null,
      }),
    ).toBe('This team has no credit until you buy a team plan.')
  })

  it('says members can still spend the purchased credit after the plan ends', () => {
    // Plan allowance spent first, so the last 300 of 500 purchased credits remain.
    expect(
      teamCreditNotice(false, {
        totalCredits: 1000,
        usedCredits: 1200,
        remainingCredits: 300,
        extraCredits: 500,
        periodEnd: null,
      }),
    ).toBe(
      "This team's plan has ended. Members can still use the 300 credits left. Buy a team plan to get new monthly credits.",
    )
  })

  it('shows nothing while the plan is live', () => {
    expect(
      teamCreditNotice(true, {
        totalCredits: 1000,
        usedCredits: 200,
        remainingCredits: 800,
        extraCredits: 500,
        periodEnd: null,
      }),
    ).toBeNull()
  })

  it('shows nothing when the pool has not loaded', () => {
    expect(teamCreditNotice(false, null)).toBeNull()
  })
})

describe('isTeamBillable · deleted', () => {
  it('is never billable once deleted, even with purchased credits remaining', () => {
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

describe('team allowance · purchased credits count', () => {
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
