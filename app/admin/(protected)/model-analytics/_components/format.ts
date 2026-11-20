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

export function fmtPct(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—'
  return `${n.toFixed(1)}%`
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
