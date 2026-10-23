import { consumeReferralClaimable, stashReferralClaimable } from './referralClaimFlag'

// The prompt must be genuinely one-shot: stashing survives the /sign-in →
// /dashboard redirect, and consuming CLEARS it so a later reload cannot re-show
// the prompt in the same tab.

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

function withWindow(sessionStorage: FakeStorage | null): void {
  ;(globalThis as unknown as { window: unknown }).window =
    sessionStorage === null ? {} : { sessionStorage }
}

const KEY = 'rayu_referral_claimable'

afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window
})

describe('referral claim flag hand-off', () => {
  it('stashes and then consumes the flag exactly once', () => {
    const storage = fakeStorage()
    withWindow(storage)

    stashReferralClaimable()
    expect(storage.items.get(KEY)).toBe('1')

    expect(consumeReferralClaimable()).toBe(true)
    expect(storage.items.has(KEY)).toBe(false)
    // Second read: the prompt cannot come back.
    expect(consumeReferralClaimable()).toBe(false)
  })

  it('reports nothing when no flag was stashed', () => {
    withWindow(fakeStorage())
    expect(consumeReferralClaimable()).toBe(false)
  })

  it('is a no-op without a window (server render)', () => {
    // No window at all — the helpers must not throw during SSR.
    expect(() => stashReferralClaimable()).not.toThrow()
    expect(consumeReferralClaimable()).toBe(false)
  })

  it('survives storage being unavailable', () => {
    withWindow(null) // window exists but has no sessionStorage
    expect(() => stashReferralClaimable()).not.toThrow()
    expect(consumeReferralClaimable()).toBe(false)
  })
})
