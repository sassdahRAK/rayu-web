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

import { apiUrl } from './config'
import { authPageHref } from './authNext'
import { DEV_MOCK_PAYG, DEV_MOCK_PLANS } from './devMockFixtures'
import { isDevMockSessionEnabled } from './devMockSession'

export type PlanAvailability = 'active' | 'coming_soon' | 'retired'
export type PlanVisibility = 'public' | 'private'
export type PlanKind = 'base' | 'addon'
export type BillingInterval = 'monthly' | 'quarterly' | 'semiannual' | 'yearly'

/** Slot key shared with the backend (`BASE_SLOT_KEY` in `plan-slot.ts`). */
export const BASE_SLOT_KEY = 'base'

/** Default Add-on plans section blurb when admin leaves `addonDescription` blank. */
export const DEFAULT_ADDON_SECTION_DESCRIPTION =
  'Need only uncensored or specialized models? Buy an Add-on on its own with no paid base plan required, or combine both — each keeps its own dedicated monthly credit pool.'

/** Default per-plan fallback description for an Add-on card with no custom `description`. */
export const DEFAULT_ADDON_PLAN_DESCRIPTION =
  'Buy on its own (no paid base plan needed) or stack with any base plan.'

/** Public PAYG subset returned by `GET /plans/payg`. */
export interface PublicPaygInfo {
  enabled: boolean
  creditsPerDollar: number
  minTopupCents: number
  description: string | null
}

/** Public plan copy & PAYG settings parsed from `GET /plans/payg`. */
export interface PublicPlanSettings {
  payg: PublicPaygInfo | null
  addonDescription: string | null
}

/** Requestable restricted model surfaced on a public plan card (never stealth models). */
export interface PublicRestrictedModel {
  id: string
  name: string
  riskLevel?: string | null
  requiresPolicyAcceptance?: boolean
}

export const BILLING_INTERVALS: readonly BillingInterval[] = [
  'monthly',
  'quarterly',
  'semiannual',
  'yearly',
]

export const BILLING_INTERVAL_META: Readonly<
  Record<
    BillingInterval,
    { label: string; shortLabel: string; months: number; termDays: number; suffix: string }
  >
> = {
  monthly: { label: 'Monthly', shortLabel: '1 mo', months: 1, termDays: 30, suffix: '/ month' },
  quarterly: { label: '3 Months', shortLabel: '3 mo', months: 3, termDays: 90, suffix: '/ 3 months' },
  semiannual: { label: '6 Months', shortLabel: '6 mo', months: 6, termDays: 180, suffix: '/ 6 months' },
  yearly: { label: 'Yearly', shortLabel: '1 yr', months: 12, termDays: 365, suffix: '/ year' },
}

export function normalizeBillingInterval(raw: unknown): BillingInterval {
  if (raw === 'quarterly' || raw === 'semiannual' || raw === 'yearly') return raw
  return 'monthly'
}

export interface PlanBillingOption {
  interval: BillingInterval
  intervalMonths: number
  priceCents: number
  enabled: boolean
}

/** A single marketing bullet on the public pricing page. */
export interface PlanBenefit {
  text: string
  included: boolean
}

/** One row of `GET /plans` or `GET /me/plans` (shared catalog contract). */
export interface Plan {
  code: string
  name: string
  tier: number
  isTeamPlan: boolean
  isSystem?: boolean
  visibility?: PlanVisibility
  planKind?: PlanKind
  stackGroup?: string | null
  slotKey?: string
  strictModelSelection?: boolean
  bypassIdentityVerification?: boolean
  inheritLowerTier?: boolean
  restrictedModels?: PublicRestrictedModel[]
  admissionPriority?: string | null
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
  isFeatured?: boolean
  badgeText?: string | null
  displayDiscountPercent?: number | null
  contactSales?: boolean
  ctaLabel?: string | null
  ctaUrl?: string | null
  isAssignedPrivate?: boolean
  billingOptions?: PlanBillingOption[]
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

/** True when a plan is sales-led (contact sales / custom quote rather than self-serve checkout). */
export function isContactSalesPlan(
  plan: Pick<Plan, 'code' | 'tier' | 'contactSales' | 'planKind'> | null | undefined,
): boolean {
  if (!plan) return false
  if (typeof plan.contactSales === 'boolean') return plan.contactSales
  if (isAddonPlan(plan)) return false
  return planTier(plan) >= ENTERPRISE_TIER
}

/** True when a plan is a private custom plan (hidden from public catalog). */
export function isPrivatePlan(
  plan: Pick<Plan, 'visibility' | 'isAssignedPrivate'> | null | undefined,
): boolean {
  if (!plan) return false
  return plan.visibility === 'private' || plan.isAssignedPrivate === true
}

/** True when a plan is a stackable Add-on plan rather than a Base tier. */
export function isAddonPlan(
  plan: Pick<Plan, 'planKind'> | null | undefined,
): boolean {
  return plan?.planKind === 'addon'
}

/**
 * Canonical slot key matching `rayu-backend/src/plans/plan-slot.ts`:
 *  - Base plans share `'base'`
 *  - Add-ons with a `stackGroup` share `'addon_group:<group>'`
 *  - Standalone Add-ons occupy `'addon:<code>'`
 */
export function planSlotKey(
  plan: Pick<Plan, 'code' | 'planKind' | 'stackGroup' | 'slotKey'> | null | undefined,
): string {
  if (!plan) return BASE_SLOT_KEY
  if (typeof plan.slotKey === 'string' && plan.slotKey.trim()) {
    return plan.slotKey.trim()
  }
  if (plan.planKind !== 'addon') return BASE_SLOT_KEY
  const group = typeof plan.stackGroup === 'string' ? plan.stackGroup.trim() : ''
  return group ? `addon_group:${group}` : `addon:${plan.code}`
}

/** True when two plans occupy the same subscription slot (replacement vs stacking). */
export function samePlanSlot(
  a: Pick<Plan, 'code' | 'planKind' | 'stackGroup' | 'slotKey'> | null | undefined,
  b: Pick<Plan, 'code' | 'planKind' | 'stackGroup' | 'slotKey'> | null | undefined,
): boolean {
  return planSlotKey(a) === planSlotKey(b)
}

/**
 * Update the optimistic set of active plan codes after an in-page checkout
 * confirms: evicts any previously active plan occupying the SAME slot (e.g.
 * upgrading Base `pro` → `max`, or swapping two Add-ons in the same
 * `stackGroup`) while keeping subscriptions in every other slot intact.
 */
export function applyActivatedPlanCode(
  prevCodes: ReadonlySet<string>,
  activatedCode: string,
  catalog: ReadonlyArray<Pick<Plan, 'code' | 'planKind' | 'stackGroup' | 'slotKey'>>,
): Set<string> {
  const next = new Set(prevCodes)
  const target = catalog.find((p) => p.code === activatedCode)
  if (target) {
    for (const code of prevCodes) {
      if (code === activatedCode) continue
      const existing = catalog.find((p) => p.code === code)
      if (existing && samePlanSlot(existing, target)) {
        next.delete(code)
      }
    }
  }
  next.add(activatedCode)
  return next
}

/**
 * Parse a `billingOptions` array from public or admin APIs into canonical
 * `PlanBillingOption[]` ordered by `BILLING_INTERVALS`. Shared by both
 * `normalizePlan` and `normalizeAdminPlan` so there is one parser.
 */
export function normalizeBillingOptions(
  raw: unknown,
  fallbackMonthlyCents = 0,
): PlanBillingOption[] {
  const byInterval = new Map<BillingInterval, PlanBillingOption>()
  const hasRawOptions = Array.isArray(raw) && raw.length > 0
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (!item || typeof item !== 'object') continue
      const row = item as Record<string, unknown>
      const interval = row.interval
      if (
        interval !== 'monthly' &&
        interval !== 'quarterly' &&
        interval !== 'semiannual' &&
        interval !== 'yearly'
      ) {
        continue
      }
      const priceCents = numberOrNull(row.priceCents) ?? 0
      const intervalMonths =
        numberOrNull(row.intervalMonths) ?? BILLING_INTERVAL_META[interval].months
      byInterval.set(interval, {
        interval,
        intervalMonths,
        priceCents: Math.max(0, Math.round(priceCents)),
        enabled: row.enabled !== false,
      })
    }
  }
  // Only synthesize a monthly option when the API sent no billingOptions at all
  // (legacy backend). Never fabricate a fake monthly option for yearly-only plans.
  if (!hasRawOptions && !byInterval.has('monthly') && fallbackMonthlyCents > 0) {
    byInterval.set('monthly', {
      interval: 'monthly',
      intervalMonths: 1,
      priceCents: fallbackMonthlyCents,
      enabled: true,
    })
  }
  return BILLING_INTERVALS.map((interval) => byInterval.get(interval)).filter(
    (opt): opt is PlanBillingOption => opt != null,
  )
}

/** True when a plan offers at least one enabled paid billing cycle (monthly or multi-month). */
export function hasPaidBillingOption(
  plan: Pick<Plan, 'priceCents' | 'billingOptions'>,
): boolean {
  const list = plan.billingOptions ?? []
  if (list.length > 0) {
    return list.some((o) => o.enabled && o.priceCents > 0)
  }
  return plan.priceCents > 0
}

/** The enabled billing option for a given interval, or null if not offered. */
export function billingOptionFor(
  plan: Plan,
  interval: BillingInterval,
): PlanBillingOption | null {
  const list = plan.billingOptions ?? []
  const match = list.find((o) => o.interval === interval && o.enabled && o.priceCents > 0)
  if (match) return match
  if (list.length === 0 && interval === 'monthly' && plan.priceCents > 0) {
    return {
      interval: 'monthly',
      intervalMonths: 1,
      priceCents: plan.priceCents,
      enabled: true,
    }
  }
  return null
}

/**
 * Resolve the effective billing option for a plan + chosen interval, falling
 * back to monthly (or the first enabled paid cycle for non-monthly-only plans).
 */
export function resolvePlanBillingOption(
  plan: Plan,
  interval: BillingInterval,
): { option: PlanBillingOption; fallbackToMonthly: boolean } {
  const exact = billingOptionFor(plan, interval)
  if (exact) return { option: exact, fallbackToMonthly: false }
  const monthly = billingOptionFor(plan, 'monthly')
  if (monthly) {
    return { option: monthly, fallbackToMonthly: interval !== 'monthly' }
  }
  const firstEnabled = (plan.billingOptions ?? []).find((o) => o.enabled && o.priceCents > 0)
  if (firstEnabled) {
    return { option: firstEnabled, fallbackToMonthly: false }
  }
  return {
    option: {
      interval: 'monthly',
      intervalMonths: 1,
      priceCents: plan.priceCents,
      enabled: plan.priceCents > 0,
    },
    fallbackToMonthly: interval !== 'monthly',
  }
}

/** Equivalent monthly price in cents for a billing option (rounded to nearest cent). */
export function monthlyEquivalentCents(
  option: Pick<PlanBillingOption, 'intervalMonths' | 'priceCents'>,
): number {
  return Math.round(option.priceCents / Math.max(1, option.intervalMonths))
}

/** Percentage saved vs paying the plan's monthly price for `intervalMonths` months. */
export function intervalSavingsPercent(
  plan: Pick<Plan, 'priceCents'>,
  option: Pick<PlanBillingOption, 'intervalMonths' | 'priceCents'>,
): number {
  if (option.intervalMonths <= 1 || plan.priceCents <= 0) return 0
  const full = plan.priceCents * option.intervalMonths
  if (option.priceCents >= full) return 0
  return Math.round(((full - option.priceCents) / full) * 100)
}

/** All billing intervals enabled on at least one active, self-serve priced plan. */
export function enabledIntervalsForPlans(plans: Plan[]): BillingInterval[] {
  const activePriced = plans.filter(
    (p) => p.availability === 'active' && !isContactSalesPlan(p) && hasPaidBillingOption(p),
  )
  if (activePriced.length === 0) return ['monthly']
  const present = new Set<BillingInterval>()
  for (const plan of activePriced) {
    const list = plan.billingOptions ?? []
    if (list.length === 0 && plan.priceCents > 0) {
      present.add('monthly')
      continue
    }
    for (const opt of list) {
      if (opt.enabled && opt.priceCents > 0) present.add(opt.interval)
    }
  }
  if (present.size === 0) return ['monthly']
  return BILLING_INTERVALS.filter((i) => present.has(i))
}

/** Highest percentage savings any active plan offers for a given billing interval. */
export function maxIntervalSavingsPercent(
  plans: Plan[],
  interval: BillingInterval,
): number {
  if (interval === 'monthly') return 0
  let max = 0
  for (const plan of plans) {
    if (plan.availability !== 'active' || isContactSalesPlan(plan) || !hasPaidBillingOption(plan)) {
      continue
    }
    const opt = billingOptionFor(plan, interval)
    if (!opt) continue
    const pct = intervalSavingsPercent(plan, opt)
    if (pct > max) max = pct
  }
  return max
}

/**
 * The tier immediately below `plan` in the public ladder (personal AND team), or
 * null for the bottom tier or any plan that opts out of inheritance
 * (`inheritLowerTier === false` or private custom plans).
 */
export function previousTier(plan: Plan, plans: Plan[]): Plan | null {
  if (
    isAddonPlan(plan) ||
    plan.inheritLowerTier === false ||
    isPrivatePlan(plan) ||
    isContactSalesPlan(plan)
  ) {
    return null
  }
  const tier = planTier(plan)
  let best: Plan | null = null
  let bestTier = -Infinity
  for (const candidate of plans) {
    if (candidate.code === plan.code) continue
    if (!plan.isTeamPlan && candidate.isTeamPlan) continue
    if (
      isAddonPlan(candidate) ||
      candidate.inheritLowerTier === false ||
      isPrivatePlan(candidate) ||
      isContactSalesPlan(candidate)
    ) {
      continue
    }
    if (candidate.availability === 'retired') continue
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
 * Plans a signed-in USER can buy personally: active, self-serve, priced, and NOT a team
 * plan. Team plans fund an organization's shared pool, so offering one in the
 * personal upgrade picker would sell a pool to one person and grant nothing.
 */
export function purchasablePlans(plans: Plan[]): Plan[] {
  return sortLadder(plans).filter(
    (p) =>
      p.availability === 'active' &&
      !isContactSalesPlan(p) &&
      hasPaidBillingOption(p) &&
      !p.isTeamPlan,
  )
}

/** Active, self-serve, priced team tiers in ladder order. */
export function purchasableTeamTiers(plans: Plan[]): Plan[] {
  return sortLadder(plans).filter(
    (p) =>
      p.availability === 'active' &&
      !isContactSalesPlan(p) &&
      hasPaidBillingOption(p) &&
      p.isTeamPlan,
  )
}

/** Canonical account destinations surfaced from the public pricing page. */
export const PLANS_DASHBOARD_HREF = '/dashboard'
export const PLANS_MANAGE_HREF = '/dashboard/plan'
export const PLANS_CREDITS_HREF = '/dashboard/credits'
export const PLANS_BILLING_HISTORY_HREF = '/dashboard/plan#billing-history'

/** Where a guest's "Get started free" CTA goes, preserving the post-auth target. */
export function freePlanCtaHref(opts: { signedIn: boolean }): string {
  return opts.signedIn
    ? PLANS_DASHBOARD_HREF
    : authPageHref('/sign-up', PLANS_DASHBOARD_HREF)
}

/**
 * How long a minted `/plans` checkout intent stays resumable after the visitor
 * leaves for sign-in/sign-up. Stale intents are ignored (and stripped from the
 * URL) instead of reopening checkout days later.
 */
export const PLAN_CHECKOUT_INTENT_TTL_MS = 30 * 60 * 1000
/** Clock skew allowed between the browser that minted the intent and the one resuming it. */
const PLAN_INTENT_FUTURE_SKEW_MS = 5 * 60 * 1000

/** Query parameters owned by the one-shot plan-checkout replay intent. */
export const PLAN_INTENT_QUERY_KEYS = ['plan', 'interval', 'checkout', 'intentAt'] as const

export interface PlanCheckoutIntent {
  planCode: string
  interval: BillingInterval
  /** Epoch ms when the intent was minted; null for a hand-written short link. */
  issuedAt: number | null
}

export interface PlansCheckoutIntentInput {
  planCode: string
  interval?: BillingInterval
  promo?: string | null
  now?: number
}

function readPlanSearch(search: string | URLSearchParams): URLSearchParams {
  if (search instanceof URLSearchParams) return search
  const withoutHash = search.includes('#') ? search.slice(0, search.indexOf('#')) : search
  const queryIndex = withoutHash.indexOf('?')
  return new URLSearchParams(queryIndex >= 0 ? withoutHash.slice(queryIndex + 1) : withoutHash)
}

/**
 * Build the `/plans?...` path that reopens the chosen plan's checkout after
 * auth. The modal opens at the confirm step only — nothing is paid
 * automatically — and closing checkout strips these params so a reload cannot
 * replay the purchase.
 */
export function plansCheckoutNextPath(input: PlansCheckoutIntentInput): string {
  const params = new URLSearchParams()
  params.set('plan', input.planCode.trim())
  params.set('interval', normalizeBillingInterval(input.interval))
  params.set('checkout', '1')
  params.set('intentAt', String(input.now ?? Date.now()))
  const promo = input.promo?.trim()
  if (promo) params.set('promo', promo)
  return `/plans?${params.toString()}`
}

/** Auth href that returns to `/plans` with the chosen plan + interval to resume. */
export function plansCheckoutAuthHref(
  authPath: '/sign-in' | '/sign-up',
  input: PlansCheckoutIntentInput,
): string {
  return authPageHref(authPath, plansCheckoutNextPath(input))
}

/**
 * Parse a `/plans` checkout intent from the query string. Returns null for a
 * missing plan, malformed timestamp, or an intent older than the TTL (or dated
 * implausibly far in the future).
 */
export function parsePlansCheckoutIntent(
  search: string | URLSearchParams,
  opts?: { now?: number; ttlMs?: number },
): PlanCheckoutIntent | null {
  const params = readPlanSearch(search)
  const planCode = params.get('plan')?.trim() ?? ''
  if (!planCode || planCode.length > 80) return null
  if (/[\u0000-\u001f\u007f]/.test(planCode)) return null

  const rawIssuedAt = params.get('intentAt')
  let issuedAt: number | null = null
  if (rawIssuedAt != null && rawIssuedAt.trim() !== '') {
    const parsed = Number(rawIssuedAt)
    if (!Number.isFinite(parsed)) return null
    const now = opts?.now ?? Date.now()
    const ttlMs = opts?.ttlMs ?? PLAN_CHECKOUT_INTENT_TTL_MS
    if (now - parsed > ttlMs || parsed - now > PLAN_INTENT_FUTURE_SKEW_MS) return null
    issuedAt = parsed
  }

  return {
    planCode,
    interval: normalizeBillingInterval(params.get('interval')?.trim()),
    issuedAt,
  }
}

/** True when the query carries any checkout-intent key (valid or not). */
export function hasPlansCheckoutIntentParams(search: string | URLSearchParams): boolean {
  const params = readPlanSearch(search)
  return PLAN_INTENT_QUERY_KEYS.some((key) => params.has(key))
}

/**
 * Remove only the checkout-intent params from a path, preserving unrelated
 * query params (`promo`, `tab`) and the hash.
 */
export function withoutPlansCheckoutIntent(path: string): string {
  const hashIndex = path.indexOf('#')
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : ''
  const beforeHash = hashIndex >= 0 ? path.slice(0, hashIndex) : path
  const queryIndex = beforeHash.indexOf('?')
  if (queryIndex < 0) return path
  const base = beforeHash.slice(0, queryIndex)
  const params = new URLSearchParams(beforeHash.slice(queryIndex + 1))
  for (const key of PLAN_INTENT_QUERY_KEYS) params.delete(key)
  const search = params.toString()
  return `${base}${search ? `?${search}` : ''}${hash}`
}

/**
 * Resolve a parsed checkout intent against a loaded catalog. Only self-serve
 * paid personal plans (Base or Add-on) are resumable; unknown, retired, free,
 * team, or contact-sales codes fall back to the normal catalog instead.
 */
export function resolvePlansCheckoutIntent(
  intent: PlanCheckoutIntent | null | undefined,
  plans: ReadonlyArray<Plan>,
): { plan: Plan; interval: BillingInterval } | null {
  if (!intent) return null
  const plan = purchasablePlans([...plans]).find((p) => p.code === intent.planCode)
  if (!plan) return null
  const { option } = resolvePlanBillingOption(plan, intent.interval)
  return { plan, interval: option.interval }
}

/**
 * Where a team-tier CTA sends the visitor. A signed-out visitor goes through
 * sign-up with `?next=` pointing at the team creation form carrying the chosen
 * plan + interval, so the selection is not lost across Google OAuth.
 */
export function teamPlanCtaHref(
  planCode: string,
  opts: { signedIn: boolean; teamSlug?: string | null; interval?: BillingInterval },
): string {
  const plan = encodeURIComponent(planCode)
  const intervalParam =
    opts.interval && opts.interval !== 'monthly'
      ? `&interval=${encodeURIComponent(opts.interval)}`
      : ''
  const createHref = `/dashboard/team/new?plan=${plan}${intervalParam}`
  if (!opts.signedIn) return authPageHref('/sign-up', createHref)
  return opts.teamSlug
    ? `/dashboard/team/${encodeURIComponent(opts.teamSlug)}?plan=${plan}${intervalParam}`
    : createHref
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

  const priceCents = numberOrNull(r.priceCents) ?? 0
  const visibility: PlanVisibility = r.visibility === 'private' ? 'private' : 'public'
  const planKind: PlanKind = r.planKind === 'addon' ? 'addon' : 'base'
  const stackGroup =
    typeof r.stackGroup === 'string' && r.stackGroup.trim() ? r.stackGroup.trim() : null
  const slotKey =
    typeof r.slotKey === 'string' && r.slotKey.trim()
      ? r.slotKey.trim()
      : planSlotKey({ code, planKind, stackGroup })
  const restrictedModels: PublicRestrictedModel[] = Array.isArray(r.restrictedModels)
    ? r.restrictedModels
        .map((item): PublicRestrictedModel | null => {
          if (!item || typeof item !== 'object') return null
          const row = item as Record<string, unknown>
          const id =
            typeof row.id === 'string' && row.id.trim()
              ? row.id.trim()
              : typeof row.code === 'string' && row.code.trim()
                ? row.code.trim()
                : ''
          const label =
            typeof row.name === 'string' && row.name.trim()
              ? row.name.trim()
              : typeof row.label === 'string' && row.label.trim()
                ? row.label.trim()
                : ''
          if (!id || !label) return null
          return {
            id,
            name: label,
            riskLevel: typeof row.riskLevel === 'string' ? row.riskLevel : null,
            requiresPolicyAcceptance: row.requiresPolicyAcceptance === true,
          }
        })
        .filter((x): x is PublicRestrictedModel => x !== null)
    : []

  return {
    code,
    name,
    tier,
    isTeamPlan: team,
    isSystem: r.isSystem === true || code === 'free',
    visibility,
    planKind,
    stackGroup,
    slotKey,
    strictModelSelection: r.strictModelSelection === true,
    bypassIdentityVerification: r.bypassIdentityVerification === true,
    inheritLowerTier:
      planKind === 'addon'
        ? false
        : typeof r.inheritLowerTier === 'boolean'
          ? r.inheritLowerTier
          : visibility === 'public' && tier < ENTERPRISE_TIER,
    restrictedModels,
    admissionPriority: typeof r.admissionPriority === 'string' ? r.admissionPriority : null,
    priceCents,
    cardTaxBps: numberOrNull(r.cardTaxBps) ?? 0,
    availability: typeof r.availability === 'string' ? r.availability : 'coming_soon',
    seatCredits: numberOrNull(r.seatCredits),
    description: typeof r.description === 'string' ? r.description : null,
    benefits: r.benefits,
    isFeatured: r.isFeatured === true,
    badgeText: typeof r.badgeText === 'string' ? r.badgeText : null,
    displayDiscountPercent:
      r.displayDiscountPercent === undefined
        ? undefined
        : numberOrNull(r.displayDiscountPercent),
    contactSales:
      typeof r.contactSales === 'boolean'
        ? r.contactSales
        : planKind !== 'addon' && tier >= ENTERPRISE_TIER,
    ctaLabel: typeof r.ctaLabel === 'string' ? r.ctaLabel : null,
    ctaUrl: typeof r.ctaUrl === 'string' ? r.ctaUrl : null,
    isAssignedPrivate: r.isAssignedPrivate === true || visibility === 'private',
    billingOptions: normalizeBillingOptions(r.billingOptions, priceCents),
    limits,
  }
}

/** Normalize `GET /plans` rows: active, public plans in ladder order. */
export function normalizePublicPlans(rows: unknown[]): Plan[] {
  return sortLadder(
    rows
      .map((row) => normalizePlan(row))
      .filter(
        (plan): plan is Plan =>
          plan != null && plan.availability === 'active' && !isPrivatePlan(plan),
      ),
  )
}

function devMockPublicPlans(): Plan[] {
  return normalizePublicPlans(DEV_MOCK_PLANS)
}

/**
 * Fetch plans visible to the current visitor: `GET /me/plans` when signed in
 * (which includes any private custom plans assigned to their account or org),
 * falling back cleanly to public `GET /plans`.
 */
export async function fetchEligiblePlans(
  token?: string | null,
  signal?: AbortSignal,
): Promise<Plan[]> {
  if (isDevMockSessionEnabled()) return devMockPublicPlans()
  if (token) {
    try {
      const res = await fetch(apiUrl('/me/plans'), {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
        signal,
      })
      if (res.ok) {
        const raw: unknown = await res.json()
        const rows = Array.isArray(raw)
          ? raw
          : raw && typeof raw === 'object' && Array.isArray((raw as { plans?: unknown }).plans)
            ? (raw as { plans: unknown[] }).plans
            : null
        if (rows) {
          const parsed = rows
            .map((row) => normalizePlan(row))
            .filter((p): p is Plan => p != null)
          if (parsed.length > 0) return sortLadder(parsed)
        }
      }
    } catch {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
      // Fall back to public catalog on older backends or transient errors.
    }
  }
  const res = await fetch(apiUrl('/plans'), { cache: 'no-store', signal })
  if (!res.ok) throw new Error(`Failed to load plans (${res.status})`)
  const raw: unknown = await res.json()
  return Array.isArray(raw)
    ? sortLadder(
        raw.map((row) => normalizePlan(row)).filter((p): p is Plan => p != null),
      )
    : []
}

/**
 * Shared team-tier loader used by both `/dashboard/team/new` and
 * `/dashboard/team/[slug]`: reads eligible plans (including private team plans
 * assigned to the caller/org) with fallback to legacy `GET /plans/team`.
 */
export async function fetchTeamTiers(
  token?: string | null,
  signal?: AbortSignal,
): Promise<Plan[]> {
  if (isDevMockSessionEnabled()) return purchasableTeamTiers(devMockPublicPlans())
  try {
    const eligible = await fetchEligiblePlans(token, signal)
    const tiers = purchasableTeamTiers(eligible)
    if (tiers.length > 0) return tiers
  } catch {
    if (signal?.aborted) return []
  }
  try {
    const res = await fetch(apiUrl('/plans/team'), { cache: 'no-store', signal })
    if (!res.ok) return []
    const raw: unknown = await res.json()
    return Array.isArray(raw)
      ? purchasableTeamTiers(
          raw.map((row) => normalizePlan(row, true)).filter((p): p is Plan => p != null),
        )
      : []
  } catch {
    return []
  }
}

/**
 * Single shared fault-isolated loader for `GET /plans/payg`.
 * Returns both the PAYG config (null when top-ups are disabled) and the
 * admin-editable Add-on plans section blurb (independent of PAYG status).
 */
export async function fetchPublicPlanSettings(options?: {
  signal?: AbortSignal
  revalidate?: number
}): Promise<PublicPlanSettings> {
  if (isDevMockSessionEnabled()) {
    return {
      payg: {
        enabled: DEV_MOCK_PAYG.enabled,
        creditsPerDollar: DEV_MOCK_PAYG.creditsPerDollar,
        minTopupCents: DEV_MOCK_PAYG.minTopupCents,
        description: DEV_MOCK_PAYG.description,
      },
      addonDescription: DEV_MOCK_PAYG.addonDescription,
    }
  }
  try {
    const init: RequestInit & { next?: { revalidate: number } } =
      options?.revalidate != null
        ? { next: { revalidate: options.revalidate }, signal: options.signal }
        : { cache: 'no-store', signal: options?.signal }
    const res = await fetch(apiUrl('/plans/payg'), init)
    if (!res.ok) return { payg: null, addonDescription: null }
    const raw: unknown = await res.json()
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return { payg: null, addonDescription: null }
    }
    const info = raw as Record<string, unknown>
    const rate = info.creditsPerDollar
    const minTopupCents =
      typeof info.minTopupCents === 'number' && Number.isFinite(info.minTopupCents)
        ? info.minTopupCents
        : 100
    const payg: PublicPaygInfo | null =
      typeof rate === 'number' && Number.isFinite(rate) && rate > 0
        ? {
            enabled: info.enabled !== false,
            creditsPerDollar: rate,
            minTopupCents,
            description:
              typeof info.description === 'string' && info.description.trim()
                ? info.description.trim()
                : null,
          }
        : null
    const addonDescription =
      typeof info.addonDescription === 'string' && info.addonDescription.trim()
        ? info.addonDescription.trim()
        : null
    return { payg, addonDescription }
  } catch {
    return { payg: null, addonDescription: null }
  }
}

// Pure mapping from a backend Plan to the props the Plans page renders.
// Prices come from the backend (priceCents) — never hardcoded here.
export function toPlanView(plan: Plan): PlanView {
  const tier = planTier(plan)
  const isFree = tier === 0 && !isAddonPlan(plan)
  const isEnterprise = isContactSalesPlan(plan)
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
 * custom-priced, contact-sales, non-monthly cycle, or a non-positive price).
 *
 * Reads the admin-configured `displayDiscountPercent` from the plan row first.
 * Falls back to `PROMO_DISCOUNT_PERCENT` ONLY when `displayDiscountPercent` is
 * strictly `undefined` (a payload from an older backend that predates the field);
 * an explicit `null` or `0` from the DB disables the promo treatment cleanly.
 */
export function planPromo(
  plan: Plan,
  interval: BillingInterval = 'monthly',
): PlanPromo | null {
  if (interval !== 'monthly') return null
  const tier = planTier(plan)
  if ((tier === 0 && !isAddonPlan(plan)) || isContactSalesPlan(plan)) return null
  if (!(plan.priceCents > 0)) return null

  const percent =
    plan.displayDiscountPercent !== undefined
      ? plan.displayDiscountPercent
      : PROMO_DISCOUNT_PERCENT
  if (percent == null || percent <= 0 || percent >= 100) return null

  const keep = (100 - percent) / 100
  const anchorCents = Math.round(plan.priceCents / keep / 100) * 100
  if (anchorCents <= plan.priceCents) return null
  return { percent, priceCents: plan.priceCents, anchorCents }
}

/**
 * Fallback inclusion bullets for a public Add-on plan when the admin has not
 * authored custom marketing `benefits`. Shared by both `/plans` and the
 * homepage pricing strip so dynamic add-on cards never render blank.
 */
export function defaultAddonFeatures(plan: Plan): PlanBenefit[] {
  if (!isAddonPlan(plan)) return []
  const limits = (plan.limits ?? {}) as {
    creditsPerPeriod?: number | null
    features?: Record<string, { enabled?: boolean } | undefined> | null
  }
  const out: PlanBenefit[] = []
  const credits =
    typeof limits.creditsPerPeriod === 'number' &&
    Number.isFinite(limits.creditsPerPeriod) &&
    limits.creditsPerPeriod > 0
      ? limits.creditsPerPeriod
      : null
  if (credits != null) {
    out.push({
      text: `${credits.toLocaleString('en-US')} dedicated credits / 30 days`,
      included: true,
    })
  }
  out.push({
    text: 'Buy standalone (no paid base plan required) or stack with any base plan',
    included: true,
  })
  const restricted = (plan.restrictedModels ?? []).filter((m) => m.name.trim().length > 0)
  if (restricted.length > 0) {
    const names = restricted.slice(0, 2).map((m) => m.name.trim())
    const suffix = restricted.length > 2 ? ` +${restricted.length - 2} more` : ''
    const requiresPolicy = restricted.some((m) => m.requiresPolicyAcceptance === true)
    out.push({
      text: requiresPolicy
        ? `Includes ${names.join(', ')}${suffix} — no manual approval (one-time policy acceptance applies)`
        : `Includes ${names.join(', ')}${suffix} — no manual approval request needed`,
      included: true,
    })
  }
  if (limits.features?.api_access?.enabled) {
    out.push({ text: 'API access included', included: true })
  }
  return out
}

export interface VisiblePlanModel {
  id: string
  name: string
  restricted: boolean
}

/**
 * Combine a plan's standard hosted models (from `GET /plans/models`) with its
 * public requestable restricted models (from `plan.restrictedModels`), deduplicated
 * by model id. Ensures restricted-only Add-on plans list their actual models in
 * the pricing comparison table rather than an em dash.
 */
export function planVisibleHostedModels(
  plan: Pick<Plan, 'code' | 'restrictedModels'>,
  planModels: Record<string, ReadonlyArray<{ id: string; name: string }>> | null | undefined,
): VisiblePlanModel[] {
  const seen = new Set<string>()
  const out: VisiblePlanModel[] = []
  for (const m of planModels?.[plan.code] ?? []) {
    if (!m.id || seen.has(m.id)) continue
    seen.add(m.id)
    out.push({ id: m.id, name: m.name, restricted: false })
  }
  for (const rm of plan.restrictedModels ?? []) {
    if (!rm.id || seen.has(rm.id)) continue
    seen.add(rm.id)
    out.push({ id: rm.id, name: rm.name, restricted: true })
  }
  return out
}
