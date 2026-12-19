/**
 * Typed client for the v2 billing and usage endpoints.
 *
 * # Why this file exists
 *
 * The dashboard used to fetch RAW ledger rows and aggregate them in the browser
 * (see the pure helpers in `lib/dashboard.ts`). That is O(requests) over the wire, so
 * the page got slower in direct proportion to how much a customer spent — the worst
 * possible scaling direction. The backend now pre-aggregates, and everything here
 * reads those aggregates.
 *
 * # Credits, not micro-credits
 *
 * The engine stores integer micro-credits (1 credit = 1,000,000) so balance
 * arithmetic is exact under row locks. That representation stops at the API boundary:
 * every number below is whole credits as a `number`, because a `bigint` does not
 * survive `JSON.stringify` and the UI has no reason to know.
 */
import { apiUrl } from './config'
import { cachedJson } from './clientReadCache'
import { BASE_SLOT_KEY, planSlotKey, type Plan, type PlanKind } from './plans'

// ---------------------------------------------------------------------------
// Wire types — these mirror the backend responses field for field.
// ---------------------------------------------------------------------------

export interface FullCreditsSwitchPreview {
  /** Current 1-based 7-day week within the billing period (1..4). */
  weekNumber: number
  /** Completed weeks deducted at `weeklyCap` each (0..3). */
  pastWeeks: number
  /** Full monthly plan allowance (whole credits). */
  totalMonthly: number
  /** Admin-configured weekly pacing cap (whole credits). */
  weeklyCap: number
  /** Credits already consumed in the current 7-day week (whole credits). */
  currentWeekUsed: number
  /** Remaining credits in the current 7-day week. */
  currentWeekRemaining: number
  /** Monthly credits remaining if switched to `full_credits` right now. */
  remainingMonthlyIfSwitched: number
  /** Renewal date (ISO string) until which switching back to weekly mode is locked. */
  lockedUntil: string | null
}

export interface BillingSubscriptionItem {
  id: number
  slotKey: string
  planKind: PlanKind
  planCode: string
  planName: string
  status: string
  tier: number
  priceCents: number
  cancelAtPeriodEnd: boolean
  autoRenew?: boolean
  billingRail: string
  billingInterval: string
  billingMonths: number
  periodStart: string | null
  periodEnd: string | null
  creditCycleEnd: string | null
  termEnd: string | null
  graceUntil: string | null
  pendingPlanCode: string | null
  entitled: boolean
  credits: {
    allocated: number
    used: number
    remaining: number
  }
  limitMode: LimitMode
  limitModeLockedUntil: string | null
  pacing: {
    creditsPerWeek: number | null
    creditsPer5hPercent: number | null
    creditsPer5h: number | null
    sessionWindowMinutes: number
    weekNumber?: number
    weekResetAt?: string | null
    fullCreditsPreview?: FullCreditsSwitchPreview | null
  }
}

export interface BillingOverview {
  subscription: {
    id: number | null
    slotKey?: string
    planKind?: PlanKind
    planCode: string
    planName: string
    /** 'active' | 'past_due' | 'grace_period' | 'expired' | 'canceled' | 'incomplete' */
    status: string
    tier: number
    priceCents: number
    cancelAtPeriodEnd: boolean
    /** 'stripe' | 'khqr' | 'aba' | 'promo' | 'free' */
    billingRail: string
    periodStart: string | null
    periodEnd: string | null
    /** Active billing interval ('monthly' | 'quarterly' | 'semiannual' | 'yearly'). */
    billingInterval?: string
    /** Billing term length in months (1, 3, 6, or 12). */
    billingMonths?: number
    /** End of the current 30-day credit allowance cycle. */
    creditCycleEnd?: string | null
    /** End of the full paid term (matches periodEnd for monthly; > creditCycleEnd for multi-month). */
    termEnd?: string | null
    /** Set while a failed payment is being chased. */
    graceUntil: string | null
    /** The plan a scheduled downgrade will move to at period end. */
    pendingPlanCode: string | null
    /** Whether the plan's entitlements currently apply. */
    entitled: boolean
  }
  /** All active personal subscriptions (Base + stackable Add-ons) with isolated credit pools. */
  subscriptions?: BillingSubscriptionItem[]
  credits: {
    subscriptionAllocated: number
    subscriptionUsed: number
    subscriptionRemaining: number
    paygBalance: number
    /**
     * Display only. The two balances are never merged in storage — that separation is
     * the whole point of the credit model, so the UI shows both and treats this as a
     * convenience rather than a source of truth.
     */
    totalAvailable: number
    lifetimePaygPurchased: number
    lifetimePaygConsumed: number
    paygEnabled: boolean
  }
  /** 'legacy' | 'shadow' | 'v2' — which engine produced these numbers. */
  authority: string
  /**
   * The member's TEAM plan, present only when it outranks their personal one.
   * `subscription` stays PERSONAL (a team purchase never touches it), so this is
   * what a Team Max buyer with a Free personal plan should be shown. Optional
   * because an older backend does not send it.
   */
  team?: {
    organizationId: number
    planCode: string
    planName: string
    periodEnd: string | null
  } | null
  /**
   * How this account's allowance is PACED.
   *
   * `'gated'` — the plan releases credits through a rolling session window and a
   * week; hitting one pauses spending until it rolls.
   * `'full_credits'` — the account uses its whole period allowance at once.
   *
   * Only a PACE: switching to `full_credits` never grants extra credit, and the
   * period totals are identical either way.
   */
  limitMode: LimitMode
  /**
   * The instant pacing may be re-enabled after a switch to `'full_credits'`; `null`
   * = switching back is allowed now.
   *
   * The switch is deliberately ONE-WAY until the weekly reset, because the window
   * counters keep running while pacing is off — re-enabling mid-week would re-gate
   * the user against usage they were told to ignore. The backend enforces this; the
   * UI reads it here so it can disable the switch and name the date rather than
   * letting the user toggle it into a 400.
   */
  limitModeLockedUntil: string | null
  /**
   * The windows this plan sets, in whole credits, so the switch can say what it is
   * turning off. `null` means the plan does not set that window — the switch is then
   * a no-op and the UI must not offer it.
   */
  pacing: {
    creditsPerWeek: number | null
    /** The session window as the percentage of the week the admin edits. */
    creditsPer5hPercent: number | null
    /** The same window as the credits it releases — what the gateway enforces. */
    creditsPer5h: number | null
    sessionWindowMinutes: number
    weekNumber?: number
    weekResetAt?: string | null
    fullCreditsPreview?: FullCreditsSwitchPreview | null
  }
}

/** Mirrors `LIMIT_MODES` in rayu-backend's `common/enums.ts`. */
export type LimitMode = 'gated' | 'full_credits'

/**
 * Whether a stored mode means the pacing windows are enforced.
 *
 * An ABSENT value reads as gated: that is the column default and the gateway's
 * own fail-safe (it reads anything unrecognised as gated), so a UI built against
 * an older backend still shows the switch in the position that is actually being
 * enforced rather than silently claiming pacing is off.
 */
export function isPacingEnforced(mode: LimitMode | null | undefined): boolean {
  return mode !== 'full_credits'
}

/** Statuses in which a subscription still entitles the user to its plan and credits. */
export const LIVE_SUBSCRIPTION_STATUSES = ['active', 'past_due', 'grace_period'] as const

export function isLiveSubscriptionStatus(status: string | null | undefined): boolean {
  return (
    typeof status === 'string' &&
    (LIVE_SUBSCRIPTION_STATUSES as readonly string[]).includes(status)
  )
}

/** Active Add-on subscriptions from a billing overview (excludes the Base slot). */
export function activeAddonSubscriptionsOf(
  overview: BillingOverview | null | undefined,
): BillingSubscriptionItem[] {
  const list = overview?.subscriptions ?? []
  return list.filter(
    (s) =>
      s.slotKey !== BASE_SLOT_KEY &&
      (s.entitled || isLiveSubscriptionStatus(s.status)),
  )
}

/** Set of all active personal plan codes (Base + every live Add-on). */
export function activePlanCodesOf(
  overview: BillingOverview | null | undefined,
): Set<string> {
  const codes = new Set<string>()
  if (!overview) return codes
  if (Array.isArray(overview.subscriptions) && overview.subscriptions.length > 0) {
    for (const s of overview.subscriptions) {
      if (s.entitled || isLiveSubscriptionStatus(s.status)) {
        codes.add(s.planCode)
      }
    }
  }
  if (
    overview.subscription.planCode &&
    (overview.subscription.entitled || isLiveSubscriptionStatus(overview.subscription.status))
  ) {
    codes.add(overview.subscription.planCode)
  }
  return codes
}

export interface CheckoutSlotContext {
  targetSlotKey: string
  isAddon: boolean
  /** Existing live paid subscription occupying the EXACT same slot as `plan`, if any. */
  sameSlotLiveSub: {
    id: number | null
    planCode: string
    planName: string
    termEnd: string | null
    periodEnd: string | null
    remainingCredits: number
  } | null
  /** Active paid Base subscription (for copy when stacking an Add-on alongside Base). */
  activeBaseSub: {
    planCode: string
    planName: string
  } | null
  /** True when buying an Add-on on a slot the user does not currently hold. */
  isStackingNewAddon: boolean
  /** True when renewing the exact same plan already live in the target slot. */
  isSameSlotRenewal: boolean
  /** True ONLY when this checkout replaces a live paid subscription in the SAME slot. */
  showRenewEarlyWarning: boolean
}

/**
 * Resolve slot-aware checkout state (stacking Add-on vs same-slot renewal/replacement).
 *
 * Shared by both `/plans` (`PlanCheckoutModal`) and `/dashboard/plan` so the two
 * checkout surfaces never disagree about whether a purchase stacks alongside Base or
 * replaces an existing subscription in the same slot.
 */
export function resolveCheckoutSlotContext(
  plan: Pick<Plan, 'code' | 'name' | 'planKind' | 'stackGroup' | 'slotKey'> | null | undefined,
  overview: BillingOverview | null | undefined,
): CheckoutSlotContext {
  const targetSlotKey = plan ? planSlotKey(plan) : BASE_SLOT_KEY
  const isAddon = targetSlotKey !== BASE_SLOT_KEY
  const baseSub = overview?.subscription ?? null
  const liveBase =
    baseSub && isLiveSubscriptionStatus(baseSub.status) && baseSub.planCode !== 'free'
      ? { planCode: baseSub.planCode, planName: baseSub.planName }
      : null

  if (!plan || !overview) {
    return {
      targetSlotKey,
      isAddon,
      sameSlotLiveSub: null,
      activeBaseSub: liveBase,
      isStackingNewAddon: isAddon,
      isSameSlotRenewal: false,
      showRenewEarlyWarning: false,
    }
  }

  const allSubs = Array.isArray(overview.subscriptions) ? overview.subscriptions : []
  const matchedFromList = allSubs.find(
    (s) => s.slotKey === targetSlotKey && isLiveSubscriptionStatus(s.status),
  )

  let sameSlotLiveSub: CheckoutSlotContext['sameSlotLiveSub'] = null
  if (matchedFromList && matchedFromList.planCode !== 'free') {
    sameSlotLiveSub = {
      id: matchedFromList.id,
      planCode: matchedFromList.planCode,
      planName: matchedFromList.planName,
      termEnd: matchedFromList.termEnd ?? matchedFromList.periodEnd,
      periodEnd: matchedFromList.periodEnd,
      remainingCredits: matchedFromList.credits?.remaining ?? 0,
    }
  } else if (
    !isAddon &&
    baseSub &&
    isLiveSubscriptionStatus(baseSub.status) &&
    baseSub.planCode !== 'free'
  ) {
    sameSlotLiveSub = {
      id: baseSub.id,
      planCode: baseSub.planCode,
      planName: baseSub.planName,
      termEnd: baseSub.termEnd ?? baseSub.periodEnd,
      periodEnd: baseSub.periodEnd,
      remainingCredits: overview.credits.subscriptionRemaining ?? 0,
    }
  }

  return {
    targetSlotKey,
    isAddon,
    sameSlotLiveSub,
    activeBaseSub: liveBase,
    isStackingNewAddon: isAddon && sameSlotLiveSub == null,
    isSameSlotRenewal: sameSlotLiveSub != null && sameSlotLiveSub.planCode === plan.code,
    showRenewEarlyWarning: sameSlotLiveSub != null,
  }
}

export interface PlanChangePreview {
  direction: 'upgrade' | 'downgrade' | 'same'
  timing: 'immediate' | 'period_end'
  fromPlan: { id: number; code: string; tier: number; priceCents: number }
  toPlan: { id: number; code: string; tier: number; priceCents: number }
  prorationCents: number
  creditDelta: number
  remainingAfter: number
  effectiveAt: string
  paygUnaffected: true
}

/**
 * What buying a team plan would move out of the current user's balance.
 *
 * User-scoped (`GET /billing/team-transfer/preview`, no slug) so a checkout that
 * has not created its team yet can still show the credit notice. All-zero means
 * there is nothing transferable; `planCode`/`planName` are null when the user
 * holds no personal plan to move.
 */
export interface TeamTransferPreview {
  planCode: string | null
  planName: string | null
  /** Exact micro-credit figures, kept as strings because they exceed 2^53. */
  planTransferredMicro: string
  paygTransferredMicro: string
  /** Same amounts in whole credits, ready to render. */
  planTransferred: number
  paygTransferred: number
}

export interface LedgerRowV2 {
  id: string
  creditType: 'subscription' | 'payg' | 'promotional'
  txnType: string
  /** Signed: positive credits the balance, negative debits it. */
  credits: number
  balanceBefore: number
  balanceAfter: number
  source: string
  reference: string | null
  metadata: unknown
  createdAt: string
}

export interface PaygHistoryRow {
  id: string
  credits: number
  amountCents: number | null
  source: string
  paymentId: string | null
  promotional: boolean
  createdAt: string
}

export interface InvoiceRow {
  id: number
  number: string
  kind: 'subscription' | 'payg' | 'proration' | 'credit_note'
  status: string
  currency: string
  subtotalCents: number
  discountCents: number
  totalCents: number
  amountPaidCents: number
  amountRefundedCents: number
  credits: number
  periodStart: string | null
  periodEnd: string | null
  issuedAt: string | null
  paidAt: string | null
  lineItems: Array<{
    description: string
    quantity: number
    unitAmountCents: number
    amountCents: number
  }> | null
}

/** One row on an invoice document. `creditsMicro` is a serialised µcredit snapshot. */
export interface InvoiceLineItem {
  description: string
  quantity: number
  unitAmountCents: number
  amountCents: number
  creditsMicro?: string | number
  metadata?: Record<string, unknown> | null
}

export interface InvoiceDetailBuyer {
  displayName: string | null
  email: string | null
}

/**
 * The seller identity from the admin-editable `invoice_settings` singleton.
 *
 * Returned by the detail endpoint so the on-screen document and the PDF print the
 * same seller; `addressLines` is newline-separated, exactly as stored.
 */
export interface InvoiceDetailSeller {
  legalName: string
  phone: string
  addressLines: string
  /** Tax / VAT registration id. Empty means "not printed", not "unknown". */
  taxId: string
  supportEmail: string
  website: string
  /** Free-text line printed at the foot of the document. */
  footerNote: string
}

/** The money side of a document, as far as the UI needs it. */
export interface InvoiceDetailPayment {
  /** 'aba' | 'bakong' | 'stripe' | 'promo' */
  provider: string
  externalRef: string | null
  stripePaymentIntentId: string | null
  paidAt: string | null
  status: string
  currency: string
}

/**
 * Renewal facts, only present when a subscription is attached.
 *
 * `subscriptionEnds` is the INVOICE's period end, not the subscription's current
 * end, so an old receipt never advertises a date that moved after it was issued.
 */
export interface InvoiceDetailRenewal {
  autoRenew: boolean
  billingRail: string
  subscriptionEnds: string | null
}

/**
 * One invoice document, mirroring `GET /billing/invoices/:id` field for field.
 *
 * `credits` is a WHOLE-CREDIT number, matching `GET /billing/invoices`: µcredits
 * never cross this boundary because a `bigint` does not survive
 * `JSON.stringify`.
 */
export interface InvoiceDetail {
  id: number
  number: string
  /** 'subscription' | 'payg' | 'proration' | 'credit_note' */
  kind: string
  status: string
  currency: string
  subtotalCents: number
  discountCents: number
  taxCents: number
  totalCents: number
  amountPaidCents: number
  amountRefundedCents: number
  credits: number
  /** Frozen at checkout on the payment, then copied onto the invoice. */
  promoCode: string | null
  /** The payment behind this document, so the UI can link to it. */
  paymentId: number | null
  periodStart: string | null
  periodEnd: string | null
  issuedAt: string | null
  paidAt: string | null
  lineItems: InvoiceLineItem[] | null
  seller: InvoiceDetailSeller
  buyer: InvoiceDetailBuyer | null
  payment: InvoiceDetailPayment | null
  renewal: InvoiceDetailRenewal | null
  /**
   * The Local Payment Terms version this buyer ACTUALLY accepted, from
   * `terms_acceptances`. Null when the payment predates the record. Never the
   * current constant: an old document must show the wording its buyer saw.
   */
  termsVersion: string | null
}

// ---------------------------------------------------------------------------
// Document formatting — pure, shared with the on-screen invoice document.
//
// These mirror `receipt-pdf.ts` in rayu-backend exactly: the same Intl options,
// the same fallbacks, the same labels. The PDF is the reference document, so a
// customer who compares the screen to the download must see the same strings.
// ---------------------------------------------------------------------------

/** Every date on a document is read in the market's local time, not UTC. */
const INVOICE_TIME_ZONE = 'Asia/Phnom_Penh'

const INVOICE_DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: INVOICE_TIME_ZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const INVOICE_DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: INVOICE_TIME_ZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const INVOICE_CREDITS_FORMAT = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
})

function invoiceDateValue(value: string | Date | null | undefined): Date | null {
  if (value == null) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function invoiceDateParts(value: Date): { day: string; month: string; year: string } {
  const parts = INVOICE_DATE_FORMAT.formatToParts(value)
  const pick = (type: string) => parts.find((part) => part.type === type)?.value ?? ''
  return { day: pick('day'), month: pick('month'), year: pick('year') }
}

/**
 * `06 Oct 2026` in Cambodia time, or an em dash when there is no such moment.
 *
 * Identical to `formatPhnomPenhDate` in `receipt-pdf.ts`.
 */
export function formatInvoiceDate(value: string | Date | null | undefined): string {
  const date = invoiceDateValue(value)
  return date ? INVOICE_DATE_FORMAT.format(date) : '—'
}

/** `17 Oct 2026, 14:32` in Cambodia time, including the time of day. */
export function formatInvoiceDateTime(value: string | Date | null | undefined): string {
  const date = invoiceDateValue(value)
  return date ? INVOICE_DATE_TIME_FORMAT.format(date) : '—'
}

/**
 * `17 Oct – 16 Nov 2026`, or both years when the period crosses a year boundary.
 *
 * A single known endpoint is printed on its own rather than paired with an em
 * dash, so a half-recorded period still states the date it does have.
 */
export function formatInvoicePeriod(
  start: string | Date | null | undefined,
  end: string | Date | null | undefined,
): string {
  const from = invoiceDateValue(start)
  const to = invoiceDateValue(end)
  if (!from) return to ? formatInvoiceDate(to) : '—'
  if (!to) return formatInvoiceDate(from)
  const a = invoiceDateParts(from)
  const b = invoiceDateParts(to)
  if (a.year === b.year) {
    return `${a.day} ${a.month} – ${b.day} ${b.month} ${b.year}`
  }
  return `${a.day} ${a.month} ${a.year} – ${b.day} ${b.month} ${b.year}`
}

/**
 * Format integer cents as a currency string.
 *
 * Same implementation as the PDF's `money`: the invoice's own currency code
 * travels with the amount, and a code `Intl` rejects falls back to a plain
 * amount rather than taking the document down. `Intl` prints negatives with an
 * ASCII hyphen (U+002D), which is also what PDFKit can render — the panel must
 * never emit U+2212.
 */
export function formatInvoiceMoney(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100)
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`
  }
}

/**
 * `40,000 credits` from a whole-credit number.
 *
 * Truncates the fractional credit before formatting, exactly like the PDF, which
 * formats from integer µcredits at 0 decimal places. Rounding here could print a
 * different number than the downloaded receipt.
 */
export function formatInvoiceCredits(credits: number): string {
  if (!Number.isFinite(credits)) return '0 credits'
  return `${INVOICE_CREDITS_FORMAT.format(Math.trunc(credits))} credits`
}

/** The total row's label. `Total paid` is a claim only a settled charge may make. */
export function invoiceTotalLabel(kind: string, status: string): string {
  if (kind === 'credit_note') return 'Total'
  return status === 'paid' ? 'Total paid' : 'Total'
}

/**
 * The promo/discount row, or null when there is nothing to say.
 *
 * A frozen promo code is printed even at a $0 discount, because the code is part
 * of the purchase record. A zero discount prints `$0.00`, never `-$0.00`.
 */
export function invoicePromoRow(
  promoCode: string | null | undefined,
  discountCents: number,
  currency: string,
): { label: string; value: string } | null {
  const code = promoCode?.trim()
  if (code) {
    const value =
      discountCents > 0
        ? `-${formatInvoiceMoney(discountCents, currency)}`
        : formatInvoiceMoney(0, currency)
    return { label: `Promo code: ${code}`, value }
  }
  if (discountCents > 0) {
    return { label: 'Discount', value: `-${formatInvoiceMoney(discountCents, currency)}` }
  }
  return null
}

export interface UsageSummaryV2 {
  from: string
  to: string
  requests: number
  failures: number
  inputTokens: number
  outputTokens: number
  cachedReadTokens: number
  cacheWriteTokens: number
  credits: number
  subscriptionCredits: number
  paygCredits: number
  teamPoolCredits: number
  avgLatencyMs: number | null
}

export interface DailyPointV2 {
  /** `YYYY-MM-DD` (UTC). */
  day: string
  requests: number
  failures: number
  inputTokens: number
  outputTokens: number
  cachedReadTokens: number
  credits: number
  subscriptionCredits: number
  paygCredits: number
}

export interface BreakdownRowV2 {
  key: string
  requests: number
  credits: number
  inputTokens: number
  outputTokens: number
}

export interface ApiKeyUsageRow extends BreakdownRowV2 {
  apiKeyId: number
  name: string
  status: string
}

export interface UsageRecordRow {
  requestId: string
  modelCode: string
  providerCode: string
  endpoint: string | null
  source: string
  product: string
  authMethod: string
  routeMode: string
  querySource: string | null
  inputTokens: number
  outputTokens: number
  cachedReadTokens: number
  cacheWriteTokens: number
  credits: number
  subscriptionCredits: number
  paygCredits: number
  latencyMs: number | null
  success: boolean
  errorCode: string | null
  createdAt: string
}

export interface GatewayProductSummary {
  products: Array<{
    product: string
    requests: number
    failures: number
    uniqueUsers: number
    credits: number
  }>
  combinations: Array<{
    product: string
    authMethod: string
    routeMode: string
    requests: number
    failures: number
    uniqueUsers: number
    credits: number
  }>
  mostUsedProduct: { product: string; requests: number } | null
}

// ---------------------------------------------------------------------------
// Fetching
// ---------------------------------------------------------------------------

/** Pull a useful message out of an error body, whatever shape it arrived in. */
async function errorDetail(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string | string[] }
    return Array.isArray(body.message) ? body.message.join(', ') : (body.message ?? '')
  } catch {
    // Non-JSON error body; the status alone will have to do.
    return ''
  }
}

/**
 * One place that knows how to call the API with a bearer token.
 *
 * Throws on a non-2xx rather than returning a partial shape. A billing screen showing
 * stale or empty numbers is worse than one showing an error, because the user is about
 * to make a decision about money based on what it says.
 *
 * `cache: 'no-store'` because billing state changes as a side effect of payments and
 * background jobs, so a cached response can be actively wrong.
 */
async function get<T>(path: string, token: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(apiUrl(path), {
    headers: { authorization: `Bearer ${token}` },
    signal,
    cache: 'no-store',
  })
  if (!res.ok) throw new Error((await errorDetail(res)) || `${path} failed with ${res.status}`)
  return (await res.json()) as T
}

/**
 * Opt-in tab-local read cache for a rollup GET.
 *
 * Only used when a caller passes a `ttlMs`, and only from the `usageApi` readers
 * below: aggregates over a fixed window are the one thing here that tolerates a
 * few seconds of staleness. `get` above stays the default so billing balances,
 * invoices, plans and payments keep `cache: 'no-store'` and always hit the
 * network. The cache itself is `lib/clientReadCache.ts` — in memory, per tab,
 * dropped on token change.
 */
function getCached<T>(path: string, token: string, signal: AbortSignal | undefined, ttlMs: number): Promise<T> {
  return cachedJson<T>(
    apiUrl(path),
    { headers: { authorization: `Bearer ${token}` }, cache: 'no-store', signal },
    ttlMs,
  )
}

async function send<T>(
  method: 'POST' | 'PUT' | 'DELETE',
  path: string,
  token: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(apiUrl(path), {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })
  if (!res.ok) throw new Error((await errorDetail(res)) || `${path} failed with ${res.status}`)
  return (await res.json()) as T
}

export const billingApi = {
  overview: (token: string, signal?: AbortSignal) =>
    get<BillingOverview>('/billing/overview', token, signal),

  previewPlanChange: (token: string, planCode: string, subscriptionId?: number) => {
    const subQuery =
      subscriptionId != null ? `&subscriptionId=${encodeURIComponent(String(subscriptionId))}` : ''
    return get<PlanChangePreview>(
      `/billing/plan-change/preview?planCode=${encodeURIComponent(planCode)}${subQuery}`,
      token,
    )
  },

  /**
   * The credit a team-plan purchase would move, for a user with no team yet.
   *
   * Slug-free on purpose: the new-team checkout has no organization to address,
   * and this is what lets it show the transfer notice before anything is created.
   */
  teamTransferPreview: (token: string, signal?: AbortSignal) =>
    get<TeamTransferPreview>('/billing/team-transfer/preview', token, signal),

  changePlan: (token: string, planCode: string, subscriptionId?: number) =>
    send<{
      applied: boolean
      requiresPayment: boolean
      prorationCents?: number
      timing?: string
      effectiveAt?: string | null
      message: string
    }>(
      'POST',
      '/billing/plan-change',
      token,
      subscriptionId != null ? { planCode, subscriptionId } : { planCode },
    ),

  cancelPlanChange: (token: string, subscriptionId?: number) =>
    send<{ canceled: boolean }>(
      'DELETE',
      subscriptionId != null
        ? `/billing/plan-change?subscriptionId=${encodeURIComponent(String(subscriptionId))}`
        : '/billing/plan-change',
      token,
    ),

  cancel: (token: string, subscriptionId?: number) =>
    send<{
      changed: boolean
      subscriptionId?: number
      status: string
      cancelAtPeriodEnd?: boolean
      periodEnd: string | null
      message: string
    }>(
      'POST',
      '/billing/cancel',
      token,
      subscriptionId != null ? { subscriptionId } : undefined,
    ),

  /**
   * Undo a pending cancellation. This is the cancel-at-period-end undo — it has
   * nothing to do with automatic renewal, which no longer exists as a feature.
   */
  reactivate: (token: string, subscriptionId?: number) =>
    send<{ changed: boolean; subscriptionId?: number }>(
      'POST',
      '/billing/reactivate',
      token,
      subscriptionId != null ? { subscriptionId } : undefined,
    ),

  /**
   * Turn the plan's session/weekly PACING windows on or off for this account
   * (or for a specific Add-on subscription when `subscriptionId` is supplied).
   *
   * `PUT` with the complete new state, so repeating the call is a no-op. Turning
   * them off does not grant credit — the period allowance is unchanged; it only
   * stops the windows pacing how fast it can be spent.
   *
   * The gateway picks this up on its next entitlement resolve (its user cache is
   * ~10s), so the UI should say "within a few seconds" rather than "instantly".
   */
  setLimitMode: (token: string, mode: LimitMode, subscriptionId?: number) =>
    send<{ limitMode: LimitMode; limitModeLockedUntil: string | null }>(
      'PUT',
      '/billing/limit-mode',
      token,
      subscriptionId != null ? { mode, subscriptionId } : { mode },
    ),

  ledger: (token: string, take = 50, signal?: AbortSignal) =>
    get<{ total: number; rows: LedgerRowV2[] }>(`/billing/ledger?take=${take}`, token, signal),

  paygHistory: (token: string, take = 50, signal?: AbortSignal) =>
    get<{ total: number; rows: PaygHistoryRow[] }>(
      `/billing/payg/history?take=${take}`,
      token,
      signal,
    ),

  invoices: (token: string, take = 25, signal?: AbortSignal) =>
    get<{ total: number; rows: InvoiceRow[] }>(`/billing/invoices?take=${take}`, token, signal),

  /**
   * One invoice as a document, for the post-payment panel and the detail page.
   *
   * Ownership is enforced server-side (another user's id answers 404), so there is
   * no client-side filtering to mirror — a resolved payload is always safe to show.
   */
  invoiceDetail: (token: string, id: number, signal?: AbortSignal) =>
    get<InvoiceDetail>(`/billing/invoices/${id}`, token, signal),
}

// ---------------------------------------------------------------------------
// Invoice PDFs
// ---------------------------------------------------------------------------

/**
 * Where a customer's invoice PDF lives.
 *
 * Exposed as its own function (rather than inlined at the download site) so the
 * path and the fetch that uses it can never drift, and so the route is testable
 * without a network call.
 */
export function invoicePdfPath(id: number): string {
  return apiUrl(`/billing/invoices/${id}/pdf`)
}

/**
 * Fetch a customer's invoice as a PDF blob.
 *
 * Returns the raw blob and leaves the object URL to the caller, because only the
 * caller knows how long the download anchor needs to live before it is revoked.
 * Throws on a non-2xx like every other call here: a 0-byte "receipt" that opens
 * as a corrupt file is a worse outcome than a visible error.
 */
export async function downloadInvoicePdf(token: string, id: number): Promise<Blob> {
  const res = await fetch(invoicePdfPath(id), {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) {
    throw new Error((await errorDetail(res)) || `invoice ${id} PDF failed with ${res.status}`)
  }
  return res.blob()
}

export const usageApi = {
  /**
   * The rollup readers take an optional trailing `ttlMs`. Omitted (the default),
   * they call `get` exactly as before: no cache, always the network. A caller
   * that passes one opts that read into the tab-local cache for that long.
   */
  summary: (token: string, days = 30, signal?: AbortSignal, ttlMs?: number) => {
    const to = new Date()
    // The cache key is the URL, and `to` would otherwise differ on every call,
    // so an opted-in read snaps the window end to the TTL grid. Worst-case
    // staleness is then one bucket plus one TTL; the default path keeps the
    // exact millisecond and is never bucketed.
    if (ttlMs) to.setTime(Math.floor(to.getTime() / ttlMs) * ttlMs)
    const from = new Date(to.getTime() - days * 86_400_000)
    const path = `/usage/v2/summary?from=${from.toISOString()}&to=${to.toISOString()}`
    return ttlMs
      ? getCached<UsageSummaryV2>(path, token, signal, ttlMs)
      : get<UsageSummaryV2>(path, token, signal)
  },

  daily: (token: string, days = 30, signal?: AbortSignal, ttlMs?: number) => {
    const path = `/usage/v2/daily?days=${days}`
    return ttlMs ? getCached<DailyPointV2[]>(path, token, signal, ttlMs) : get<DailyPointV2[]>(path, token, signal)
  },

  byModel: (token: string, days = 30, signal?: AbortSignal, ttlMs?: number) => {
    const path = `/usage/v2/by-model?days=${days}`
    return ttlMs
      ? getCached<BreakdownRowV2[]>(path, token, signal, ttlMs)
      : get<BreakdownRowV2[]>(path, token, signal)
  },

  byProvider: (token: string, days = 30, signal?: AbortSignal, ttlMs?: number) => {
    const path = `/usage/v2/by-provider?days=${days}`
    return ttlMs
      ? getCached<BreakdownRowV2[]>(path, token, signal, ttlMs)
      : get<BreakdownRowV2[]>(path, token, signal)
  },

  byApiKey: (token: string, days = 30, signal?: AbortSignal, ttlMs?: number) => {
    const path = `/usage/v2/by-api-key?days=${days}`
    return ttlMs
      ? getCached<ApiKeyUsageRow[]>(path, token, signal, ttlMs)
      : get<ApiKeyUsageRow[]>(path, token, signal)
  },

  byProduct: (token: string, days = 30, signal?: AbortSignal, ttlMs?: number) => {
    const path = `/usage/v2/by-product?days=${days}`
    return ttlMs
      ? getCached<GatewayProductSummary>(path, token, signal, ttlMs)
      : get<GatewayProductSummary>(path, token, signal)
  },

  records: (token: string, take = 50, skip = 0, signal?: AbortSignal, ttlMs?: number) => {
    const path = `/usage/v2/records?take=${take}&skip=${skip}`
    return ttlMs
      ? getCached<{ total: number; rows: UsageRecordRow[] }>(path, token, signal, ttlMs)
      : get<{ total: number; rows: UsageRecordRow[] }>(path, token, signal)
  },

  teamByMember: (token: string, organizationId: number, days = 30, signal?: AbortSignal) =>
    get<Array<BreakdownRowV2 & { memberUserId: number }>>(
      `/usage/v2/team/${organizationId}?days=${days}`,
      token,
      signal,
    ),
}
