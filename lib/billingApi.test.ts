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
  billingApi,
  downloadInvoicePdf,
  invoicePdfPath,
  isPacingEnforced,
  usageApi,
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
