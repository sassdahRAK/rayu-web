/**
 * Tests for the billing API client.
 *
 * # What is worth testing here
 *
 * Not that `fetch` works. What matters is the behaviour a billing screen depends on and
 * that TypeScript cannot check:
 *
 *  * a non-2xx must THROW rather than resolve to a partial shape, because a billing
 *    screen showing empty numbers is worse than one showing an error — the user is about
 *    to make a decision about money based on what it says;
 *  * the error message must survive Nest's two response shapes (`message` as a string
 *    and as an array of validation strings), or every failure reads "failed with 400";
 *  * requests must be uncacheable, since balances change from payments and background
 *    jobs;
 *  * query values must be encoded, or a plan code with a `+` silently becomes a space.
 */
import {
  activeAddonSubscriptionsOf,
  activePlanCodesOf,
  billingApi,
  downloadInvoicePdf,
  formatInvoiceCredits,
  formatInvoiceDate,
  formatInvoiceDateTime,
  formatInvoiceMoney,
  formatInvoicePeriod,
  invoicePromoRow,
  invoicePdfPath,
  invoiceTotalLabel,
  isPacingEnforced,
  resolveCheckoutSlotContext,
  usageApi,
  type BillingOverview,
} from './billingApi'
import { API_BASE_URL } from './config'

type FetchArgs = [input: string, init?: RequestInit]

const calls: FetchArgs[] = []

function mockFetch(response: {
  ok?: boolean
  status?: number
  json?: () => Promise<unknown>
  blob?: () => Promise<Blob>
}) {
  const fn = jest.fn(async (input: unknown, init?: RequestInit) => {
    calls.push([String(input), init])
    return {
      ok: response.ok ?? true,
      status: response.status ?? 200,
      json: response.json ?? (async () => ({})),
      blob: response.blob ?? (async () => new Blob([])),
    } as Response
  })
  global.fetch = fn as unknown as typeof fetch
  return fn
}

beforeEach(() => {
  calls.length = 0
})

describe('billingApi · request shape', () => {
  it('sends the bearer token and refuses to cache', async () => {
    mockFetch({ json: async () => ({ authority: 'legacy' }) })
    await billingApi.overview('tok-123')

    const [url, init] = calls[0]
    expect(url).toContain('/billing/overview')
    expect((init?.headers as Record<string, string>).authorization).toBe('Bearer tok-123')
    // A cached balance is an actively wrong balance.
    expect(init?.cache).toBe('no-store')
  })

  it('encodes a query value instead of interpolating it raw', async () => {
    mockFetch({ json: async () => ({}) })
    await billingApi.previewPlanChange('tok', 'pro plus/max')

    const [url] = calls[0]
    expect(url).toContain('planCode=pro%20plus%2Fmax')
    expect(url).not.toContain('pro plus/max')
  })

  it('sends a JSON content-type only when there is a body', async () => {
    mockFetch({ json: async () => ({}) })
    await billingApi.changePlan('tok', 'max')
    expect((calls[0][1]?.headers as Record<string, string>)['content-type']).toBe(
      'application/json',
    )
    expect(calls[0][1]?.body).toBe(JSON.stringify({ planCode: 'max' }))

    calls.length = 0
    await billingApi.reactivate('tok')
    // No body, so no content-type — some gateways reject a declared type with no payload.
    expect((calls[0][1]?.headers as Record<string, string>)['content-type']).toBeUndefined()
    expect(calls[0][1]?.body).toBeUndefined()
  })

  it('uses the right verb for each mutation', async () => {
    mockFetch({ json: async () => ({}) })
    await billingApi.cancelPlanChange('tok')
    expect(calls[0][1]?.method).toBe('DELETE')

    calls.length = 0
    await billingApi.reactivate('tok')
    expect(calls[0][1]?.method).toBe('POST')
  })

  it('passes an abort signal through, so a navigation cancels the request', async () => {
    mockFetch({ json: async () => ({}) })
    const ctrl = new AbortController()
    await billingApi.overview('tok', ctrl.signal)
    expect(calls[0][1]?.signal).toBe(ctrl.signal)
  })
})

describe('billingApi · failure handling', () => {
  it('throws rather than resolving to a partial shape', async () => {
    mockFetch({ ok: false, status: 500, json: async () => ({}) })
    await expect(billingApi.overview('tok')).rejects.toThrow(/failed with 500/)
  })

  it("surfaces Nest's single-string message", async () => {
    mockFetch({
      ok: false,
      status: 400,
      json: async () => ({ message: 'You are already on that plan' }),
    })
    await expect(billingApi.changePlan('tok', 'pro')).rejects.toThrow(
      'You are already on that plan',
    )
  })

  it("joins Nest's validation array instead of printing [object Object]", async () => {
    mockFetch({
      ok: false,
      status: 400,
      json: async () => ({ message: ['credits must be a number', 'reason should not be empty'] }),
    })
    await expect(billingApi.changePlan('tok', 'pro')).rejects.toThrow(
      'credits must be a number, reason should not be empty',
    )
  })

  it('falls back to the status when the error body is not JSON', async () => {
    // A 502 from a proxy returns HTML. The client must still produce something readable
    // rather than throwing a parse error over the real failure.
    mockFetch({
      ok: false,
      status: 502,
      json: async () => {
        throw new SyntaxError('Unexpected token <')
      },
    })
    await expect(billingApi.overview('tok')).rejects.toThrow(/failed with 502/)
  })

  it('falls back to the status when the body has no message', async () => {
    mockFetch({ ok: false, status: 403, json: async () => ({ error: 'Forbidden' }) })
    await expect(billingApi.invoices('tok')).rejects.toThrow(/failed with 403/)
  })
})

describe('billingApi · pacing switch', () => {
  /**
   * `PUT`, not `POST`: the body is the complete new state of one setting, so
   * repeating the call must be a no-op rather than toggling.
   */
  it('PUTs the complete mode to the limit-mode route', async () => {
    mockFetch({ json: async () => ({ limitMode: 'full_credits' }) })
    const res = await billingApi.setLimitMode('tok-123', 'full_credits')

    const [url, init] = calls[0]
    expect(url).toContain('/billing/limit-mode')
    expect(init?.method).toBe('PUT')
    expect(init?.headers).toMatchObject({ authorization: 'Bearer tok-123' })
    expect(JSON.parse(String(init?.body))).toEqual({ mode: 'full_credits' })
    expect(res).toEqual({ limitMode: 'full_credits' })
  })

  it('sends the gated mode when turning pacing back on', async () => {
    mockFetch({ json: async () => ({ limitMode: 'gated' }) })
    await billingApi.setLimitMode('tok', 'gated')
    expect(JSON.parse(String(calls[0][1]?.body))).toEqual({ mode: 'gated' })
  })

  /**
   * A failed switch must THROW. Resolving silently would leave the UI showing the new
   * state while the gateway kept enforcing the old one — the user would believe their
   * limits were off when they were not.
   */
  it('throws on failure rather than reporting a phantom success', async () => {
    mockFetch({
      ok: false,
      status: 400,
      json: async () => ({ message: 'mode must be one of: gated, full_credits' }),
    })
    await expect(billingApi.setLimitMode('tok', 'gated')).rejects.toThrow(
      'mode must be one of: gated, full_credits',
    )
  })

  /**
   * The only value that turns pacing OFF is the explicit opt-in. Everything else —
   * including a null from an older backend, or a mode this UI has never heard of —
   * must read as gated, so the switch can never claim pacing is off while the
   * gateway is still enforcing it.
   */
  it('reads everything except the explicit opt-in as gated', () => {
    expect(isPacingEnforced('full_credits')).toBe(false)
    expect(isPacingEnforced('gated')).toBe(true)
    for (const absent of [null, undefined]) {
      expect(isPacingEnforced(absent)).toBe(true)
    }
  })
})

describe('billingApi · invoice PDF', () => {
  /**
   * The path is a top-level helper so the route lives in one place. Asserting the
   * exact URL through the shared api base catches an accidental hard-coded host or a
   * missing segment before it reaches a user who is trying to download a receipt.
   */
  it('builds the invoice PDF path under the shared api base', () => {
    expect(invoicePdfPath(42)).toBe(`${API_BASE_URL}/billing/invoices/42/pdf`)
  })

  it('downloads the PDF with the bearer token, uncached, and returns the blob', async () => {
    const blob = new Blob(['%PDF-1.4'], { type: 'application/pdf' })
    mockFetch({ blob: async () => blob })

    const out = await downloadInvoicePdf('tok-123', 7)

    const [url, init] = calls[0]
    expect(url).toBe(invoicePdfPath(7))
    expect((init?.headers as Record<string, string>).authorization).toBe('Bearer tok-123')
    // A receipt must never be served from cache — the invoice can be voided or replaced.
    expect(init?.cache).toBe('no-store')
    expect(out).toBe(blob)
  })

  it('throws rather than resolving to a corrupt/empty blob on failure', async () => {
    mockFetch({ ok: false, status: 404, json: async () => ({ message: 'Invoice not found' }) })
    await expect(downloadInvoicePdf('tok', 999)).rejects.toThrow('Invoice not found')
  })
})

describe('billingApi · invoice detail', () => {
  /**
   * The detail payload is the document the customer sees after paying. Asserting
   * the exact route through the shared base catches a hard-coded host or a missing
   * segment before the success panel silently shows a fetch error instead of a
   * receipt.
   */
  it('fetches one invoice with the bearer token, uncached', async () => {
    mockFetch({ json: async () => ({ id: 42 }) })
    await billingApi.invoiceDetail('tok-123', 42)

    const [url, init] = calls[0]
    expect(url).toBe(`${API_BASE_URL}/billing/invoices/42`)
    expect((init?.headers as Record<string, string>).authorization).toBe('Bearer tok-123')
    // An invoice can be voided or replaced; a cached document can be actively wrong.
    expect(init?.cache).toBe('no-store')
  })

  it('passes an abort signal through, so leaving the page cancels the request', async () => {
    mockFetch({ json: async () => ({}) })
    const ctrl = new AbortController()
    await billingApi.invoiceDetail('tok', 7, ctrl.signal)
    expect(calls[0][1]?.signal).toBe(ctrl.signal)
  })
})

/**
 * The on-screen document and the PDF are the same document, so their strings
 * must be identical. These pin the exact output of the shared helpers — the
 * implementations mirror `receipt-pdf.ts` line for line, and a change here that
 * the PDF does not also make is a defect, not a preference.
 */
describe('invoice document formatting', () => {
  describe('money', () => {
    it('formats USD the way the PDF does', () => {
      expect(formatInvoiceMoney(105, 'USD')).toBe('$1.05')
      expect(formatInvoiceMoney(4_000_000, 'USD')).toBe('$40,000.00')
      expect(formatInvoiceMoney(0, 'USD')).toBe('$0.00')
    })

    it('uses an ASCII hyphen for negatives, not U+2212', () => {
      const out = formatInvoiceMoney(-105, 'USD')
      expect(out).toBe('-$1.05')
      // PDFKit cannot render the typographic minus; the panel must not emit it.
      expect(out.codePointAt(0)).toBe(0x2d)
      expect(out).not.toContain('−')
    })

    it('falls back to a plain amount for an unrenderable currency code', () => {
      expect(formatInvoiceMoney(105, 'NOT_A_CURRENCY')).toBe('1.05 NOT_A_CURRENCY')
    })
  })

  describe('credits', () => {
    it('renders whole credits with grouping, like the PDF', () => {
      expect(formatInvoiceCredits(40_000)).toBe('40,000 credits')
      expect(formatInvoiceCredits(0)).toBe('0 credits')
    })

    it('truncates a fractional credit rather than rounding it', () => {
      // The PDF formats from integer µcredits at 0dp and truncates.
      expect(formatInvoiceCredits(39_999.999)).toBe('39,999 credits')
    })

    it('degrades to 0 credits for a non-finite value', () => {
      expect(formatInvoiceCredits(Number.NaN)).toBe('0 credits')
    })
  })

  describe('dates', () => {
    it('reads the instant in Asia/Phnom_Penh with a two-digit day', () => {
      expect(formatInvoiceDate('2026-10-06T03:00:00Z')).toBe('06 Oct 2026')
      // 18:30 UTC is already the next calendar day in Phnom Penh (UTC+7).
      expect(formatInvoiceDate('2026-10-05T18:30:00Z')).toBe('06 Oct 2026')
      expect(formatInvoiceDate(new Date('2026-10-17T00:00:00Z'))).toBe('17 Oct 2026')
    })

    it('includes the time of day for a payment date', () => {
      expect(formatInvoiceDateTime('2026-10-17T07:32:00Z')).toBe('17 Oct 2026, 14:32')
    })

    it('renders an em dash only when there is no renderable instant', () => {
      expect(formatInvoiceDate(null)).toBe('—')
      expect(formatInvoiceDate('not-a-date')).toBe('—')
      expect(formatInvoiceDateTime(undefined)).toBe('—')
    })

    it('compresses a same-year period and keeps both years across a boundary', () => {
      expect(formatInvoicePeriod('2026-10-17T00:00:00Z', '2026-11-16T00:00:00Z')).toBe(
        '17 Oct – 16 Nov 2026',
      )
      expect(formatInvoicePeriod('2026-12-17T00:00:00Z', '2027-01-16T00:00:00Z')).toBe(
        '17 Dec 2026 – 16 Jan 2027',
      )
    })

    it('prints a single known endpoint instead of pairing it with a dash', () => {
      expect(formatInvoicePeriod('2026-10-17T00:00:00Z', null)).toBe('17 Oct 2026')
      expect(formatInvoicePeriod(null, '2026-11-16T00:00:00Z')).toBe('16 Nov 2026')
      expect(formatInvoicePeriod(null, null)).toBe('—')
    })
  })

  describe('total label', () => {
    it('says "Total paid" only for a settled charge', () => {
      expect(invoiceTotalLabel('subscription', 'paid')).toBe('Total paid')
    })

    it('says "Total" for an open or draft invoice', () => {
      expect(invoiceTotalLabel('subscription', 'open')).toBe('Total')
      expect(invoiceTotalLabel('proration', 'draft')).toBe('Total')
    })

    it('always says "Total" on a credit note, even when it is settled', () => {
      expect(invoiceTotalLabel('credit_note', 'paid')).toBe('Total')
      expect(invoiceTotalLabel('credit_note', 'open')).toBe('Total')
    })
  })

  describe('promo row', () => {
    it('prints a frozen code at a zero discount as $0.00, never -$0.00', () => {
      expect(invoicePromoRow('RAYU70', 0, 'USD')).toEqual({
        label: 'Promo code: RAYU70',
        value: '$0.00',
      })
    })

    it('signs a real discount with an ASCII hyphen', () => {
      expect(invoicePromoRow('RAYU70', 500, 'USD')).toEqual({
        label: 'Promo code: RAYU70',
        value: '-$5.00',
      })
    })

    it('falls back to a generic Discount label when no code is frozen', () => {
      expect(invoicePromoRow(null, 500, 'USD')).toEqual({
        label: 'Discount',
        value: '-$5.00',
      })
    })

    it('omits the row when there is neither a code nor a discount', () => {
      expect(invoicePromoRow(null, 0, 'USD')).toBeNull()
      expect(invoicePromoRow('   ', 0, 'USD')).toBeNull()
    })
  })
})

describe('usageApi · windows', () => {
  it('derives an ISO from/to pair from a day count', async () => {
    mockFetch({ json: async () => ({}) })
    await usageApi.summary('tok', 7)

    const [url] = calls[0]
    const params = new URLSearchParams(url.split('?')[1])
    const from = new Date(params.get('from')!)
    const to = new Date(params.get('to')!)
    expect(Number.isNaN(from.getTime())).toBe(false)
    const spanDays = (to.getTime() - from.getTime()) / 86_400_000
    expect(spanDays).toBeCloseTo(7, 1)
  })
})

describe('usageApi · opt-in cache', () => {
  it('defaults to an uncached request, exactly as before', async () => {
    mockFetch({ json: async () => ({}) })
    await usageApi.daily('tok', 7)
    expect(calls).toHaveLength(1)
  })

  it('reuses one response when a ttl is passed', async () => {
    // The cache is client-only, so the test installs a fake window for this one
    // file's already-imported module copy. `jest.resetModules` gives the cache
    // map a clean start so the assertion does not depend on other files.
    const globals = globalThis as { window?: unknown }
    globals.window = {}
    jest.resetModules()
    const fresh = require('./billingApi') as typeof import('./billingApi')
    const { clearReadCache } = require('./clientReadCache') as typeof import('./clientReadCache')
    clearReadCache()

    mockFetch({ json: async () => ({ points: [] }) })
    await fresh.usageApi.daily('tok', 7, undefined, 20_000)
    await fresh.usageApi.daily('tok', 7, undefined, 20_000)

    expect(calls).toHaveLength(1)
    delete globals.window
  })
})

describe('billingApi · multi-subscription targeting & slot helpers', () => {
  it('forwards optional subscriptionId on cancel, reactivate, setLimitMode, and plan-change routes', async () => {
    mockFetch({ json: async () => ({ changed: true }) })

    await billingApi.cancel('tok', 42)
    expect(calls[0][0]).toContain('/billing/cancel')
    expect(JSON.parse(String(calls[0][1]?.body))).toEqual({ subscriptionId: 42 })

    calls.length = 0
    await billingApi.reactivate('tok', 42)
    expect(calls[0][0]).toContain('/billing/reactivate')
    expect(JSON.parse(String(calls[0][1]?.body))).toEqual({ subscriptionId: 42 })

    calls.length = 0
    await billingApi.setLimitMode('tok', 'full_credits', 42)
    expect(JSON.parse(String(calls[0][1]?.body))).toEqual({
      mode: 'full_credits',
      subscriptionId: 42,
    })

    calls.length = 0
    await billingApi.previewPlanChange('tok', 'uncensored_pro', 42)
    expect(calls[0][0]).toContain('planCode=uncensored_pro&subscriptionId=42')

    calls.length = 0
    await billingApi.changePlan('tok', 'uncensored_pro', 42)
    expect(JSON.parse(String(calls[0][1]?.body))).toEqual({
      planCode: 'uncensored_pro',
      subscriptionId: 42,
    })

    calls.length = 0
    await billingApi.cancelPlanChange('tok', 42)
    expect(calls[0][0]).toContain('/billing/plan-change?subscriptionId=42')
    expect(calls[0][1]?.method).toBe('DELETE')
  })

  const makeOverview = (overrides?: Partial<BillingOverview>): BillingOverview => ({
    subscription: {
      id: 10,
      slotKey: 'base',
      planKind: 'base',
      planCode: 'pro',
      planName: 'Pro',
      status: 'active',
      tier: 2,
      priceCents: 1000,
      cancelAtPeriodEnd: false,
      billingRail: 'khqr',
      periodStart: '2026-12-01T00:00:00Z',
      periodEnd: '2026-12-31T00:00:00Z',
      termEnd: '2026-12-31T00:00:00Z',
      graceUntil: null,
      pendingPlanCode: null,
      entitled: true,
    },
    subscriptions: [
      {
        id: 10,
        slotKey: 'base',
        planKind: 'base',
        planCode: 'pro',
        planName: 'Pro',
        status: 'active',
        tier: 2,
        priceCents: 1000,
        cancelAtPeriodEnd: false,
        billingRail: 'khqr',
        billingInterval: 'monthly',
        billingMonths: 1,
        periodStart: '2026-12-01T00:00:00Z',
        periodEnd: '2026-12-31T00:00:00Z',
        creditCycleEnd: '2026-12-31T00:00:00Z',
        termEnd: '2026-12-31T00:00:00Z',
        graceUntil: null,
        pendingPlanCode: null,
        entitled: true,
        credits: { allocated: 50_000, used: 10_000, remaining: 40_000 },
        limitMode: 'gated',
        limitModeLockedUntil: null,
        pacing: {
          creditsPerWeek: 12_500,
          creditsPer5hPercent: 20,
          creditsPer5h: 2_500,
          sessionWindowMinutes: 300,
        },
      },
      {
        id: 22,
        slotKey: 'addon:uncensored_pack',
        planKind: 'addon',
        planCode: 'uncensored_pack',
        planName: 'Uncensored Pack',
        status: 'active',
        tier: 10,
        priceCents: 500,
        cancelAtPeriodEnd: false,
        billingRail: 'khqr',
        billingInterval: 'monthly',
        billingMonths: 1,
        periodStart: '2026-12-05T00:00:00Z',
        periodEnd: '2027-01-04T00:00:00Z',
        creditCycleEnd: '2027-01-04T00:00:00Z',
        termEnd: '2027-01-04T00:00:00Z',
        graceUntil: null,
        pendingPlanCode: null,
        entitled: true,
        credits: { allocated: 20_000, used: 3_000, remaining: 17_000 },
        limitMode: 'gated',
        limitModeLockedUntil: null,
        pacing: {
          creditsPerWeek: null,
          creditsPer5hPercent: null,
          creditsPer5h: null,
          sessionWindowMinutes: 300,
        },
      },
    ],
    credits: {
      subscriptionAllocated: 50_000,
      subscriptionUsed: 10_000,
      subscriptionRemaining: 40_000,
      paygBalance: 5_000,
      totalAvailable: 45_000,
      lifetimePaygPurchased: 5_000,
      lifetimePaygConsumed: 0,
      paygEnabled: true,
    },
    authority: 'v2',
    limitMode: 'gated',
    limitModeLockedUntil: null,
    pacing: {
      creditsPerWeek: 12_500,
      creditsPer5hPercent: 20,
      creditsPer5h: 2_500,
      sessionWindowMinutes: 300,
    },
    ...overrides,
  })

  it('extracts active add-ons and all active personal plan codes', () => {
    const overview = makeOverview()
    expect(activeAddonSubscriptionsOf(overview).map((s) => s.planCode)).toEqual([
      'uncensored_pack',
    ])
    expect([...activePlanCodesOf(overview)].sort()).toEqual(['pro', 'uncensored_pack'])
  })

  it('recognizes stacking a new add-on alongside an active base plan without renew-early warning', () => {
    const overview = makeOverview()
    const ctx = resolveCheckoutSlotContext(
      { code: 'vision_pack', name: 'Vision Pack', planKind: 'addon' },
      overview,
    )
    expect(ctx.isAddon).toBe(true)
    expect(ctx.isStackingNewAddon).toBe(true)
    expect(ctx.showRenewEarlyWarning).toBe(false)
    expect(ctx.sameSlotLiveSub).toBeNull()
    expect(ctx.activeBaseSub).toEqual({ planCode: 'pro', planName: 'Pro' })
  })

  it('scopes renew-early warning and remaining credits to the exact target add-on slot', () => {
    const overview = makeOverview()
    const ctx = resolveCheckoutSlotContext(
      { code: 'uncensored_pack', name: 'Uncensored Pack', planKind: 'addon' },
      overview,
    )
    expect(ctx.isAddon).toBe(true)
    expect(ctx.isStackingNewAddon).toBe(false)
    expect(ctx.isSameSlotRenewal).toBe(true)
    expect(ctx.showRenewEarlyWarning).toBe(true)
    expect(ctx.sameSlotLiveSub?.id).toBe(22)
    expect(ctx.sameSlotLiveSub?.remainingCredits).toBe(17_000)
  })

  it('scopes base upgrade warning to base credits while leaving add-on untouched', () => {
    const overview = makeOverview()
    const ctx = resolveCheckoutSlotContext(
      { code: 'max', name: 'Max', planKind: 'base' },
      overview,
    )
    expect(ctx.isAddon).toBe(false)
    expect(ctx.isSameSlotRenewal).toBe(false)
    expect(ctx.showRenewEarlyWarning).toBe(true)
    expect(ctx.sameSlotLiveSub?.planCode).toBe('pro')
    expect(ctx.sameSlotLiveSub?.remainingCredits).toBe(40_000)
  })

  it('never falsely flags an add-on as replacing base on legacy payloads without subscriptions[]', () => {
    const legacyOverview = makeOverview({ subscriptions: undefined })
    const addonCtx = resolveCheckoutSlotContext(
      { code: 'uncensored_pack', name: 'Uncensored Pack', planKind: 'addon' },
      legacyOverview,
    )
    expect(addonCtx.isStackingNewAddon).toBe(true)
    expect(addonCtx.showRenewEarlyWarning).toBe(false)

    const baseCtx = resolveCheckoutSlotContext(
      { code: 'max', name: 'Max', planKind: 'base' },
      legacyOverview,
    )
    expect(baseCtx.showRenewEarlyWarning).toBe(true)
    expect(baseCtx.sameSlotLiveSub?.remainingCredits).toBe(40_000)
  })
})
