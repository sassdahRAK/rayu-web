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

// ---------------------------------------------------------------------------
// Wire types — these mirror the backend responses field for field.
// ---------------------------------------------------------------------------

export interface BillingOverview {
  subscription: {
    id: number | null
    planCode: string
    planName: string
    /** 'active' | 'past_due' | 'grace_period' | 'expired' | 'canceled' */
    status: string
    tier: number
    priceCents: number
    cancelAtPeriodEnd: boolean
    /** 'stripe' | 'khqr' | 'aba' | 'promo' | 'free' */
    billingRail: string
    periodStart: string | null
    periodEnd: string | null
    /** Set while a failed payment is being chased. */
    graceUntil: string | null
    /** The plan a scheduled downgrade will move to at period end. */
    pendingPlanCode: string | null
    /** Whether the plan's entitlements currently apply. */
    entitled: boolean
  }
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

  previewPlanChange: (token: string, planCode: string) =>
    get<PlanChangePreview>(
      `/billing/plan-change/preview?planCode=${encodeURIComponent(planCode)}`,
      token,
    ),

  changePlan: (token: string, planCode: string) =>
    send<{
      applied: boolean
      requiresPayment: boolean
      prorationCents?: number
      timing?: string
      effectiveAt?: string | null
      message: string
    }>('POST', '/billing/plan-change', token, { planCode }),

  cancelPlanChange: (token: string) =>
    send<{ canceled: boolean }>('DELETE', '/billing/plan-change', token),

  cancel: (token: string) =>
    send<{ changed: boolean; status: string; periodEnd: string | null; message: string }>(
      'POST',
      '/billing/cancel',
      token,
    ),

  /**
   * Undo a pending cancellation. This is the cancel-at-period-end undo — it has
   * nothing to do with automatic renewal, which no longer exists as a feature.
   */
  reactivate: (token: string) =>
    send<{ changed: boolean }>('POST', '/billing/reactivate', token),

  /**
   * Turn the plan's session/weekly PACING windows on or off for this account.
   *
   * `PUT` with the complete new state, so repeating the call is a no-op. Turning
   * them off does not grant credit — the period allowance is unchanged; it only
   * stops the windows pacing how fast it can be spent.
   *
   * The gateway picks this up on its next entitlement resolve (its user cache is
   * ~10s), so the UI should say "within a few seconds" rather than "instantly".
   */
  setLimitMode: (token: string, mode: LimitMode) =>
    send<{ limitMode: LimitMode; limitModeLockedUntil: string | null }>(
      'PUT',
      '/billing/limit-mode',
      token,
      { mode },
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
  summary: (token: string, days = 30, signal?: AbortSignal) => {
    const to = new Date()
    const from = new Date(to.getTime() - days * 86_400_000)
    return get<UsageSummaryV2>(
      `/usage/v2/summary?from=${from.toISOString()}&to=${to.toISOString()}`,
      token,
      signal,
    )
  },

  daily: (token: string, days = 30, signal?: AbortSignal) =>
    get<DailyPointV2[]>(`/usage/v2/daily?days=${days}`, token, signal),

  byModel: (token: string, days = 30, signal?: AbortSignal) =>
    get<BreakdownRowV2[]>(`/usage/v2/by-model?days=${days}`, token, signal),

  byProvider: (token: string, days = 30, signal?: AbortSignal) =>
    get<BreakdownRowV2[]>(`/usage/v2/by-provider?days=${days}`, token, signal),

  byApiKey: (token: string, days = 30, signal?: AbortSignal) =>
    get<ApiKeyUsageRow[]>(`/usage/v2/by-api-key?days=${days}`, token, signal),

  byProduct: (token: string, days = 30, signal?: AbortSignal) =>
    get<GatewayProductSummary>(`/usage/v2/by-product?days=${days}`, token, signal),

  records: (token: string, take = 50, skip = 0, signal?: AbortSignal) =>
    get<{ total: number; rows: UsageRecordRow[] }>(
      `/usage/v2/records?take=${take}&skip=${skip}`,
      token,
      signal,
    ),

  teamByMember: (token: string, organizationId: number, days = 30, signal?: AbortSignal) =>
    get<Array<BreakdownRowV2 & { memberUserId: number }>>(
      `/usage/v2/team/${organizationId}?days=${days}`,
      token,
      signal,
    ),
}
