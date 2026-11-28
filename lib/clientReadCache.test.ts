/**
 * Tests for the tab-local read cache.
 *
 * The cache is only safe because of a handful of non-obvious properties, so
 * those are what is asserted: a hit makes no request, concurrent callers share
 * one request, failures are never stored, a clear forces a refetch (and drops a
 * response that was still in flight when it happened), the map is capped, and an
 * aborted subscriber is rejected without cancelling the shared request.
 *
 * The module reads `typeof window` once at import, so every test loads a fresh
 * copy after installing a fake `window`.
 */
type FetchArgs = [input: string, init?: RequestInit]

function loadCache() {
  const globals = globalThis as { window?: unknown }
  globals.window = {}
  let mod!: typeof import('./clientReadCache')
  jest.isolateModules(() => {
    mod = require('./clientReadCache') as typeof import('./clientReadCache')
  })
  return mod
}

function mockFetch(response: {
  ok?: boolean
  status?: number
  json?: () => Promise<unknown>
}) {
  const calls: FetchArgs[] = []
  const fn = jest.fn(async (input: unknown, init?: RequestInit) => {
    calls.push([String(input), init])
    return {
      ok: response.ok ?? true,
      status: response.status ?? 200,
      json: response.json ?? (async () => ({})),
    } as Response
  })
  global.fetch = fn as unknown as typeof fetch
  return { calls, fn }
}

afterEach(() => {
  const globals = globalThis as { window?: unknown }
  delete globals.window
  jest.restoreAllMocks()
})

describe('clientReadCache · hits and dedupe', () => {
  it('serves a fresh entry without a second request', async () => {
    const { cachedJson } = loadCache()
    const { calls } = mockFetch({ json: async () => ({ total: 7 }) })

    const first = await cachedJson('http://api.test/usage?days=30', {}, 20_000)
    const second = await cachedJson('http://api.test/usage?days=30', {}, 20_000)

    expect(first).toEqual({ total: 7 })
    expect(second).toEqual({ total: 7 })
    expect(calls).toHaveLength(1)
  })

  it('shares one in-flight request between concurrent callers', async () => {
    const { cachedJson } = loadCache()
    const { calls } = mockFetch({ json: async () => ({ ok: true }) })

    const [a, b] = await Promise.all([
      cachedJson('http://api.test/a', {}, 20_000),
      cachedJson('http://api.test/a', {}, 20_000),
    ])

    expect(a).toEqual({ ok: true })
    expect(b).toEqual({ ok: true })
    expect(calls).toHaveLength(1)
  })

  it('refetches once the entry is older than the ttl', async () => {
    const { cachedJson } = loadCache()
    const { calls } = mockFetch({ json: async () => ({}) })
    const now = jest.spyOn(Date, 'now').mockReturnValue(1_000_000)

    await cachedJson('http://api.test/b', {}, 20_000)
    now.mockReturnValue(1_000_000 + 20_001)
    await cachedJson('http://api.test/b', {}, 20_000)

    expect(calls).toHaveLength(2)
  })

  it('never caches when the ttl is zero or the method is not GET', async () => {
    const { cachedJson } = loadCache()
    const { calls } = mockFetch({ json: async () => ({}) })

    await cachedJson('http://api.test/c', {}, 0)
    await cachedJson('http://api.test/c', {}, 0)
    await cachedJson('http://api.test/c', { method: 'POST' }, 20_000)
    await cachedJson('http://api.test/c', { method: 'POST' }, 20_000)

    expect(calls).toHaveLength(4)
  })
})

describe('clientReadCache · failure and clearing', () => {
  it('does not store a failed response', async () => {
    const { cachedJson } = loadCache()
    const failing = mockFetch({ ok: false, status: 500, json: async () => ({ message: 'boom' }) })
    await expect(cachedJson('http://api.test/d', {}, 20_000)).rejects.toThrow('boom')
    expect(failing.calls).toHaveLength(1)

    const ok = mockFetch({ json: async () => ({ fine: true }) })
    await expect(cachedJson('http://api.test/d', {}, 20_000)).resolves.toEqual({ fine: true })
    expect(ok.calls).toHaveLength(1)
  })

  it('clearReadCache forces the next read to go to the server', async () => {
    const { cachedJson, clearReadCache } = loadCache()
    const { calls } = mockFetch({ json: async () => ({}) })

    await cachedJson('http://api.test/e', {}, 20_000)
    clearReadCache()
    await cachedJson('http://api.test/e', {}, 20_000)

    expect(calls).toHaveLength(2)
  })

  it('discards a response that was in flight when the cache was cleared', async () => {
    const { cachedJson, clearReadCache } = loadCache()
    // Created up front, not inside `json()`: the mock's `json()` runs a
    // microtask after the call, and the clear has to land in between.
    let release!: (value: unknown) => void
    const gate = new Promise((resolve) => {
      release = resolve
    })
    const { calls } = mockFetch({ json: () => gate })

    const pending = cachedJson('http://api.test/f', {}, 20_000)
    clearReadCache()
    release({ from: 'previous account' })
    // The original caller still gets its own answer...
    await expect(pending).resolves.toEqual({ from: 'previous account' })

    // ...but it was not kept for the next account to read.
    await cachedJson('http://api.test/f', {}, 20_000)
    expect(calls).toHaveLength(2)
  })

  it('caps the map at 50 entries and drops the oldest', async () => {
    const { cachedJson } = loadCache()
    const { calls } = mockFetch({ json: async () => ({}) })

    for (let i = 0; i < 51; i += 1) {
      await cachedJson(`http://api.test/cap/${i}`, {}, 20_000)
    }
    expect(calls).toHaveLength(51)

    // Entry 0 was evicted, so this is a miss; entry 50 is still fresh.
    await cachedJson('http://api.test/cap/0', {}, 20_000)
    await cachedJson('http://api.test/cap/50', {}, 20_000)
    expect(calls).toHaveLength(52)
  })
})

describe('clientReadCache · abort', () => {
  it('rejects an aborted caller without cancelling the shared request', async () => {
    const { cachedJson } = loadCache()
    let release!: (value: unknown) => void
    const gate = new Promise((resolve) => {
      release = resolve
    })
    const { calls, fn } = mockFetch({ json: () => gate })

    const controller = new AbortController()
    const aborted = cachedJson('http://api.test/g', { signal: controller.signal }, 20_000)
    const survivor = cachedJson('http://api.test/g', {}, 20_000)
    controller.abort()

    await expect(aborted).rejects.toMatchObject({ name: 'AbortError' })
    // The shared fetch was started without the caller's signal.
    expect(fn.mock.calls[0][1]).toMatchObject({ signal: undefined })
    expect(calls).toHaveLength(1)

    release({ ok: true })
    await expect(survivor).resolves.toEqual({ ok: true })
    // The response that the survivor received was cached.
    await cachedJson('http://api.test/g', {}, 20_000)
    expect(calls).toHaveLength(1)
  })
})
