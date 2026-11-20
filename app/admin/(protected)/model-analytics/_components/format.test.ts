import { buildAnalyticsQuery, fmtCredits, fmtPct, fmtTokens, fmtUsd } from './format'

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

  it('formats credits and percentages', () => {
    expect(fmtCredits(0)).toBe('0')
    expect(fmtCredits(0.125)).toBe('0.125')
    expect(fmtCredits(14250.4)).toBe('14,250.4')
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
})
