import {
  BASE_SLOT_KEY,
  PLAN_CHECKOUT_INTENT_TTL_MS,
  applyActivatedPlanCode,
  defaultAddonFeatures,
  enabledIntervalsForPlans,
  fetchEligiblePlans,
  fetchPublicPlanSettings,
  freePlanCtaHref,
  hasPlansCheckoutIntentParams,
  intervalSavingsPercent,
  isAddonPlan,
  isContactSalesPlan,
  monthlyEquivalentCents,
  normalizePlan,
  parsePlansCheckoutIntent,
  planPromo,
  planSlotKey,
  planVisibleHostedModels,
  plansCheckoutAuthHref,
  plansCheckoutNextPath,
  previousTier,
  purchasablePlans,
  purchasableTeamTiers,
  resolvePlansCheckoutIntent,
  resolvePlanBillingOption,
  samePlanSlot,
  sortLadder,
  sortPlans,
  teamPlanCtaHref,
  toPlanView,
  withoutPlansCheckoutIntent,
  type Plan,
} from './plans'
import { authPageHref, safeNextPath } from './authNext'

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

describe('guest checkout intent & safe auth next', () => {
  const NOW = 1_800_000_000_000
  const catalog = [
    plan({ code: 'free', tier: 0, priceCents: 0 }),
    plan({
      code: 'pro',
      tier: 2,
      priceCents: 1000,
      billingOptions: [
        { interval: 'monthly', intervalMonths: 1, priceCents: 1000, enabled: true },
        { interval: 'yearly', intervalMonths: 12, priceCents: 9600, enabled: true },
      ],
    }),
    plan({ code: 'uncensored_pack', tier: 10, planKind: 'addon' }),
    plan({ code: 'team', tier: 5, isTeamPlan: true }),
    plan({ code: 'soon', tier: 4, availability: 'coming_soon' }),
    plan({ code: 'enterprise', tier: 100, contactSales: true }),
  ]

  it('builds a /plans path carrying plan, interval, checkout marker and timestamp', () => {
    expect(
      plansCheckoutNextPath({ planCode: 'pro', interval: 'yearly', now: NOW }),
    ).toBe(`/plans?plan=pro&interval=yearly&checkout=1&intentAt=${NOW}`)
    expect(
      plansCheckoutNextPath({ planCode: 'pro', interval: 'quarterly', promo: 'save10', now: NOW }),
    ).toBe(`/plans?plan=pro&interval=quarterly&checkout=1&intentAt=${NOW}&promo=save10`)
    // Unknown intervals normalize to monthly rather than failing the link.
    expect(
      plansCheckoutNextPath({
        planCode: 'pro',
        interval: 'bogus' as unknown as 'monthly',
        now: NOW,
      }),
    ).toBe(`/plans?plan=pro&interval=monthly&checkout=1&intentAt=${NOW}`)
  })

  it('wraps the /plans intent path as an encoded ?next= on both auth pages', () => {
    const signIn = plansCheckoutAuthHref('/sign-in', {
      planCode: 'pro',
      interval: 'yearly',
      now: NOW,
    })
    expect(signIn).toBe(
      `/sign-in?next=${encodeURIComponent(`/plans?plan=pro&interval=yearly&checkout=1&intentAt=${NOW}`)}`,
    )
    const signUp = plansCheckoutAuthHref('/sign-up', {
      planCode: 'uncensored_pack',
      interval: 'monthly',
      now: NOW,
    })
    expect(signUp.startsWith('/sign-up?next=')).toBe(true)
    expect(decodeURIComponent(signUp.slice('/sign-up?next='.length))).toBe(
      plansCheckoutNextPath({ planCode: 'uncensored_pack', interval: 'monthly', now: NOW }),
    )
  })

  it('parses a fresh intent and rejects expired/malformed timestamps', () => {
    const fresh = plansCheckoutNextPath({ planCode: 'pro', interval: 'yearly', now: NOW })
    expect(parsePlansCheckoutIntent(fresh, { now: NOW + 60_000 })).toEqual({
      planCode: 'pro',
      interval: 'yearly',
      issuedAt: NOW,
    })
    expect(
      parsePlansCheckoutIntent(fresh, { now: NOW + PLAN_CHECKOUT_INTENT_TTL_MS + 1 }),
    ).toBeNull()
    expect(parsePlansCheckoutIntent('?plan=pro&intentAt=not-a-number', { now: NOW })).toBeNull()
    expect(
      parsePlansCheckoutIntent(`?plan=pro&intentAt=${NOW + 10 * 60 * 1000}`, { now: NOW }),
    ).toBeNull()
    expect(parsePlansCheckoutIntent('', { now: NOW })).toBeNull()
    expect(parsePlansCheckoutIntent('?plan=', { now: NOW })).toBeNull()
  })

  it('normalizes an invalid interval to monthly and allows short links without a timestamp', () => {
    expect(parsePlansCheckoutIntent('?plan=pro&interval=bogus')).toEqual({
      planCode: 'pro',
      interval: 'monthly',
      issuedAt: null,
    })
    expect(parsePlansCheckoutIntent(new URLSearchParams('?plan=pro'))).toEqual({
      planCode: 'pro',
      interval: 'monthly',
      issuedAt: null,
    })
  })

  it('detects intent params and strips only those, preserving promo, tab and hash', () => {
    expect(hasPlansCheckoutIntentParams('?plan=pro')).toBe(true)
    expect(hasPlansCheckoutIntentParams('?promo=save10&tab=addons')).toBe(false)
    expect(
      withoutPlansCheckoutIntent(
        '/plans?plan=pro&interval=yearly&checkout=1&intentAt=123&promo=save10&tab=addons#top',
      ),
    ).toBe('/plans?promo=save10&tab=addons#top')
    expect(withoutPlansCheckoutIntent('/plans?plan=pro&checkout=1')).toBe('/plans')
    expect(withoutPlansCheckoutIntent('/plans?promo=save10')).toBe('/plans?promo=save10')
    expect(withoutPlansCheckoutIntent('/plans')).toBe('/plans')
  })

  it('resumes only active self-serve paid personal plans (base or add-on)', () => {
    const intentFor = (planCode: string, interval: 'monthly' | 'yearly' = 'monthly') => ({
      planCode,
      interval,
      issuedAt: NOW,
    })
    expect(resolvePlansCheckoutIntent(intentFor('pro', 'yearly'), catalog)).toMatchObject({
      plan: { code: 'pro' },
      interval: 'yearly',
    })
    // An interval the plan does not offer falls back to its monthly option.
    expect(resolvePlansCheckoutIntent(intentFor('pro'), catalog)).toMatchObject({
      plan: { code: 'pro' },
      interval: 'monthly',
    })
    expect(resolvePlansCheckoutIntent(intentFor('uncensored_pack'), catalog)).toMatchObject({
      plan: { code: 'uncensored_pack' },
      interval: 'monthly',
    })
    // Free, team, coming-soon, contact-sales, unknown, and missing intents never open checkout.
    expect(resolvePlansCheckoutIntent(intentFor('free'), catalog)).toBeNull()
    expect(resolvePlansCheckoutIntent(intentFor('team'), catalog)).toBeNull()
    expect(resolvePlansCheckoutIntent(intentFor('soon'), catalog)).toBeNull()
    expect(resolvePlansCheckoutIntent(intentFor('enterprise'), catalog)).toBeNull()
    expect(resolvePlansCheckoutIntent(intentFor('nope'), catalog)).toBeNull()
    expect(resolvePlansCheckoutIntent(null, catalog)).toBeNull()
  })

  it('accepts only same-origin absolute paths as auth next targets', () => {
    expect(safeNextPath('/plans?plan=pro')).toBe('/plans?plan=pro')
    expect(safeNextPath('  /dashboard  ')).toBe('/dashboard')
    expect(safeNextPath('//evil.example/plans')).toBeNull()
    expect(safeNextPath('https://evil.example/plans')).toBeNull()
    expect(safeNextPath('javascript:alert(1)')).toBeNull()
    expect(safeNextPath('/plans\\evil')).toBeNull()
    expect(safeNextPath('/plans\n')).toBeNull()
    expect(safeNextPath('')).toBeNull()
    expect(safeNextPath(null)).toBeNull()
    expect(authPageHref('/sign-in', '//evil.example')).toBe('/sign-in')
    expect(authPageHref('/sign-up', '/plans?plan=pro')).toBe(
      '/sign-up?next=%2Fplans%3Fplan%3Dpro',
    )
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
  it('sends a signed-out visitor to sign-up with the team checkout as ?next=', () => {
    expect(teamPlanCtaHref('team', { signedIn: false })).toBe(
      '/sign-up?next=%2Fdashboard%2Fteam%2Fnew%3Fplan%3Dteam',
    )
    expect(teamPlanCtaHref('team', { signedIn: false, teamSlug: 'acme' })).toBe(
      '/sign-up?next=%2Fdashboard%2Fteam%2Fnew%3Fplan%3Dteam',
    )
  })

  it('carries a non-monthly interval through guest sign-up', () => {
    expect(
      teamPlanCtaHref('team_plus', { signedIn: false, interval: 'yearly' }),
    ).toBe('/sign-up?next=%2Fdashboard%2Fteam%2Fnew%3Fplan%3Dteam_plus%26interval%3Dyearly')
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

describe('dynamic plan metadata & multi-cycle billing helpers', () => {
  it('excludes contactSales plans from self-serve purchasable pickers', () => {
    const customEnterprise = plan({
      code: 'custom_ent',
      tier: 20,
      priceCents: 99_900,
      contactSales: true,
    })
    expect(isContactSalesPlan(customEnterprise)).toBe(true)
    expect(purchasablePlans([customEnterprise])).toEqual([])
  })

  it('respects inheritLowerTier=false and private visibility in previousTier', () => {
    const plans = [
      plan({ code: 'free', tier: 0, priceCents: 0 }),
      plan({ code: 'pro', tier: 2 }),
      plan({ code: 'ocr_only', tier: 3, inheritLowerTier: false }),
      plan({ code: 'agency_vip', tier: 4, visibility: 'private' }),
      plan({ code: 'max', tier: 5 }),
    ]
    expect(previousTier(plans[2], plans)).toBeNull()
    expect(previousTier(plans[3], plans)).toBeNull()
    // Max skips standalone/private plans and inherits from Pro.
    expect(previousTier(plans[4], plans)?.code).toBe('pro')
  })

  it('resolves enabled multi-month billing options and computes savings', () => {
    const pro = normalizePlan({
      code: 'pro',
      name: 'Pro',
      tier: 2,
      priceCents: 1000,
      availability: 'active',
      billingOptions: [
        { interval: 'monthly', intervalMonths: 1, priceCents: 1000, enabled: true },
        { interval: 'quarterly', intervalMonths: 3, priceCents: 2850, enabled: true },
        { interval: 'yearly', intervalMonths: 12, priceCents: 9600, enabled: true },
      ],
    })!
    expect(enabledIntervalsForPlans([pro])).toEqual(['monthly', 'quarterly', 'yearly'])
    const yr = resolvePlanBillingOption(pro, 'yearly')
    expect(yr.fallbackToMonthly).toBe(false)
    expect(yr.option.priceCents).toBe(9600)
    expect(monthlyEquivalentCents(yr.option)).toBe(800)
    expect(intervalSavingsPercent(pro, yr.option)).toBe(20)

    const semi = resolvePlanBillingOption(pro, 'semiannual')
    expect(semi.fallbackToMonthly).toBe(true)
    expect(semi.option.interval).toBe('monthly')
  })

  it('uses DB displayDiscountPercent on monthly and disables cosmetic promo on multi-month', () => {
    const discounted = plan({ code: 'pro', tier: 2, priceCents: 1000, displayDiscountPercent: 50 })
    expect(planPromo(discounted, 'monthly')?.percent).toBe(50)
    expect(planPromo(discounted, 'yearly')).toBeNull()

    const noDiscount = plan({ code: 'pro', tier: 2, priceCents: 1000, displayDiscountPercent: null })
    expect(planPromo(noDiscount, 'monthly')).toBeNull()
  })

  it('appends interval query param to teamPlanCtaHref only for non-monthly intervals', () => {
    expect(
      teamPlanCtaHref('team', { signedIn: true, teamSlug: 'acme', interval: 'monthly' }),
    ).toBe('/dashboard/team/acme?plan=team')
    expect(
      teamPlanCtaHref('team', { signedIn: true, teamSlug: 'acme', interval: 'yearly' }),
    ).toBe('/dashboard/team/acme?plan=team&interval=yearly')
  })

  it('sends guest free CTA through sign-up preserving the dashboard target', () => {
    expect(freePlanCtaHref({ signedIn: false })).toBe('/sign-up?next=%2Fdashboard')
    expect(freePlanCtaHref({ signedIn: true })).toBe('/dashboard')
  })

  it('previousTier never returns a team plan as the predecessor of a personal plan', () => {
    const plans = [
      plan({ code: 'free', tier: 0, priceCents: 0 }),
      plan({ code: 'max', tier: 4 }),
      plan({ code: 'team', tier: 5, isTeamPlan: true }),
      plan({ code: 'team_max', tier: 7, isTeamPlan: true }),
      // Even if an older DB ever had a personal plan above team_max, it must inherit from Max.
      plan({ code: 'ultra', tier: 8, isTeamPlan: false }),
    ]
    expect(previousTier(plans[4], plans)?.code).toBe('max')
    expect(previousTier(plans[2], plans)?.code).toBe('max')
  })

  it('fetchEligiblePlans parses GET /me/plans { plans, modelsByPlan } object and preserves assigned private plans', async () => {
    const originalFetch = global.fetch
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        plans: [
          { code: 'free', name: 'Free', tier: 0, isTeamPlan: false, priceCents: 0, availability: 'active', visibility: 'public' },
          { code: 'vip_personal', name: 'VIP Personal', tier: 50, isTeamPlan: false, priceCents: 4900, availability: 'active', visibility: 'private', isAssignedPrivate: true },
          { code: 'vip_team', name: 'VIP Team', tier: 70, isTeamPlan: true, priceCents: 19900, availability: 'active', visibility: 'private', isAssignedPrivate: true },
        ],
        modelsByPlan: {},
      }),
    })
    global.fetch = mockFetch as unknown as typeof fetch
    try {
      const plans = await fetchEligiblePlans('tok_123')
      expect(mockFetch).toHaveBeenCalledTimes(1)
      expect(mockFetch.mock.calls[0][0]).toContain('/me/plans')
      expect(plans.map((p) => p.code)).toEqual(['free', 'vip_personal', 'vip_team'])
      expect(plans[1].visibility).toBe('private')
      expect(plans[2].isTeamPlan).toBe(true)
    } finally {
      global.fetch = originalFetch
    }
  })

  it('supports yearly-only plans without fabricating a fake enabled monthly option', () => {
    const yearlyOnly = normalizePlan({
      code: 'annual_vip',
      name: 'Annual VIP',
      tier: 50,
      isTeamPlan: false,
      priceCents: 0,
      availability: 'active',
      visibility: 'private',
      billingOptions: [
        { interval: 'yearly', intervalMonths: 12, priceCents: 9600, enabled: true },
      ],
    })!

    expect(yearlyOnly.billingOptions).toHaveLength(1)
    expect(yearlyOnly.billingOptions?.[0].interval).toBe('yearly')
    expect(purchasablePlans([yearlyOnly]).map((p) => p.code)).toEqual(['annual_vip'])
    expect(enabledIntervalsForPlans([yearlyOnly])).toEqual(['yearly'])

    const resolved = resolvePlanBillingOption(yearlyOnly, 'monthly')
    expect(resolved.option.interval).toBe('yearly')
    expect(resolved.option.priceCents).toBe(9600)
    expect(resolved.fallbackToMonthly).toBe(false)
  })
})

describe('stackable add-on plans & slot helpers', () => {
  it('computes canonical slot keys matching backend plan-slot rules', () => {
    const pro = plan({ code: 'pro', tier: 2, planKind: 'base' })
    const max = plan({ code: 'max', tier: 4, planKind: 'base' })
    const uncensored = plan({ code: 'uncensored_pack', tier: 10, planKind: 'addon' })
    const uncensoredPro = plan({
      code: 'uncensored_pro',
      tier: 11,
      planKind: 'addon',
      stackGroup: 'uncensored',
    })
    const uncensoredLite = plan({
      code: 'uncensored_lite',
      tier: 10,
      planKind: 'addon',
      stackGroup: 'uncensored',
    })

    expect(isAddonPlan(pro)).toBe(false)
    expect(isAddonPlan(uncensored)).toBe(true)
    expect(planSlotKey(pro)).toBe(BASE_SLOT_KEY)
    expect(planSlotKey(uncensored)).toBe('addon:uncensored_pack')
    expect(planSlotKey(uncensoredPro)).toBe('addon_group:uncensored')
    expect(samePlanSlot(pro, max)).toBe(true)
    expect(samePlanSlot(pro, uncensored)).toBe(false)
    expect(samePlanSlot(uncensoredPro, uncensoredLite)).toBe(true)
    expect(samePlanSlot(uncensored, uncensoredPro)).toBe(false)
  })

  it('normalizes add-on fields, forces inheritLowerTier=false, and parses restrictedModels', () => {
    const addon = normalizePlan({
      code: 'uncensored_pack',
      name: 'Uncensored Pack',
      tier: 10,
      isTeamPlan: false,
      priceCents: 500,
      availability: 'active',
      planKind: 'addon',
      stackGroup: 'uncensored',
      strictModelSelection: true,
      bypassIdentityVerification: false,
      inheritLowerTier: true, // backend forbids this on add-ons; client normalizer must also enforce false
      restrictedModels: [
        { id: 'uncensored-70b', name: 'Uncensored 70B', riskLevel: 'uncensored', requiresPolicyAcceptance: true },
        { id: '', name: 'Malformed' },
      ],
    })!

    expect(addon.planKind).toBe('addon')
    expect(addon.stackGroup).toBe('uncensored')
    expect(addon.slotKey).toBe('addon_group:uncensored')
    expect(addon.strictModelSelection).toBe(true)
    expect(addon.bypassIdentityVerification).toBe(false)
    expect(addon.inheritLowerTier).toBe(false)
    expect(addon.restrictedModels).toEqual([
      { id: 'uncensored-70b', name: 'Uncensored 70B', riskLevel: 'uncensored', requiresPolicyAcceptance: true },
    ])
  })

  it('excludes add-ons from previousTier both as target and as predecessor', () => {
    const plans = [
      plan({ code: 'free', tier: 0, priceCents: 0 }),
      plan({ code: 'pro', tier: 2 }),
      plan({ code: 'uncensored_pack', tier: 3, planKind: 'addon' }),
      plan({ code: 'max', tier: 4 }),
    ]
    expect(previousTier(plans[2], plans)).toBeNull()
    expect(previousTier(plans[3], plans)?.code).toBe('pro')
  })

  it('synthesizes standalone/stackable fallback bullets for add-on plans without custom benefits', () => {
    const uncensored = plan({
      code: 'uncensored_pack',
      name: 'Uncensored Pack',
      tier: 10,
      planKind: 'addon',
      priceCents: 500,
      limits: {
        creditsPerPeriod: 20_000,
        features: { api_access: { enabled: true } },
      },
      restrictedModels: [
        { id: 'uncensored-70b', name: 'Uncensored 70B', riskLevel: 'uncensored', requiresPolicyAcceptance: false },
        { id: 'uncensored-8b', name: 'Uncensored 8B', riskLevel: 'uncensored', requiresPolicyAcceptance: false },
      ],
    })

    const bullets = defaultAddonFeatures(uncensored)
    expect(bullets.map((b) => b.text)).toEqual([
      '20,000 dedicated credits / 30 days',
      'Buy standalone (no paid base plan required) or stack with any base plan',
      'Includes Uncensored 70B, Uncensored 8B — no manual approval request needed',
      'API access included',
    ])
    expect(bullets.every((b) => b.included)).toBe(true)

    // When a restricted model requires policy acceptance, mention it accurately.
    const policyGatedAddon = plan({
      code: 'uncensored_policy',
      name: 'Uncensored Policy Pack',
      tier: 10,
      planKind: 'addon',
      priceCents: 500,
      restrictedModels: [
        { id: 'uncensored-70b', name: 'Uncensored 70B', requiresPolicyAcceptance: true },
      ],
    })
    expect(defaultAddonFeatures(policyGatedAddon).map((b) => b.text)).toContain(
      'Includes Uncensored 70B — no manual approval (one-time policy acceptance applies)',
    )

    // Non-addon plans return empty so base fallbacks remain untouched.
    expect(defaultAddonFeatures(plan({ code: 'pro', tier: 2, planKind: 'base' }))).toEqual([])
  })

  it('allows displayDiscountPercent promo on tier-0 Add-on plans while keeping Free base unpromoed', () => {
    const tierZeroAddon = plan({
      code: 'uncensored_pack',
      tier: 0,
      planKind: 'addon',
      priceCents: 500,
      displayDiscountPercent: 50,
    })
    const freeBase = plan({
      code: 'free',
      tier: 0,
      planKind: 'base',
      priceCents: 0,
      displayDiscountPercent: 50,
    })
    expect(planPromo(tierZeroAddon, 'monthly')?.percent).toBe(50)
    expect(planPromo(freeBase, 'monthly')).toBeNull()
  })

  it('replaces only same-slot codes in applyActivatedPlanCode while keeping other slots intact', () => {
    const catalog = [
      plan({ code: 'free', tier: 0, planKind: 'base', priceCents: 0 }),
      plan({ code: 'pro', tier: 2, planKind: 'base' }),
      plan({ code: 'max', tier: 4, planKind: 'base' }),
      plan({ code: 'uncensored_lite', tier: 10, planKind: 'addon', stackGroup: 'uncensored' }),
      plan({ code: 'uncensored_pro', tier: 11, planKind: 'addon', stackGroup: 'uncensored' }),
      plan({ code: 'vision_pack', tier: 12, planKind: 'addon', stackGroup: null }),
    ]

    // Upgrading Base (pro -> max) evicts pro but keeps active add-ons untouched.
    const afterBaseUpgrade = applyActivatedPlanCode(
      new Set(['pro', 'uncensored_lite', 'vision_pack']),
      'max',
      catalog,
    )
    expect([...afterBaseUpgrade].sort()).toEqual(['max', 'uncensored_lite', 'vision_pack'])

    // Buying a standalone Add-on while on Free preserves both without replacing Free.
    const afterStandaloneAddon = applyActivatedPlanCode(
      new Set(['free']),
      'vision_pack',
      catalog,
    )
    expect([...afterStandaloneAddon].sort()).toEqual(['free', 'vision_pack'])

    // Upgrading an Add-on within the same stackGroup replaces only its group peer.
    const afterGroupSwap = applyActivatedPlanCode(
      new Set(['pro', 'uncensored_lite', 'vision_pack']),
      'uncensored_pro',
      catalog,
    )
    expect([...afterGroupSwap].sort()).toEqual(['pro', 'uncensored_pro', 'vision_pack'])
  })

  it('unions normal hosted models and public restricted models per plan without duplicates', () => {
    const uncensored = plan({
      code: 'uncensored_pack',
      planKind: 'addon',
      restrictedModels: [
        { id: 'uncensored-70b', name: 'Uncensored 70B' },
        { id: 'shared-model', name: 'Shared Model' },
      ],
    })
    const combined = planVisibleHostedModels(uncensored, {
      uncensored_pack: [{ id: 'shared-model', name: 'Shared Model' }],
    })
    expect(combined).toEqual([
      { id: 'shared-model', name: 'Shared Model', restricted: false },
      { id: 'uncensored-70b', name: 'Uncensored 70B', restricted: true },
    ])

    // Works even when GET /plans/models has not loaded yet (restrictedModels still surface).
    const onlyRestricted = planVisibleHostedModels(uncensored, null)
    expect(onlyRestricted).toEqual([
      { id: 'uncensored-70b', name: 'Uncensored 70B', restricted: true },
      { id: 'shared-model', name: 'Shared Model', restricted: true },
    ])
  })

  it('never misclassifies tier-200+ Add-on plans as contact-sales Enterprise plans', () => {
    const normalized = normalizePlan({
      code: 'uncensored_pack',
      name: 'Uncensored Pack',
      tier: 200,
      isTeamPlan: false,
      visibility: 'public',
      planKind: 'addon',
      priceCents: 500,
      availability: 'active',
      // Omit `contactSales` to exercise the fallback guard.
    })
    expect(normalized).not.toBeNull()
    expect(normalized!.contactSales).toBe(false)
    expect(isContactSalesPlan(normalized)).toBe(false)
    expect(isContactSalesPlan({ code: 'uncensored_pack', tier: 201, planKind: 'addon' })).toBe(false)
    expect(purchasablePlans([normalized!]).map((p) => p.code)).toEqual(['uncensored_pack'])
    expect(toPlanView(normalized!).priceLabel).toBe('$5/mo')
  })

  it('fetchPublicPlanSettings returns addonDescription even when PAYG is disabled and fails closed on errors', async () => {
    const origFetch = global.fetch
    try {
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          enabled: false,
          creditsPerDollar: 0,
          minTopupCents: 100,
          description: null,
          addonDescription: '  Custom Add-on section copy  ',
        }),
      }) as unknown as typeof fetch

      const res = await fetchPublicPlanSettings()
      expect(res).toEqual({
        payg: null,
        addonDescription: 'Custom Add-on section copy',
      })

      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          enabled: true,
          creditsPerDollar: 5000,
          minTopupCents: 200,
          description: 'Custom PAYG copy',
          addonDescription: '   ',
        }),
      }) as unknown as typeof fetch

      const res2 = await fetchPublicPlanSettings()
      expect(res2).toEqual({
        payg: {
          enabled: true,
          creditsPerDollar: 5000,
          minTopupCents: 200,
          description: 'Custom PAYG copy',
        },
        addonDescription: null,
      })

      global.fetch = jest.fn().mockRejectedValueOnce(new Error('offline')) as unknown as typeof fetch
      expect(await fetchPublicPlanSettings()).toEqual({ payg: null, addonDescription: null })
    } finally {
      global.fetch = origFetch
    }
  })
})
