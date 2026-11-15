/**
 * The public plan catalog — ONE type for every audience.
 *
 * Personal and team tiers live in the same `plans` table and are ordered by one
 * global `tier` ladder:
 *
 *   free 0 → basic 1 → pro 2 → pro_plus 3 → max 4 →
 *   team 5 → team_plus 6 → team_max 7 → enterprise 100 (outside the ladder)
 *
 * Each tier inherits the features and model access of the tier below it, which
 * is why the pricing cards can say "Everything in <previous tier>, plus…".
 * Nothing here hard-codes an ORDER: `sortLadder` and `previousTier` read `tier`.
 *
 * `PLAN_TIERS` is only a compatibility map for an older backend that does not
 * send `tier` yet; a plan's own `tier` always wins.
 */

export type PlanAvailability = 'active' | 'coming_soon'

/** A single marketing bullet on the public pricing page. */
export interface PlanBenefit {
  text: string
  included: boolean
}

/** One row of `GET /plans` (shared public contract). */
export interface Plan {
  code: string
  name: string
  tier: number
  isTeamPlan: boolean
  priceCents: number
  /**
   * Admin-set card tax (Dodo/Visa only) in basis points; 1000 = 10%. Optional so
   * catalogs that predate the field still typecheck — `normalizePlan` always
   * fills it (0 when absent), and display code reads it with `?? 0`.
   */
  cardTaxBps?: number
  availability: string
  seatCredits?: number | null
  description?: string | null
  benefits?: unknown
  limits?: Record<string, unknown> | null
}

export interface PlanView {
  code: string
  name: string
  priceLabel: string
  ctaLabel: string
  available: boolean
  highlight: boolean
}

/**
 * The ladder, mirrored client-side so a catalog that predates the `tier` column
 * still orders correctly. Ordering is the ONLY thing this is used for — prices,
 * names and features always come from the API.
 */
export const PLAN_TIERS: Readonly<Record<string, number>> = {
  free: 0,
  basic: 1,
  pro: 2,
  pro_plus: 3,
  max: 4,
  team: 5,
  team_plus: 6,
  team_max: 7,
  enterprise: 100,
}

/** First team tier; every tier >= this (and < ENTERPRISE) is a team plan. */
export const TEAM_TIER_MIN = 5
/** Enterprise sits outside the ladder. */
export const ENTERPRISE_TIER = 100

/** The tier of a known plan code, or null for a code this build does not know. */
export function tierOfCode(code: string | null | undefined): number | null {
  if (!code) return null
  const t = PLAN_TIERS[code]
  return typeof t === 'number' ? t : null
}

/** True for a hosted (paid) tier inside the ladder; team tiers included. */
export function isHostedTierCode(code: string | null | undefined): boolean {
  const t = tierOfCode(code)
  return t != null && t > 0 && t < ENTERPRISE_TIER
}

/** A plan's ladder position; unknown codes sort last. */
export function planTier(plan: Pick<Plan, 'code' | 'tier'> | null | undefined): number {
  if (!plan) return Number.MAX_SAFE_INTEGER
  if (typeof plan.tier === 'number' && Number.isFinite(plan.tier)) return plan.tier
  return tierOfCode(plan.code) ?? Number.MAX_SAFE_INTEGER
}

/** Canonical ladder order: ascending tier, code as a stable tiebreak. */
export function sortLadder(plans: Plan[]): Plan[] {
  return [...plans].sort(
    (a, b) => planTier(a) - planTier(b) || a.code.localeCompare(b.code),
  )
}

/**
 * The tier immediately below `plan` in the full catalog (personal AND team), or
 * null for the bottom tier. This is what "Everything in <previous tier>, plus…"
 * names — a Team plan's predecessor is Max, not Team.
 */
export function previousTier(plan: Plan, plans: Plan[]): Plan | null {
  const tier = planTier(plan)
  let best: Plan | null = null
  let bestTier = -Infinity
  for (const candidate of plans) {
    if (candidate.code === plan.code) continue
    const t = planTier(candidate)
    if (t < tier && t > bestTier) {
      best = candidate
      bestTier = t
    }
  }
  return best
}

/**
 * @deprecated Use `sortLadder`. Kept so older call sites keep the same order
 * while the catalog migrates to the unified ladder.
 */
export function sortPlans(plans: Plan[]): Plan[] {
  return sortLadder(plans)
}

/**
 * Plans a signed-in USER can buy personally: active, priced, and NOT a team
 * plan. Team plans fund an organization's shared pool, so offering one in the
 * personal upgrade picker would sell a pool to one person and grant nothing.
 */
export function purchasablePlans(plans: Plan[]): Plan[] {
  return sortLadder(plans).filter(
    (p) => p.availability === 'active' && p.priceCents > 0 && !p.isTeamPlan,
  )
}

/** Active, priced team tiers in ladder order. */
export function purchasableTeamTiers(plans: Plan[]): Plan[] {
  return sortLadder(plans).filter(
    (p) => p.availability === 'active' && p.priceCents > 0 && p.isTeamPlan,
  )
}

/**
 * Where a team-tier CTA sends the visitor.
 *
 * A team plan is always paid FROM a team, so the answer depends on whether the
 * buyer already has one (one team per account in this version):
 *
 *  - no team yet  → the create form, which charges first and creates the team
 *    once the money lands;
 *  - a team exists → that team's page, whose checkout rail is the only place a
 *    team can buy or change its plan. Sending them to "create a team" instead
 *    would have them pay for a team they are not allowed to make.
 */
export function teamPlanCtaHref(
  planCode: string,
  opts: { signedIn: boolean; teamSlug?: string | null },
): string {
  if (!opts.signedIn) return '/sign-up'
  const plan = encodeURIComponent(planCode)
  return opts.teamSlug
    ? `/dashboard/team/${encodeURIComponent(opts.teamSlug)}?plan=${plan}`
    : `/dashboard/team/new?plan=${plan}`
}

/**
 * The plan's marketing bullets, narrowed from the opaque `benefits` payload.
 * Malformed entries are dropped so they cannot render a stray checkmark.
 */
export function planBenefits(plan: Pick<Plan, 'benefits'>): PlanBenefit[] {
  const raw = plan.benefits
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is PlanBenefit => {
      if (!item || typeof item !== 'object') return false
      const r = item as Record<string, unknown>
      return typeof r.text === 'string' && r.text.trim().length > 0
        && typeof r.included === 'boolean'
    })
    .map((b) => ({ text: b.text, included: b.included }))
}

function numberOrNull(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

/**
 * Normalize one catalog row from the API into `Plan`.
 *
 * Two callers need this:
 *  - `GET /plans` on a backend that predates `tier`/`isTeamPlan`;
 *  - `GET /plans/team`, whose legacy rows carry credits as top-level columns
 *    and an integer `sortOrder` instead of a `limits` blob.
 *
 * `teamFallback` marks a row that came from the team-only endpoint, so it stays
 * a team plan even if the old payload omits `isTeamPlan`.
 */
export function normalizePlan(raw: unknown, teamFallback = false): Plan | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const code = typeof r.code === 'string' ? r.code : ''
  const name = typeof r.name === 'string' ? r.name : ''
  if (!code || !name) return null

  const team = typeof r.isTeamPlan === 'boolean' ? r.isTeamPlan : teamFallback
  const tier =
    typeof r.tier === 'number' && Number.isFinite(r.tier)
      ? r.tier
      : tierOfCode(code) ?? (team ? TEAM_TIER_MIN : Number.MAX_SAFE_INTEGER)

  let limits: Record<string, unknown> | null = null
  const rawLimits = r.limits
  if (rawLimits && typeof rawLimits === 'object' && !Array.isArray(rawLimits)) {
    limits = rawLimits as Record<string, unknown>
  } else if (teamFallback) {
    // Legacy `GET /plans/team` shape: scalar credit columns, no limits blob.
    limits = {
      creditsPerPeriod: numberOrNull(r.creditsPerPeriod),
      creditsPerWeek: numberOrNull(r.creditsPerWeek),
      creditsPer5hPercent: numberOrNull(r.creditsPer5hPercent),
      topUpEnabled: typeof r.topUpEnabled === 'boolean' ? r.topUpEnabled : undefined,
    }
  }

  return {
    code,
    name,
    tier,
    isTeamPlan: team,
    priceCents: numberOrNull(r.priceCents) ?? 0,
    cardTaxBps: numberOrNull(r.cardTaxBps) ?? 0,
    availability: typeof r.availability === 'string' ? r.availability : 'coming_soon',
    seatCredits: numberOrNull(r.seatCredits),
    description: typeof r.description === 'string' ? r.description : null,
    benefits: r.benefits,
    limits,
  }
}

// Pure mapping from a backend Plan to the props the Plans page renders.
// Prices come from the backend (priceCents) — never hardcoded here.
export function toPlanView(plan: Plan): PlanView {
  const tier = planTier(plan)
  const isFree = tier === 0
  const isEnterprise = tier >= ENTERPRISE_TIER
  const available = plan.availability === 'active'

  let priceLabel: string
  if (isEnterprise) priceLabel = 'Contact us'
  else if (plan.priceCents === 0) priceLabel = 'Free'
  else priceLabel = `$${(plan.priceCents / 100).toFixed(0)}/mo`

  let ctaLabel: string
  if (available && isFree) ctaLabel = 'Get started'
  else if (available && tier === 1) ctaLabel = 'Subscribe'
  else if (available && !isEnterprise) ctaLabel = 'Upgrade'
  else if (isEnterprise) ctaLabel = 'Contact sales'
  else ctaLabel = 'Coming soon'

  return {
    code: plan.code,
    name: plan.name,
    priceLabel,
    ctaLabel,
    available,
    // Highlight the entry paid tier (Basic) as the recommended plan.
    highlight: tier === 1,
  }
}

/**
 * Static promotional discount for the pricing UI — DISPLAY ONLY.
 *
 * The plan price in the DB is the price the customer actually pays (and what
 * checkout charges). This promo never changes that: it renders a higher,
 * fabricated "original" anchor price beside it so a card reads as a
 * limited-time discount. No DB, backend, or checkout involvement — purely
 * cosmetic marketing copy. Set to 0 to disable the whole treatment.
 */
export const PROMO_DISCOUNT_PERCENT = 70

export interface PlanPromo {
  /** Headline percentage shown on the badge. */
  percent: number
  /** Price the customer pays — the DB plan price, unchanged. */
  priceCents: number
  /** Fabricated higher anchor shown struck-through, for the discount look. */
  anchorCents: number
}

/** Format cents as a price label (`$0.90`, `$3`, `Free`). */
export function formatPrice(priceCents: number): string {
  if (priceCents === 0) return 'Free'
  const d = priceCents / 100
  return d % 1 === 0 ? `$${d}` : `$${d.toFixed(2)}`
}

/**
 * Promo display data for a plan, or null when the promo does not apply (free,
 * custom-priced, or a non-positive price). The anchor is derived so the shown
 * percentage is accurate to ~1%, rounded to a whole dollar for a clean label.
 */
export function planPromo(plan: Plan): PlanPromo | null {
  if (PROMO_DISCOUNT_PERCENT <= 0) return null
  const tier = planTier(plan)
  if (tier === 0 || tier >= ENTERPRISE_TIER) return null
  if (!(plan.priceCents > 0)) return null
  const keep = (100 - PROMO_DISCOUNT_PERCENT) / 100
  const anchorCents = Math.round(plan.priceCents / keep / 100) * 100
  if (anchorCents <= plan.priceCents) return null
  return { percent: PROMO_DISCOUNT_PERCENT, priceCents: plan.priceCents, anchorCents }
}
