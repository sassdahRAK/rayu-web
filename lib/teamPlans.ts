// The TEAM subscription catalogue, as its own client.
//
// Kept OUT of `lib/plans.ts` on purpose: the personal catalog is a contract the
// CLI, the extension and this site all read, and team tiers live in a separate
// backend table with a separate endpoint (`GET /plans/team`). Mixing them in one
// module is what let a team tier leak into the personal upgrade picker before.

export interface TeamPlanBenefit {
  text: string
  included: boolean
}

/** One purchasable team tier, exactly as `GET /plans/team` returns it. */
export interface TeamPlan {
  id: number
  code: string
  name: string
  priceCents: number
  availability: 'active' | 'coming_soon'
  creditsPerPeriod: number
  creditsPerWeek: number | null
  creditsPer5hPercent: number | null
  topUpEnabled: boolean
  /** Default per-member quota. 0 = split the pool evenly. */
  seatCredits: number
  description: string | null
  benefits: TeamPlanBenefit[] | null
  sortOrder: number
}

/** Active, priced tiers in display order. The API already filters; this is a guard. */
export function purchasableTeamPlans(plans: TeamPlan[]): TeamPlan[] {
  return [...plans]
    .filter((p) => p.availability === 'active' && p.priceCents > 0)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
}

/**
 * Where the CTA should send the visitor.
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
