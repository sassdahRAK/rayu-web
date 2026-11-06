export type PlanAvailability = 'active' | 'coming_soon'

/** A single marketing bullet on the public pricing page. */
export interface PlanBenefit {
  text: string
  included: boolean
}

export interface Plan {
  id: number
  code: string
  name: string
  priceCents: number
  availability: PlanAvailability
  limits: Record<string, unknown> | null
  /**
   * Public pricing-page marketing copy, editable in the admin dashboard.
   * `null`/empty → the page falls back to its hardcoded default.
   */
  description?: string | null
  benefits?: PlanBenefit[] | null
  /**
   * TEAM plan: bought by an organization for its shared credit pool, not by a
   * person. Optional because an older backend may not send it; missing means
   * individual, which is the only behaviour those servers had.
   */
  isTeamPlan?: boolean
  /** Default per-member quota for a team plan. 0 = split the pool evenly. */
  seatCredits?: number
}

export interface PlanView {
  code: string
  name: string
  priceLabel: string
  ctaLabel: string
  available: boolean
  highlight: boolean
}

// Pure mapping from a backend Plan to the props the Plans page renders.
// Prices come from the backend (priceCents) — never hardcoded here.
export function toPlanView(plan: Plan): PlanView {
  const isFree = plan.code === 'free'
  const isBasic = plan.code === 'basic'
  const isEnterprise = plan.code === 'enterprise'
  const available = plan.availability === 'active'

  let priceLabel: string
  if (isEnterprise) priceLabel = 'Contact us'
  else if (plan.priceCents === 0) priceLabel = 'Free'
  else priceLabel = `$${(plan.priceCents / 100).toFixed(0)}/mo`

  let ctaLabel: string
  if (available && isFree) ctaLabel = 'Get started'
  else if (available && isBasic) ctaLabel = 'Subscribe'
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
    highlight: isBasic,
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
  if (plan.code === 'free' || plan.code === 'enterprise') return null
  if (!(plan.priceCents > 0)) return null
  const keep = (100 - PROMO_DISCOUNT_PERCENT) / 100
  const anchorCents = Math.round(plan.priceCents / keep / 100) * 100
  if (anchorCents <= plan.priceCents) return null
  return { percent: PROMO_DISCOUNT_PERCENT, priceCents: plan.priceCents, anchorCents }
}

/** Canonical display order for the INDIVIDUAL plans, then the TEAM tiers. */
const PLAN_ORDER = [
  'free',
  'basic',
  'pro',
  'pro_plus',
  'max',
  'team',
  'team_plus',
  'team_max',
  'enterprise',
] as const

/**
 * Rank for display. An unknown code ranks LAST rather than first: `indexOf`
 * returns -1, and sorting on a raw -1 put any newly-added plan at the top of
 * every list.
 */
function planRank(code: string): number {
  const i = PLAN_ORDER.indexOf(code as (typeof PLAN_ORDER)[number])
  return i === -1 ? PLAN_ORDER.length : i
}

export function sortPlans(plans: Plan[]): Plan[] {
  return [...plans].sort((a, b) => planRank(a.code) - planRank(b.code))
}

/**
 * Plans a signed-in USER can buy personally: active, priced, and NOT a team
 * plan. Team plans fund an organization's shared pool, so offering one in the
 * personal upgrade picker would sell a pool to one person and grant nothing.
 */
export function purchasablePlans(plans: Plan[]): Plan[] {
  return sortPlans(plans).filter(
    (p) => p.availability === 'active' && p.priceCents > 0 && !p.isTeamPlan,
  )
}

/**
 * The TEAM tiers, for the public "For teams" section and any team surface:
 * active, priced, team-flagged, in canonical order.
 */
export function teamPlans(plans: Plan[]): Plan[] {
  return sortPlans(plans).filter(
    (p) => p.isTeamPlan === true && p.availability === 'active' && p.priceCents > 0,
  )
}
