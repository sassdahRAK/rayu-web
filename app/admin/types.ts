// Shared response types for the admin pages (mirror the backend payloads).

import type { InvoiceDetail } from '@/lib/billingApi'
import {
  normalizeBillingOptions,
  type BillingInterval,
  type PlanBillingOption,
  type PlanKind,
  type PlanVisibility,
} from '@/lib/plans'

export interface AdminUser {
  id: number
  email: string | null
  displayName: string | null
  role: string
  status: string
  createdAt: string
  lastActiveAt: string | null
  // --- Enriched columns (GET /admin/users) ---------------------------------
  // Optional because other endpoints return the bare `users` row.
  emailVerified?: boolean
  planCode?: string | null
  planName?: string | null
  planPriceCents?: number | null
  currentPeriodEnd?: string | null
  /** Pay-as-you-go balance, computed the same way getTopupBalance computes it. */
  topupBalance?: number
  lifetimeSpendCents?: number
  paidPaymentCount?: number
  activeApiKeys?: number
}

/**
 * Sort orders the users list supports.
 *
 * There is no "lifetime spend" option on purpose: ordering by a SUM over a relation
 * is not expressible in the query layer, and offering it client-side would sort one
 * page while implying it sorted everything — the same class of mistake as the status
 * filter this list used to have. The CSV export is sorted by spend across the whole
 * filtered set instead.
 */
export const USER_SORTS = [
  { value: 'recent', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'active', label: 'Recently active' },
  { value: 'email', label: 'Email A–Z' },
  { value: 'payments', label: 'Most payments' },
] as const

export interface UserList {
  items: AdminUser[]
  total: number
  page: number
  pageSize: number
}

export interface AdminUserSubscriptionItem {
  id: number
  slotKey: string
  planKind: PlanKind
  planCode: string
  planName: string
  priceCents: number
  status: string
  cancelAtPeriodEnd: boolean
  billingRail: string
  billingInterval: string
  billingMonths: number
  startedAt: string
  currentPeriodStart: string | null
  currentPeriodEnd: string | null
  creditCycleEnd: string | null
  credits: {
    allocated: number
    used: number
    remaining: number
  }
}

export interface AdminUserIdentityVerification {
  status: 'verified' | 'revoked'
  verifiedAt: string | null
  expiresAt: string | null
  revokedAt: string | null
  revokedReason: string | null
}

export interface AdminUserTeamSummary {
  organizationId: number
  name: string
  slug: string
  status: string
  funding: string
  ssoDomain: string | null
  role: 'admin' | 'member'
  isOwner: boolean
  canManagePlan: boolean
  billingSource: string
  plan: { code: string; name: string; priceCents: number } | null
  subscription: {
    status: string
    billingInterval: string
    billingMonths: number
    startedAt: string
    currentPeriodEnd: string | null
    creditCycleEnd: string | null
  } | null
  credits: {
    total: number
    extra: number
    used: number
    remaining: number
    periodEnd: string | null
  }
}

export interface UserDetail {
  user: AdminUser & { avatarUrl: string | null }
  plan: { code: string; name: string; priceCents: number } | null
  subscription: {
    id: number
    slotKey?: string
    status: string
    startedAt: string
    currentPeriodEnd: string | null
    cancelAtPeriodEnd?: boolean
    billingInterval?: string
    billingMonths?: number
  } | null
  subscriptions?: AdminUserSubscriptionItem[]
  team?: AdminUserTeamSummary | null
  identityVerification?: AdminUserIdentityVerification | null
}

export interface PaymentItem {
  id: number
  userEmail?: string | null
  planCode: string | null
  provider: string
  amountCents: number
  currency: string
  /** 'pending' | 'paid' | 'failed' | 'refunded' | 'canceled' | 'expired'. */
  status: string
  externalRef: string | null
  createdAt: string
  paidAt: string | null
  // --- Correlation and detail (per-user payment history) --------------------
  // All optional because the global payments list returns a narrower shape.
  /** KHQR correlation key. Null on Stripe rows. */
  md5?: string | null
  promoCodeId?: number | null
  discountCents?: number
  /** Card tax frozen at checkout (Dodo/Visa rail only). Absent/0 on other rails. */
  taxCents?: number
  /** True when this payment bought a TEAM tier (`team_plans`), not a personal one. */
  isTeamPlan?: boolean
  /** Set when this payment bought an ORG subscription; null for personal. */
  organizationId?: number | null
  organizationName?: string | null
  /** Card-rail processor ids. All null for Bakong/ABA/promo rows. */
  stripePaymentIntentId?: string | null
  stripeChargeId?: string | null
  stripeCheckoutSessionId?: string | null
  /** Dodo card-rail payment id. Null on non-Dodo rows. */
  dodoPaymentId?: string | null
  /** Dodo manual-review flag (e.g. 'paid_after_cancel'). Null when clean. */
  reviewReason?: string | null
  expiresAt?: string | null
  // --- Receipt correlation --------------------------------------------------
  // Both null until the payment has settled and an invoice row was generated.
  // The admin Receipt download is keyed off `invoiceId`.
  invoiceId?: number | null
  invoiceNumber?: string | null
}

export interface FeatureEntitlement {
  enabled: boolean
  limit?: number | null
}

/** A single marketing bullet on the public pricing page. */
export interface PlanBenefitView {
  text: string
  included: boolean
}

/**
 * The `limits` JSON of one plan, as the admin editor sees it.
 *
 * Mirrors the shared `AdminPlanView.limits` contract exactly. The weekly PACING
 * cap is whole credits; the session window is a PERCENTAGE of that week (stored
 * as a percentage so it keeps its share when the week is retuned).
 */
export interface PlanLimitsView {
  admission?: { priority?: string; requestsPerMinute?: number | null; maxConcurrentRequests?: number | null }

  creditsPerPeriod?: number | null
  creditsPerWeek?: number | null
  creditsPer5hPercent?: number | null
  maxDailyTurns?: number | null
  topUpEnabled?: boolean
  features?: Record<string, FeatureEntitlement>
}

export type PlanModalityKey = 'ocr' | 'image' | 'video' | 'audio' | 'media'

export interface PlanModalityAccessMap {
  ocr: string[]
  image: string[]
  video: string[]
  audio: string[]
  media: string[]
}

export interface ModalityCatalogItem {
  code: string
  label: string
  provider: string | null
  operation: string | null
  mediaType: string | null
  enabled: boolean
  allPlans: boolean
  allowedPlanCodes: string[]
}

export interface ModalityCatalogs {
  ocr: ModalityCatalogItem[]
  image: ModalityCatalogItem[]
  video: ModalityCatalogItem[]
  audio: ModalityCatalogItem[]
  media: ModalityCatalogItem[]
}

export interface PlanAssignedUserSummary {
  userId: number
  email: string | null
  displayName: string | null
  note: string | null
  createdAt: string
}

export interface PlanAssignedOrgSummary {
  organizationId: number
  slug: string
  name: string
  note: string | null
  createdAt: string
}

export interface PlanUsageCounts {
  activeSubscriptions: number
  totalReferences: number
}

/**
 * One row of `GET /admin/plans` (the shared `AdminPlanView`). Sorted by `tier`
 * ascending by the backend; `tier` is NaN when an older backend omits the ladder
 * (the page then falls back to sorting by price and shows no inheritance locks).
 */
export type { PlanKind }

export interface PlanAdminView {
  code: string
  name: string
  /** Ladder position: free 0, basic 1, pro 2, pro_plus 3, max 4, team 5, team_plus 6, team_max 7, enterprise 100. */
  tier: number
  isTeamPlan: boolean
  isSystem: boolean
  visibility: PlanVisibility
  planKind: PlanKind
  stackGroup: string | null
  slotKey: string
  strictModelSelection: boolean
  bypassIdentityVerification: boolean
  inheritLowerTier: boolean
  admissionPriority: string | null
  priceCents: number
  /** Admin-set card tax for Visa/Mastercard (Dodo) checkouts, in basis points (1000 = 10%). */
  cardTaxBps?: number
  availability: string
  seatCredits: number | null
  description: string | null
  benefits: unknown
  isFeatured: boolean
  badgeText: string | null
  displayDiscountPercent: number | null
  contactSales: boolean
  ctaLabel: string | null
  ctaUrl: string | null
  billingOptions: PlanBillingOption[]
  limits: PlanLimitsView
  models: string[]
  restrictedModels: string[]
  modalityModels: PlanModalityAccessMap
  /** Features materialized from a lower tier, keyed by feature: the lower plan's code. */
  inheritedFrom: Record<string, string | null>
  assignedUsers: PlanAssignedUserSummary[]
  assignedOrganizations: PlanAssignedOrgSummary[]
  usageCounts: PlanUsageCounts
}

/** A hosted model as it appears in the plan model-access checklist. */
export interface PlanModelOption {
  code: string
  label: string
  provider: string
  enabled: boolean
  subagentTiers?: string[] | null
  accessMode?: 'public' | 'restricted'
  modelType?: 'general' | 'assignment'
  requestable?: boolean
  identityVerificationMode?: 'none' | 'optional' | 'required'
  policyTitle?: string | null
  policyRiskLevel?: string | null
  requiresPolicyAcceptance?: boolean
}

export interface AddonPlansFlagState {
  effectiveEnabled: boolean
  dbEnabled: boolean
  envOverride: 'true' | 'false' | null
}

/** Response of GET /admin/plans. `plans` is sorted by `tier` ascending. */
export interface PlansResponse {
  addonPlansEnabled?: boolean
  addonPlansFlag?: AddonPlansFlagState
  catalog: FeatureCatalogItem[]
  models: PlanModelOption[]
  modalityCatalogs: ModalityCatalogs
  plans: PlanAdminView[]
}

/** Response of GET /admin/plans/:code/preview and POST /admin/plans/preview. */
export interface AdminPlanPreview {
  code: string
  name: string
  description?: string | null
  planKind: PlanKind
  slotKey: string
  stackGroup: string | null
  visibility: PlanVisibility
  availability: string
  isTeamPlan: boolean
  inheritLowerTier: boolean
  strictModelSelection: boolean
  bypassIdentityVerification: boolean
  priceCents: number
  billingOptions: PlanBillingOption[]
  limits: {
    creditsPerPeriod: number | null
    creditsPerWeek: number | null
    creditsPer5hPercent: number | null
    maxDailyTurns: number | null
    topUpEnabled: boolean
  }
  features: Record<string, FeatureEntitlement>
  eligibleCustomers: {
    scope: 'public' | 'private'
    summary: string
    assignedUsersCount: number
    assignedOrganizationsCount: number
    assignedUsers: Array<{ userId: number; email: string | null; displayName: string | null }>
    assignedOrganizations: Array<{ organizationId: number; slug: string; name: string }>
  }
  generalChatModels: {
    explicit: Array<{ code: string; label: string; provider: string; enabled: boolean }>
    inherited: Array<{
      code: string
      label: string
      provider: string
      enabled: boolean
      fromPlanCode: string
      fromPlanName: string
    }>
    totalCount: number
  }
  restrictedChatModels: Array<{
    code: string
    label: string
    provider: string
    enabled: boolean
    requestable: boolean
    policyTitle: string | null
    policyVersion: number | null
    policyRiskLevel: string | null
    requiresPolicyAcceptance: boolean
    identityVerificationMode: string
    idVerificationBypassed: boolean
    approvalBypassed: true
  }>
  modalityModels: {
    strictMode: boolean
    ocr: Array<{ code: string; label: string; enabled: boolean; source: 'explicit' | 'all_plans' }>
    image: Array<{ code: string; label: string; enabled: boolean; source: 'explicit' | 'all_plans' }>
    video: Array<{ code: string; label: string; enabled: boolean; source: 'explicit' | 'all_plans' }>
    audio: Array<{ code: string; label: string; enabled: boolean; source: 'explicit' | 'all_plans' }>
    media: Array<{ code: string; label: string; enabled: boolean; source: 'explicit' | 'all_plans' }>
  }
  addonPlansFeatureEnabled: boolean
  warnings: string[]
}

export type { BillingInterval, PlanBillingOption, PlanVisibility }

function finiteNumberOrNull(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

function stringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
}

/** The benefit bullets of a plan, tolerating both the old and new payload shapes. */
export function planBenefits(benefits: unknown): PlanBenefitView[] {
  if (!Array.isArray(benefits)) return []
  return benefits
    .map((b) => {
      if (typeof b === 'string') return { text: b, included: true }
      if (b && typeof b === 'object') {
        const row = b as Record<string, unknown>
        return {
          text: typeof row.text === 'string' ? row.text : '',
          included: row.included !== false,
        }
      }
      return null
    })
    .filter((b): b is PlanBenefitView => b !== null)
}

/**
 * Coerce one `GET /admin/plans` row into {@link PlanAdminView}.
 *
 * Accepts both the unified-catalogue payload (`limits`, `models`, `tier`,
 * `isTeamPlan`, `inheritedFrom`) and the older flat row (`creditsPerPeriod`,
 * `allowedModelCodes`, no ladder). Missing ladder fields degrade gracefully:
 * `tier` becomes NaN (sort by price), `isTeamPlan` is inferred from the code,
 * and no feature is locked.
 */
export function normalizeAdminPlan(raw: unknown): PlanAdminView {
  const row = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const limitsRaw = (
    row.limits && typeof row.limits === 'object' ? row.limits : {}
  ) as Record<string, unknown>
  const pick = (key: string): unknown =>
    limitsRaw[key] !== undefined ? limitsRaw[key] : row[key]

  const featuresRaw = (
    limitsRaw.features && typeof limitsRaw.features === 'object'
      ? limitsRaw.features
      : row.features && typeof row.features === 'object'
        ? row.features
        : {}
  ) as Record<string, unknown>
  const features: Record<string, FeatureEntitlement> = {}
  for (const [key, value] of Object.entries(featuresRaw)) {
    const ent = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>
    features[key] = {
      enabled: ent.enabled === true,
      limit: finiteNumberOrNull(ent.limit),
    }
  }

  const inheritedRaw = (
    row.inheritedFrom && typeof row.inheritedFrom === 'object' ? row.inheritedFrom : {}
  ) as Record<string, unknown>
  const inheritedFrom: Record<string, string | null> = {}
  for (const [key, value] of Object.entries(inheritedRaw)) {
    inheritedFrom[key] =
      typeof value === 'string' && value ? value : null
  }
  // An inherited feature is enabled BY the lower tier it comes from; make sure
  // the editor shows it checked even if a payload omitted it from `features`.
  for (const [key, source] of Object.entries(inheritedFrom)) {
    if (!source) continue
    features[key] = { enabled: true, limit: features[key]?.limit ?? null }
  }

  const code = typeof row.code === 'string' ? row.code : ''
  const tier =
    typeof row.tier === 'number' && Number.isFinite(row.tier) ? row.tier : NaN
  const isTeamPlan =
    typeof row.isTeamPlan === 'boolean'
      ? row.isTeamPlan
      : code.startsWith('team') || (Number.isFinite(tier) && tier >= 5 && tier < 100)
  const priceCents = finiteNumberOrNull(row.priceCents) ?? 0
  const modalityRaw =
    row.modalityModels && typeof row.modalityModels === 'object'
      ? (row.modalityModels as Record<string, unknown>)
      : {}
  const usageRaw =
    row.usageCounts && typeof row.usageCounts === 'object'
      ? (row.usageCounts as Record<string, unknown>)
      : {}

  const planKind: PlanKind = row.planKind === 'addon' ? 'addon' : 'base'
  const stackGroup = typeof row.stackGroup === 'string' && row.stackGroup ? row.stackGroup : null
  const slotKey =
    typeof row.slotKey === 'string' && row.slotKey
      ? row.slotKey
      : planKind === 'addon'
        ? stackGroup
          ? `addon_group:${stackGroup}`
          : `addon:${code}`
        : 'base'

  return {
    code,
    name: typeof row.name === 'string' ? row.name : code,
    tier,
    isTeamPlan,
    isSystem: row.isSystem === true || code === 'free',
    visibility: row.visibility === 'private' ? 'private' : 'public',
    planKind,
    stackGroup,
    slotKey,
    strictModelSelection: row.strictModelSelection === true,
    bypassIdentityVerification: row.bypassIdentityVerification === true,
    inheritLowerTier:
      planKind === 'addon'
        ? false
        : typeof row.inheritLowerTier === 'boolean'
          ? row.inheritLowerTier
          : Number.isFinite(tier) && tier < 100 && row.visibility !== 'private',
    admissionPriority: typeof row.admissionPriority === 'string' ? row.admissionPriority : null,
    priceCents,
    cardTaxBps: finiteNumberOrNull(row.cardTaxBps) ?? 0,
    availability: typeof row.availability === 'string' ? row.availability : 'active',
    seatCredits: finiteNumberOrNull(row.seatCredits ?? limitsRaw.seatCredits),
    description: typeof row.description === 'string' ? row.description : null,
    benefits: row.benefits ?? null,
    isFeatured: row.isFeatured === true,
    badgeText: typeof row.badgeText === 'string' ? row.badgeText : null,
    displayDiscountPercent: finiteNumberOrNull(row.displayDiscountPercent),
    contactSales:
      typeof row.contactSales === 'boolean'
        ? row.contactSales
        : planKind !== 'addon' && Number.isFinite(tier) && tier >= 100,
    ctaLabel: typeof row.ctaLabel === 'string' ? row.ctaLabel : null,
    ctaUrl: typeof row.ctaUrl === 'string' ? row.ctaUrl : null,
    billingOptions: normalizeBillingOptions(row.billingOptions, priceCents),
    limits: {
      admission: limitsRaw.admission && typeof limitsRaw.admission === 'object' ? limitsRaw.admission as NonNullable<PlanLimitsView['admission']> : undefined,
      creditsPerPeriod: finiteNumberOrNull(pick('creditsPerPeriod')),
      creditsPerWeek: finiteNumberOrNull(pick('creditsPerWeek')),
      creditsPer5hPercent: finiteNumberOrNull(pick('creditsPer5hPercent')),
      maxDailyTurns: finiteNumberOrNull(pick('maxDailyTurns')),
      topUpEnabled: pick('topUpEnabled') === true,
      features,
    },
    models: stringArray(row.models !== undefined ? row.models : row.allowedModelCodes),
    restrictedModels: stringArray(row.restrictedModels),
    modalityModels: {
      ocr: stringArray(modalityRaw.ocr),
      image: stringArray(modalityRaw.image),
      video: stringArray(modalityRaw.video),
      audio: stringArray(modalityRaw.audio),
      media: stringArray(modalityRaw.media),
    },
    inheritedFrom,
    assignedUsers: Array.isArray(row.assignedUsers)
      ? (row.assignedUsers as PlanAssignedUserSummary[])
      : [],
    assignedOrganizations: Array.isArray(row.assignedOrganizations)
      ? (row.assignedOrganizations as PlanAssignedOrgSummary[])
      : [],
    usageCounts: {
      activeSubscriptions: finiteNumberOrNull(usageRaw.activeSubscriptions) ?? 0,
      totalReferences: finiteNumberOrNull(usageRaw.totalReferences) ?? 0,
    },
  }
}

const EMPTY_MODALITY_CATALOGS: ModalityCatalogs = {
  ocr: [],
  image: [],
  video: [],
  audio: [],
  media: [],
}

/**
 * Read `GET /admin/plans`. The unified catalogue returns
 * `{ catalog, models, modalityCatalogs, plans }`; a bare `AdminPlanView[]` (or
 * a `{ plans }` wrapper) is also accepted. When the feature/model catalog is
 * absent it is derived from the loaded plans so the editor still renders and
 * can save.
 */
export function readPlansResponse(body: unknown): PlansResponse {
  const wrapper =
    body && typeof body === 'object' && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null
  const rawPlans = Array.isArray(body)
    ? body
    : Array.isArray(wrapper?.plans)
      ? (wrapper!.plans as unknown[])
      : []
  const plans = rawPlans.map(normalizeAdminPlan)

  const catalog = Array.isArray(wrapper?.catalog)
    ? (wrapper!.catalog as FeatureCatalogItem[])
    : deriveFeatureCatalog(plans)
  const models = Array.isArray(wrapper?.models)
    ? (wrapper!.models as PlanModelOption[])
    : deriveModelOptions(plans)
  const rawMod =
    wrapper?.modalityCatalogs && typeof wrapper.modalityCatalogs === 'object'
      ? (wrapper.modalityCatalogs as Partial<ModalityCatalogs>)
      : null
  const modalityCatalogs: ModalityCatalogs = rawMod
    ? {
        ocr: Array.isArray(rawMod.ocr) ? rawMod.ocr : [],
        image: Array.isArray(rawMod.image) ? rawMod.image : [],
        video: Array.isArray(rawMod.video) ? rawMod.video : [],
        audio: Array.isArray(rawMod.audio) ? rawMod.audio : [],
        media: Array.isArray(rawMod.media) ? rawMod.media : [],
      }
    : EMPTY_MODALITY_CATALOGS

  const rawFlag =
    wrapper?.addonPlansFlag && typeof wrapper.addonPlansFlag === 'object'
      ? (wrapper.addonPlansFlag as Partial<AddonPlansFlagState>)
      : null
  const addonPlansEnabled = rawFlag?.effectiveEnabled === true || wrapper?.addonPlansEnabled === true
  const addonPlansFlag: AddonPlansFlagState = rawFlag
    ? {
        effectiveEnabled: rawFlag.effectiveEnabled === true,
        dbEnabled: rawFlag.dbEnabled === true,
        envOverride:
          rawFlag.envOverride === 'true' || rawFlag.envOverride === 'false'
            ? rawFlag.envOverride
            : null,
      }
    : {
        effectiveEnabled: addonPlansEnabled,
        dbEnabled: addonPlansEnabled,
        envOverride: null,
      }

  return {
    addonPlansEnabled,
    addonPlansFlag,
    catalog,
    models,
    modalityCatalogs,
    plans,
  }
}

/** The plan rows of `GET /admin/plans`, for callers that only need codes/names. */
export function readPlanList(body: unknown): PlanAdminView[] {
  return readPlansResponse(body).plans
}

function deriveFeatureCatalog(plans: PlanAdminView[]): FeatureCatalogItem[] {
  const out = new Map<string, FeatureCatalogItem>()
  for (const plan of plans) {
    for (const [key, ent] of Object.entries(plan.limits.features ?? {})) {
      const existing = out.get(key)
      out.set(key, {
        key,
        label: existing?.label ?? key.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
        description: existing?.description ?? '',
        supportsLimit: (existing?.supportsLimit ?? false) || ent.limit != null,
      })
    }
  }
  return [...out.values()]
}

function deriveModelOptions(plans: PlanAdminView[]): PlanModelOption[] {
  const codes = new Set<string>()
  for (const plan of plans) for (const code of plan.models) codes.add(code)
  return [...codes].sort().map((code) => ({
    code,
    label: code,
    provider: 'hosted',
    enabled: true,
  }))
}

export interface FeatureCatalogItem {
  key: string
  label: string
  description: string
  supportsLimit: boolean
}

/** The account a promo code is linked to (the referral owner). */
export interface PromoOwner {
  id: number
  email: string | null
  displayName: string | null
  status: string
}

// Admin promo/discount code (mirrors the backend PromoCode model).
export interface PromoCode {
  id: number
  code: string
  description: string | null
  discountType: 'percent' | 'fixed'
  discountValue: number
  appliesToPlans: string[] | null // null/[] = all plans
  maxRedemptions: number | null // null = unlimited
  usedCount: number
  startsAt: string | null
  endsAt: string | null
  active: boolean
  createdAt: string
  updatedAt: string
  // --- Linked-account referral rewards --------------------------------------
  ownerUserId: number | null
  ownerRewardCredits: number
  redeemerRewardCredits: number
  owner: PromoOwner | null
  /** Sum of owner rewards actually granted from applied redemptions. */
  ownerCreditsEarned: number
  /** Shareable plan-checkout link, e.g. https://rayucode.com/plans?promo=CODE */
  shareUrl: string
}

export interface AdminAnalytics {
  totals: {
    totalUsers: number
    activeUsers24h: number
    activeUsers7d: number
    activeUsers30d: number
  }
  statusBreakdown: { active: number; suspended: number; banned: number }
  planDistribution: Array<{ code: string; name: string; priceCents: number; users: number }>
  paidVsFree: { free: number; paid: number }
  revenue: {
    totalCents: number
    paidCount: number
    byMonth: Array<{ month: string; cents: number; count: number }>
  }
  signupsByDay: Array<{ date: string; count: number }>
  activeByDay: Array<{ date: string; count: number }>
  usageByProvider: Array<{ provider: string; count: number }>
  usageByTool: Array<{ tool: string; count: number }>
  usageByProduct: Array<{
    product: string
    requests: number
    failures: number
    uniqueUsers: number
    credits: number
  }>
  usageByProductAuth: Array<{
    product: string
    authMethod: string
    routeMode: string
    requests: number
    failures: number
    uniqueUsers: number
    credits: number
  }>
  mostUsedProduct: { product: string; requests: number } | null
  profit: {
    revenueCents: number
    aiCostCents: number
    marginCents: number
    creditsConsumed: number
  }
  creditsByModel: Array<{ modelCode: string; credits: number; costCents: number }>
  topUsers: Array<{ id: number; email: string | null; displayName: string | null; count: number }>
  topComputeUsers?: Array<{
    id: number
    email: string | null
    displayName: string | null
    requests: number
    totalTokens: number
    credits: number
    realCostUsd: number
  }>
  canceledSubscriptions: number
}

export interface FeedbackItem {
  id: number
  type: string
  /** Which RayuCode product submitted the feedback. */
  source: 'cli' | 'vscode' | 'studio' | 'web'
  message: string
  rating: number | null
  createdAt: string
  userId: number
  userEmail: string | null
  userName: string | null
}

/**
 * A public landing-page testimonial (mirrors the backend LandingTestimonial row).
 *
 * `active` rows render between Roadmap and Pricing on the public site, ordered by
 * `sortOrder` ASC then `createdAt` ASC. The public endpoint only exposes the five
 * display fields; the admin surface sees the full row.
 */
export interface LandingTestimonial {
  id: number
  quote: string
  authorName: string
  authorRole: string | null
  rating: number | null
  sortOrder: number
  active: boolean
  createdAt: string
  updatedAt: string
}

// --- Pop messages (admin-authored site announcements) -----------------------

/** Who a pop message is shown to. */
export type PopMessageAudience = 'anonymous' | 'authenticated' | 'selected'

/** Product surfaces eligible to receive a pop message. */
export type PopMessageProduct = 'web' | 'cli' | 'desktop' | 'vscode'

/** Visual accent of the popup. */
export type PopMessageTone = 'info' | 'success' | 'warning' | 'danger'

/**
 * A pop message as the admin list returns it. Timestamps are ISO strings (the API
 * serializes Dates over JSON); `recipientCount` is the number of explicitly
 * targeted users and is only populated by the list endpoint.
 */
export interface PopMessageRow {
  id: number
  title: string | null
  body: string
  tone: PopMessageTone
  audience: PopMessageAudience
  products: PopMessageProduct[]
  ctaLabel: string | null
  ctaUrl: string | null
  imageUrl: string | null
  priority: number
  active: boolean
  startsAt: string | null
  endsAt: string | null
  createdAt: string
  updatedAt: string
  recipientCount: number
}

/** One explicitly targeted user (audience = 'selected'). */
export interface PopMessageRecipient {
  userId: number
  email: string | null
  displayName: string | null
}

/** GET /admin/pop-messages/:id — the row plus its recipient set. */
export type PopMessageDetail = PopMessageRow & { recipients: PopMessageRecipient[] }

/** Response of GET /admin/pop-messages. */
export interface PopMessageList {
  items: PopMessageRow[]
  total: number
  page: number
  pageSize: number
}

// --- Admin audit trail -------------------------------------------------------

/**
 * A party named by an audit row.
 *
 * `deleted` is true when the id no longer resolves to a live `users` row. That is
 * expected, not an error: `admin_audit_log` has no foreign keys precisely so a row
 * outlives the accounts it names, and `email` then falls back to the snapshot the
 * backend stored at write time.
 */
export interface AuditParty {
  id: number
  email: string | null
  displayName: string | null
  deleted: boolean
}

export interface AuditEntry {
  id: number
  /** Dotted verb, e.g. 'user.status.set', 'credits.grant'. Filtered by prefix. */
  action: string
  targetType: string
  targetId: string | null
  reason: string | null
  /** Field-level diff. `null` on a create (nothing before) or a pure read. */
  before: unknown
  after: unknown
  ip: string | null
  userAgent: string | null
  createdAt: string
  actor: AuditParty
  /** null when the action had no single user subject (e.g. a bulk status change). */
  target: AuditParty | null
}

/** Response of GET /admin/audit and GET /admin/users/:id/audit. */
export interface AuditList {
  items: AuditEntry[]
  total: number
  page: number
  pageSize: number
}

/** Filters accepted by GET /admin/audit. `action` matches by PREFIX. */
export interface AuditFilters {
  actorUserId?: number
  targetUserId?: number
  action?: string
  targetType?: string
  from?: string
  to?: string
}

/**
 * The action-prefix groups offered in the audit filter.
 *
 * Prefixes, not exact verbs: picking "Credits" must return grant, deduct and
 * compensate together, because an operator auditing money does not want to
 * enumerate verbs one at a time.
 */
export const AUDIT_ACTION_GROUPS = [
  { value: 'studio', label: 'Studio' },
  { value: '', label: 'All actions' },
  { value: 'user', label: 'Users & moderation' },
  { value: 'credits', label: 'Credits' },
  { value: 'team_credits', label: 'Team credits' },
  { value: 'team_member_credits', label: 'Team seat credits' },
  { value: 'topup', label: 'Top-ups' },
  { value: 'payment', label: 'Payments' },
  { value: 'plan', label: 'Plans' },
  { value: 'model', label: 'Models' },
  { value: 'model_policy', label: 'Model policies' },
  { value: 'model_access_request', label: 'Model access requests' },
  { value: 'model_prompt_log', label: 'Prompt audit logs' },
  { value: 'media_model', label: 'Media models' },
  { value: 'provider', label: 'Providers & keys' },
  { value: 'promo_code', label: 'Promo codes' },
  { value: 'testimonial', label: 'Testimonials' },
  { value: 'pop_message', label: 'Pop messages' },
  { value: 'settings', label: 'Settings' },
  { value: 'referral_settings', label: 'Referral settings' },
  { value: 'admin_staff', label: 'Admin staff & access' },
  { value: 'admin_session', label: 'Admin live sessions' },
  { value: 'admin_role', label: 'Admin roles' },
  { value: 'admin_superadmin', label: 'Super Admin transfer' },
] as const

/**
 * Actions that move money or destroy an account. Rendered with a danger tone so
 * they stand out from routine catalog edits when skimming the trail.
 */
export const AUDIT_SENSITIVE_ACTIONS = new Set([
  'credits.grant',
  'credits.deduct',
  'credits.compensate',
  'team_credits.grant',
  'team_credits.deduct',
  'team_member_credits.deduct',
  'topup.void',
  'payment.refund_topup',
  'user.delete.anonymize',
  'user.delete.hard',
  'user.status.bulk',
  'admin_staff.kick',
  'admin_session.revoke',
  'admin_staff.remove',
  'admin_staff.reset_2fa',
  'model_policy.delete',
  'model_prompt_log.view',
  'model_prompt_log.review',
  'model_prompt_log.revoke_access',
  'model_prompt_log.export',
  'admin_superadmin.transfer',
])

// --- Per-user credits (GET /admin/users/:id/credits) -------------------------

/**
 * The plan side of a user's credit position.
 *
 * `derived` is always true and is not decoration: the AUTHORITATIVE plan-credit
 * counter lives in the gateway's Redis, keyed by the period's end instant. This
 * figure is re-derived from `credit_ledger` over the period window, which is correct
 * normally but can disagree after a Redis eviction or a gateway restart. A support
 * agent quoting a number needs to know which of the two they are holding.
 */
export interface UserCreditPlan {
  code: string
  name: string
  priceCents: number
  /** null = unlimited. */
  creditsPerPeriod: number | null
  unlimited: boolean
  maxDailyTurns: number | null
  topUpEnabled: boolean
  periodStart: string | null
  periodEnd: string | null
  consumedCredits: number
  consumedBillableTokens: number
  consumedRealCostCents: number
  events: number
  /** null when the plan is unlimited. */
  remainingCredits: number | null
  derived: boolean
  /** false when consumption spans all time because no period could be resolved. */
  periodScoped: boolean
}

/** Where a user's spendable top-up credits came from. */
export interface UserCreditGrantSource {
  source: string
  credits: number
  amountCents: number
  count: number
}

export interface UserCreditTopup {
  /** Authoritative — the same reader the gateway gates requests with. */
  balance: number
  grantedTotal: number
  consumedTotal: number
  bySource: UserCreditGrantSource[]
}

export interface UserCreditGrant {
  id: number
  credits: number
  amountCents: number
  /** 'paid' | 'pending' | 'voided' — only 'paid' counts toward the balance. */
  status: string
  source: string
  paymentId: number | null
  createdAt: string
  /** Set once voided. The row is kept, not deleted, as evidence of the issue. */
  voidedAt: string | null
  voidedReason: string | null
}

export interface UserCreditLedgerRow {
  id: number
  modelCode: string
  inTokens: number
  outTokens: number
  billableTokens: number
  /** The rounded per-row column, kept only for comparison against `credits`. */
  storedCredits: number
  /** Derived from billableTokens — the figure to trust. */
  credits: number
  realCostCents: number
  source: string
  apiKeyId: number | null
  organizationId: number | null
  createdAt: string
}

export interface UserCreditConsumption {
  lifetime: {
    billableTokens: number
    credits: number
    realCostCents: number
    inTokens: number
    outTokens: number
    events: number
  }
  byModel: Array<{
    modelCode: string
    billableTokens: number
    credits: number
    realCostCents: number
    events: number
  }>
  bySource: Array<{
    source: string
    billableTokens: number
    credits: number
    realCostCents: number
    events: number
  }>
  byApiKey: Array<{
    /** null = interactive traffic (CLI or dashboard), not a programmatic key. */
    apiKeyId: number | null
    name: string
    maskedKey: string | null
    status: string | null
    billableTokens: number
    credits: number
    events: number
  }>
  byOrganization: Array<{
    organizationId: number | null
    name: string | null
    slug: string | null
    billableTokens: number
    credits: number
    realCostCents: number
    events: number
  }>
  recent: UserCreditLedgerRow[]
}

/** Response of GET /admin/users/:id/credits. */
export interface UserCredits {
  userId: number
  settings: { baselineCreditsPer1M: number; tokensPerCredit: number }
  plan: UserCreditPlan
  topup: UserCreditTopup
  grants: UserCreditGrant[]
  consumption: UserCreditConsumption
}

/** Human labels for `credit_topups.source`. */
export const GRANT_SOURCE_LABELS: Record<string, string> = {
  purchase: 'Purchased',
  referral: 'Referral signup bonus',
  referral_reward: 'Referral reward',
  admin_grant: 'Admin grant',
  admin_deduction: 'Admin deduction',
  admin_compensation: 'Admin compensation',
  promo_referral: 'Promo code reward (new account)',
  promo_referral_reward: 'Promo code reward (owner)',
}

/**
 * Result of a credit adjustment (grant / deduct / compensate).
 *
 * `clamped` is only ever true for a deduction: asking to remove more credits than
 * the user holds writes only what they hold, so the balance lands on zero instead of
 * leaving a hidden debt that would silently consume their next purchase.
 */
export interface CreditAdjustmentResult {
  topupId: number
  requestedCredits: number
  /** Negative for a deduction. Differs from requested only when clamped. */
  appliedCredits: number
  balanceBefore: number
  balanceAfter: number
  clamped: boolean
  /** Present on a compensation: the ledger charge that was made good. */
  creditLedgerId?: number
}

/** Result of voiding a grant. `voided: false` means the replay was a no-op. */
export interface VoidTopupResult {
  topupId: number
  voided: boolean
  credits: number
  balanceBefore: number
  balanceAfter: number
}

// --- Per-user billing (GET /admin/users/:id/billing) -------------------------

/**
 * One payment rail the user has transacted on.
 *
 * This is what "payment method" means here. No card data is stored anywhere —
 * Stripe sends only the last four digits and none of it is persisted, and
 * Bakong/ABA is a QR transfer with no stored instrument — so the truthful answer to
 * "what can this user pay with" is the set of rails they have actually used.
 */
export interface BillingRail {
  provider: string
  paidCents: number
  paidCount: number
  refundedCents: number
  refundedCount: number
  /** Every attempt, including pending, failed, canceled and expired. */
  attemptedCount: number
}

export interface BillingSubscription {
  id: number
  slotKey?: string
  planKind?: 'base' | 'addon'
  planCode: string
  planName: string
  priceCents: number
  billingInterval?: string
  billingMonths?: number
  status: string
  startedAt: string
  currentPeriodEnd: string | null
  /** NULL throughout v1 — the card rail ships as one-time Checkout payments. */
  stripeSubscriptionId: string | null
  stripeStatus: string | null
  stripeCancelAtPeriodEnd: boolean | null
}

export interface BillingPromoRedemption {
  id: number
  code: string
  discountType: string
  discountValue: number
  planCode: string | null
  paymentId: number | null
  originalCents: number
  discountCents: number
  finalCents: number
  /** 'pending' | 'applied' | 'canceled'. */
  status: string
  createdAt: string
}

/** Response of GET /admin/users/:id/billing. */
export interface UserBilling {
  userId: number
  /** Per-PERSON Stripe Customer, reused across card payments. Null if never paid by card. */
  stripeCustomerId: string | null
  hasCardRail: boolean
  rails: BillingRail[]
  totals: {
    lifetimeSpendCents: number
    refundedCents: number
    netCents: number
    discountCents: number
    paidCount: number
    refundedCount: number
    pendingCount: number
    failedCount: number
    canceledCount: number
    firstPaidAt: string | null
    lastPaidAt: string | null
    byStatus: Record<
      string,
      { cents: number; discountCents: number; count: number }
    >
  }
  subscriptions: BillingSubscription[]
  promoRedemptions: BillingPromoRedemption[]
}

/** Human labels for `payments.provider`. */
export const PAYMENT_RAIL_LABELS: Record<string, string> = {
  aba: 'ABA transfer',
  stripe: 'Card (Stripe)',
  dodo: 'Card (Dodo)',
  promo: 'Promo code ($0)',
}

// --- Per-user access & identity (GET /admin/users/:id/access) ----------------

/**
 * A linked sign-in identity.
 *
 * NOTE what is absent: `Account.accessToken` and `Account.refreshToken` are live
 * upstream OAuth credentials and are excluded at the database query, not stripped
 * after the fact. `providerAccountId` is the provider's subject id — an identifier,
 * not a credential.
 */
export interface AccessAccount {
  id: number
  provider: string
  providerAccountId: string
  expiresAt: string | null
  createdAt: string
  updatedAt: string
}

/**
 * An API key as the admin sees it. `keyHash` — the value the gateway
 * authenticates against — is never returned; `maskedKey` is the display form.
 */
export interface AccessApiKey {
  id: number
  name: string
  maskedKey: string
  /** 'active' | 'revoked'. */
  status: string
  creditLimit: number | null
  allowedModels: unknown
  rateLimitRpm: number | null
  expiresAt: string | null
  lastUsedAt: string | null
  revokedAt: string | null
  createdAt: string
  /** Derived server-side: past its expiry, though still 'active'. */
  expired: boolean
}

export interface AccessTelegram {
  id: number
  chatId: string
  username: string | null
  createdAt: string
}

/** A team seat. `bucketCredits` is what remains, `bucketQuota` the per-period grant. */
export interface AccessMembership {
  id: number
  organizationId: number
  organizationName: string
  organizationSlug: string
  /** 'admin' | 'member'. */
  role: string
  /** 'active' | 'removed' — removal is a status flip so attribution survives. */
  status: string
  bucketCredits: number
  bucketQuota: number
  joinedAt: string
}

export interface AccessReferralSent {
  id: number
  status: string
  refereeId: number
  refereeEmail: string | null
  refereeName: string | null
  refereeCreditsGranted: number
  referrerRewardCredits: number | null
  rewardedPlanCode: string | null
  createdAt: string
  rewardedAt: string | null
}

export interface AccessReferralReceived {
  id: number
  status: string
  referrerId: number
  referrerEmail: string | null
  referrerName: string | null
  refereeCreditsGranted: number
  createdAt: string
  rewardedAt: string | null
}

/** Response of GET /admin/users/:id/access. */
export interface UserAccess {
  userId: number
  identity: {
    emailVerified: boolean
    /** Whether a local password login exists. The hash itself is never returned. */
    hasPassword: boolean
    referralCode: string | null
    /**
     * Session epoch. Non-zero means the account has been force-logged-out at least
     * once; the audit trail records by whom and why.
     */
    tokenVersion: number
  }
  accounts: AccessAccount[]
  apiKeys: AccessApiKey[]
  telegram: AccessTelegram | null
  memberships: AccessMembership[]
  referrals: {
    sent: AccessReferralSent[]
    /** At most one, ever — Referral.refereeId is UNIQUE. */
    received: AccessReferralReceived | null
  }
}

/** Human labels for OAuth `Account.provider`. */
export const IDENTITY_PROVIDER_LABELS: Record<string, string> = {
  google: 'Google',
  github: 'GitHub',
  gitlab: 'GitLab',
  telegram: 'Telegram',
}

// --- Per-user activity (GET /admin/users/:id/activity) -----------------------

/** One labelled bucket in an activity breakdown. */
export interface ActivityBucket {
  label: string
  count: number
}

/**
 * Response of GET /admin/users/:id/activity.
 *
 * Distinct from the credits surface on purpose: `credit_ledger` records what was
 * BILLED, `usage_events` records what was DONE — including tool calls that cost
 * nothing. An account can look idle in the ledger while being busy here.
 */
export interface UserActivity {
  userId: number
  windowDays: number
  joinedAt: string
  lastActiveAt: string | null
  totals: { allTime: number; window: number }
  byProvider: ActivityBucket[]
  byModel: ActivityBucket[]
  /** A null tool is a plain chat turn, labelled as such rather than dropped. */
  byTool: ActivityBucket[]
  bySource: ActivityBucket[]
  /** Continuous series — days with no activity are present as 0. */
  byDay: Array<{ date: string; count: number }>
  recent: Array<{
    id: number
    provider: string
    model: string | null
    tool: string | null
    source: string
    createdAt: string
  }>
}

// --- Lifecycle action results ------------------------------------------------

export interface ForceLogoutResult {
  userId: number
  tokenVersion: number
  /** Restates the scope limit — gateway traffic continues until token expiry. */
  note: string
}

/** `revoked: false` means the key was already revoked; the replay was a no-op. */
export interface RevokeApiKeyResult {
  userId: number
  keyId: number
  revoked: boolean
  name: string
  maskedKey: string
}

/** `changed: false` means the flag already held that value; nothing was written. */
export interface SetEmailVerifiedResult {
  userId: number
  emailVerified: boolean
  changed: boolean
}

/**
 * Result of an admin password reset.
 *
 * `temporaryPassword` is returned EXACTLY ONCE and is stored nowhere in plaintext.
 * It cannot be retrieved again — if it is lost, run the reset a second time.
 */
export interface PasswordResetResult {
  userId: number
  temporaryPassword: string
  tokenVersion: number
  note: string
}

/** A team this user administers. Relevant to deletion — see DeleteUserResult. */
export interface OwnedOrganization {
  id: number
  name: string
  slug: string
  status: string
}

export type DeleteMode = 'anonymize' | 'hard'

/**
 * Result of an account removal.
 *
 * Exactly one of `retained` / `destroyed` is populated, and which one it is IS the
 * outcome: anonymize keeps the financial record and erases personal data, hard
 * delete destroys both.
 */
export interface DeleteUserResult {
  userId: number
  mode: DeleteMode
  deleted: boolean
  /** Populated on anonymize: transaction rows deliberately kept. */
  retained: {
    payments: number
    creditLedger: number
    creditTopups: number
    note: string
  } | null
  /** Populated on hard delete: rows the cascade removed. */
  destroyed: {
    payments: number
    creditLedger: number
    creditTopups: number
    apiKeys: number
  } | null
  /**
   * Teams still administered by this (now anonymized) account. Someone has to
   * reassign them — a team whose admin has no name or address is a support problem
   * waiting to happen.
   */
  ownedOrganizations?: OwnedOrganization[]
}

// Green-forward chart palette aligned to the site theme.
export const CHART_PALETTE = ['#895ef6', '#a582ff', '#36c5ff', '#ffbd2e', '#FF3366', '#9b8cff']

// --- Provider registry -------------------------------------------------------
// The wire format an upstream speaks. The gateway translates its canonical
// Anthropic Messages request into this format, so a provider of ANY of these can
// be added from the dashboard with no client release.
//
// The list is exhaustive over the backend's ALL_PROVIDER_FORMATS
// (rayu-backend src/common/enums.ts): the five chat formats first (unchanged),
// then the OCR, audio, image and video formats. `PROVIDER_FORMATS_BY_KIND`
// scopes which of these a provider of a given kind may use — an `image`
// provider cannot speak `openai_chat`, and the backend refuses the mismatch on
// write, so the dashboard must not offer it either.
//
// `kiro-provider` is deliberately kebab-case (not snake_case like the rest): it
// is a one-off vendor surface for Kiro / AWS CodeWhisperer and is API-key-only —
// the gateway adapter owns the wire protocol and builds every request header.
export const PROVIDER_FORMATS = [
  'anthropic_messages',
  'openai_chat',
  'openai_responses',
  'genai',
  'bedrock_anthropic',
  'kiro-provider',
  'ocr_openai_chat',
  'ocr_anthropic_messages',
  'openai_audio',
  'smean_audio',
  'stt_openai_multipart',
  'stt_smean_multipart',
  'tts_openai_speech',
  'realtime_openai_ws',
  'stt_smean_stream',
  'openai_images',
  'dashscope_multimodal',
  'dashscope_video',
] as const
export type ProviderFormat = (typeof PROVIDER_FORMATS)[number]

/** Which modality a provider serves. `llm` is the DB default for old rows. */
export const PROVIDER_KINDS = ['llm', 'ocr', 'audio', 'image', 'video'] as const
export type ProviderKind = (typeof PROVIDER_KINDS)[number]

export const PROVIDER_KIND_LABELS: Record<ProviderKind, string> = {
  llm: 'Chat (LLM)',
  ocr: 'OCR (document text)',
  audio: 'Audio (speech)',
  image: 'Image generation',
  video: 'Video generation',
}

/**
 * Formats legal for a provider kind — mirrors the backend's FORMATS_BY_KIND.
 * Exhaustive over ProviderKind so a new kind cannot be added without deciding
 * which formats it admits.
 */
export const PROVIDER_FORMATS_BY_KIND: Record<
  ProviderKind,
  readonly ProviderFormat[]
> = {
  llm: ['anthropic_messages', 'openai_chat', 'openai_responses', 'genai', 'bedrock_anthropic', 'kiro-provider'],
  ocr: ['ocr_openai_chat', 'ocr_anthropic_messages'],
  audio: [
    'openai_audio',
    'smean_audio',
    'stt_openai_multipart',
    'stt_smean_multipart',
    'tts_openai_speech',
    'realtime_openai_ws',
    'stt_smean_stream',
  ],
  image: ['openai_images', 'dashscope_multimodal'],
  video: ['dashscope_video'],
}

export const PROVIDER_AUTH_SCHEMES = ['bearer', 'x_api_key', 'x_goog_api_key'] as const
export type ProviderAuthScheme = (typeof PROVIDER_AUTH_SCHEMES)[number]

/** Human labels for the format select. */
export const PROVIDER_FORMAT_LABELS: Record<ProviderFormat, string> = {
  anthropic_messages: 'Anthropic Messages',
  openai_chat: 'OpenAI compatible (chat/completions)',
  openai_responses: 'OpenAI Responses',
  genai: 'Google GenAI (Gemini)',
  bedrock_anthropic: 'AWS Bedrock (Anthropic on bedrock-runtime)',
  'kiro-provider': 'Kiro (AWS CodeWhisperer — API key)',
  ocr_openai_chat: 'OCR — OpenAI compatible (chat/completions)',
  ocr_anthropic_messages: 'OCR — Anthropic Messages',
  openai_audio: 'OpenAI-compatible Audio (STT · TTS · Realtime · Live Translation)',
  smean_audio: 'Smean Speech v2.5 (Batch & Realtime STT)',
  stt_openai_multipart: 'Legacy — STT only (OpenAI /v1/audio/transcriptions)',
  stt_smean_multipart: 'Legacy — STT batch only (Smean /api/v1/speech/transcriptions/)',
  tts_openai_speech: 'Legacy — TTS only (OpenAI /v1/audio/speech)',
  realtime_openai_ws: 'Legacy — Realtime only (OpenAI WebSocket)',
  stt_smean_stream: 'Legacy — STT stream only (Smean HTTP + SSE)',
  openai_images: 'OpenAI compatible (images/generations)',
  dashscope_multimodal: 'DashScope multimodal generation (Qwen Token Plan — generate & edit)',
  dashscope_video: 'DashScope video synthesis (Qwen Token Plan — async task)',
}

/**
 * An admin-managed upstream provider. NOTE there is no apiKey field by design:
 * keys are separate, encrypted provider_api_keys rows managed through
 * /admin/providers/:name/keys, and a secret is never returned by the API.
 */
export interface Provider {
  id: number
  name: string
  label: string
  /**
   * Which modality this provider serves. Optional in the type because it is the
   * newest column: older API responses (and locally-built fixtures) may omit
   * it, and the backend treats an omitted kind on write as `'llm'` — the column
   * default. Read sites should coalesce with `provider.kind ?? 'llm'`.
   */
  kind?: ProviderKind
  format: ProviderFormat
  baseUrl: string
  endpointPath: string | null
  authScheme: ProviderAuthScheme
  supportsReasoning: boolean
  supportsImage: boolean
  enabled: boolean
  /** How many hosted models point at this provider (blocks unsafe deletes). */
  modelCount: number
}

/** Per-provider routing health, reported by the GATEWAY (which holds the keys). */
export interface ProviderHealth {
  providerId: number
  name: string
  format: string
  baseUrl: string
  endpoint: string
  authScheme: string
  /** How many API keys the provider has configured. */
  keyCount: number
  keyPresent: boolean
  /** How many of those keys can serve traffic right now (not cooling/invalid). */
  usableKeys: number
  /** Per-key health, masked — never a secret. */
  keys: ProviderKeyHealth[]
  enabled: boolean
  routable: boolean
  configError?: string
}

/**
 * An API key as the BACKEND stores it: masked only. The secret is write-only —
 * it is accepted once on create/replace, encrypted, and never returned again.
 */
export interface ProviderKeyView {
  id: number
  label: string
  maskedKey: string
  priority: number
  /** Optional global hard limit on active requests across all gateways; null/omitted = no manual limit. */
  maxConcurrency?: number | null
  enabled: boolean
  status: 'active' | 'rate_limited' | 'invalid' | 'disabled'
  lastUsedAt: string | null
  cooldownUntil: string | null
  lastError: string | null
  createdAt: string
}

/** Why a provider test failed — maps to the field an admin has to correct. */
export type ProviderTestClassification =
  | 'ok'
  | 'bad_api_key'
  | 'unknown_model'
  | 'bad_base_url'
  | 'format_mismatch'
  | 'rate_limited'
  | 'upstream_error'

/**
 * Which stage of the upstream handshake succeeded. `null` = never reached, so it
 * cannot be judged (e.g. the key when the host did not answer at all). This is
 * what turns "something is wrong" into "one field is wrong".
 */
export interface ProviderTestChecks {
  reachable: boolean | null
  keyAccepted: boolean | null
  modelAccepted: boolean | null
}

/** Result of POST /v1/_provider-test on the gateway (a real, unbilled request). */
export interface ProviderTestResult {
  ok: boolean
  classification: ProviderTestClassification
  message: string
  checks: ProviderTestChecks
  suggestion?: string
  httpStatus?: number
  latencyMs: number
  providerName: string
  format: string
  endpoint: string
  modelCode?: string
  upstreamModelId?: string
  /** The exact route probed (0/absent for media probes, which have no routes). */
  routeId?: number
  /** 1 = primary. Says WHICH route the probe exercised. */
  routePriority?: number
  keyId?: number
  maskedKey?: string
  /**
   * Proof the MEDIA probe actually produced something: images/videos the adapter
   * parsed out of the provider's reply. Absent on chat probes, and absent on a media
   * probe that failed. This is what distinguishes "the provider worked" from "the
   * provider answered with something unreadable".
   */
  imagesReturned?: number
  videosReturned?: number
  /** Video probes only: the produced clip's duration in seconds. */
  seconds?: number
  /** Video probes only: the produced clip's URL. */
  videoUrl?: string
  /** Audio probes only: operation tested (`stt_batch`, `tts_batch`, `stt_realtime`, etc.). */
  operation?: string
  /** TTS probes only: number of audio bytes returned. */
  audioBytes?: number
  /** Realtime audio probes only: negotiated PCM16 sample rate in Hz. */
  sampleRate?: number
  /** Realtime audio probes only: whether upstream emits provisional partial transcripts. */
  supportsPartials?: boolean
}

/** One API key's live health as the GATEWAY sees it (masked, never the secret). */
export interface ProviderKeyHealth {
  id: number
  label: string
  maskedKey: string
  priority: number
  enabled: boolean
  status: 'active' | 'rate_limited' | 'invalid' | 'disabled'
  /** Set while the key is cooling down after a 429. */
  cooldownUntil?: string
}

/**
 * One upstream route for a hosted chat model. Routes are ordered by `priority`
 * (1 = primary); later entries are failover targets. Provider cost fields are
 * MICRO-cents per 1M tokens — the same unit and JSON-number serialization as the
 * model-level provider cost fields (`inputPricePer1MCents` is the legacy cents
 * form). Cache buckets are nullable: unknown resolves to the input cost.
 */
export interface HostedModelRoute {
  id: number
  providerId: number
  /** Present when the API returns the route's provider row attached. */
  providerName?: string
  providerLabel?: string
  /** Present when Prisma joins `route.provider`. */
  provider?: Pick<Provider, 'id' | 'name' | 'label' | 'format' | 'enabled'>
  upstreamModelId: string
  /** null = unknown (never "free"); the backend keeps it NULL. */
  inputCostMicroCentsPer1M: number | null
  outputCostMicroCentsPer1M: number | null
  cacheReadCostMicroCentsPer1M: number | null
  cacheWriteCostMicroCentsPer1M: number | null
  /** Optional per-route customer credit price override (credits per 1M). null = inherit model credits. */
  inputCreditsPer1M?: number | null
  outputCreditsPer1M?: number | null
  cacheReadCreditsPer1M?: number | null
  cacheWriteCreditsPer1M?: number | null
  /** 1 = primary, 2 = first fallback, and so on. */
  priority: number
  enabled: boolean
}

export interface HostedModelFallback {
  id: number
  hostedModelId?: number
  fallbackModelId?: number
  fallbackModelCode: string
  fallbackModelLabel?: string | null
  fallbackModelEnabled?: boolean
  fallbackModelCapabilities?: {
    supportsImage: boolean
    supportsTools: boolean
    supportsReasoning: boolean
    contextWindow: number | null
    maxInputTokens: number | null
    maxOutputTokens: number | null
  } | null
  fallbackModelCredits?: {
    inputCreditsPer1M: number
    outputCreditsPer1M: number
    cacheReadCreditsPer1M: number
  } | null
  /** 1 = first fallback tried after all primary routes fail. */
  priority: number
  enabled: boolean
}

export interface HostedModel {
  id: number
  code: string
  label: string
  description: string | null
  providerId: number
  /** Present when the API returns the model with its provider row attached. */
  provider?: Pick<Provider, 'id' | 'name' | 'label' | 'format' | 'enabled'>
  upstreamModelId: string
  inputPricePer1MCents: number
  outputPricePer1MCents: number
  inputCostMicroCentsPer1M?: number | string | null
  outputCostMicroCentsPer1M?: number | string | null
  cacheReadCostMicroCentsPer1M?: number | string | null
  cacheWriteCostMicroCentsPer1M?: number | string | null
  /** Authoritative 4-bucket customer credit price (credits per 1M tokens). */
  inputCreditsPer1M?: number
  outputCreditsPer1M?: number
  cacheReadCreditsPer1M?: number | null
  cacheWriteCreditsPer1M?: number | null
  /** Optional model-level discount percentage (integer 0..100). 0 disables, 100 free. */
  discountPercent?: number
  pricingVersion?: number
  /** DEPRECATED legacy multiplier mirror (creditsPer1M / 1000). */
  creditMultiplier: number
  /** DEPRECATED legacy output multiplier mirror. */
  outputCreditMultiplier: number
  cacheReadCreditMultiplier: number | null
  cacheWriteCreditMultiplier: number | null
  allowedPlanCodes: string[] | null
  /**
   * Context window in TOKENS, or null when unset (the CLI then falls back to its
   * own default for the model). The CLI budgets auto-compaction and context
   * warnings against this, so it is admin-owned.
   */
  contextWindow: number | null
  /**
   * Optional max input tokens per request (e.g. 272K for GPT-5 inside 400K context,
   * or a lower cost cap on a 1M model). Null inherits contextWindow.
   */
  maxInputTokens?: number | null
  /**
   * Optional max output tokens per response (e.g. 8K, 16K, 64K, 128K). Authoritative
   * on the gateway request path and advertised to clients; null uses gateway default.
   */
  maxOutputTokens?: number | null
  supportsReasoning: boolean
  supportsImage: boolean
  /**
   * From how many input tokens on the maker charges a higher price for the whole
   * request (272K for GPT-6.3 Astra). Rayu compacts long chats before that. Null
   * when nobody filled it in.
   */
  priceStepTokens?: number | null
  /** Whether tool/function calling may be sent to this model. */
  supportsTools: boolean
  enabled: boolean
  /** Visibility mode (legacy mirror): 'public' or 'restricted'. */
  accessMode?: 'public' | 'restricted'
  /** Authoritative model release type: 'general' (default) or 'assignment'. */
  modelType?: 'general' | 'assignment'
  /** Per-model ID card requirement for assignment models: 'none' | 'optional' | 'required'. */
  identityVerificationMode?: 'none' | 'optional' | 'required'
  /** Single customer cache credit rate (alias of cacheReadCreditsPer1M). */
  cacheCreditsPer1M?: number | null
  /** When assignment, whether signed-in users see this model as locked & requestable. */
  requestable?: boolean
  /** Optional attached ModelAccessPolicy id. */
  policyId?: number | null
  /** Attached policy summary returned by GET /admin/models. */
  policy?: {
    id: number
    slug: string
    title: string
    riskLevel: 'standard' | 'elevated' | 'uncensored' | string
    version: number
    isActive: boolean
    requiresAdminApproval: boolean
    requiresIdentityVerification: boolean
    requiresPolicyAcceptance: boolean
  } | null
  /** Active non-expired per-user override counts returned by GET /admin/models. */
  activeGrantCount?: number
  activeDenyCount?: number
  /**
   * Ordered failover routes. Older backends omit this; an empty/absent list is
   * synthesized from the legacy providerId/upstreamModelId/cost fields for display.
   */
  routes?: HostedModelRoute[]
  /**
   * Ordered Tier 3 fallback models tried 1-hop non-transitively after all routes of
   * this model fail with provider-side errors.
   */
  fallbacks?: HostedModelFallback[]
  /**
   * Plain text shown in the CLI and VS Code when every route fails. Null (or
   * absent) keeps the default message.
   */
  errorMessage?: string | null
  /** Display order in the CLI model picker (lower = first). Set by PUT /admin/models/reorder. */
  sortOrder?: number
  /**
   * Which subagent tiers this model serves, e.g. ["fast"] or ["fast","balanced"].
   * Null or [] means no tier. Multiple models may share a tier; the CLI uses the
   * first enabled model by sortOrder.
   */
  subagentTiers?: string[] | null
  /** Rotate new sessions across all eligible keys in provider priority order (sticky while healthy). */
  providerFusion?: boolean
}

// --- Hosted media catalogs (image / video) ------------------------------------
// The backend serves these at GET|POST /admin/image-models and
// /admin/video-models (PATCH|DELETE /:code). Rows mirror the gateway's hosted
// generation catalogs: billed PER IMAGE and PER SECOND respectively, routed
// only through providers whose `kind` (and format) match the modality.
//
// UNIT WARNING — `costPer*MicroCents` is MICRO-CENTS (1e-6 cent = 1e-8 USD), a
// Postgres INTEGER. A $0.14/s buy price is 14,000,000. The admin UI must show a
// dollars-per-unit input and convert (usd * 1e8), never make an operator type
// millions. The stored ceiling is INT4: 2,147,483,647 (~$21.47/unit).
// `creditsPer*` is the CUSTOMER-facing credit price and carries no such scale.

/** Ceiling of the micro-cents column (Postgres INTEGER), mirrors MAX_COST_MICRO_CENTS. */
export const MAX_COST_MICRO_CENTS = 2_147_483_647
/** Largest sane per-unit credit price; mirrors the backend DTO @Max(10_000). */
export const MAX_MEDIA_CREDITS_PER_UNIT = 10_000
/** Mirrors AudioModelFieldsDto `@Max(1_000)` on creditsPerInputSecond/creditsPerOutputSecond. */
export const MAX_AUDIO_CREDITS_PER_SECOND = 1_000
/** sortOrder bounds, mirrors the backend DTO @Min(0) @Max(100_000). */
export const MAX_MEDIA_SORT_ORDER = 100_000

/** Video resolution tiers — one catalog row per tier. */
export const VIDEO_RESOLUTIONS = ['480P', '720P', '1080P'] as const
export type VideoResolution = (typeof VIDEO_RESOLUTIONS)[number]

/** Input modes a hosted video model advertises to the gateway catalog and CLI. */
export const VIDEO_MODEL_CAPABILITIES = ['text2video', 'image2video'] as const
export type VideoModelCapability = (typeof VIDEO_MODEL_CAPABILITIES)[number]

/** Clip length bounds in whole seconds (DashScope ceiling is 30). */
export const MIN_DURATION_SECONDS = 1
export const MAX_DURATION_SECONDS = 30
/** The OpenAI Images ceiling for `n`; no upstream accepts more. */
export const MAX_IMAGES_PER_REQUEST = 10

/** A hosted OCR model (GET /admin/ocr-models; billed per page or per token). */
export type OcrBillingUnit = 'page' | 'token'

export interface OcrModel {
  id: number
  code: string
  label: string
  providerId: number
  provider?: Provider | null
  upstreamModelId: string
  billingUnit: OcrBillingUnit
  creditsPerPage: number
  costPerPageMicroCents: number
  inputCostMicroCentsPer1M?: number | string | null
  outputCostMicroCentsPer1M?: number | string | null
  cacheReadCostMicroCentsPer1M?: number | string | null
  cacheWriteCostMicroCentsPer1M?: number | string | null
  inputCreditsPer1M: number
  outputCreditsPer1M: number
  cacheReadCreditsPer1M?: number | null
  cacheWriteCreditsPer1M?: number | null
  /** Optional model-level discount percentage (integer 0..100). 0 disables, 100 free. */
  discountPercent?: number
  pricingVersion?: number
  maxPages?: number | null
  maxBytes?: number | null
  allowedPlanCodes: string[] | null
  sortOrder: number
  enabled: boolean
  createdAt?: string
  updatedAt?: string
}

/** A hosted image model (GET /admin/image-models; billed per generated image). */
export interface ImageModel {
  id: number
  /** Unique across image, video AND media catalogs. Immutable after create. */
  code: string
  label: string
  /** Must reference an enabled `image`-kind provider; joined as `provider`. */
  providerId: number
  provider?: Provider | null
  /** Sent upstream verbatim — never the Rayu code. */
  upstreamModelId: string
  /** CUSTOMER price per generated image. Float, > 0 (zero is refused). */
  creditsPerImage: number
  /** Rayu's buy price per image, MICRO-CENTS (see UNIT WARNING above). */
  costPerImageMicroCents: number
  /** Hard cap for the request's `n`, 1..10. */
  maxImagesPerRequest: number
  /** `WxH` like "1024x1024"; null = let the upstream choose. */
  defaultSize: string | null
  /** Upstream parameters sent when the caller omits them. Free-form JSON. */
  defaultParams: Record<string, unknown> | null
  /** EMPTY/null = every plan (image use is gated by the feature flag). */
  allowedPlanCodes: string[] | null
  /** Optional model-level discount percentage (integer 0..100). 0 disables, 100 free. */
  discountPercent?: number
  /** Bumped automatically on any price change (audit revision). */
  pricingVersion?: number
  sortOrder: number
  enabled: boolean
  createdAt?: string
  updatedAt?: string
}

/** A hosted video model (GET /admin/video-models; billed per generated second). */
export interface VideoModel {
  id: number
  /** Unique across image, video AND media catalogs. Immutable after create. */
  code: string
  label: string
  /** Must reference a `video`-kind provider; joined as `provider`. */
  providerId: number
  provider?: Provider | null
  upstreamModelId: string
  /** CUSTOMER price per SECOND of generated video. Float, > 0 (zero is refused). */
  creditsPerSecond: number
  /** Rayu's buy price per second, MICRO-CENTS (see UNIT WARNING above). */
  costPerSecondMicroCents: number
  /** DashScope prices each tier separately: one row per tier. */
  defaultResolution: VideoResolution
  defaultDurationSeconds: number
  /** Must be >= defaultDurationSeconds (cross-checked server-side). */
  maxDurationSeconds: number
  defaultParams: Record<string, unknown> | null
  /** Non-empty subset of VIDEO_MODEL_CAPABILITIES. An empty set is invisible to users. */
  capabilities: VideoModelCapability[] | null
  /** EMPTY/null = every plan. */
  allowedPlanCodes: string[] | null
  /** Optional model-level discount percentage (integer 0..100). 0 disables, 100 free. */
  discountPercent?: number
  pricingVersion?: number
  sortOrder: number
  enabled: boolean
  createdAt?: string
  updatedAt?: string
}

/** Audio operations supported by the gateway (`audio_models.operation`). */
export const AUDIO_OPERATIONS = [
  'stt_batch',
  'stt_realtime',
  'tts_batch',
  'tts_realtime',
  'speech_to_speech',
  'live_translation',
] as const
export type AudioOperation = (typeof AUDIO_OPERATIONS)[number]

export const AUDIO_OPERATION_LABELS: Record<AudioOperation, string> = {
  stt_batch: 'STT (Batch)',
  stt_realtime: 'STT (Realtime)',
  tts_batch: 'TTS (Batch)',
  tts_realtime: 'TTS (Realtime)',
  speech_to_speech: 'Speech-to-Speech',
  live_translation: 'Live Translation',
}

export type AudioFormat =
  | 'openai_audio'
  | 'smean_audio'
  | 'stt_openai_multipart'
  | 'stt_smean_multipart'
  | 'tts_openai_speech'
  | 'realtime_openai_ws'
  | 'stt_smean_stream'

/** Maps every audio wire format to its default/primary AudioOperation. */
export const AUDIO_FORMAT_OPERATIONS: Record<AudioFormat, AudioOperation> = {
  openai_audio: 'stt_batch',
  smean_audio: 'stt_batch',
  stt_openai_multipart: 'stt_batch',
  stt_smean_multipart: 'stt_batch',
  tts_openai_speech: 'tts_batch',
  realtime_openai_ws: 'speech_to_speech',
  stt_smean_stream: 'stt_realtime',
}

/**
 * Every AudioOperation a wire format is legally allowed to serve.
 * Mirrors `AUDIO_FORMAT_ALLOWED_OPERATIONS` in `rayu-backend/src/common/enums.ts`.
 */
export const AUDIO_FORMAT_ALLOWED_OPERATIONS: Record<AudioFormat, readonly AudioOperation[]> = {
  openai_audio: ['stt_batch', 'tts_batch', 'speech_to_speech', 'live_translation'],
  smean_audio: ['stt_batch', 'stt_realtime'],
  stt_openai_multipart: ['stt_batch'],
  stt_smean_multipart: ['stt_batch'],
  tts_openai_speech: ['tts_batch'],
  realtime_openai_ws: ['speech_to_speech', 'live_translation'],
  stt_smean_stream: ['stt_realtime'],
}

export function audioOperationsForFormat(format: string): readonly AudioOperation[] {
  return AUDIO_FORMAT_ALLOWED_OPERATIONS[format as AudioFormat] ?? []
}

/** A hosted audio model (GET /admin/audio-models; billed per second per direction). */
export interface AudioModel {
  id: number
  code: string
  label: string
  providerId: number
  provider?: Provider | null
  upstreamModelId: string
  operation: AudioOperation
  creditsPerInputSecond: number
  creditsPerOutputSecond: number
  /** BigInt in Prisma; serialized as string over JSON by bigint-json.ts. */
  costPerInputSecondNanoCents: string | number
  costPerOutputSecondNanoCents: string | number
  maxDurationSeconds: number | null
  maxBytes: number | null
  inCodecs: string[] | null
  outCodec: string | null
  voices: string[] | null
  defaultParams: Record<string, unknown> | null
  allowedPlanCodes: string[] | null
  /** Optional model-level discount percentage (integer 0..100). 0 disables, 100 free. */
  discountPercent?: number
  sortOrder: number
  enabled: boolean
  createdAt?: string
  updatedAt?: string
}

export interface AppSettings {
  id: number
  baselineCreditsPer1M: number
  /** How many credits $1 buys. 0 = top-up unavailable. */
  creditsPerDollar: number
  /** Smallest top-up purchase, in cents (100 = $1). */
  minTopupCents: number
  /** Card tax on Visa/Mastercard (Dodo) top-ups, in basis points (1000 = 10%). 0 = no tax. */
  cardTopupTaxBps?: number
  maxConcurrentStreams: number
  maxTokensPerRequest: number
  maxRequestsPer5h: number
  baselineModelCode: string | null
  assumedInputRatio: number
  assumedUsagePercent: number
  infraCostCentsPerUser: number
  /**
   * Largest credit movement one admin action may make (grant, deduction or
   * compensation). 0 DISABLES admin credit adjustment entirely — the four
   * /admin/users/:id/credits/* routes reject with 400.
   */
  maxAdminCreditGrant: number
  /** Public Pay As You Go blurb. `null`/empty → the page uses its default. */
  paygDescription: string | null
  /** Public Add-on plans section blurb. `null`/empty → the website uses its default. */
  addonDescription?: string | null
  /**
   * Global customer message for provider-side failures, shown when a model has no
   * message of its own and on media routes. `null`/empty → gateway built-in text.
   */
  providerErrorDefault?: string | null
  /** Server-side feature flag gating stackable Add-on purchases & admin assignments. */
  addonPlansEnabled?: boolean
}

export interface ProjectionModel {
  code: string
  label: string
  enabled: boolean
  inputPricePer1MCents: number
  outputPricePer1MCents: number
  blendedCentsPer1M: number
  currentMultiplier: number
  suggestedMultiplier: number
  costPerCreditCents: number
}

export interface ProjectionPlan {
  code: string
  name: string
  priceCents: number
  creditsPerPeriod: number | null
  unlimited: boolean
  worstModelCode: string | null
  worstCostPerCreditCents: number
  worstCaseMonthlyCostCents: number | null
  expectedMonthlyCostCents: number | null
  marginCents: number | null
  worstCaseMarginCents: number | null
  marginNegative: boolean
}

export interface CreditProjection {
  settings: {
    baselineCreditsPer1M: number
    assumedInputRatio: number
    assumedUsagePercent: number
    infraCostCentsPerUser: number
    baselineModelCode: string | null
  }
  models: ProjectionModel[]
  plans: ProjectionPlan[]
}

// --- Invoice / receipt seller identity ---------------------------------------

/**
 * The seller block printed on every invoice and receipt PDF.
 *
 * Global, not per-user: these are Rayu's own legal identity and support contact,
 * so a customer's receipt always names the entity they paid.
 */
export interface InvoiceSettings {
  legalName: string
  phone: string
  addressLines: string
  taxId: string
  supportEmail: string
  website: string
  footerNote: string
}

/** Body of PATCH /admin/invoice-settings — any subset of the seller fields. */
export type InvoiceSettingsPatch = Partial<InvoiceSettings>

// --- Admin invoice register (GET /admin/invoices) ---------------------------

/**
 * One row of the operator invoice register.
 *
 * `ownerType` + `ownerId` are the invoice's polymorphic owner pair. `ownerLabel`
 * is already resolved by the API to the operator-facing identity (the user's
 * email or the team's name) and is null only when the owner row was deleted.
 */
export interface AdminInvoiceListItem {
  id: number
  number: string
  ownerType: 'user' | 'org'
  ownerLabel: string | null
  /** 'subscription' | 'payg' | 'proration' | 'credit_note'. */
  kind: string
  /** 'paid' | 'open' | 'draft' | 'void' | 'uncollectible' | 'refunded'. */
  status: string
  currency: string
  subtotalCents: number
  discountCents: number
  totalCents: number
  /** Whole credits, never micro-credits — µcredits do not cross the API boundary. */
  credits: number
  promoCode: string | null
  issuedAt: string | null
  paidAt: string | null
  paymentId: number | null
}

/** Filters accepted by GET /admin/invoices. `q` matches number/promo/owner email. */
export interface AdminInvoiceFilters {
  page?: number
  pageSize?: number
  status?: string
  kind?: string
  q?: string
}

export interface AdminInvoiceList {
  items: AdminInvoiceListItem[]
  total: number
  page: number
  pageSize: number
}

/** The resolved owner behind a polymorphic invoice. */
export interface AdminInvoiceOwner {
  type: 'user' | 'org'
  id: number
  label: string | null
}

/**
 * The TermsAcceptance row recorded server-side at checkout.
 *
 * `null` on the detail (not an empty object) is itself information: the payment
 * predates the record or was issued without one.
 */
export interface AdminInvoiceTermsAcceptance {
  version: string
  acceptedAt: string
  source: string
}

/**
 * GET /admin/invoices/:id — the customer document plus the two facts only an
 * operator needs: who the invoice belongs to and whether terms were accepted.
 */
export interface AdminInvoiceDetail extends InvoiceDetail {
  paymentId: number | null
  owner: AdminInvoiceOwner
  termsAcceptance: AdminInvoiceTermsAcceptance | null
}

// --- Referrals ---------------------------------------------------------------

/** A plan as it appears in the referral per-plan reward override table. */
export interface ReferralPlanReward {
  code: string
  name: string
  priceCents: number
  /** null = no per-plan override; the default referrer reward applies. */
  referralRewardCredits: number | null
}

/** Response of GET /admin/referrals/settings. */
export interface ReferralSettings {
  referralsEnabled: boolean
  refereeSignupCredits: number
  defaultReferrerRewardCredits: number
  /** 0 = unlimited. Cap on REWARDED referrals per referrer. */
  maxRewardedReferralsPerUser: number
  plans: ReferralPlanReward[]
}

/** Body of PATCH /admin/referrals/settings. Blank plan inputs are sent as null to clear an override. */
export interface ReferralSettingsPatch {
  referralsEnabled?: boolean
  refereeSignupCredits?: number
  defaultReferrerRewardCredits?: number
  maxRewardedReferralsPerUser?: number
  planRewards?: Array<{ planCode: string; referralRewardCredits: number | null }>
}

export interface AdminReferralRow {
  id: number
  referrerName: string
  refereeName: string
  status: string
  createdAt: string
  rewardedAt: string | null
  referrerRewardCredits: number | null
  rewardedPlanCode: string | null
}

/** Response of GET /admin/referrals. */
export interface AdminReferralsResponse {
  stats: {
    totalReferred: number
    totalRewarded: number
    creditsGrantedToReferees: number
    creditsGrantedToReferrers: number
  }
  recent: AdminReferralRow[]
}
