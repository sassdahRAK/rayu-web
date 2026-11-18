/**
 * In-memory rate limiting for the anonymous support bot.
 *
 * Two independent per-IP budgets (a sliding window and a UTC-day cap) plus a
 * process-wide UTC-day cap. State lives in module memory: good enough for a
 * single Next.js server instance, and deliberately dependency-free. `now` is
 * injectable so tests can move the clock without timers.
 */

export interface LimitResult {
  ok: boolean
  remaining: number
  resetAt: number
  retryAfterSec: number
}

const MINUTE_MS = 60_000
const SWEEP_THRESHOLD = 10_000

interface DayCount {
  day: string
  count: number
}

/** IP -> timestamps of accepted requests inside the current window. */
const ipHits = new Map<string, number[]>()
/** IP -> accepted requests for the current UTC day. */
const ipDaily = new Map<string, DayCount>()
/** Process-wide accepted requests for the current UTC day. */
let globalDaily: DayCount = { day: '', count: 0 }

/**
 * Read the first usable positive integer among `names`, clamped to at least 1,
 * lazily per call. Later names are only consulted when an earlier one is unset,
 * empty, or non-numeric.
 */
function intEnvAliased(names: string[], fallback: number): number {
  for (const name of names) {
    const raw = process.env[name]
    if (raw === undefined || raw === '') continue
    const parsed = Number.parseInt(raw, 10)
    if (Number.isFinite(parsed)) return Math.max(1, parsed)
  }
  return fallback
}

/** Read a positive integer env var, clamped to at least 1, lazily per call. */
function intEnv(name: string, fallback: number): number {
  return intEnvAliased([name], fallback)
}

function windowMs(): number {
  return intEnv('RAYU_BOT_IP_WINDOW_MINUTES', 10) * MINUTE_MS
}

function dayKey(now: number): string {
  return new Date(now).toISOString().slice(0, 10)
}

function nextUtcMidnight(now: number): number {
  const d = new Date(now)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1)
}

function retryAfter(resetAt: number, now: number): number {
  return Math.max(1, Math.ceil((resetAt - now) / 1000))
}

/** Drop expired window entries and stale daily entries once the maps grow large. */
function sweep(now: number, winMs: number, day: string): void {
  if (ipHits.size <= SWEEP_THRESHOLD && ipDaily.size <= SWEEP_THRESHOLD) return
  for (const [ip, hits] of ipHits) {
    const alive = hits.filter((ts) => ts > now - winMs)
    if (alive.length) ipHits.set(ip, alive)
    else ipHits.delete(ip)
  }
  for (const [ip, entry] of ipDaily) {
    if (entry.day !== day) ipDaily.delete(ip)
  }
}

/**
 * Consume one request for `ip`. Checks the sliding window and the per-IP daily
 * cap together; nothing is counted unless both allow the request.
 */
export function consumeIp(ip: string, now: number = Date.now()): LimitResult {
  const limit = intEnv('RAYU_BOT_IP_WINDOW_LIMIT', 6)
  const winMs = windowMs()
  const dailyCap = intEnv('RAYU_BOT_IP_DAILY_LIMIT', 50)
  const day = dayKey(now)

  sweep(now, winMs, day)

  // Bound live entries too: expiry-only sweeping cannot contain rotating IPs.
  if (!ipHits.has(ip) && ipHits.size >= SWEEP_THRESHOLD) ipHits.delete(ipHits.keys().next().value!)
  if (!ipDaily.has(ip) && ipDaily.size >= SWEEP_THRESHOLD) ipDaily.delete(ipDaily.keys().next().value!)
  const hits = (ipHits.get(ip) ?? []).filter((ts) => ts > now - winMs)
  ipHits.set(ip, hits)

  let daily = ipDaily.get(ip)
  if (!daily || daily.day !== day) {
    daily = { day, count: 0 }
    ipDaily.set(ip, daily)
  }

  if (hits.length >= limit) {
    const resetAt = (hits[0] ?? now) + winMs
    return { ok: false, remaining: 0, resetAt, retryAfterSec: retryAfter(resetAt, now) }
  }

  if (daily.count >= dailyCap) {
    const resetAt = nextUtcMidnight(now)
    return { ok: false, remaining: 0, resetAt, retryAfterSec: retryAfter(resetAt, now) }
  }

  hits.push(now)
  daily.count += 1

  const remaining = Math.min(limit - hits.length, dailyCap - daily.count)
  const resetAt = hits.length >= limit ? (hits[0] ?? now) + winMs : now + winMs
  return { ok: true, remaining: Math.max(0, remaining), resetAt, retryAfterSec: 0 }
}

/**
 * Consume one request against the process-wide UTC-day cap.
 * `RAYU_BOT_GLOBAL_DAILY_LIMIT` wins; `RAYU_BOT_DAILY_LIMIT` is the alias kept
 * for the approved plan's `.env` block.
 */
export function consumeGlobal(now: number = Date.now()): LimitResult {
  const cap = intEnvAliased(['RAYU_BOT_GLOBAL_DAILY_LIMIT', 'RAYU_BOT_DAILY_LIMIT'], 500)
  const day = dayKey(now)

  if (globalDaily.day !== day) globalDaily = { day, count: 0 }

  if (globalDaily.count >= cap) {
    const resetAt = nextUtcMidnight(now)
    return { ok: false, remaining: 0, resetAt, retryAfterSec: retryAfter(resetAt, now) }
  }

  globalDaily.count += 1
  return {
    ok: true,
    remaining: Math.max(0, cap - globalDaily.count),
    resetAt: nextUtcMidnight(now),
    retryAfterSec: 0,
  }
}
