import { NextResponse, type NextRequest } from 'next/server'
import {
  DEV_MOCK_CREDIT_HISTORY,
  DEV_MOCK_MODELS,
  DEV_MOCK_PAYG,
  DEV_MOCK_PLAN,
  DEV_MOCK_PLAN_MODELS,
  DEV_MOCK_PLANS,
  devMockModelCredits,
} from '@/lib/devMockFixtures'
import { DEV_MOCK_SESSION, isDevMockSessionEnabled } from '@/lib/devMockSession'

/**
 * Development-only mock of the backend + gateway read endpoints that feed the
 * console overview. Gated by the shared dev-mock guard (`npm run dev:mock`);
 * answers 404 otherwise. Fixed synthetic fixtures for the mock customer, no
 * proxying, no real data, no writes.
 */

export const dynamic = 'force-dynamic'

const DAY_MS = 86_400_000
const WEEK_MS = 7 * DAY_MS

const PROFILE = { ...DEV_MOCK_SESSION.user, id: 10_001 }
const PLAN = {
  code: DEV_MOCK_PLAN.code,
  name: DEV_MOCK_PLAN.name,
  priceCents: DEV_MOCK_PLAN.priceCents,
  tier: DEV_MOCK_PLAN.tier,
} as const

const TOKENS_PER_CREDIT = DEV_MOCK_PLAN.tokensPerCredit
const PRO_ALLOWANCE = DEV_MOCK_PLAN.creditsPerPeriod
const PRO_USED = 16_700
const PRO_REMAINING = PRO_ALLOWANCE - PRO_USED
const PRO_WEEKLY_CAP = DEV_MOCK_PLAN.creditsPerWeek
const PRO_WEEK_USED = 4_200
const PRO_SESSION_CAP = DEV_MOCK_PLAN.creditsPer5h
const PRO_WINDOW_USED = 180
const PAYG_BALANCE = 8_500
const PAYG_LIFETIME_PURCHASED = 15_000
const PAYG_LIFETIME_CONSUMED = 6_500
const SUBSCRIPTION_ID = 1_001

const iso = (ms: number) => new Date(ms).toISOString()
const secondsUntil = (targetMs: number, now: number) =>
  Math.max(0, Math.floor((targetMs - now) / 1000))

interface Clock {
  now: number
  /** 12 days into a 30-day Pro period (18 days left). */
  periodStartMs: number
  periodEndMs: number
}

function currentClock(): Clock {
  const now = Date.now()
  return { now, periodStartMs: now - 12 * DAY_MS, periodEndMs: now + 18 * DAY_MS }
}

/** 7-day pacing week anchored to the billing period, as the backend chunks it. */
function weekState(clock: Clock) {
  const elapsed = clock.now - clock.periodStartMs
  const weekIndex = Math.min(3, Math.max(0, Math.floor(elapsed / WEEK_MS)))
  const chunkEnd = clock.periodStartMs + (weekIndex + 1) * WEEK_MS
  const weekEndMs = weekIndex >= 3 ? clock.periodEndMs : Math.min(clock.periodEndMs, chunkEnd)
  return {
    weekNumber: weekIndex + 1,
    pastWeeks: weekIndex,
    weekEndMs,
    weekResetSeconds: secondsUntil(weekEndMs, clock.now),
  }
}

function fullCreditsPreview(clock: Clock) {
  const week = weekState(clock)
  return {
    weekNumber: week.weekNumber,
    pastWeeks: week.pastWeeks,
    totalMonthly: PRO_ALLOWANCE,
    weeklyCap: PRO_WEEKLY_CAP,
    currentWeekUsed: PRO_WEEK_USED,
    currentWeekRemaining: Math.max(0, PRO_WEEKLY_CAP - PRO_WEEK_USED),
    remainingMonthlyIfSwitched: Math.max(
      0,
      PRO_ALLOWANCE - week.pastWeeks * PRO_WEEKLY_CAP - PRO_WEEK_USED,
    ),
    lockedUntil: iso(clock.periodEndMs),
  }
}

function pacing(clock: Clock) {
  const week = weekState(clock)
  return {
    creditsPerWeek: PRO_WEEKLY_CAP,
    creditsPer5hPercent: DEV_MOCK_PLAN.creditsPer5hPercent,
    creditsPer5h: PRO_SESSION_CAP,
    sessionWindowMinutes: 300,
    weekNumber: week.weekNumber,
    weekResetAt: iso(week.weekEndMs),
    fullCreditsPreview: fullCreditsPreview(clock),
  }
}

function entitlementsResponse(clock: Clock) {
  return {
    plan: {
      code: PLAN.code,
      name: PLAN.name,
      priceCents: PLAN.priceCents,
      availability: 'active',
      currentPeriodEnd: iso(clock.periodEndMs),
    },
    maxDailyTurns: null,
    teamPlanCode: null,
    effectivePlan: {
      code: PLAN.code,
      name: PLAN.name,
      priceCents: PLAN.priceCents,
      tier: PLAN.tier,
      viaTeam: false,
      currentPeriodEnd: iso(clock.periodEndMs),
    },
    creditAllowance: { creditsPerPeriod: PRO_ALLOWANCE, topUpEnabled: true },
    creditConfig: { baselineCreditsPer1M: 1_000, tokensPerCredit: TOKENS_PER_CREDIT },
    topupBalance: PAYG_BALANCE,
    pacing: { limitMode: 'gated', limitModeLockedUntil: null, canDisable: true },
  }
}

function subscriptionItem(clock: Clock) {
  return {
    id: SUBSCRIPTION_ID,
    slotKey: 'base',
    planKind: 'base',
    planCode: PLAN.code,
    planName: PLAN.name,
    status: 'active',
    tier: PLAN.tier,
    priceCents: PLAN.priceCents,
    cancelAtPeriodEnd: false,
    autoRenew: true,
    billingRail: 'stripe',
    billingInterval: 'monthly',
    billingMonths: 1,
    periodStart: iso(clock.periodStartMs),
    periodEnd: iso(clock.periodEndMs),
    creditCycleEnd: iso(clock.periodEndMs),
    termEnd: iso(clock.periodEndMs),
    graceUntil: null,
    pendingPlanCode: null,
    entitled: true,
    credits: { allocated: PRO_ALLOWANCE, used: PRO_USED, remaining: PRO_REMAINING },
    limitMode: 'gated',
    limitModeLockedUntil: null,
    pacing: pacing(clock),
  }
}

function billingOverviewResponse(clock: Clock) {
  return {
    subscription: {
      id: SUBSCRIPTION_ID,
      slotKey: 'base',
      planKind: 'base',
      planCode: PLAN.code,
      planName: PLAN.name,
      status: 'active',
      tier: PLAN.tier,
      priceCents: PLAN.priceCents,
      cancelAtPeriodEnd: false,
      autoRenew: true,
      billingRail: 'stripe',
      billingInterval: 'monthly',
      billingMonths: 1,
      periodStart: iso(clock.periodStartMs),
      periodEnd: iso(clock.periodEndMs),
      creditCycleEnd: iso(clock.periodEndMs),
      termEnd: iso(clock.periodEndMs),
      graceUntil: null,
      pendingPlanCode: null,
      entitled: true,
    },
    subscriptions: [subscriptionItem(clock)],
    credits: {
      subscriptionAllocated: PRO_ALLOWANCE,
      subscriptionUsed: PRO_USED,
      subscriptionRemaining: PRO_REMAINING,
      paygBalance: PAYG_BALANCE,
      totalAvailable: PRO_REMAINING + PAYG_BALANCE,
      lifetimePaygPurchased: PAYG_LIFETIME_PURCHASED,
      lifetimePaygConsumed: PAYG_LIFETIME_CONSUMED,
      paygEnabled: true,
    },
    authority: 'v2',
    team: null,
    limitMode: 'gated',
    limitModeLockedUntil: null,
    pacing: pacing(clock),
  }
}

/** Gateway GET /v1/credits: counters, pacing windows, top-up pricing. */
function gatewayCreditsResponse(clock: Clock) {
  const week = weekState(clock)
  const usedTokens = PRO_USED * TOKENS_PER_CREDIT
  const allowanceTokens = PRO_ALLOWANCE * TOKENS_PER_CREDIT
  const nextUtcMidnight = Math.floor(clock.now / DAY_MS) * DAY_MS + DAY_MS
  return {
    plan: PLAN.code,
    planName: PLAN.name,
    priceCents: PLAN.priceCents,
    creditsPerPeriod: PRO_ALLOWANCE,
    usedCredits: PRO_USED,
    remainingCredits: PRO_REMAINING,
    tokensPerCredit: TOKENS_PER_CREDIT,
    allowanceTokens,
    usedTokens,
    remainingTokens: allowanceTokens - usedTokens,
    resetSeconds: secondsUntil(clock.periodEndMs, clock.now),
    periodStart: iso(clock.periodStartMs),
    periodEnd: iso(clock.periodEndMs),
    weekNumber: week.weekNumber,
    topupBalance: PAYG_BALANCE,
    topUpEnabled: true,
    creditsPerDollar: DEV_MOCK_PAYG.creditsPerDollar,
    minTopupCents: DEV_MOCK_PAYG.minTopupCents,
    maxDailyTurns: null,
    turnsUsedToday: 0,
    turnsRemaining: null,
    turnsResetSeconds: secondsUntil(nextUtcMidnight, clock.now),
    creditsPerWeek: PRO_WEEKLY_CAP,
    weekUsedCredits: PRO_WEEK_USED,
    weekRemainingCredits: Math.max(0, PRO_WEEKLY_CAP - PRO_WEEK_USED),
    weekResetSeconds: week.weekResetSeconds,
    creditsPer5h: PRO_SESSION_CAP,
    windowUsedCredits: PRO_WINDOW_USED,
    windowRemainingCredits: Math.max(0, PRO_SESSION_CAP - PRO_WINDOW_USED),
    windowResetSeconds: 9_600,
    sessionWindowMinutes: 300,
    limitMode: 'gated',
    addonPools: [],
    apiKey: null,
  }
}

function usageSummaryResponse(from: string | null, to: string | null, now: number) {
  const toIso = to ?? iso(now)
  const toMs = Date.parse(toIso)
  const fromIso = from ?? iso((Number.isNaN(toMs) ? now : toMs) - 30 * DAY_MS)
  return {
    from: fromIso,
    to: toIso,
    requests: 1_284,
    failures: 17,
    inputTokens: 14_860_000,
    outputTokens: 3_920_000,
    cachedReadTokens: 5_240_000,
    cacheWriteTokens: 640_000,
    credits: PRO_USED + PAYG_LIFETIME_CONSUMED,
    subscriptionCredits: PRO_USED,
    paygCredits: PAYG_LIFETIME_CONSUMED,
    teamPoolCredits: 0,
    avgLatencyMs: 1_180,
  }
}

function creditHistoryResponse(clock: Clock, limit: number) {
  return DEV_MOCK_CREDIT_HISTORY.slice(0, limit).map((row, index) => {
    const credits = devMockModelCredits(row.modelCode, row.inTokens, row.outTokens)
    return {
      id: 9_010 - index,
      modelCode: row.modelCode,
      inTokens: row.inTokens,
      outTokens: row.outTokens,
      billableTokens: Math.round(credits * TOKENS_PER_CREDIT),
      credits,
      realCostCents: row.realCostCents,
      source: row.source,
      createdAt: iso(clock.now - row.minutesAgo * 60_000),
    }
  })
}

/** `isNewCode: false` keeps the first-run invite modal closed. */
function referralsResponse(origin: string) {
  const code = 'ALEX7K2M'
  return {
    referralCode: code,
    referralLink: `${origin}/sign-up?ref=${code}`,
    isNewCode: false,
    enabled: true,
    refereeSignupCredits: 500,
    defaultReferrerRewardCredits: 1_000,
    stats: { invitedCount: 0, rewardedCount: 0, creditsEarned: 0 },
    referrals: [],
    promoCodes: [],
  }
}

function resolveMock(route: string, request: NextRequest, clock: Clock): unknown | null {
  const params = request.nextUrl.searchParams
  switch (route) {
    case '/models':
      return { models: DEV_MOCK_MODELS }
    case '/plans':
    case '/me/plans':
      return DEV_MOCK_PLANS
    case '/plans/team':
      return DEV_MOCK_PLANS.filter((plan) => plan.isTeamPlan && !plan.contactSales)
    case '/plans/payg':
      return DEV_MOCK_PAYG
    case '/plans/models':
      return DEV_MOCK_PLAN_MODELS
    case '/testimonials':
      return []
    case '/me':
      return { user: PROFILE, status: 'active' }
    case '/me/entitlements':
      return entitlementsResponse(clock)
    case '/me/referrals':
      return referralsResponse(request.nextUrl.origin)
    case '/me/credit-history': {
      const parsed = Number.parseInt(params.get('limit') ?? '', 10)
      const limit = Number.isFinite(parsed) ? Math.min(Math.max(parsed, 1), 200) : 50
      return creditHistoryResponse(clock, limit)
    }
    case '/billing/overview':
      return billingOverviewResponse(clock)
    case '/v1/credits':
      return gatewayCreditsResponse(clock)
    case '/usage/v2/summary':
      return usageSummaryResponse(params.get('from'), params.get('to'), clock.now)
    case '/organizations/mine':
    case '/pop-messages/active':
      return []
    default:
      return null
  }
}

function notFound(): NextResponse {
  return NextResponse.json({ message: 'Not found' }, { status: 404 })
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<Response> {
  if (!isDevMockSessionEnabled()) return notFound()

  const { path } = await context.params
  const payload = resolveMock(`/${(path ?? []).join('/')}`, request, currentClock())
  if (payload === null) return notFound()

  return NextResponse.json(payload, {
    headers: { 'cache-control': 'no-store', 'x-rayu-mock': 'synthetic' },
  })
}
