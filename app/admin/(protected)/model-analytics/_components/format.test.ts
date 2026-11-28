import {
  buildAnalyticsQuery,
  buildBillingQuery,
  buildCsvContent,
  describeUpstreamUsd,
  escapeCsvCell,
  fmtCredits,
  fmtDeltaPct,
  fmtPct,
  fmtSignedCredits,
  fmtTokens,
  fmtUsd,
  hasAllActualCostUnknown,
  isCustomDateRangeValid,
  resolveUserMarginDisplay,
  resolveWorstRouteMargin,
} from './format'

describe('model-analytics format helpers', () => {
  it('formats sub-cent and standard USD values accurately', () => {
    expect(fmtUsd(null)).toBe('Cost unknown')
    expect(fmtUsd(0)).toBe('$0.00')
    expect(fmtUsd(0.0042)).toBe('$0.0042')
    expect(fmtUsd(12.345)).toBe('$12.35')
    expect(fmtUsd(-4.5)).toBe('-$4.50')
  })

  it('compacts large token counts readably', () => {
    expect(fmtTokens(null)).toBe('—')
    expect(fmtTokens(850)).toBe('850')
    expect(fmtTokens(12_500)).toBe('12.5K')
    expect(fmtTokens(3_450_000)).toBe('3.45M')
    expect(fmtTokens(2_100_000_000)).toBe('2.10B')
  })

  it('formats credits, signed credits, and percentages', () => {
    expect(fmtCredits(0)).toBe('0')
    expect(fmtCredits(0.125)).toBe('0.125')
    expect(fmtCredits(14250.4)).toBe('14,250.4')
    expect(fmtSignedCredits(-12.5)).toBe('-12.5')
    expect(fmtSignedCredits(0)).toBe('0')
    expect(fmtPct(78.456)).toBe('78.5%')
  })

  it('builds analytics query strings for preset and custom windows', () => {
    expect(
      buildAnalyticsQuery({ preset: '30d', scope: 'all', includeMedia: false }),
    ).toBe('preset=30d&scope=all&includeMedia=false')
    expect(
      buildAnalyticsQuery({
        preset: 'custom',
        from: '2026-11-01',
        to: '2026-11-20',
        scope: 'team',
        includeMedia: true,
      }),
    ).toBe('from=2026-11-01T00%3A00%3A00.000Z&to=2026-11-20T23%3A59%3A59.999Z&scope=team&includeMedia=true')
  })

  it('carries Paid and the selected plan into usage and balances, with a window only for usage', () => {
    const filter = { preset: '24h', scope: 'team', includeMedia: true, cohort: 'paid', billingPlan: 'pro' } as const
    expect(buildAnalyticsQuery(filter)).toBe('preset=24h&scope=team&includeMedia=true&cohort=paid&billingPlan=pro')
    expect(buildBillingQuery(filter)).toBe('scope=team&cohort=paid&billingPlan=pro')
  })

  it('never classifies unknown cost with zero actual USD as known $0.00', () => {
    expect(
      hasAllActualCostUnknown({ requests: 5, beforeCacheUsd: null, afterCacheUsd: 0 }),
    ).toBe(true)
    expect(
      hasAllActualCostUnknown({ requests: 0, beforeCacheUsd: null, afterCacheUsd: 0 }),
    ).toBe(false)
    expect(
      describeUpstreamUsd({ beforeCacheUsd: null, afterCacheUsd: 0, cacheSavedUsd: null, requests: 3 }),
    ).toEqual({ kind: 'unknown' })
    expect(
      describeUpstreamUsd({ beforeCacheUsd: null, afterCacheUsd: 1.25, cacheSavedUsd: null, requests: 3 }),
    ).toEqual({ kind: 'partial', afterText: '$1.25' })
    expect(
      describeUpstreamUsd({ beforeCacheUsd: 2.5, afterCacheUsd: 1.25, cacheSavedUsd: 1.25, requests: 3 }),
    ).toEqual({ kind: 'known', beforeText: '$2.50', afterText: '$1.25', savedUsd: 1.25 })
  })

  it('resolves user margin basis consistently with window length and unknown cost', () => {
    expect(
      resolveUserMarginDisplay({
        requests: 4,
        beforeCacheUsd: null,
        afterCacheUsd: 0,
        planPriceUsd: 20,
        collectedInWindowUsd: 20,
        netMarginVsPlanUsd: 20,
        netMarginVsCollectedUsd: 20,
        windowDays: 30,
      }).unknown,
    ).toBe(true)

    const shortWindow = resolveUserMarginDisplay({
      requests: 10,
      beforeCacheUsd: 30,
      afterCacheUsd: 25,
      planPriceUsd: 20,
      collectedInWindowUsd: 0,
      netMarginVsPlanUsd: -5,
      netMarginVsCollectedUsd: -25,
      windowDays: 30,
    })
    expect(shortWindow.primaryLabel).toBe('vs plan')
    expect(shortWindow.primaryUsd).toBe(-5)

    const longWindow = resolveUserMarginDisplay({
      requests: 100,
      beforeCacheUsd: 50,
      afterCacheUsd: 35,
      planPriceUsd: 20,
      collectedInWindowUsd: 60,
      netMarginVsPlanUsd: -15,
      netMarginVsCollectedUsd: 25,
      windowDays: 90,
    })
    expect(longWindow.primaryLabel).toBe('vs collected')
    expect(longWindow.primaryUsd).toBe(25)
  })

  it('validates custom date ranges cleanly', () => {
    expect(isCustomDateRangeValid('2026-11-01', '2026-11-20')).toBe(true)
    expect(isCustomDateRangeValid('2026-11-20', '2026-11-20')).toBe(true)
    expect(isCustomDateRangeValid('2026-11-21', '2026-11-20')).toBe(false)
    expect(isCustomDateRangeValid('', '2026-11-20')).toBe(false)
  })

  it('classifies worst route margin separately from known-cost 0-credit models and unknown-cost routes', () => {
    expect(resolveWorstRouteMargin([], 5000)).toEqual({ kind: 'none' })
    expect(
      resolveWorstRouteMargin(
        [
          {
            routeId: 1,
            provider: 'ds',
            enabled: false,
            costKnown: { input: true, output: true },
            referenceTurn: { marginPct: 40 },
          },
        ],
        5000,
      ),
    ).toEqual({ kind: 'allDisabled' })
    expect(
      resolveWorstRouteMargin(
        [
          {
            routeId: 1,
            provider: 'ds',
            enabled: true,
            costKnown: { input: false, output: false },
            referenceTurn: { marginPct: null },
          },
        ],
        0,
      ),
    ).toEqual({ kind: 'creditsUnset' })
    expect(
      resolveWorstRouteMargin(
        [
          {
            routeId: 1,
            provider: 'ds',
            enabled: true,
            costKnown: { input: false, output: false },
            referenceTurn: { marginPct: null },
          },
        ],
        5000,
      ),
    ).toEqual({ kind: 'costUnknown' })

    // Known-cost 0-credit model -> No charge, NOT Cost unknown or (+1 unknown)
    expect(
      resolveWorstRouteMargin(
        [
          {
            routeId: 1,
            provider: 'free-prov',
            enabled: true,
            costKnown: { input: true, output: true },
            referenceTurn: { marginPct: null },
          },
          {
            routeId: 2,
            provider: 'unpriced-prov',
            enabled: true,
            costKnown: { input: false, output: false },
            referenceTurn: { marginPct: null },
          },
        ],
        5000,
      ),
    ).toEqual({ kind: 'noCharge', unknownCount: 1 })

    // Mixed known-cost with margin + known-cost 0-credit + unknown-cost -> unknownCount only counts unpriced
    expect(
      resolveWorstRouteMargin(
        [
          {
            routeId: 1,
            provider: 'p1',
            enabled: true,
            costKnown: { input: true, output: true },
            referenceTurn: { marginPct: 55 },
          },
          {
            routeId: 2,
            provider: 'p2',
            enabled: true,
            costKnown: { input: true, output: false },
            referenceTurn: { marginPct: null },
          },
          {
            routeId: 3,
            provider: 'p3',
            enabled: true,
            costKnown: { input: false, output: false },
            referenceTurn: { marginPct: null },
          },
        ],
        5000,
      ),
    ).toEqual({
      kind: 'margin',
      marginPct: 55,
      providerLabel: 'p1',
      unknownCount: 1,
    })
  })

  it('serializes today, tz, and excludeFreePlan filters and protects CSV exports against formula injection', () => {
    expect(
      buildAnalyticsQuery({
        preset: 'today',
        scope: 'all',
        includeMedia: false,
        tz: 'Asia/Phnom_Penh',
        excludeFreePlan: true,
      }),
    ).toBe('preset=today&scope=all&includeMedia=false&excludeFreePlan=true&tz=Asia%2FPhnom_Penh')

    expect(
      buildBillingQuery({
        preset: 'today',
        scope: 'personal',
        includeMedia: false,
        cohort: 'paid',
        excludeFreePlan: true,
        tz: 'Asia/Phnom_Penh',
      }),
    ).toBe('scope=personal&cohort=paid&excludeFreePlan=true')

    expect(fmtDeltaPct(14.25)).toBe('+14.3%')
    expect(fmtDeltaPct(-3.1)).toBe('-3.1%')
    expect(fmtDeltaPct(null)).toBeNull()

    expect(escapeCsvCell('=CMD()')).toBe("'=CMD()")
    expect(escapeCsvCell('DeepSeek, "V4"')).toBe('"DeepSeek, ""V4"""')
    expect(buildCsvContent(['Model', 'Cost'], [['deepseek-v4', 1.25]])).toBe(
      'Model,Cost\r\ndeepseek-v4,1.25',
    )
  })
})
