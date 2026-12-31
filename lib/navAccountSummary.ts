/**
 * Lazy, read-only account summary for the header's account/Plans popovers.
 *
 * Reads ONLY the stored Rayu session already in this browser (never
 * `useRayuToken`, so no referral-claim flag is consumed and no OAuth exchange
 * is triggered), fetches `/billing/overview` once per TTL when a menu opens,
 * and returns null on any failure. Cache entries are keyed by the exact bearer
 * token they were fetched with so a different account can never be shown the
 * previous account's plan or balance.
 */
import { apiUrl } from './config'
import { readStoredRayuSession } from './homeNavigation'

export interface NavAccountSummary {
  planName: string | null
  creditsRemaining: number | null
  extraCredits: number | null
}

const TTL_MS = 60_000

let cache: { token: string; at: number; summary: NavAccountSummary } | null = null
let inflight: { token: string; promise: Promise<NavAccountSummary | null> } | null = null
let generation = 0

function finiteNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

/** Pure shape guard for `/billing/overview`; ignores missing/extra fields. */
export function summarizeNavBillingOverview(raw: unknown): NavAccountSummary | null {
  if (!raw || typeof raw !== 'object') return null
  const overview = raw as {
    subscription?: { planName?: unknown }
    team?: { planName?: unknown } | null
    credits?: { subscriptionRemaining?: unknown; paygBalance?: unknown; totalAvailable?: unknown }
  }
  const pickName = (value: unknown): string | null => {
    if (typeof value !== 'string') return null
    const trimmed = value.trim()
    return trimmed ? trimmed : null
  }
  const planName = pickName(overview.team?.planName) ?? pickName(overview.subscription?.planName)
  const remaining =
    finiteNumber(overview.credits?.subscriptionRemaining) ??
    finiteNumber(overview.credits?.totalAvailable)
  const extraCredits = finiteNumber(overview.credits?.paygBalance)
  if (!planName && remaining === null && extraCredits === null) return null
  return { planName, creditsRemaining: remaining, extraCredits }
}

/** Drop cached/in-flight data; used when no stored token is present. */
export function clearNavAccountSummaryCache(): void {
  generation += 1
  cache = null
  inflight = null
}

/** Fresh (within TTL) same-token summary, or null. */
export function readCachedNavAccountSummary(token: string | null, now = Date.now()): NavAccountSummary | null {
  if (!token || !cache || cache.token !== token) return null
  return now - cache.at < TTL_MS ? cache.summary : null
}

async function fetchSummary(token: string): Promise<NavAccountSummary | null> {
  const res = await fetch(apiUrl('/billing/overview'), {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) return null
  return summarizeNavBillingOverview(await res.json())
}

/**
 * Fetch (or reuse a fresh cached) summary for this exact token. Concurrent
 * callers for one token share one request; failures resolve to null and are
 * never cached.
 */
export function getNavAccountSummary(token: string | null): Promise<NavAccountSummary | null> {
  if (!token) return Promise.resolve(null)
  const cached = readCachedNavAccountSummary(token)
  if (cached) return Promise.resolve(cached)
  if (inflight && inflight.token === token) return inflight.promise
  const started = generation
  const promise = fetchSummary(token)
    .then((summary) => {
      if (summary && started === generation) {
        cache = { token, at: Date.now(), summary }
      }
      if (inflight?.promise === promise) inflight = null
      return summary
    })
    .catch(() => {
      if (inflight?.promise === promise) inflight = null
      return null
    })
  inflight = { token, promise }
  return promise
}

/** Whole-credit display shared by the account and Plans summaries. */
export function formatNavCredits(credits: number): string {
  return Math.trunc(credits).toLocaleString('en-US')
}

/** Current stored Rayu bearer, without importing the referral-aware hook. */
export function readNavStoredToken(): string | null {
  return readStoredRayuSession()?.accessToken ?? null
}
