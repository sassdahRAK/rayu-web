/**
 * Per-browser-session "seen" bookkeeping for pop messages.
 *
 * The cookie is a SESSION cookie (no Max-Age/Expires): all tabs of one browser
 * session share it, it disappears when the browser closes, and a message that
 * was already shown never comes back before then. The value is a dot-separated
 * list of message ids, oldest first, capped at the newest MAX_SEEN ids.
 */

export const POP_SEEN_COOKIE = 'rayu_pop_seen'

/** How many ids the cookie may carry; older ones fall off. */
const MAX_SEEN = 50

function toSeenId(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value <= 0) return null
  return value
}

/** Parse a cookie value such as `12.44.9`. Garbage tokens are ignored. */
export function parseSeen(raw: string | null | undefined): Set<number> {
  const seen = new Set<number>()
  if (!raw) return seen
  for (const token of raw.split('.')) {
    if (!/^\d+$/.test(token)) continue
    const id = toSeenId(Number(token))
    if (id === null) continue
    // A repeated id moves to the end so the cap always drops the oldest.
    seen.delete(id)
    seen.add(id)
  }
  return new Set(Array.from(seen).slice(-MAX_SEEN))
}

/**
 * Serialize ids as `a.b.c`, deduped, insertion order preserved, keeping only
 * the newest MAX_SEEN. Repeating an id moves it to the newest position.
 */
export function serializeSeen(ids: Iterable<number>): string {
  const seen = new Set<number>()
  for (const value of ids) {
    const id = toSeenId(value)
    if (id === null) continue
    seen.delete(id)
    seen.add(id)
  }
  return Array.from(seen).slice(-MAX_SEEN).join('.')
}

/** Read the seen set from a `document.cookie`-style string. */
export function readSeenCookie(cookieString?: string): Set<number> {
  let raw = cookieString
  if (raw === undefined) {
    if (typeof document === 'undefined' || !document.cookie) return new Set<number>()
    raw = document.cookie
  }
  for (const part of raw.split(';')) {
    const eq = part.indexOf('=')
    if (eq < 0) continue
    if (part.slice(0, eq).trim() !== POP_SEEN_COOKIE) continue
    const value = part.slice(eq + 1).trim()
    let decoded = value
    try {
      decoded = decodeURIComponent(value)
    } catch {
      // A malformed percent-encoding cannot be produced by serializeSeen; fall
      // back to the raw value so parseSeen can still ignore anything invalid.
      decoded = value
    }
    return parseSeen(decoded)
  }
  return new Set<number>()
}

function secureAttribute(): string {
  if (typeof document !== 'undefined' && document.location?.protocol === 'https:') return '; Secure'
  if (typeof location !== 'undefined' && location.protocol === 'https:') return '; Secure'
  return ''
}

/**
 * Merge the ids into the current session cookie. Deliberately emits no
 * Max-Age/Expires, so the browser drops the cookie when it closes.
 */
export function markSeen(ids: number[]): void {
  if (typeof document === 'undefined') return
  const merged = serializeSeen([...readSeenCookie(), ...ids])
  try {
    document.cookie = `${POP_SEEN_COOKIE}=${merged}; path=/; SameSite=Lax${secureAttribute()}`
  } catch {
    // Cookies are unavailable (sandboxed iframe / disabled storage). Showing the
    // popup again is harmless; this helper must never break the page.
  }
}
