import {
  MAX_MODEL_FALLBACKS,
  MAX_MODEL_ROUTES,
  calculateSafeCreditsFromRoutes,
  computeRouteEconomics,
  duplicateUpstreamIds,
  eligibleFallbackTargets,
  fallbackParityWarnings,
  fallbacksPayload,
  blankModel,
  blankRoute,
  codeFromModelId,
  microCentsToUsdText,
  modelCreditPriceForRoutes,
  modelFactsText,
  modelRoutes,
  modelsServedBy,
  primaryProviderId,
  resolveModelCreditPrice,
  resolveRouteCreditPrice,
  routesPayload,
  routesUsingProvider,
  usdTextToMicroCents,
  validateFallbacks,
  validateRoutes,
  validateTokenLimits,
  withModelFacts,
  type ModelFacts,
} from './modelRoutes'
import { formatContextWindow } from './contextWindow'
import { createModel, fetchModelFacts, patchModel } from './modelApi'
import type { HostedModel, HostedModelRoute } from './types'
import { formatTestReport } from './providerTest'

function route(over: Partial<HostedModelRoute> & { providerId: number }): HostedModelRoute {
  return {
    id: 0,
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

function model(over: Partial<HostedModel> & { code: string }): HostedModel {
  return {
    id: 1,
    label: over.code,
    description: null,
    providerId: 1,
    upstreamModelId: 'up-1',
    inputPricePer1MCents: 0,
    outputPricePer1MCents: 0,
    creditMultiplier: 1,
    outputCreditMultiplier: 1,
    cacheReadCreditMultiplier: null,
    cacheWriteCreditMultiplier: null,
    allowedPlanCodes: null,
    contextWindow: null,
    supportsReasoning: false,
    supportsImage: false,
    supportsTools: true,
    enabled: true,
    ...over,
  }
}

describe('cost conversion', () => {
  test('dollars text becomes whole micro-cents and back', () => {
    expect(usdTextToMicroCents('0.7')).toBe(70_000_000)
    expect(usdTextToMicroCents('0.00000001')).toBe(1)
    expect(microCentsToUsdText(70_000_000)).toBe('0.7')
  })

  test('a blank field is "unknown" (null), never zero', () => {
    // This is load-bearing: 0 would read as "free" in margin reporting.
    expect(usdTextToMicroCents('')).toBeNull()
    expect(usdTextToMicroCents('   ')).toBeNull()
  })

  test('non-numeric text is unknown, not NaN', () => {
    expect(usdTextToMicroCents('abc')).toBeNull()
  })
})

describe('routesPayload', () => {
  test('preserves null costs and omits priority (array order is the priority)', () => {
    const payload = routesPayload([
      route({ providerId: 2, upstreamModelId: ' b ', priority: 2 }),
      route({ providerId: 1, upstreamModelId: 'a', priority: 1, inputCostMicroCentsPer1M: 7_000_000 }),
    ])
    expect(payload).toEqual([
      {
        providerId: 1,
        upstreamModelId: 'a',
        inputCostMicroCentsPer1M: 7_000_000,
        outputCostMicroCentsPer1M: null,
        cacheReadCostMicroCentsPer1M: null,
        cacheWriteCostMicroCentsPer1M: null,
        inputCreditsPer1M: null,
        outputCreditsPer1M: null,
        cacheReadCreditsPer1M: null,
        cacheWriteCreditsPer1M: null,
        enabled: true,
      },
      {
        providerId: 2,
        upstreamModelId: 'b',
        inputCostMicroCentsPer1M: null,
        outputCostMicroCentsPer1M: null,
        cacheReadCostMicroCentsPer1M: null,
        cacheWriteCostMicroCentsPer1M: null,
        inputCreditsPer1M: null,
        outputCreditsPer1M: null,
        cacheReadCreditsPer1M: null,
        cacheWriteCreditsPer1M: null,
        enabled: true,
      },
    ])
    expect(payload[0]).not.toHaveProperty('priority')
  })

  test('sends the id only for routes that already exist', () => {
    const [existing] = routesPayload([route({ id: 11, providerId: 1 })])
    const [fresh] = routesPayload([route({ id: 0, providerId: 1, upstreamModelId: 'x' })])
    expect(existing).toHaveProperty('id', 11)
    expect(fresh).not.toHaveProperty('id')
  })

  test('never sends the legacy provider/upstream/cost fields', () => {
    const [only] = routesPayload([route({ providerId: 1 })])
    for (const legacy of [
      'providerId_',
      'inputPricePer1MCents',
      'outputPricePer1MCents',
      'inputCostMicroCentsPer1M_',
    ]) {
      expect(only).not.toHaveProperty(legacy)
    }
    // providerId IS part of the route body; this guards the legacy model-level name.
    expect(Object.keys(only!)).not.toContain('upstreamModelId_')
  })
})

describe('validateRoutes', () => {
  const ok = route({ providerId: 1, upstreamModelId: 'a' })

  test('needs at least one route', () => {
    expect(validateRoutes([], true)).toMatch(/at least one route/i)
  })

  test('caps the list at the backend limit', () => {
    const many = Array.from({ length: MAX_MODEL_ROUTES + 1 }, (_, i) =>
      route({ providerId: 1, upstreamModelId: `m${i}` }),
    )
    expect(validateRoutes(many, true)).toMatch(/at most 8 routes/i)
  })

  test('rejects a duplicate provider + upstream pair', () => {
    expect(validateRoutes([ok, { ...ok }], true)).toMatch(/only once/i)
  })

  test('the same provider twice with different upstream ids is allowed', () => {
    expect(validateRoutes([ok, { ...ok, upstreamModelId: 'b' }], true)).toBeNull()
  })

  test('requires a provider and an upstream id on every route', () => {
    expect(validateRoutes([route({ providerId: 0 })], true)).toMatch(/choose a provider/i)
    expect(validateRoutes([route({ providerId: 1, upstreamModelId: '  ' })], true)).toMatch(
      /upstream model id/i,
    )
  })

  test('an enabled model needs an enabled route; a disabled one does not', () => {
    const disabled = route({ providerId: 1, enabled: false })
    expect(validateRoutes([disabled], true)).toMatch(/at least one enabled route/i)
    expect(validateRoutes([disabled], false)).toBeNull()
  })
})

describe('modelRoutes', () => {
  test('uses the returned routes, sorted by priority', () => {
    const m = model({
      code: 'x',
      routes: [route({ providerId: 2, upstreamModelId: 'b', priority: 2 }), route({ providerId: 1, priority: 1 })],
    })
    expect(modelRoutes(m).map((r) => r.providerId)).toEqual([1, 2])
  })

  test('synthesizes one route for a pre-routes backend, with cents → micro-cents', () => {
    const m = model({ code: 'x', inputPricePer1MCents: 7, outputPricePer1MCents: 9 })
    expect(modelRoutes(m)).toEqual([
      expect.objectContaining({
        providerId: 1,
        upstreamModelId: 'up-1',
        inputCostMicroCentsPer1M: 7_000_000,
        outputCostMicroCentsPer1M: 9_000_000,
      }),
    ])
  })

  test('a legacy cents value of 0 means "unknown", not free', () => {
    const [only] = modelRoutes(model({ code: 'x', inputPricePer1MCents: 0 }))
    expect(only!.inputCostMicroCentsPer1M).toBeNull()
  })

  test('parses string costs from the BigInt serializer', () => {
    const m = model({
      code: 'x',
      routes: [route({ providerId: 1, inputCostMicroCentsPer1M: '7000000' as unknown as number })],
    })
    expect(modelRoutes(m)[0]!.inputCostMicroCentsPer1M).toBe(7_000_000)
  })
})

describe('primaryProviderId', () => {
  test('is the lowest-priority route provider', () => {
    const m = model({
      code: 'x',
      routes: [route({ providerId: 5, priority: 2 }), route({ providerId: 3, priority: 1 })],
    })
    expect(primaryProviderId(m)).toBe(3)
  })

  test('falls back to the legacy providerId', () => {
    expect(primaryProviderId(model({ code: 'x', providerId: 9 }))).toBe(9)
  })
})

describe('codeFromModelId', () => {
  test('slugifies an upstream id the way the backend expects', () => {
    expect(codeFromModelId('  DeepSeek/V4 Pro ')).toBe('deepseek-v4-pro')
    expect(codeFromModelId('claude-opus-4-6')).toBe('claude-opus-4-6')
    expect(codeFromModelId('')).toBe('')
  })
})

describe('routesUsingProvider', () => {
  test('counts routes, so a fallback-only provider is not reported as unused', () => {
    const models = [
      model({ code: 'a', providerId: 1 }),
      model({
        code: 'b',
        providerId: 1,
        routes: [route({ providerId: 1, priority: 1 }), route({ providerId: 8, priority: 2 })],
      }),
    ]
    expect(routesUsingProvider(models, 1)).toBe(2)
    // Provider 8 owns no model, but deleting it would break model b's fallback.
    expect(routesUsingProvider(models, 8)).toBe(1)
    expect(routesUsingProvider(models, 99)).toBe(0)
  })
})

describe('modelsServedBy', () => {
  test('lists primary models first, then models where the provider is a fallback', () => {
    const models = [
      model({
        code: 'fallback-only',
        providerId: 1,
        routes: [route({ providerId: 1, priority: 1 }), route({ providerId: 8, priority: 2 })],
      }),
      model({ code: 'primary', providerId: 8 }),
    ]
    expect(modelsServedBy(models, 8).map((m) => m.code)).toEqual(['primary', 'fallback-only'])
  })

  test('a provider with no traffic at all gets an empty list', () => {
    expect(modelsServedBy([model({ code: 'a', providerId: 1 })], 42)).toEqual([])
  })
})

describe('blankRoute', () => {
  test('starts with unknown costs and enabled', () => {
    expect(blankRoute(3)).toEqual({
      id: 0,
      providerId: 3,
      upstreamModelId: '',
      inputCostMicroCentsPer1M: null,
      outputCostMicroCentsPer1M: null,
      cacheReadCostMicroCentsPer1M: null,
      cacheWriteCostMicroCentsPer1M: null,
      inputCreditsPer1M: null,
      outputCreditsPer1M: null,
      cacheReadCreditsPer1M: null,
      cacheWriteCreditsPer1M: null,
      priority: 1,
      enabled: true,
    })
  })
})

describe('multi-provider credit pricing & failover economics', () => {
  test('resolveModelCreditPrice prefers authoritative *CreditsPer1M over legacy multipliers', () => {
    const resolved = resolveModelCreditPrice(
      model({
        code: 'deepseek-v4',
        inputCreditsPer1M: 2500,
        outputCreditsPer1M: 5000,
        cacheReadCreditsPer1M: 250,
        cacheWriteCreditsPer1M: 2500,
        // Stale legacy multiplier that used to overwrite inputCreditsPer1M on save!
        creditMultiplier: 1,
        outputCreditMultiplier: 1,
      }),
      1000,
    )
    expect(resolved).toEqual({
      inputCreditsPer1M: 2500,
      outputCreditsPer1M: 5000,
      cacheReadCreditsPer1M: 250,
      cacheWriteCreditsPer1M: 2500,
    })
  })

  test('computeRouteEconomics detects negative margin on an expensive fallback route and positive margin with a route override', () => {
    const modelCredits = {
      inputCreditsPer1M: 1000,
      outputCreditsPer1M: 2000,
      cacheReadCreditsPer1M: 100,
      cacheWriteCreditsPer1M: 1000,
    }
    // Primary route: $0.27 in / $1.10 out / $0.07 cache read
    const primary = route({
      providerId: 1,
      inputCostMicroCentsPer1M: 27_000_000,
      outputCostMicroCentsPer1M: 110_000_000,
      cacheReadCostMicroCentsPer1M: 7_000_000,
    })
    // Expensive fallback route: $1.50 in / $3.00 out / $1.50 cache read
    const fallbackLoss = route({
      providerId: 2,
      priority: 2,
      inputCostMicroCentsPer1M: 150_000_000,
      outputCostMicroCentsPer1M: 300_000_000,
      cacheReadCostMicroCentsPer1M: 150_000_000,
    })

    // At 1000 credits = $1.00
    const primaryEcon = computeRouteEconomics(primary, modelCredits, 1000, 1000)
    const fallbackEcon = computeRouteEconomics(fallbackLoss, modelCredits, 1000, 1000)

    expect(primaryEcon.costKnown).toBe(true)
    expect(primaryEcon.refTurnMarginPct).toBeGreaterThan(50)
    expect(fallbackEcon.costKnown).toBe(true)
    expect(fallbackEcon.refTurnMarginPct).toBeLessThan(0)

    // Now add a per-route credit override on the expensive fallback route
    const fallbackWithOverride = {
      ...fallbackLoss,
      inputCreditsPer1M: 3000,
      outputCreditsPer1M: 6000,
      cacheReadCreditsPer1M: 3000,
      cacheWriteCreditsPer1M: 3000,
    }
    const overriddenEcon = computeRouteEconomics(fallbackWithOverride, modelCredits, 1000, 1000)
    expect(overriddenEcon.hasCreditOverride).toBe(true)
    expect(overriddenEcon.refTurnMarginPct).toBeCloseTo(50, 1)
  })

  test('computeRouteEconomics applies discountPercent once after route overrides and leaves provider cost unchanged', () => {
    const modelCredits = {
      inputCreditsPer1M: 1000,
      outputCreditsPer1M: 2000,
      cacheReadCreditsPer1M: 100,
      cacheWriteCreditsPer1M: 1000,
    }
    const r = route({
      providerId: 2,
      inputCostMicroCentsPer1M: 150_000_000,
      outputCostMicroCentsPer1M: 300_000_000,
      cacheReadCostMicroCentsPer1M: 150_000_000,
      inputCreditsPer1M: 3000,
      outputCreditsPer1M: 6000,
      cacheReadCreditsPer1M: 3000,
      cacheWriteCreditsPer1M: 3000,
    })

    const baseEcon = computeRouteEconomics(r, modelCredits, 1000, 1000, 0)
    const discountedEcon = computeRouteEconomics(r, modelCredits, 1000, 1000, 20)
    const freeEcon = computeRouteEconomics(r, modelCredits, 1000, 1000, 100)

    expect(discountedEcon.discountPercent).toBe(20)
    expect(discountedEcon.baseCredits.inputCreditsPer1M).toBe(3000)
    expect(discountedEcon.effectiveCredits.inputCreditsPer1M).toBe(2400)
    expect(discountedEcon.effectiveCredits.outputCreditsPer1M).toBe(4800)
    expect(discountedEcon.effectiveCredits.cacheReadCreditsPer1M).toBe(2400)
    expect(discountedEcon.refTurnCostUsd).toBe(baseEcon.refTurnCostUsd)
    expect(discountedEcon.refTurnCredits).toBeCloseTo(baseEcon.refTurnCredits * 0.8, 6)
    expect(discountedEcon.refTurnRevenueUsd).toBeCloseTo(baseEcon.refTurnRevenueUsd! * 0.8, 6)
    expect(discountedEcon.refTurnMarginPct).toBeLessThan(baseEcon.refTurnMarginPct!)

    expect(freeEcon.discountPercent).toBe(100)
    expect(freeEcon.effectiveCredits.inputCreditsPer1M).toBe(0)
    expect(freeEcon.effectiveCredits.outputCreditsPer1M).toBe(0)
    expect(freeEcon.refTurnCredits).toBe(0)
    expect(freeEcon.refTurnRevenueUsd).toBe(0)
    expect(freeEcon.refTurnCostUsd).toBe(baseEcon.refTurnCostUsd)
    expect(freeEcon.refTurnMarginUsd).toBeCloseTo(-baseEcon.refTurnCostUsd!, 6)
    expect(freeEcon.refTurnMarginPct).toBeNull()

    const fractionalEcon = computeRouteEconomics(
      route({ providerId: 2 }),
      {
        inputCreditsPer1M: 1001,
        outputCreditsPer1M: 1001,
        cacheReadCreditsPer1M: 101,
        cacheWriteCreditsPer1M: 1001,
      },
      1000,
      1000,
      33,
    )
    expect(fractionalEcon.effectiveCredits.inputCreditsPer1M).toBeCloseTo(670.67, 6)
    expect(fractionalEcon.effectiveCredits.cacheReadCreditsPer1M).toBeCloseTo(67.67, 6)
    expect(fractionalEcon.refTurnCredits).toBe(20.168)
  })

  test('resolveRouteCreditPrice matches gateway cache_read inheritance and sentinel rules', () => {
    const partialInputOnly = route({
      providerId: 2,
      inputCreditsPer1M: 5000,
      outputCreditsPer1M: null,
      cacheReadCreditsPer1M: null,
    })

    // Explicit positive parent cacheRead is inherited even when route overrides input.
    expect(
      resolveRouteCreditPrice(partialInputOnly, {
        inputCreditsPer1M: 1000,
        outputCreditsPer1M: 2000,
        cacheReadCreditsPer1M: 50,
        cacheWriteCreditsPer1M: 1000,
      }),
    ).toEqual({
      inputCreditsPer1M: 5000,
      outputCreditsPer1M: 2000,
      cacheReadCreditsPer1M: 50,
      cacheWriteCreditsPer1M: 5000,
      hasOverride: true,
    })

    // Explicit zero parent cacheRead is inherited (free cache hits), never bumped to 10%.
    expect(
      resolveRouteCreditPrice(partialInputOnly, {
        inputCreditsPer1M: 1000,
        outputCreditsPer1M: 2000,
        cacheReadCreditsPer1M: 0,
        cacheWriteCreditsPer1M: 1000,
      }),
    ).toEqual({
      inputCreditsPer1M: 5000,
      outputCreditsPer1M: 2000,
      cacheReadCreditsPer1M: 0,
      cacheWriteCreditsPer1M: 5000,
      hasOverride: true,
    })

    // Explicit zero route cacheRead override is honored.
    expect(
      resolveRouteCreditPrice(
        route({
          providerId: 2,
          inputCreditsPer1M: 5000,
          outputCreditsPer1M: null,
          cacheReadCreditsPer1M: 0,
        }),
        {
          inputCreditsPer1M: 1000,
          outputCreditsPer1M: 2000,
          cacheReadCreditsPer1M: 250,
          cacheWriteCreditsPer1M: 1000,
        },
      ),
    ).toEqual({
      inputCreditsPer1M: 5000,
      outputCreditsPer1M: 2000,
      cacheReadCreditsPer1M: 0,
      cacheWriteCreditsPer1M: 5000,
      hasOverride: true,
    })

    // Negative parent cacheRead sentinel falls back to 10% of effective route input;
    // zero parent output falls back to effective route input.
    expect(
      resolveRouteCreditPrice(partialInputOnly, {
        inputCreditsPer1M: 1000,
        outputCreditsPer1M: 0,
        cacheReadCreditsPer1M: -1,
        cacheWriteCreditsPer1M: 1000,
      }),
    ).toEqual({
      inputCreditsPer1M: 5000,
      outputCreditsPer1M: 5000,
      cacheReadCreditsPer1M: 500,
      cacheWriteCreditsPer1M: 5000,
      hasOverride: true,
    })

    // Explicit negative route sentinels inherit parent raw values before resolving.
    expect(
      resolveRouteCreditPrice(
        route({
          providerId: 2,
          inputCreditsPer1M: -1,
          outputCreditsPer1M: -1,
          cacheReadCreditsPer1M: -1,
        }),
        {
          inputCreditsPer1M: 1000,
          outputCreditsPer1M: 2000,
          cacheReadCreditsPer1M: 0,
          cacheWriteCreditsPer1M: 1000,
        },
      ),
    ).toEqual({
      inputCreditsPer1M: 1000,
      outputCreditsPer1M: 2000,
      cacheReadCreditsPer1M: 0,
      cacheWriteCreditsPer1M: 1000,
      hasOverride: true,
    })
  })

  test('computeRouteEconomics previews partial overrides with explicit parent cacheRead (incl. 0) and 20% discount once', () => {
    const partialRoute = route({
      providerId: 2,
      inputCreditsPer1M: 5000,
      outputCreditsPer1M: null,
      cacheReadCreditsPer1M: null,
      inputCostMicroCentsPer1M: 100_000_000,
      outputCostMicroCentsPer1M: 200_000_000,
      cacheReadCostMicroCentsPer1M: 10_000_000,
    })

    // Explicit 0 parent cacheRead with 20% discount.
    const freeCacheEcon = computeRouteEconomics(
      partialRoute,
      {
        inputCreditsPer1M: 1000,
        outputCreditsPer1M: 2000,
        cacheReadCreditsPer1M: 0,
        cacheWriteCreditsPer1M: 1000,
      },
      1000,
      1000,
      20,
    )
    expect(freeCacheEcon.baseCredits).toEqual({
      inputCreditsPer1M: 5000,
      outputCreditsPer1M: 2000,
      cacheReadCreditsPer1M: 0,
      cacheWriteCreditsPer1M: 5000,
    })
    expect(freeCacheEcon.effectiveCredits).toEqual({
      inputCreditsPer1M: 4000,
      outputCreditsPer1M: 1600,
      cacheReadCreditsPer1M: 0,
      cacheWriteCreditsPer1M: 4000,
    })
    // 20K * 4 + 80K * 0 + 2K * 1.6 = 83.2 credits
    expect(freeCacheEcon.refTurnCredits).toBe(83.2)

    // Explicit positive parent cacheRead (50) with 20% discount.
    const explicitCacheEcon = computeRouteEconomics(
      partialRoute,
      {
        inputCreditsPer1M: 1000,
        outputCreditsPer1M: 2000,
        cacheReadCreditsPer1M: 50,
        cacheWriteCreditsPer1M: 1000,
      },
      1000,
      1000,
      20,
    )
    expect(explicitCacheEcon.baseCredits.cacheReadCreditsPer1M).toBe(50)
    expect(explicitCacheEcon.effectiveCredits.cacheReadCreditsPer1M).toBe(40)
    // 20K * 4 + 80K * 0.04 + 2K * 1.6 = 86.4 credits
    expect(explicitCacheEcon.refTurnCredits).toBe(86.4)

    // Negative parent cacheRead sentinel + 0 parent output resolves against route input, then discounts 20% once.
    const sentinelEcon = computeRouteEconomics(
      partialRoute,
      {
        inputCreditsPer1M: 1000,
        outputCreditsPer1M: 0,
        cacheReadCreditsPer1M: -1,
        cacheWriteCreditsPer1M: 1000,
      },
      1000,
      1000,
      20,
    )
    expect(sentinelEcon.baseCredits).toEqual({
      inputCreditsPer1M: 5000,
      outputCreditsPer1M: 5000,
      cacheReadCreditsPer1M: 500,
      cacheWriteCreditsPer1M: 5000,
    })
    expect(sentinelEcon.effectiveCredits).toEqual({
      inputCreditsPer1M: 4000,
      outputCreditsPer1M: 4000,
      cacheReadCreditsPer1M: 400,
      cacheWriteCreditsPer1M: 4000,
    })
    // 20K * 4 + 80K * 0.4 + 2K * 4 = 120 credits
    expect(sentinelEcon.refTurnCredits).toBe(120)
  })

  test('modelCreditPriceForRoutes preserves modern sentinel markers for route overrides without changing parent display or legacy rows', () => {
    const partialRoute = route({
      providerId: 2,
      inputCreditsPer1M: 5000,
      outputCreditsPer1M: null,
      cacheReadCreditsPer1M: null,
      inputCostMicroCentsPer1M: 100_000_000,
      outputCostMicroCentsPer1M: 200_000_000,
      cacheReadCostMicroCentsPer1M: 10_000_000,
    })

    const modernWithSentinels = model({
      code: 'modern-sentinels',
      inputCreditsPer1M: 1000,
      outputCreditsPer1M: 0,
      cacheReadCreditsPer1M: -1,
      creditMultiplier: 9,
      outputCreditMultiplier: 9,
      cacheReadCreditMultiplier: 9,
    })

    // Parent displayed price resolves against parent input as before.
    expect(resolveModelCreditPrice(modernWithSentinels, 1000)).toEqual({
      inputCreditsPer1M: 1000,
      outputCreditsPer1M: 1000,
      cacheReadCreditsPer1M: 100,
      cacheWriteCreditsPer1M: 1000,
    })

    // Route preview price preserves markers so overridden route input drives fallback rates.
    const routeBase = modelCreditPriceForRoutes(modernWithSentinels, 1000)
    expect(routeBase).toEqual({
      inputCreditsPer1M: 1000,
      outputCreditsPer1M: 0,
      cacheReadCreditsPer1M: -1,
      cacheWriteCreditsPer1M: 1000,
    })
    const routeEcon = computeRouteEconomics(partialRoute, routeBase, 1000, 1000, 20)
    expect(routeEcon.baseCredits).toEqual({
      inputCreditsPer1M: 5000,
      outputCreditsPer1M: 5000,
      cacheReadCreditsPer1M: 500,
      cacheWriteCreditsPer1M: 5000,
    })
    expect(routeEcon.effectiveCredits).toEqual({
      inputCreditsPer1M: 4000,
      outputCreditsPer1M: 4000,
      cacheReadCreditsPer1M: 400,
      cacheWriteCreditsPer1M: 4000,
    })
    expect(routeEcon.refTurnCredits).toBe(120)

    // Negative output marker on a modern row is also preserved.
    const modernNegativeOutput = model({
      code: 'modern-neg-out',
      inputCreditsPer1M: 1000,
      outputCreditsPer1M: -1,
      cacheReadCreditsPer1M: 0,
    })
    expect(resolveRouteCreditPrice(partialRoute, modelCreditPriceForRoutes(modernNegativeOutput, 1000))).toEqual({
      inputCreditsPer1M: 5000,
      outputCreditsPer1M: 5000,
      cacheReadCreditsPer1M: 0,
      cacheWriteCreditsPer1M: 5000,
      hasOverride: true,
    })

    // Legacy multiplier-only rows remain completely unchanged.
    const legacyModel = model({
      code: 'legacy-row',
      inputCreditsPer1M: undefined,
      outputCreditsPer1M: 0,
      cacheReadCreditsPer1M: -1,
      creditMultiplier: 2,
      outputCreditMultiplier: 3,
      cacheReadCreditMultiplier: 0.25,
    })
    expect(modelCreditPriceForRoutes(legacyModel, 1000)).toEqual(
      resolveModelCreditPrice(legacyModel, 1000),
    )
    expect(modelCreditPriceForRoutes(legacyModel, 1000)).toEqual({
      inputCreditsPer1M: 2000,
      outputCreditsPer1M: 3000,
      cacheReadCreditsPer1M: 250,
      cacheWriteCreditsPer1M: 2000,
    })
  })

  test('calculateSafeCreditsFromRoutes computes safe 4-bucket credits from the worst enabled route', () => {
    const r1 = route({
      providerId: 1,
      priority: 1,
      inputCostMicroCentsPer1M: 40_000_000, // $0.40/1M
      outputCostMicroCentsPer1M: 100_000_000, // $1.00/1M
      cacheReadCostMicroCentsPer1M: 4_000_000, // $0.04/1M
    })
    const r2 = route({
      providerId: 2,
      priority: 2,
      inputCostMicroCentsPer1M: 120_000_000, // $1.20/1M
      outputCostMicroCentsPer1M: 240_000_000, // $2.40/1M
      cacheReadCostMicroCentsPer1M: 12_000_000, // $0.12/1M
    })
    const safeWorst = calculateSafeCreditsFromRoutes([r1, r2], {
      creditsPerDollar: 1000,
      targetMarginPct: 50,
      basis: 'worst',
    })
    // At 50% margin and 1000 cr/$, $1.20 cost requires $2.40 revenue = 2400 credits/1M
    expect(safeWorst).toEqual({
      inputCreditsPer1M: 2400,
      outputCreditsPer1M: 4800,
      cacheReadCreditsPer1M: 240,
      cacheWriteCreditsPer1M: 2400,
    })
  })
})

describe('duplicateUpstreamIds', () => {
  const provider = (id: number, format: string) =>
    ({ id, format } as unknown as Parameters<typeof duplicateUpstreamIds>[1][number])

  test('warns when one id appears on two formats — the copy-paste signature', () => {
    const routes = [
      route({ id: 1, providerId: 1, upstreamModelId: 'claude-opus-5.5', priority: 1 }),
      route({ id: 2, providerId: 2, upstreamModelId: 'claude-opus-5.5', priority: 2 }),
    ]
    const providers = [provider(1, 'kiro-provider'), provider(2, 'openai_chat')]
    expect(duplicateUpstreamIds(routes, providers)).toEqual([
      { upstreamModelId: 'claude-opus-5.5', routeLabels: ['route 1', 'route 2'] },
    ])
  })

  test('does NOT warn when both providers speak the same format', () => {
    // Two OpenAI-compatible hosts legitimately serve the same upstream id.
    const routes = [
      route({ id: 1, providerId: 1, upstreamModelId: 'deepseek-v4-pro' }),
      route({ id: 2, providerId: 2, upstreamModelId: 'deepseek-v4-pro', priority: 2 }),
    ]
    const providers = [provider(1, 'openai_chat'), provider(2, 'openai_chat')]
    expect(duplicateUpstreamIds(routes, providers)).toEqual([])
  })

  test('ignores disabled routes and distinct ids', () => {
    const routes = [
      route({ id: 1, providerId: 1, upstreamModelId: 'a' }),
      route({ id: 2, providerId: 2, upstreamModelId: 'a', enabled: false, priority: 2 }),
      route({ id: 3, providerId: 2, upstreamModelId: 'b', priority: 3 }),
    ]
    expect(duplicateUpstreamIds(routes, [provider(1, 'kiro-provider'), provider(2, 'openai_chat')])).toEqual([])
  })
})

describe('formatTestReport', () => {
  test('produces a copyable block naming the route, the upstream id and the fix', () => {
    const text = formatTestReport({
      ok: false,
      classification: 'unknown_model',
      message: 'unknown model id sent',
      suggestion: 'Check that the id matches THIS provider.',
      checks: { reachable: true, keyAccepted: true, modelAccepted: false },
      httpStatus: 400,
      latencyMs: 412,
      providerName: 'openrouter',
      format: 'openai_chat',
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      modelCode: 'claude-opus-5.5',
      upstreamModelId: 'anthropic/claude-opus-4.6',
      routeId: 22,
      routePriority: 2,
      keyId: 3,
      maskedKey: 'sk-or-••••0d88',
    })
    expect(text).toContain('FAILED')
    expect(text).toContain('unknown_model')
    expect(text).toContain('Route probed:  #22 · priority 2 (fallback)')
    expect(text).toContain('Upstream id:   anthropic/claude-opus-4.6')
    expect(text).toContain('Model id accepted:     NO')
    expect(text).toContain('Fix: Check that the id matches THIS provider.')
  })

  test('a passing probe says PASSED and reports yes for every stage', () => {
    const text = formatTestReport({
      ok: true,
      classification: 'ok',
      message: 'Model responded successfully.',
      checks: { reachable: true, keyAccepted: true, modelAccepted: true },
      latencyMs: 200,
      providerName: 'deepseek',
      format: 'openai_chat',
      endpoint: 'http://x',
    })
    expect(text).toContain('PASSED')
    expect(text).toContain('Model id accepted:     yes')
    expect(text).not.toContain('Fix:')
  })
})

describe('the size from which on a model costs more', () => {
  const draft = { ...blankModel(), code: 'gpt-9-sun', contextWindow: 400_000, maxOutputTokens: 64_000 }
  const facts: ModelFacts = {
    name: 'GPT-9 Sun',
    maker: 'openai/gpt-9-sun',
    contextWindow: 1_000_000,
    maxInputTokens: null,
    maxOutputTokens: 128_000,
    priceStepTokens: 272_000,
  }

  test('can be larger than the window, but has to be a size', () => {
    const errorFor = (priceStepTokens: number | null | undefined) =>
      validateTokenLimits({ ...draft, priceStepTokens }).error
    expect([undefined, null, 272_000, 2_000_000].map(errorFor)).toEqual([null, null, null, null])
    expect(errorFor(100)).toMatch(/1K and 20M/)
  })

  test('is only sent to a backend that knows it, or if somebody typed it', async () => {
    const sent: unknown[] = []
    const apiFetch = async (_path: string, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body)))
      return new Response()
    }
    await createModel(apiFetch, 1, draft)
    expect(sent[0]).not.toHaveProperty('priceStepTokens')
    for (const priceStepTokens of [null, 272_000]) {
      await patchModel(apiFetch, 'gpt-9-sun', { ...draft, priceStepTokens }, true)
      expect(sent.at(-1)).toHaveProperty('priceStepTokens', priceStepTokens)
    }
  })

  test('models.dev can fill it in, and keeps what it does not know', () => {
    expect(withModelFacts({ ...draft, maxInputTokens: 300_000 }, facts)).toMatchObject({
      code: 'gpt-9-sun',
      contextWindow: 1_000_000,
      maxInputTokens: 300_000,
      maxOutputTokens: 128_000,
      priceStepTokens: 272_000,
    })
    expect(modelFactsText(facts, formatContextWindow)).toBe(
      'GPT-9 Sun: window 1M, max output 128K, costs more above 272K',
    )
    expect(modelFactsText({ ...facts, maker: null, priceStepTokens: null }, formatContextWindow)).toBe(
      'GPT-9 Sun: window 1M, max output 128K, one price for every size (from resellers)',
    )
  })

  test('asks with the name at the provider first', async () => {
    const asked: string[] = []
    await fetchModelFacts(async (path) => (asked.push(path), new Response()), ['openai/gpt-9 sun', 'mine'])
    expect(asked).toEqual(['/admin/models/facts?name=openai%2Fgpt-9+sun&name=mine'])
  })
})

describe('validateTokenLimits', () => {
  test('allows blank limits and valid asymmetric or shared limits', () => {
    expect(
      validateTokenLimits({ contextWindow: null, maxInputTokens: null, maxOutputTokens: null })
        .error,
    ).toBeNull()
    expect(
      validateTokenLimits({
        contextWindow: 400_000,
        maxInputTokens: 272_000,
        maxOutputTokens: 128_000,
      }).error,
    ).toBeNull()
    expect(
      validateTokenLimits({
        contextWindow: 1_000_000,
        maxInputTokens: 1_000_000,
        maxOutputTokens: 64_000,
      }).error,
    ).toBeNull()
  })

  test('rejects maxInputTokens or maxOutputTokens exceeding contextWindow or out of bounds', () => {
    const tooLargeOut = validateTokenLimits({
      contextWindow: 128_000,
      maxInputTokens: null,
      maxOutputTokens: 200_000,
    })
    expect(tooLargeOut.maxOutputError).toMatch(/cannot exceed context window/i)
    expect(tooLargeOut.error).toBe(tooLargeOut.maxOutputError)

    const tooLargeIn = validateTokenLimits({
      contextWindow: 128_000,
      maxInputTokens: 256_000,
      maxOutputTokens: 16_384,
    })
    expect(tooLargeIn.maxInputError).toMatch(/cannot exceed context window/i)
    expect(tooLargeIn.error).toBe(tooLargeIn.maxInputError)

    expect(
      validateTokenLimits({ contextWindow: 500, maxInputTokens: null, maxOutputTokens: null })
        .contextError,
    ).toMatch(/1K and 20M/i)
    expect(
      validateTokenLimits({ contextWindow: 128_000, maxInputTokens: null, maxOutputTokens: 100 })
        .maxOutputError,
    ).toMatch(/256 and 2M/i)
  })
})

describe('Tier 3 model fallbacks', () => {
  test('fallbacksPayload orders by priority and omits empty entries', () => {
    const out = fallbacksPayload([
      { id: 2, fallbackModelCode: ' model-b ', priority: 2, enabled: false },
      { id: 1, fallbackModelCode: 'model-a', priority: 1, enabled: true },
      { id: 3, fallbackModelCode: '   ', priority: 3, enabled: true },
    ])
    expect(out).toEqual([
      { fallbackModelCode: 'model-a', enabled: true },
      { fallbackModelCode: 'model-b', enabled: false },
    ])
  })

  test('eligibleFallbackTargets filters out self, duplicates, restricted, and mandatory-policy models', () => {
    const catalog = [
      model({ code: 'primary' }),
      model({ code: 'public-ok' }),
      model({ code: 'already-picked' }),
      model({ code: 'restricted-model', modelType: 'assignment', accessMode: 'restricted' }),
      model({
        code: 'policy-gated',
        policy: {
          id: 1,
          slug: 'tos',
          title: 'Terms',
          riskLevel: 'uncensored',
          version: 1,
          isActive: true,
          requiresAdminApproval: false,
          requiresIdentityVerification: false,
          requiresPolicyAcceptance: true,
        },
      }),
    ]
    const eligible = eligibleFallbackTargets('primary', catalog, new Set(['already-picked']))
    expect(eligible.map((m) => m.code)).toEqual(['public-ok'])
  })

  test('validateFallbacks rejects self-reference, duplicates, and exceeding max cap', () => {
    expect(
      validateFallbacks('primary', [
        { id: 0, fallbackModelCode: 'primary', priority: 1, enabled: true },
      ]),
    ).toMatch(/cannot fall back to itself/i)
    expect(
      validateFallbacks('primary', [
        { id: 0, fallbackModelCode: 'b', priority: 1, enabled: true },
        { id: 0, fallbackModelCode: 'b', priority: 2, enabled: true },
      ]),
    ).toMatch(/more than once/i)
    expect(
      validateFallbacks(
        'primary',
        Array.from({ length: MAX_MODEL_FALLBACKS + 1 }, (_, i) => ({
          id: 0,
          fallbackModelCode: `m-${i}`,
          priority: i + 1,
          enabled: true,
        })),
      ),
    ).toMatch(/at most/i)
    expect(
      validateFallbacks('primary', [
        { id: 0, fallbackModelCode: 'b', priority: 1, enabled: true },
        { id: 0, fallbackModelCode: 'c', priority: 2, enabled: false },
      ]),
    ).toBeNull()
  })

  test('fallbackParityWarnings flags disabled targets and missing capabilities', () => {
    const warnings = fallbackParityWarnings(
      { supportsImage: true, supportsReasoning: true, supportsTools: true },
      model({
        code: 'b',
        enabled: false,
        supportsImage: false,
        supportsReasoning: false,
        supportsTools: true,
      }),
    )
    expect(warnings).toHaveLength(2)
    expect(warnings[0]).toMatch(/disabled/i)
    expect(warnings[1]).toMatch(/image input, thinking/i)
  })
})
