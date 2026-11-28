/**
 * A deliberately narrow in-memory read cache for the console's rollup GETs.
 *
 * # Why this is safe
 *
 * It only ever holds PARSED JSON from GET responses that were already fetched
 * with the current user's bearer token, in this tab's memory, for the tab's
 * lifetime (a reload starts empty). Nothing is shared with another tab, another
 * device, or any cache layer — no HTTP cache, no CDN, no service worker. Because
 * the bearer is deliberately NOT part of the key, `clearReadCache()` is what
 * keeps ownership straight, and the session provider calls it on logout, on
 * refresh and whenever the resolved token changes. A request that started under
 * an older token can never land in a newer cache either: `clearReadCache()`
 * bumps a generation counter and results from a stale generation are discarded.
 *
 * It is off outside the browser. A module-level map in a server process would be
 * one map for every visitor, which is precisely the mistake this file exists to
 * avoid, so `typeof window === 'undefined'` always takes the uncached path.
 *
 * # What must never go through it
 *
 * Money-mutating or live-payment state: `/payments/*` (status polling, quotes,
 * KHQR), invoice PDFs, anything non-GET, and session/token refresh. Those have
 * no TTL to pass it, and `lib/billingApi.ts` only routes the usage rollups here
 * — `billingApi.get` keeps `cache: 'no-store'` as its default contract.
 */

/** One parsed response, timestamped when the response arrived (not when asked). */
interface Entry {
  storedAt: number
  value: unknown
}

/** Enough for every console rollup across a few windows; bounds a long session. */
const MAX_ENTRIES = 50

/** False in Node (SSR, route handlers, tests): the cache then never engages. */
const IS_BROWSER = typeof window !== 'undefined'

const entries = new Map<string, Entry>()
const inflight = new Map<string, Promise<unknown>>()

/**
 * Bumped by every clear. A request remembers the generation it started in and
 * refuses to store its result if the cache was cleared meanwhile, so a logout
 * mid-flight cannot deposit the previous account's rows into the new session.
 */
let generation = 0

/** Drop everything: entries in hand and requests still in flight. */
export function clearReadCache(): void {
  generation += 1
  entries.clear()
  inflight.clear()
}

function abortError(): Error {
  if (typeof DOMException === 'function') {
    return new DOMException('The operation was aborted.', 'AbortError')
  }
  const error = new Error('The operation was aborted.')
  error.name = 'AbortError'
  return error
}

/** Same message precedence as `billingApi`'s `get`: Nest's string or string[]. */
async function errorMessage(res: Response, url: string): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string | string[] }
    if (Array.isArray(body.message)) {
      return body.message.join(', ') || `${url} failed with ${res.status}`
    }
    if (body.message) return body.message
  } catch {
    // Non-JSON error body; the status alone will have to do.
  }
  return `${url} failed with ${res.status}`
}

/**
 * The real request. The caller's `signal` is stripped: the promise is shared by
 * every component that asked for this key, so one unmounting subscriber must not
 * cancel the response the others are waiting for (and want cached).
 */
async function readJson(url: string, init: RequestInit): Promise<unknown> {
  const res = await fetch(url, { ...init, signal: undefined })
  if (!res.ok) throw new Error(await errorMessage(res, url))
  return res.json()
}

function store(key: string, value: unknown): void {
  // Re-insert so iteration order is least-recently-stored last, then trim the
  // oldest rows. A stale row for the same key is replaced, never duplicated.
  entries.delete(key)
  entries.set(key, { storedAt: Date.now(), value })
  while (entries.size > MAX_ENTRIES) {
    const oldest = entries.keys().next().value
    if (oldest === undefined) break
    entries.delete(oldest)
  }
}

/**
 * Reject this caller with an AbortError when its signal fires, without touching
 * the shared request. `UsageDashboardSection.load` relies on `error.name ===
 * 'AbortError'` to swallow unmount aborts, so the shape has to match `fetch`'s.
 */
function awaitAbortable<T>(promise: Promise<T>, signal?: AbortSignal | null): Promise<T> {
  if (!signal) return promise
  if (signal.aborted) return Promise.reject(abortError())
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(abortError())
    signal.addEventListener('abort', onAbort, { once: true })
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort)
        resolve(value)
      },
      (error) => {
        signal.removeEventListener('abort', onAbort)
        reject(error)
      },
    )
  })
}

/**
 * GET `url` through the tab-local cache.
 *
 * `url` must be the fully built request URL (the key); the bearer header is not
 * part of it. A hit younger than `ttlMs` resolves without a fetch. Concurrent
 * callers for one key share a single request. Failures are never stored, and
 * what is stored is the parsed JSON, so no caller can consume a body twice. A
 * `ttlMs` of 0 (or any non-GET method) bypasses the cache entirely.
 */
export function cachedJson<T>(url: string, init: RequestInit, ttlMs: number): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase()
  if (!IS_BROWSER || method !== 'GET' || !(ttlMs > 0)) {
    return readJson(url, init) as Promise<T>
  }

  const key = url
  const hit = entries.get(key)
  if (hit) {
    if (Date.now() - hit.storedAt < ttlMs) return Promise.resolve(hit.value as T)
    entries.delete(key)
  }

  let pending = inflight.get(key)
  if (!pending) {
    const startedAt = generation
    pending = readJson(url, init).then(
      (value) => {
        // Only commit if the cache was not cleared while this was on the wire.
        if (startedAt === generation) {
          store(key, value)
          if (inflight.get(key) === pending) inflight.delete(key)
        }
        return value
      },
      (error) => {
        if (startedAt === generation && inflight.get(key) === pending) inflight.delete(key)
        throw error
      },
    )
    inflight.set(key, pending)
  }

  return awaitAbortable(pending as Promise<T>, init.signal)
}
