export type PresetKey = '24h' | '7d' | '30d' | '90d' | 'all' | 'custom'
export type ScopeKey = 'all' | 'personal' | 'team'

export interface AnalyticsFilterState {
  preset: PresetKey
  from?: string
  to?: string
  scope: ScopeKey
  includeMedia: boolean
}

export function fmtUsd(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return 'Cost unknown'
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(n)
  if (abs === 0) return '$0.00'
  if (abs < 0.01) return `${sign}$${abs.toFixed(4)}`
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function fmtTokens(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—'
  const abs = Math.abs(n)
  if (abs >= 1e9) return `${(n / 1e9).toFixed(2)}B`
  if (abs >= 1e6) return `${(n / 1e6).toFixed(2)}M`
  if (abs >= 1e3) return `${(n / 1e3).toFixed(1)}K`
  return Math.round(n).toLocaleString('en-US')
}

export function fmtCredits(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—'
  if (n === 0) return '0'
  if (Math.abs(n) < 1) return n.toFixed(3)
  return n.toLocaleString('en-US', { maximumFractionDigits: 1 })
}

export function fmtSignedCredits(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—'
  if (n < 0) {
    const absText = fmtCredits(Math.abs(n))
    return absText === '0' ? '0' : `-${absText}`
  }
  return fmtCredits(n)
}

export function fmtPct(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—'
  return `${n.toFixed(1)}%`
}

export function hasAllActualCostUnknown(args: {
  requests: number
  beforeCacheUsd: number | null
  afterCacheUsd: number
}): boolean {
  return args.requests > 0 && args.beforeCacheUsd === null && args.afterCacheUsd === 0
}

export type UpstreamUsdDisplay =
  | { kind: 'zero' }
  | { kind: 'unknown' }
  | { kind: 'partial'; afterText: string }
  | { kind: 'known'; beforeText: string; afterText: string; savedUsd: number | null }

/**
 * Classifies before/after upstream USD display without ever showing
 * "Cost unknown -> $0.00" when beforeCacheUsd is null and afterCacheUsd is 0.
 */
export function describeUpstreamUsd(args: {
  beforeCacheUsd: number | null
  afterCacheUsd: number
  cacheSavedUsd: number | null
  costKnown?: boolean
  requests?: number
}): UpstreamUsdDisplay {
  if (args.requests === 0) {
    return { kind: 'zero' }
  }
  const known = args.costKnown !== false && args.beforeCacheUsd !== null
  if (!known) {
    if (args.afterCacheUsd > 0) {
      return { kind: 'partial', afterText: fmtUsd(args.afterCacheUsd) }
    }
    return { kind: 'unknown' }
  }
  return {
    kind: 'known',
    beforeText: fmtUsd(args.beforeCacheUsd),
    afterText: fmtUsd(args.afterCacheUsd),
    savedUsd: args.cacheSavedUsd,
  }
}

export interface UserMarginDisplay {
  unknown: boolean
  primaryUsd: number
  secondaryUsd: number
  primaryLabel: string
  secondaryLabel: string
}

/**
 * Selects the window-consistent net margin figure so the sign aligns with
 * backend `isLossMaking` (which checks plan vs collected within <= 31d, and
 * collected revenue over longer/all-time windows).
 */
export function resolveUserMarginDisplay(args: {
  requests: number
  beforeCacheUsd: number | null
  afterCacheUsd: number
  planPriceUsd: number
  collectedInWindowUsd: number
  netMarginVsPlanUsd: number
  netMarginVsCollectedUsd: number
  windowDays: number | null
}): UserMarginDisplay {
  const unknown = hasAllActualCostUnknown({
    requests: args.requests,
    beforeCacheUsd: args.beforeCacheUsd,
    afterCacheUsd: args.afterCacheUsd,
  })
  const withinMonth = args.windowDays !== null && args.windowDays <= 31
  const preferCollected = !withinMonth || args.collectedInWindowUsd > args.planPriceUsd
  if (preferCollected) {
    return {
      unknown,
      primaryUsd: args.netMarginVsCollectedUsd,
      secondaryUsd: args.netMarginVsPlanUsd,
      primaryLabel: 'vs collected',
      secondaryLabel: 'vs plan',
    }
  }
  return {
    unknown,
    primaryUsd: args.netMarginVsPlanUsd,
    secondaryUsd: args.netMarginVsCollectedUsd,
    primaryLabel: 'vs plan',
    secondaryLabel: 'vs collected',
  }
}

export function isCustomDateRangeValid(from?: string, to?: string): boolean {
  return Boolean(from && to && from <= to)
}

export function buildAnalyticsQuery(
  f: AnalyticsFilterState,
  extra?: Record<string, string | number | boolean | undefined>,
): string {
  const sp = new URLSearchParams()
  if (f.preset === 'custom' && f.from && f.to) {
    sp.set('from', `${f.from}T00:00:00.000Z`)
    sp.set('to', `${f.to}T23:59:59.999Z`)
  } else {
    sp.set('preset', f.preset === 'custom' ? '30d' : f.preset)
  }
  sp.set('scope', f.scope)
  sp.set('includeMedia', String(f.includeMedia))
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined && v !== '') sp.set(k, String(v))
    }
  }
  return sp.toString()
}
