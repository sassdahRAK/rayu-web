import type { HostedModelRoute, ProviderTestResult } from './types'
import { requestProviderTest } from './providerTest'

/**
 * Proving a route before it is ever needed.
 *
 * A model's routes carry DIFFERENT upstream model ids per provider, so a typo in a
 * fallback route is invisible until the primary fails — precisely when nobody is
 * watching. After a save we therefore re-probe only the routes that were ADDED or
 * CHANGED, one 1-token request each, and report per route.
 */

/** A route is "changed" when its id is new, or its provider/upstream id moved. */
export function changedRoutes(
  before: HostedModelRoute[],
  after: HostedModelRoute[],
): HostedModelRoute[] {
  const previous = new Map(before.filter((r) => r.id > 0).map((r) => [r.id, r]))
  return after.filter((r) => {
    if (!r.enabled || r.id <= 0 || !r.providerId || !r.upstreamModelId.trim()) return false
    const old = previous.get(r.id)
    if (!old) return true
    return (
      old.providerId !== r.providerId ||
      old.upstreamModelId !== r.upstreamModelId ||
      !old.enabled
    )
  })
}

export interface RouteProbeOutcome {
  route: HostedModelRoute
  priority: number
  result: ProviderTestResult | null
}

/**
 * Probes each route with ITS OWN provider and upstream model id. A failure is
 * reported, never acted on: the model stays exactly as the admin saved it.
 */
export async function probeRoutes(
  token: string | null,
  modelCode: string,
  routes: HostedModelRoute[],
  onOutcome?: (outcome: RouteProbeOutcome) => void,
): Promise<RouteProbeOutcome[]> {
  if (!token) return []
  const out: RouteProbeOutcome[] = []
  const ordered = [...routes].sort((a, b) => a.priority - b.priority)
  for (const [index, route] of ordered.entries()) {
    const outcome = await requestProviderTest(token, {
      providerId: route.providerId,
      modelCode,
      routeId: route.id,
    })
    const result = outcome.status === 'done' ? outcome.result : null
    const entry: RouteProbeOutcome = { route, priority: index + 1, result }
    out.push(entry)
    onOutcome?.(entry)
  }
  return out
}

/**
 * One line an admin can act on: "Route 2 (openrouter) failed: unknown model id…".
 * Returns null when every probe passed, so the caller can say "all routes verified".
 */
export function routeProbeSummary(
  outcomes: RouteProbeOutcome[],
  providerLabel: (id: number) => string,
): string | null {
  const failed = outcomes.filter((o) => !o.result?.ok)
  if (failed.length === 0) return null
  return failed
    .map((o) => {
      const where = `route ${o.priority} (${providerLabel(o.route.providerId)})`
      if (!o.result) return `${where}: the gateway did not run the probe`
      const why = (o.result.message || o.result.classification).replace(/\s+/g, ' ').slice(0, 160)
      return `${where} failed: ${why}`
    })
    .join(' · ')
}
