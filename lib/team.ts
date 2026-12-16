// Shared types + pure helpers for the Team (organization) dashboard.
//
// The types mirror the backend's /organizations responses. The helpers are pure
// so the numbers the UI shows (credit usage, a member's remaining limit, whether
// the admin has over-allocated) are unit-testable without rendering anything.
// Billing figures are the last place you want to discover a display bug from a
// user's screenshot.

import type { FullCreditsSwitchPreview, LimitMode } from './billingApi'
import type { Plan } from './plans'

export type OrgRole = 'admin' | 'member'
export type OrgStatus = 'active' | 'suspended' | 'deleted'

/**
 * Who pays for the team's spend.
 *
 * `owner`: the team has no credits of its own; it spends the creator's personal
 * plan allowance and pay as you go credits. The backend fills `plan`,
 * `subscription` and `creditPool` from the owner, so this page renders the
 * owner's live balance.
 * `team`: the legacy behaviour, the team's own `credit_pools` balance.
 *
 * Optional because an older payload may not send it; missing is treated as
 * `team` (the only behaviour those servers could have had).
 */
export type TeamFunding = 'owner' | 'team'

/**
 * Whose credits pay for this member's OWN requests while they hold a seat.
 *
 * `team`: the team's funding pays. An owner-funded team spends the owner's
 * personal balance, a team-funded team spends the shared credits. This is the
 * default and the only behaviour an older backend knew.
 * `personal`: the member keeps spending their own plan and pay as you go credits,
 * even though they are on the team. Self-service: every member chooses their own.
 */
export type BillingSource = 'team' | 'personal'

/**
 * How a team's members are paced. The SAME two wire values as a user's own
 * `LimitMode` (aliased rather than re-spelled, so a mode added in the backend
 * cannot end up representable in one place and not the other).
 *
 * On a team this is ORG-LEVEL and admin-only: the gateway reads the organization's
 * mode, never a member's own, so a member cannot lift the team's pace.
 */
export type TeamLimitMode = LimitMode

export interface TeamCreditPool {
  totalCredits: number
  usedCredits: number
  remainingCredits: number
  /**
   * Permanent pay as you go credits the admin bought for the team. Optional because an older backend (or an admin page built before
   * this shipped) may not send it; absent means the team bought nothing.
   */
  extraCredits?: number
  /** What is left of the plan's own allowance. Spent before purchased credits. */
  planRemaining?: number
  /** What is left of the purchased credits. */
  extraRemaining?: number
  periodEnd: string | null
}

export interface TeamSubscription {
  status: string
  currentPeriodEnd: string | null
  billingInterval?: string
  billingMonths?: number
  creditCycleStart?: string | null
  creditCycleEnd?: string | null
}

export interface Team {
  id: number
  name: string
  slug: string
  ssoDomain: string | null
  status: OrgStatus
  adminId: number
  createdAt: string
  /** The team's live plan, from the unified catalog (`plans`). */
  plan: Plan | null
  subscription: TeamSubscription | null
  creditPool: TeamCreditPool | null
  /** How the team is funded. Missing on older payloads means `team`. */
  funding?: TeamFunding
  /** Set when the team was soft-deleted; null/absent otherwise. */
  deletedAt?: string | null
  /**
   * The team's credit-pacing switch. Optional because an older backend may not
   * send it; absent is treated as `gated`, matching the column default and the
   * gateway's own fail-safe direction.
   */
  limitMode?: TeamLimitMode | null
  /** Renewal date until which switching back to weekly pacing is locked. */
  limitModeLockedUntil?: string | null
  /** Live preview of remaining monthly credits if switched to `full_credits`. */
  pacingPreview?: FullCreditsSwitchPreview | null
}

export interface TeamMember {
  userId: number
  email: string | null
  displayName: string | null
  avatarUrl: string | null
  role: OrgRole
  status: string
  bucketQuota: number
  bucketCredits: number
  /**
   * Whose credits pay for this member's requests. `personal` means they opted
   * out of the team's credit, so their team usage legitimately reads as zero.
   * Optional: an older backend does not send it, and missing means `team`.
   */
  billingSource?: BillingSource
  joinedAt: string
}

export interface TeamInvite {
  id: number
  email: string
  role: OrgRole
  status?: string
  expiresAt: string
  createdAt: string
}

/** Live state of a shareable join link, as the backend computes it. */
export type JoinLinkState = 'active' | 'revoked' | 'expired'

export type JoinRequestStatus = 'pending' | 'approved' | 'rejected' | 'canceled'

/**
 * The team's ONE shareable join link. Only an admin ever receives this (`url`
 * contains the token), and holding it grants nothing but the right to file a
 * TeamJoinRequest, which an admin still has to approve.
 */
export interface TeamJoinLink {
  id: number
  url: string
  role: OrgRole
  status: string
  state: JoinLinkState
  expiresAt: string | null
  useCount: number
  createdAt: string
}

/** Someone who opened the link and is waiting to be let in. Admin view. */
export interface TeamJoinRequest {
  id: number
  userId: number
  email: string | null
  displayName: string | null
  avatarUrl: string | null
  status: JoinRequestStatus
  message: string | null
  createdAt: string
  decidedAt: string | null
}

/** One pay-as-you-go credit purchase, as the team admin's receipt list shows it. */
export interface TeamCreditPurchase {
  id: number
  credits: number
  amountCents: number
  status: string
  purchasedBy: string | null
  targetUserId: number | null
  /** Display name of the member it was earmarked for; null = the shared pool. */
  targetName: string | null
  expiresAt: string | null
  createdAt: string
}

export interface TeamDetail extends Team {
  viewer: {
    userId: number
    role: OrgRole
    bucketCredits: number
    bucketQuota: number
    /**
     * Which credits pay for THIS viewer's requests. Optional because an older
     * backend may not send it; missing is treated as `team`, the only
     * behaviour those servers could have had.
     */
    billingSource?: BillingSource
  }
  members: TeamMember[]
  invites: TeamInvite[]
  /** null for a plain member, and for an admin who has not created one yet. */
  joinLink: TeamJoinLink | null
  joinRequests: TeamJoinRequest[]
  /** Admin-only receipt trail. Empty for a plain member. */
  creditPurchases: TeamCreditPurchase[]
}

/** What the /join/<token> landing page gets for a signed-in visitor. */
export interface JoinLinkPreview {
  team: {
    name: string
    slug: string
    ssoDomain: string | null
    status: OrgStatus
    memberCount: number
  }
  linkStatus: JoinLinkState
  membership: 'member' | 'other_team' | 'none'
  otherTeamSlug: string | null
  request: {
    id: number
    status: JoinRequestStatus
    createdAt: string
    decidedAt: string | null
  } | null
}

export interface TeamMembership {
  role: OrgRole
  bucketCredits: number
  bucketQuota: number
  organization: Team
}

/**
 * A live price for buying team credits (GET /payments/team/<slug>/topup/quote).
 *
 * Mirrors the backend field for field. A client must NEVER compute a price from a
 * rate of its own: `amountCents` is what the purchase costs at the admin's
 * current rate. `expiresAt`/`daysLeft` remain nullable for compatibility; new
 * pay as you go purchases never expire.
 */
export interface TeamTopupQuote {
  enabled: boolean
  credits: number
  amountCents: number
  currency: string
  minCredits: number
  maxCredits: number
  rateCreditsPerDollar: number
  minTopupCents: number
  meetsMinimum: boolean
  /** Machine reason the purchase is blocked; null when it is allowed. */
  reason: string | null
  /** Human, actionable version of `reason`. */
  message: string | null
  slug: string
  planCode: string | null
  planName: string | null
  expiresAt: string | null
  daysLeft: number | null
  expiresSoon: boolean
  pool: { totalCredits: number; usedCredits: number; extraCredits: number }
}

/** A team credit purchase awaiting payment (POST /payments/team/<slug>/topup). */
export interface TeamTopupCheckout {
  paymentId: number
  topupId: number
  credits: number
  targetUserId: number | null
  amountCents: number
  currency: string
  qr: string
  md5: string
  expiresAt: string
  creditsExpireAt: string | null
  reused: boolean
}

/**
 * When purchased credits stop being spendable, phrased for the person about to
 * pay. Empty when there is no period to expire into, so there is nothing to
 * promise.
 */
export function creditExpiryLabel(
  expiresAt: string | null,
  daysLeft: number | null,
): string {
  if (!expiresAt) return ''
  const when = new Date(expiresAt).toLocaleDateString()
  if (daysLeft == null) return `expires ${when}`
  if (daysLeft <= 0) return 'expires today'
  return `expires ${when} (${daysLeft} day${daysLeft === 1 ? '' : 's'})`
}

/**
 * The warning to show BEFORE the pay button, or null when there is nothing to
 * warn about.
 *
 * Retained for older servers that issued period-bound team credit. New servers
 * return no warning because team pay as you go credits are permanent.
 */
export function purchaseWarning(quote: TeamTopupQuote | null): string | null {
  if (!quote || !quote.enabled) return null
  if (!quote.expiresSoon || quote.daysLeft == null) return null
  if (quote.daysLeft <= 0) {
    return 'These credits expire today, when the team period ends. Renew the team plan instead. Credits bought now would be gone almost immediately.'
  }
  return `These credits expire in ${quote.daysLeft} day${quote.daysLeft === 1 ? '' : 's'}, when the team period ends. If you need a lasting increase, renew or upgrade the team plan instead.`
}

/** Percentage of the shared credits already spent, clamped to 0-100. */
export function poolUsedPct(pool: TeamCreditPool | null): number {
  const allowance = teamAllowance(pool)
  if (allowance <= 0) return 0
  const p = ((pool?.usedCredits ?? 0) / allowance) * 100
  return Math.max(0, Math.min(100, p))
}

/**
 * Everything the team may spend this period: the plan's allowance plus whatever
 * was bought. This is the denominator for every usage figure. Showing usage
 * against the plan alone would put a topped-up team at "150% used".
 */
export function teamAllowance(pool: TeamCreditPool | null): number {
  if (!pool) return 0
  return pool.totalCredits + (pool.extraCredits ?? 0)
}

/**
 * What is left of each tier. Spending fills the plan's allowance first (one
 * counter covers both), so purchased credits are only touched once the plan's
 * are gone. Derived here as well as server-side so a page can render the split
 * from a payload that predates those fields.
 */
export function allowanceSplit(pool: TeamCreditPool | null): {
  plan: number
  purchased: number
  total: number
} {
  if (!pool) return { plan: 0, purchased: 0, total: 0 }
  const extra = pool.extraCredits ?? 0
  const plan = Math.max(0, pool.totalCredits - pool.usedCredits)
  const intoExtra = Math.max(0, pool.usedCredits - pool.totalCredits)
  const purchased = Math.max(0, extra - intoExtra)
  return { plan, purchased, total: plan + purchased }
}

/**
 * Sum of the limits handed out to active members. Shown next to the credits so
 * an admin can see when they have promised more than the team bought. That is
 * allowed (the shared credits are the real cap) but worth knowing about.
 */
export function allocatedCredits(members: TeamMember[]): number {
  return members
    .filter((m) => m.status === 'active')
    .reduce((sum, m) => sum + m.bucketQuota, 0)
}

/**
 * True when member limits add up to more than the team's whole allowance.
 *
 * Measured against plan plus purchased credits, not the plan alone: a topped-up
 * team is not over-allocated just because its member limits exceed the plan's
 * own figure.
 */
export function isOverAllocated(
  members: TeamMember[],
  pool: TeamCreditPool | null,
): boolean {
  const allowance = teamAllowance(pool)
  if (allowance <= 0) return false
  return allocatedCredits(members) > allowance
}

/**
 * The equal-split limit the backend would default to for N active members: the
 * team's whole allowance divided evenly. Purchased credits count, which is what
 * keeps this matching `defaultSeatQuota` server-side.
 */
export function equalSplit(pool: TeamCreditPool | null, memberCount: number): number {
  const allowance = teamAllowance(pool)
  if (allowance <= 0 || memberCount <= 0) return 0
  return Math.floor(allowance / memberCount)
}

/**
 * Turn a team name into a candidate slug matching the backend's rule: lowercase
 * letters/digits/single dashes, no leading or trailing dash, 3-64 chars. Returns
 * '' when nothing usable is left, so the form asks for one instead of posting
 * something the API will reject.
 */
export function slugify(name: string): string {
  const s = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/g, '')
  return s.length >= 3 ? s : ''
}

/** Mirrors the backend's slug validation so the form can flag it before posting. */
export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9](?:[a-z0-9-]{1,62}[a-z0-9])$/.test(slug)
}

/**
 * Normalize an SSO domain for display: lowercase with a single leading '@'.
 * Empty input yields '' (an invite-only team).
 */
export function normalizeDomainInput(input: string): string {
  const bare = input.trim().toLowerCase().replace(/^@+/, '')
  return bare ? `@${bare}` : ''
}

/** How much of a member's own quota they have spent, as a percentage. */
export function bucketUsedPct(member: {
  bucketQuota: number
  bucketCredits: number
}): number {
  if (member.bucketQuota <= 0) return 0
  const used = member.bucketQuota - member.bucketCredits
  return Math.max(0, Math.min(100, (used / member.bucketQuota) * 100))
}

/**
 * One-line status for the team's billing state, written for the person reading
 * it: what is wrong and who can fix it.
 */
export function billingStatusLabel(team: Team): string {
  if (team.status === 'deleted') return 'Team deleted'
  if (team.status === 'suspended') return 'Team suspended. Contact support.'
  const paygRemaining = team.creditPool?.extraRemaining ?? team.creditPool?.extraCredits ?? 0
  if (team.funding === 'owner') {
    // The API fills `plan`/`subscription`/`creditPool` from the owner, so there is
    // no team plan to transfer here. It is the owner's personal plan that pays.
    if (!team.subscription || !team.plan) {
      return paygRemaining > 0
        ? 'Funded by your pay as you go credits'
        : 'No credits yet. Your personal plan and pay as you go credits fund this team.'
    }
    if (team.subscription.status === 'past_due') {
      return 'Payment is past due. Members cannot spend team credits.'
    }
    if (team.subscription.status === 'canceled') {
      return 'Personal plan canceled. Renew it to restore team access.'
    }
    const ownerEnd = team.subscription.currentPeriodEnd
    if (ownerEnd && new Date(ownerEnd).getTime() <= Date.now()) {
      return paygRemaining > 0
        ? 'Personal plan ended. Pay as you go credits are still active.'
        : 'Personal plan ended. Renew it to restore team access.'
    }
    return 'Funded by your personal plan'
  }
  if (!team.subscription || !team.plan) {
    return paygRemaining > 0
      ? 'Pay as you go credits are active. Purchased team credits never expire.'
      : 'No team plan yet. Transfer a personal plan, buy a team plan, or add pay as you go credits.'
  }
  if (team.subscription.status === 'past_due') {
    return 'Payment is past due. Members cannot spend team credits.'
  }
  if (team.subscription.status === 'canceled') return 'Team plan canceled'
  // The purchased period ended (the backend sweep marks it `expired`). Both team
  // rails are one-shot payments, so nothing renews itself and the admin must pay
  // again, exactly like a personal plan falling back to Free.
  const end = team.subscription.currentPeriodEnd
  const periodOver = Boolean(end && new Date(end).getTime() <= Date.now())
  if (team.subscription.status === 'expired' || periodOver) {
    return paygRemaining > 0
      ? 'The team plan ended. Team pay as you go credits remain active, and a new plan adds more.'
      : 'The team plan ended. Buy a plan again to restore access.'
  }
  return 'Active'
}

/**
 * One short label for WHERE the team's credits come from. Used as a pill beside
 * the shared-pool card so an owner-funded team never looks like it has a pot of
 * its own. Missing `funding` is the legacy `team` behaviour.
 */
export function fundingLabel(team: Pick<Team, 'funding'>): string {
  return team.funding === 'owner' ? 'Funded by your personal plan' : 'Funded by the team'
}

/**
 * The two choices in "Who pays for my requests", described for the person
 * choosing. Missing `source` is the legacy `team` behaviour; missing `funding`
 * is the legacy team-funded pot.
 *
 * Kept pure and pinned in tests because it tells a member whose money is being
 * spent. That is the last place to let a wording drift.
 */
export function billingSourceLabel(
  source?: BillingSource,
  funding?: TeamFunding,
): { title: string; detail: string } {
  if (source === 'personal') {
    return {
      title: 'My own credits',
      detail:
        'Your requests are billed to your own plan and pay as you go credits, even while you are on this team.',
    }
  }
  return {
    title: "My team's credits",
    detail:
      funding === 'owner'
        ? "Your requests are billed to the team's shared credits, funded by the team owner's plan and pay as you go credits."
        : "Your requests are billed to the team's shared credits.",
  }
}

/**
 * The sentence shown before buying a team plan, or null when nothing moves.
 *
 * `planName` is null/undefined when the user holds no personal plan to transfer
 * (a Free owner whose pay as you go credit still moves). Saying "your plan" there
 * would be wrong, so the source is named explicitly instead.
 *
 * Kept pure and pinned in tests: this tells an owner exactly what leaves their
 * personal balance, which is the last place a wording drift should happen.
 */
export function teamTransferNotice(
  total: number,
  planName?: string | null,
): string | null {
  if (!(total > 0)) return null
  const credits = Math.trunc(total).toLocaleString('en-US')
  const source = planName?.trim() ? `your ${planName.trim()}` : 'your pay as you go balance'
  return `${credits} credits from ${source} move into this team and come back if you remove the team plan.`
}

/**
 * The "can this team spend?" line under the pool card, or null for no line.
 *
 * The gateway keeps serving a team whose PLAN has ended while purchased credit
 * is left (`purchased_remaining` in the Rust store), so telling that admin "This
 * team has no credit" would be a money-display lie. Purchased-left uses the same
 * formula as the gateway: `max(0, extraCredits - max(0, usedCredits - totalCredits))`,
 * because the plan allowance is consumed first and only the overflow touches the
 * purchased credits.
 *
 * A null pool means the page has no figures yet (still loading, or the request
 * failed); that returns null so nothing wrong is claimed.
 */
export function teamCreditNotice(
  hasLivePlan: boolean,
  pool: TeamCreditPool | null,
): string | null {
  if (hasLivePlan) return null
  if (!pool) return null
  const purchasedLeft = allowanceSplit(pool).purchased
  if (purchasedLeft > 0) {
    return `This team's plan has ended. Members can still use the ${purchasedLeft.toLocaleString('en-US')} credits left. Buy a team plan to get new monthly credits.`
  }
  return 'This team has no credit until you buy a team plan.'
}

/** True when members can currently spend the team's credits. */
export function isTeamBillable(team: Team): boolean {
  if (team.status === 'deleted') return false
  if (team.status !== 'active') return false
  const paygRemaining = team.creditPool?.extraRemaining ?? team.creditPool?.extraCredits ?? 0
  if (paygRemaining > 0) return true
  if (!team.subscription || team.subscription.status !== 'active') return false
  return !team.subscription.currentPeriodEnd || new Date(team.subscription.currentPeriodEnd).getTime() > Date.now()
}

/**
 * One line describing the join link for the admin who is looking at it: whether
 * it works, and until when. Written as advice rather than as a status word,
 * because "revoked" and "expired" need different next actions.
 */
export function joinLinkLabel(link: TeamJoinLink | null): string {
  if (!link) return 'No join link yet. Create one to share.'
  if (link.state === 'revoked') return 'Turned off. Create a new link to share again.'
  if (link.state === 'expired') return 'Expired. Create a new link to share again.'
  const expiry = link.expiresAt
    ? `expires ${new Date(link.expiresAt).toLocaleDateString()}`
    : 'never expires'
  const used =
    link.useCount === 0
      ? 'not used yet'
      : `${link.useCount} request${link.useCount === 1 ? '' : 's'} so far`
  return `Active, ${expiry}. ${used.charAt(0).toUpperCase()}${used.slice(1)}.`
}

/**
 * Why this visitor cannot ask to join right now, in their own terms, or null
 * when the "Ask to join" button should be enabled. The backend enforces every
 * one of these. This exists so the page explains the outcome BEFORE the click
 * instead of after a rejected request.
 */
export function joinBlockedReason(preview: JoinLinkPreview): string | null {
  if (preview.team.status !== 'active') {
    return 'This team is suspended, so it cannot take new members right now.'
  }
  if (preview.linkStatus === 'revoked') {
    return 'This join link has been turned off. Ask the team admin for a new one.'
  }
  if (preview.linkStatus === 'expired') {
    return 'This join link has expired. Ask the team admin for a new one.'
  }
  if (preview.membership === 'member') return 'You are already a member of this team.'
  if (preview.membership === 'other_team') {
    return `You are already on the team "${preview.otherTeamSlug ?? 'another team'}". Leave it first, because one team per account is the limit in this version.`
  }
  if (preview.request?.status === 'pending') {
    return 'Your request is waiting for a team admin to approve it.'
  }
  return null
}
