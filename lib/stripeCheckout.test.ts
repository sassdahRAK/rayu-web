/**
 * Tests for the shared pay-by-card helpers (Stripe + Dodo rails).
 *
 * # What is worth testing here
 *
 * The redirect + stash + return-poll contract is money code: a wrong stash key
 * or a rail flag that fails OPEN would either lose a paid checkout on return or
 * show a button that 501s. TypeScript cannot check any of that, so these pin:
 *
 *  * payWithCard sends `method: rail` and stashes under the PER-RAIL key —
 *    the default rail must stay 'stripe' so every pre-Dodo call site is
 *    unchanged;
 *  * useCardReturnPoll resumes from EITHER rail's stash and clears the key it
 *    read once the status is terminal (a redirect is not proof of payment);
 *  * useCardRailsEnabled is fail closed per rail: one rail's failed fetch must
 *    not enable — or disable — the other.
 *
 * The lib suite runs in a plain node environment with no React renderer, so
 * the hooks are driven through a minimal fake hook runtime below (state slots
 * + mount-time effects), the same fake-globals approach as the other lib tests.
 */
import { API_BASE_URL } from './config'
import {
  payWithCard,
  useCardRailsEnabled,
  useCardReturnPoll,
  useStripeEnabled,
  useStripeReturnPoll,
} from './stripeCheckout'

const STRIPE_KEY = 'rayu_stripe_pending_payment'
const DODO_KEY = 'rayu_dodo_pending_payment'

// ---------------------------------------------------------------------------
// Fake hook runtime. jest.mock is hoisted above the imports, so the factory
// may only close over `mock`-prefixed bindings; nothing reads them until a
// test actually calls a hook.
// ---------------------------------------------------------------------------

const mockRuntime = {
  slots: [] as unknown[],
  cursor: 0,
  effects: [] as Array<() => void | (() => void)>,
  cleanups: [] as Array<() => void>,
}

jest.mock('react', () => ({
  useState: (initial: unknown) => {
    const slot = mockRuntime.cursor++
    if (mockRuntime.slots.length <= slot) mockRuntime.slots.push(initial)
    const setState = (next: unknown) => {
      mockRuntime.slots[slot] =
        typeof next === 'function'
          ? (next as (prev: unknown) => unknown)(mockRuntime.slots[slot])
          : next
    }
    return [mockRuntime.slots[slot], setState]
  },
  useEffect: (effect: () => void | (() => void)) => {
    mockRuntime.effects.push(effect)
  },
}))

/** Mount a hook with fresh state and run its effects once, like React would. */
function mountHook<T>(hook: () => T): T {
  mockRuntime.slots = []
  mockRuntime.cursor = 0
  mockRuntime.effects = []
  mockRuntime.cleanups = []
  const result = hook()
  for (const effect of mockRuntime.effects.splice(0)) {
    const cleanup = effect()
    if (typeof cleanup === 'function') mockRuntime.cleanups.push(cleanup)
  }
  return result
}

/** Re-read the hook's return value after async state updates (no re-mount). */
function reread<T>(hook: () => T): T {
  mockRuntime.cursor = 0
  const result = hook()
  // Deps are unchanged, so React would not re-run the effects.
  mockRuntime.effects.length = 0
  return result
}

function unmountHook(): void {
  for (const cleanup of mockRuntime.cleanups.splice(0)) cleanup()
}

// Named use* wrappers so the hooks are called from hook-shaped functions.
function useReturnPollForTest() {
  return useCardReturnPoll('tok', 1000)
}
function useReturnPollNoToken() {
  return useCardReturnPoll(null)
}
function useRailsForTest() {
  return useCardRailsEnabled('tok')
}
function useRailsNoToken() {
  return useCardRailsEnabled(null)
}
function useStripeEnabledForTest() {
  return useStripeEnabled('tok')
}

// ---------------------------------------------------------------------------
// Fake fetch / sessionStorage / window, matching the other lib tests.
// ---------------------------------------------------------------------------

type FakeResponse = { ok: boolean; status: number; json: () => Promise<unknown> }
type FetchCall = { url: string; init?: RequestInit }

const calls: FetchCall[] = []
let responder: (url: string) => FakeResponse = () => jsonResponse({})

function jsonResponse(body: unknown, ok = true, status = 200): FakeResponse {
  return { ok, status, json: async () => body }
}

type FakeStorage = {
  items: Map<string, string>
  getItem: (k: string) => string | null
  setItem: (k: string, v: string) => void
  removeItem: (k: string) => void
}

function fakeStorage(): FakeStorage {
  const items = new Map<string, string>()
  return {
    items,
    getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => void items.set(k, v),
    removeItem: (k) => void items.delete(k),
  }
}

let storage: FakeStorage
let location: { href: string }

beforeEach(() => {
  calls.length = 0
  responder = () => jsonResponse({})
  global.fetch = jest.fn(async (input: unknown, init?: RequestInit) => {
    const url = String(input)
    calls.push({ url, init })
    return responder(url)
  }) as unknown as typeof fetch
  storage = fakeStorage()
  location = { href: '' }
  ;(globalThis as unknown as { sessionStorage: unknown }).sessionStorage = storage
  ;(globalThis as unknown as { window: unknown }).window = { location }
})

afterEach(() => {
  unmountHook()
  jest.useRealTimers()
  delete (globalThis as unknown as { sessionStorage?: unknown }).sessionStorage
  delete (globalThis as unknown as { window?: unknown }).window
})

describe('payWithCard · rails', () => {
  it('defaults to stripe: POSTs method stripe, stashes under the stripe key, redirects', async () => {
    responder = () =>
      jsonResponse({
        paymentId: 12,
        checkoutUrl: 'https://checkout.stripe.test/pay/abc',
        method: 'stripe',
      })

    await payWithCard('/payments/khqr', { planCode: 'pro' }, 'tok-123')

    expect(calls).toHaveLength(1)
    expect(calls[0].url).toBe(`${API_BASE_URL}/payments/khqr`)
    expect(calls[0].init?.method).toBe('POST')
    expect((calls[0].init?.headers as Record<string, string>).Authorization).toBe(
      'Bearer tok-123',
    )
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({ planCode: 'pro', method: 'stripe' })
    expect(storage.items.get(STRIPE_KEY)).toBe('12')
    expect(storage.items.has(DODO_KEY)).toBe(false)
    expect(location.href).toBe('https://checkout.stripe.test/pay/abc')
  })

  it('dodo rail POSTs method dodo and stashes under the dodo key', async () => {
    responder = () =>
      jsonResponse({
        paymentId: 77,
        checkoutUrl: 'https://checkout.dodo.test/pay/xyz',
        method: 'dodo',
      })

    await payWithCard('/payments/topup-khqr', { credits: 5000 }, 'tok-123', 'dodo')

    expect(calls[0].url).toBe(`${API_BASE_URL}/payments/topup-khqr`)
    expect(JSON.parse(String(calls[0].init?.body))).toEqual({ credits: 5000, method: 'dodo' })
    expect(storage.items.get(DODO_KEY)).toBe('77')
    expect(storage.items.has(STRIPE_KEY)).toBe(false)
    expect(location.href).toBe('https://checkout.dodo.test/pay/xyz')
  })

  it('throws on a non-2xx without stashing or redirecting', async () => {
    responder = () => jsonResponse({ message: 'Card rail is disabled' }, false, 501)

    await expect(
      payWithCard('/payments/khqr', { planCode: 'pro' }, 'tok', 'dodo'),
    ).rejects.toThrow('Card rail is disabled')
    expect(storage.items.size).toBe(0)
    expect(location.href).toBe('')
  })

  it('throws when the server returns no checkoutUrl', async () => {
    responder = () => jsonResponse({ paymentId: 5 })

    await expect(payWithCard('/payments/khqr', {}, 'tok', 'dodo')).rejects.toThrow(
      'The server did not return a Checkout URL.',
    )
    expect(storage.items.size).toBe(0)
    expect(location.href).toBe('')
  })
})

describe('useCardReturnPoll', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  it('resumes a stashed dodo payment, keeps polling while pending, clears the dodo key once paid', async () => {
    storage.items.set(DODO_KEY, '77')
    let status = 'pending'
    responder = () =>
      jsonResponse(
        status === 'paid'
          ? { status, activated: true, invoiceId: 9, invoiceNumber: 'INV-009' }
          : { status, activated: false },
      )

    mountHook(useReturnPollForTest)
    expect(calls[0].url).toBe(`${API_BASE_URL}/payments/77/status`)
    await jest.advanceTimersByTimeAsync(1)
    const first = reread(useReturnPollForTest)
    expect(first.pendingPaymentId).toBe(77)
    expect(first.status).toBe('pending')
    // Still in flight: the stash must survive a pending poll.
    expect(storage.items.get(DODO_KEY)).toBe('77')

    status = 'paid'
    await jest.advanceTimersByTimeAsync(1000)
    const settled = reread(useReturnPollForTest)
    expect(settled.status).toBe('paid')
    expect(settled.activated).toBe(true)
    expect(settled.invoiceId).toBe(9)
    expect(settled.invoiceNumber).toBe('INV-009')
    expect(storage.items.has(DODO_KEY)).toBe(false)
  })

  it('preserves the purchased add-on planCode and activated flag from /payments/:id/status', async () => {
    storage.items.set(DODO_KEY, '88')
    responder = () =>
      jsonResponse({
        status: 'paid',
        planCode: 'uncensored_pack',
        activated: true,
        invoiceId: 15,
        invoiceNumber: 'INV-015',
      })

    mountHook(useReturnPollForTest)
    await jest.advanceTimersByTimeAsync(1)

    const settled = reread(useReturnPollForTest)
    expect(settled.status).toBe('paid')
    expect(settled.planCode).toBe('uncensored_pack')
    expect(settled.activated).toBe(true)
    expect(settled.invoiceId).toBe(15)
    expect(storage.items.has(DODO_KEY)).toBe(false)
  })

  it('still resumes a stashed stripe payment and clears the stripe key', async () => {
    storage.items.set(STRIPE_KEY, '12')
    responder = () =>
      jsonResponse({ status: 'paid', activated: true, invoiceId: null, invoiceNumber: null })

    mountHook(useReturnPollForTest)
    await jest.advanceTimersByTimeAsync(1)

    const settled = reread(useReturnPollForTest)
    expect(calls[0].url).toBe(`${API_BASE_URL}/payments/12/status`)
    expect(settled.pendingPaymentId).toBe(12)
    expect(settled.status).toBe('paid')
    expect(settled.invoiceId).toBeNull()
    expect(storage.items.has(STRIPE_KEY)).toBe(false)
  })

  it('clears the stash on a terminal non-paid status', async () => {
    storage.items.set(DODO_KEY, '77')
    responder = () => jsonResponse({ status: 'expired', activated: false })

    mountHook(useReturnPollForTest)
    await jest.advanceTimersByTimeAsync(1)

    expect(reread(useReturnPollForTest).status).toBe('expired')
    expect(storage.items.has(DODO_KEY)).toBe(false)
  })

  it('does nothing when no checkout is stashed', async () => {
    mountHook(useReturnPollForTest)
    await jest.advanceTimersByTimeAsync(5000)

    const out = reread(useReturnPollForTest)
    expect(out.pendingPaymentId).toBeNull()
    expect(out.status).toBeNull()
    expect(calls).toHaveLength(0)
  })

  it('does not poll without a token', async () => {
    storage.items.set(DODO_KEY, '77')

    mountHook(useReturnPollNoToken)
    await jest.advanceTimersByTimeAsync(5000)

    expect(calls).toHaveLength(0)
    expect(storage.items.get(DODO_KEY)).toBe('77')
  })
})

describe('useCardRailsEnabled', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  it('fetches both rails in parallel with the bearer token', async () => {
    responder = () => jsonResponse({ enabled: true })

    mountHook(useRailsForTest)
    // Both requests are issued at mount without waiting for the other.
    expect(calls).toHaveLength(2)
    await jest.advanceTimersByTimeAsync(1)

    expect(reread(useRailsForTest)).toEqual({ stripe: true, dodo: true })
    expect(calls.map((c) => c.url).sort()).toEqual([
      `${API_BASE_URL}/payments/dodo/enabled`,
      `${API_BASE_URL}/payments/stripe/enabled`,
    ])
    for (const call of calls) {
      expect((call.init?.headers as Record<string, string>).Authorization).toBe('Bearer tok')
    }
  })

  it('fail closed: a failed dodo fetch yields false while stripe stays true', async () => {
    responder = (url) => {
      if (url.includes('/dodo/')) throw new Error('network down')
      return jsonResponse({ enabled: true })
    }

    mountHook(useRailsForTest)
    await jest.advanceTimersByTimeAsync(1)

    expect(reread(useRailsForTest)).toEqual({ stripe: true, dodo: false })
  })

  it('fail closed: a failed stripe fetch yields false while dodo stays true', async () => {
    responder = (url) => {
      if (url.includes('/stripe/')) throw new Error('network down')
      return jsonResponse({ enabled: true })
    }

    mountHook(useRailsForTest)
    await jest.advanceTimersByTimeAsync(1)

    expect(reread(useRailsForTest)).toEqual({ stripe: false, dodo: true })
  })

  it('a non-OK response never enables a rail', async () => {
    responder = (url) =>
      url.includes('/dodo/') ? jsonResponse({}, false, 501) : jsonResponse({ enabled: true })

    mountHook(useRailsForTest)
    await jest.advanceTimersByTimeAsync(1)

    // null is not `true`, so the button stays hidden — same fail-closed gate.
    expect(reread(useRailsForTest)).toEqual({ stripe: true, dodo: null })
  })

  it('stays null for both rails without a token and fetches nothing', async () => {
    mountHook(useRailsNoToken)
    await jest.advanceTimersByTimeAsync(1)

    expect(reread(useRailsNoToken)).toEqual({ stripe: null, dodo: null })
    expect(calls).toHaveLength(0)
  })
})

describe('backward-compatible wrappers', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  it('useStripeReturnPoll is the generalized return poll', () => {
    expect(useStripeReturnPoll).toBe(useCardReturnPoll)
  })

  it('useStripeEnabled still reports the stripe slice', async () => {
    responder = (url) => jsonResponse({ enabled: url.includes('/stripe/') })

    mountHook(useStripeEnabledForTest)
    await jest.advanceTimersByTimeAsync(1)

    expect(reread(useStripeEnabledForTest)).toBe(true)
  })
})
