import { changedRoutes, routeProbeSummary, type RouteProbeOutcome } from './routeProbe'
import type { HostedModelRoute, ProviderTestResult } from './types'

function route(over: Partial<HostedModelRoute> & { providerId: number }): HostedModelRoute {
  return {
    id: 1,
    upstreamModelId: 'up-1',
    inputCostMicroCentsPer1M: null,
    outputCostMicroCentsPer1M: null,
    cacheReadCostMicroCentsPer1M: null,
    cacheWriteCostMicroCentsPer1M: null,
    priority: 1,
    enabled: true,
    ...over,
  }
}

function result(ok: boolean, message = ''): ProviderTestResult {
  return {
    ok,
    classification: ok ? 'ok' : 'unknown_model',
    message,
    checks: { reachable: ok, keyAccepted: ok, modelAccepted: ok },
    latencyMs: 1,
    providerName: 'p',
    format: 'openai_chat',
    endpoint: 'http://x',
  }
}

describe('changedRoutes', () => {
  test('probes a brand-new route (id 0 before the save has no identity)', () => {
    const after = [route({ id: 7, providerId: 1 })]
    expect(changedRoutes([], after).map((r) => r.id)).toEqual([7])
  })

  test('skips a route whose provider and upstream id are unchanged', () => {
    const before = [route({ id: 7, providerId: 1 })]
    expect(changedRoutes(before, before)).toEqual([])
  })

  test('probes a retargeted route and a changed upstream id', () => {
    const before = [route({ id: 7, providerId: 1, upstreamModelId: 'a' })]
    const after = [
      route({ id: 7, providerId: 2, upstreamModelId: 'a' }),
      route({ id: 8, providerId: 3, upstreamModelId: 'b' }),
    ]
    expect(changedRoutes(before, after).map((r) => r.id).sort()).toEqual([7, 8])
  })

  test('probes a route that was just re-enabled', () => {
    const before = [route({ id: 7, providerId: 1, enabled: false })]
    const after = [route({ id: 7, providerId: 1, enabled: true })]
    expect(changedRoutes(before, after).map((r) => r.id)).toEqual([7])
  })

  test('never probes a disabled, unsaved or incomplete route', () => {
    const after = [
      route({ id: 7, providerId: 1, enabled: false }),
      route({ id: 0, providerId: 1 }),
      route({ id: 8, providerId: 1, upstreamModelId: '   ' }),
      route({ id: 9, providerId: 0 }),
    ]
    expect(changedRoutes([], after)).toEqual([])
  })
})

describe('routeProbeSummary', () => {
  const label = (id: number) => (id === 2 ? 'openrouter' : `provider ${id}`)

  test('is null when every route passed, so the caller can say "verified"', () => {
    const outcomes: RouteProbeOutcome[] = [
      { route: route({ id: 1, providerId: 1 }), priority: 1, result: result(true) },
      { route: route({ id: 2, providerId: 2 }), priority: 2, result: result(true) },
    ]
    expect(routeProbeSummary(outcomes, label)).toBeNull()
  })

  test('names the failing route, its provider and the provider\'s own reason', () => {
    const outcomes: RouteProbeOutcome[] = [
      { route: route({ id: 1, providerId: 1 }), priority: 1, result: result(true) },
      {
        route: route({ id: 2, providerId: 2 }),
        priority: 2,
        result: result(false, 'unknown model anthropic/claude-opus-4.6'),
      },
    ]
    expect(routeProbeSummary(outcomes, label)).toBe(
      'route 2 (openrouter) failed: unknown model anthropic/claude-opus-4.6',
    )
  })

  test('reports a probe the gateway refused to run', () => {
    const outcomes: RouteProbeOutcome[] = [
      { route: route({ id: 1, providerId: 1 }), priority: 1, result: null },
    ]
    expect(routeProbeSummary(outcomes, label)).toBe(
      'route 1 (provider 1): the gateway did not run the probe',
    )
  })
})
