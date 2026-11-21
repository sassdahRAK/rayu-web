'use client'

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  Coins,
  Cpu,
  DollarSign,
  RefreshCw,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { HBar } from '@/components/Charts'
import {
  Badge,
  CardSkeleton,
  EmptyState,
  Panel,
  StatCard,
  StatGrid,
  TableScroll,
  errorText,
} from '@/components/admin/ui'
import { useAdmin } from '../../../AdminProvider'
import {
  type AnalyticsFilterState,
  buildAnalyticsQuery,
  fmtCredits,
  fmtPct,
  fmtTokens,
  fmtUsd,
} from './format'
import type {
  ModelAnalyticsRow,
  ModelsAnalyticsResponse,
  RouteAnalyticsRow,
  UsageModality,
} from './types'

type ModelSortKey =
  | 'afterCacheUsd'
  | 'beforeCacheUsd'
  | 'afterCacheCredits'
  | 'totalTokens'
  | 'cacheHitRatePct'
  | 'shortfallCredits'

type SortDir = 'asc' | 'desc'

const SORT_OPTIONS: Array<{ key: ModelSortKey; label: string }> = [
  { key: 'afterCacheUsd', label: 'Actual USD' },
  { key: 'beforeCacheUsd', label: 'Before-Cache USD' },
  { key: 'afterCacheCredits', label: 'Credits' },
  { key: 'totalTokens', label: 'Total Tokens' },
  { key: 'cacheHitRatePct', label: 'Cache Hit %' },
  { key: 'shortfallCredits', label: 'Shortfall' },
]

const MODALITY_TONE: Record<UsageModality, 'info' | 'purple' | 'warn' | 'default'> = {
  llm: 'info',
  ocr: 'purple',
  image: 'purple',
  video: 'warn',
  audio: 'default',
}

// Scale sub-dollar USD values into 1e-4 dollar units so HBar's Math.max(1, ...) floor
// never collapses low-spend dev/staging bars against a $1 minimum track.
const HBAR_USD_SCALE = 1e4

function fmtSignedCredits(n: number): string {
  if (!Number.isFinite(n)) return '—'
  if (n < 0) {
    const absText = fmtCredits(Math.abs(n))
    return absText === '0' ? '0' : `-${absText}`
  }
  return fmtCredits(n)
}

function cacheHitColorClass(pct: number, isLowWarning: boolean): string {
  if (isLowWarning) return 'text-amber-300'
  if (pct >= 50) return 'text-emerald-300'
  if (pct >= 25) return 'text-sky-300'
  return 'text-slate-300'
}

function compareNullableMetric(a: number | null, b: number | null, dir: SortDir): number {
  if (a === null && b === null) return 0
  if (a === null) return 1
  if (b === null) return -1
  return dir === 'asc' ? a - b : b - a
}

function renderSavingsCredits(saved: number) {
  if (saved < 0) {
    return (
      <span className="text-amber-300">
        Saved {fmtSignedCredits(saved)} cr
      </span>
    )
  }
  if (saved > 0) {
    return (
      <span className="text-emerald-300">
        Saved {fmtCredits(saved)} cr
      </span>
    )
  }
  return <span className="text-slate-500">Saved 0 cr</span>
}

function renderSavingsUsd(saved: number | null, costKnown: boolean) {
  if (!costKnown || saved === null) {
    return <span className="text-amber-300">Savings unknown</span>
  }
  if (saved < 0) {
    return <span className="text-amber-300">Saved {fmtUsd(saved)}</span>
  }
  if (saved > 0) {
    return <span className="text-emerald-300">Saved {fmtUsd(saved)}</span>
  }
  return <span className="text-slate-500">Saved $0.00</span>
}

function renderUpstreamUsdCell(
  costKnown: boolean,
  beforeCacheUsd: number | null,
  afterCacheUsd: number,
  cacheSavedUsd: number | null,
) {
  return (
    <div>
      {costKnown && beforeCacheUsd !== null ? (
        <>
          <div className="text-white font-semibold">{fmtUsd(afterCacheUsd)}</div>
          <div className="text-xs text-slate-300 mt-0.5">
            Before {fmtUsd(beforeCacheUsd)}
          </div>
        </>
      ) : afterCacheUsd > 0 ? (
        <>
          <div className="text-white font-semibold">{fmtUsd(afterCacheUsd)}</div>
          <div className="text-xs text-amber-300 font-medium mt-0.5">Cost unknown</div>
        </>
      ) : (
        <div className="text-amber-300 font-semibold">Cost unknown</div>
      )}
      <div className="text-xs mt-0.5">{renderSavingsUsd(cacheSavedUsd, costKnown)}</div>
    </div>
  )
}

function renderMarginCell(
  costKnown: boolean,
  marginPct: number | null,
  marginUsd: number | null,
) {
  // Never render a server-derived 100% margin when upstream provider cost is unknown.
  if (!costKnown) {
    return (
      <div>
        <div className="text-amber-300 font-semibold">Cost unknown</div>
        <div className="text-xs text-slate-400">Set provider cost</div>
      </div>
    )
  }
  if (marginPct === null) {
    return (
      <div>
        <div className="text-[var(--muted)]">—</div>
        <div className="text-xs text-slate-400">
          {marginUsd !== null ? fmtUsd(marginUsd) : 'Implied rev N/A'}
        </div>
      </div>
    )
  }
  const positive = marginPct >= 0
  return (
    <div>
      <div className={positive ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
        {fmtPct(marginPct)}
      </div>
      <div className="text-xs text-slate-300">{fmtUsd(marginUsd)}</div>
    </div>
  )
}

function RouteSubTable({
  modelCode,
  routes,
}: {
  modelCode: string
  routes: RouteAnalyticsRow[]
}) {
  if (routes.length === 0) {
    return (
      <div className="py-3 px-4 text-xs font-sans text-[var(--muted)]">
        No per-provider route records in this window.
      </div>
    )
  }

  return (
    <div className="bg-[rgba(255,255,255,0.02)] border-l-2 border-emerald-500/40">
      <div className="px-4 py-2 border-b border-[var(--border)] flex items-center justify-between gap-2 flex-wrap bg-white/[0.015]">
        <span className="text-[11px] font-sans font-semibold uppercase tracking-wider text-slate-300">
          Per-Provider Route Breakdown · <span className="font-mono text-white">{modelCode}</span>{' '}
          ({routes.length} route{routes.length === 1 ? '' : 's'})
        </span>
        <span className="text-xs font-sans text-slate-500">
          Compare primary vs. failover upstream cost and cache efficiency
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13px] font-sans tabular-nums m-0 border-0 bg-transparent">
          <thead>
            <tr className="border-b border-[var(--border)] text-[11px] font-semibold tracking-wider text-[var(--muted)] uppercase whitespace-nowrap">
              <th className="py-2 px-4">Provider Route</th>
              <th className="py-2 px-2.5 text-right">Requests</th>
              <th className="py-2 px-2.5 text-right">Tokens</th>
              <th className="py-2 px-2.5 text-right">Cache Hit</th>
              <th className="py-2 px-2.5 text-right">Credits</th>
              <th className="py-2 px-2.5 text-right">Upstream USD</th>
              <th className="py-2 px-2.5 text-right">Margin</th>
              <th className="py-2 px-4 text-right">Shortfall</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {routes.map((r) => (
              <tr
                key={`${r.modelCode}-${r.providerCode}-${r.modality}`}
                className="hover:bg-white/[0.02]"
              >
                <td className="py-2.5 px-4 align-top">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-white font-semibold font-mono text-xs">{r.providerCode}</span>
                    {!r.costKnown && <Badge tone="warn">Cost unknown</Badge>}
                    {r.usedFallbackRates && <Badge tone="default">Fallback rate</Badge>}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {r.distinctUsers.toLocaleString()} distinct user
                    {r.distinctUsers === 1 ? '' : 's'}
                  </div>
                </td>
                <td className="py-2.5 px-2.5 text-right align-top whitespace-nowrap">
                  <div className="text-white font-semibold">{r.requests.toLocaleString()}</div>
                  {r.failures > 0 && (
                    <div className="text-[11px] text-rose-300 mt-0.5">
                      {r.failures.toLocaleString()} failed
                    </div>
                  )}
                </td>
                <td className="py-2.5 px-2.5 text-right align-top whitespace-nowrap">
                  <div className="text-white font-semibold">{fmtTokens(r.totalTokens)}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    F {fmtTokens(r.freshInputTokens)} · R {fmtTokens(r.cachedReadTokens)} · W{' '}
                    {fmtTokens(r.cacheWriteTokens)} · O {fmtTokens(r.outputTokens)}
                  </div>
                </td>
                <td className="py-2.5 px-2.5 text-right align-top text-slate-200 whitespace-nowrap">
                  {fmtPct(r.cacheHitRatePct)}
                </td>
                <td className="py-2.5 px-2.5 text-right align-top whitespace-nowrap">
                  <div className="text-white font-semibold">
                    {fmtCredits(r.afterCacheCredits)}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Before {fmtCredits(r.beforeCacheCredits)}
                  </div>
                  <div className="text-[11px] mt-0.5">{renderSavingsCredits(r.cacheSavedCredits)}</div>
                </td>
                <td className="py-2.5 px-2.5 text-right align-top whitespace-nowrap">
                  {renderUpstreamUsdCell(
                    r.costKnown,
                    r.beforeCacheUsd,
                    r.afterCacheUsd,
                    r.cacheSavedUsd,
                  )}
                </td>
                <td className="py-2.5 px-2.5 text-right align-top whitespace-nowrap">
                  {renderMarginCell(r.costKnown, r.marginPct, r.marginUsd)}
                </td>
                <td className="py-2.5 px-4 text-right align-top whitespace-nowrap">
                  <span
                    className={
                      r.shortfallCredits > 0 ? 'text-rose-300 font-semibold' : 'text-slate-500'
                    }
                  >
                    {fmtCredits(r.shortfallCredits)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/**
 * Tab 2 (Models & Cache): Aggregated upstream USD spend, prompt-cache savings,
 * uncollected credit shortfalls, top-model horizontal bars, and sortable per-model
 * breakdowns with expandable per-provider failover route drilldowns.
 */
export function ModelsCacheTab({
  filters,
  refreshTick = 0,
}: {
  filters: AnalyticsFilterState
  refreshTick?: number
}) {
  const { apiFetch, token } = useAdmin()

  const [data, setData] = useState<ModelsAnalyticsResponse | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [sortKey, setSortKey] = useState<ModelSortKey>('afterCacheUsd')
  const [sortDir, setSortDir] = useState<SortDir>('desc')
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  const reqSeqRef = useRef(0)
  const query = useMemo(() => buildAnalyticsQuery(filters), [filters])

  const load = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setLoading(true)
    setError(null)
    try {
      const res = await apiFetch(`/admin/model-analytics/models?${query}`, {
        cache: 'no-store',
      })
      if (seq !== reqSeqRef.current) return
      if (!res.ok) {
        setError(await errorText(res))
        return
      }
      const payload = (await res.json()) as ModelsAnalyticsResponse
      if (seq !== reqSeqRef.current) return
      setData(payload)
    } catch (err) {
      if (seq !== reqSeqRef.current) return
      setError(err instanceof Error ? err.message : 'Failed to load model & cache analytics')
    } finally {
      if (seq === reqSeqRef.current) {
        setLoaded(true)
        setLoading(false)
      }
    }
  }, [apiFetch, query])

  useEffect(() => {
    if (token) void load()
  }, [token, refreshTick, load])

  const sortedModels = useMemo(() => {
    if (!data) return []
    return [...data.models].sort((a, b) => {
      let cmp = 0
      switch (sortKey) {
        case 'afterCacheUsd':
          cmp = compareNullableMetric(a.afterCacheUsd, b.afterCacheUsd, sortDir)
          break
        case 'beforeCacheUsd':
          cmp = compareNullableMetric(
            a.costKnown ? a.beforeCacheUsd : null,
            b.costKnown ? b.beforeCacheUsd : null,
            sortDir,
          )
          break
        case 'afterCacheCredits':
          cmp = compareNullableMetric(a.afterCacheCredits, b.afterCacheCredits, sortDir)
          break
        case 'totalTokens':
          cmp = compareNullableMetric(a.totalTokens, b.totalTokens, sortDir)
          break
        case 'cacheHitRatePct':
          cmp = compareNullableMetric(a.cacheHitRatePct, b.cacheHitRatePct, sortDir)
          break
        case 'shortfallCredits':
          cmp = compareNullableMetric(a.shortfallCredits, b.shortfallCredits, sortDir)
          break
      }
      if (cmp !== 0) return cmp
      return b.afterCacheUsd - a.afterCacheUsd || b.requests - a.requests
    })
  }, [data, sortKey, sortDir])

  const topActualSpendBars = useMemo(() => {
    if (!data) return []
    return [...data.models]
      .filter((m) => m.afterCacheUsd > 0)
      .sort((a, b) => b.afterCacheUsd - a.afterCacheUsd)
      .slice(0, 8)
      .map((m) => ({
        label: m.modelCode,
        value: m.afterCacheUsd * HBAR_USD_SCALE,
      }))
  }, [data])

  const topCacheSavedBars = useMemo(() => {
    if (!data) return []
    return [...data.models]
      .filter((m) => m.costKnown && m.cacheSavedUsd !== null && m.cacheSavedUsd > 0)
      .sort((a, b) => (b.cacheSavedUsd ?? 0) - (a.cacheSavedUsd ?? 0))
      .slice(0, 8)
      .map((m) => ({
        label: m.modelCode,
        value: (m.cacheSavedUsd ?? 0) * HBAR_USD_SCALE,
      }))
  }, [data])

  const negativeCacheModelsCount = useMemo(() => {
    if (!data) return 0
    return data.models.filter((m) => m.costKnown && m.cacheSavedUsd !== null && m.cacheSavedUsd < 0)
      .length
  }, [data])

  function handleSort(key: ModelSortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortKey(key)
      setSortDir('desc')
    }
  }

  function toggleExpand(modelCode: string) {
    setExpanded((prev) => ({ ...prev, [modelCode]: !prev[modelCode] }))
  }

  if (!loaded && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="card p-5 rounded-xl border border-[var(--border)]">
              <div className="skeleton h-4 w-1/2 mb-3" />
              <div className="skeleton h-8 w-3/4 mb-2" />
              <div className="skeleton h-3 w-2/3" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <CardSkeleton rows={4} />
          <CardSkeleton rows={4} />
        </div>
        <CardSkeleton rows={6} />
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="card bg-[rgba(255,51,102,0.05)] border border-[rgba(255,51,102,0.3)] rounded-xl p-6">
        <div className="flex items-center gap-2 mb-2 text-[var(--red)]">
          <AlertTriangle size={18} />
          <h3 className="m-0 font-sans font-bold text-base">
            Failed to load models &amp; cache analytics
          </h3>
        </div>
        <p className="text-sm opacity-80 mb-4 font-mono">{error}</p>
        <button
          type="button"
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-mono border border-white/10 transition-colors cursor-pointer"
          onClick={() => void load()}
        >
          <RefreshCw size={12} />
          <span>Retry</span>
        </button>
      </div>
    )
  }

  if (!data) return null

  const { summary } = data
  const emptyWindow = summary.requests === 0
  const allActualCostUnknown =
    !emptyWindow && summary.beforeCacheUsd === null && summary.afterCacheUsd === 0
  const partialMissingCost =
    summary.beforeCacheUsd !== null && summary.modelsWithMissingCost > 0
  const cacheUsdNegative = summary.cacheSavedUsd !== null && summary.cacheSavedUsd < 0
  const cacheCreditsNegative = summary.cacheSavedCredits < 0
  const hasShortfall = summary.shortfallCredits > 0

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border border-[rgba(255,51,102,0.3)] bg-[rgba(255,51,102,0.08)] text-[var(--red)] text-xs font-mono flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            className="text-xs underline underline-offset-2 hover:text-white cursor-pointer"
            onClick={() => setError(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Summary */}
      <StatGrid>
        <StatCard
          label="Actual Upstream USD"
          value={
            allActualCostUnknown ? (
              <span className="text-amber-300">Cost unknown</span>
            ) : (
              fmtUsd(summary.afterCacheUsd)
            )
          }
          hint={
            allActualCostUnknown
              ? `${summary.requests.toLocaleString()} req · ${summary.activeUsers.toLocaleString()} users · no provider cost set`
              : partialMissingCost
                ? `${summary.requests.toLocaleString()} req · ${summary.activeUsers.toLocaleString()} users · excludes ${summary.modelsWithMissingCost} unpriced model${summary.modelsWithMissingCost === 1 ? '' : 's'}`
                : `${summary.requests.toLocaleString()} req · ${summary.activeUsers.toLocaleString()} users`
          }
          tone={allActualCostUnknown ? 'amber' : 'green'}
          icon={<DollarSign size={16} />}
        />
        <StatCard
          label="Gross Upstream USD"
          value={
            emptyWindow ? (
              '$0.00'
            ) : summary.beforeCacheUsd === null ? (
              <span className="text-amber-300">Cost unknown</span>
            ) : (
              fmtUsd(summary.beforeCacheUsd)
            )
          }
          hint={
            emptyWindow
              ? 'No usage in window'
              : summary.modelsWithMissingCost > 0
                ? `${summary.modelsWithMissingCost} model${summary.modelsWithMissingCost === 1 ? '' : 's'} missing cost`
                : 'Before cache discounts'
          }
          tone={
            emptyWindow
              ? 'blue'
              : summary.beforeCacheUsd === null || summary.modelsWithMissingCost > 0
                ? 'amber'
                : 'blue'
          }
          icon={<Cpu size={16} />}
        />
        <StatCard
          label="Cache USD Saved"
          value={
            emptyWindow ? (
              '$0.00'
            ) : summary.cacheSavedUsd === null ? (
              <span className="text-amber-300">Cost unknown</span>
            ) : cacheUsdNegative ? (
              <span className="text-amber-300">{fmtUsd(summary.cacheSavedUsd)}</span>
            ) : (
              fmtUsd(summary.cacheSavedUsd)
            )
          }
          hint={`${fmtPct(summary.cacheHitRatePct)} hit rate · ${fmtTokens(summary.cachedReadTokens)} read`}
          tone={emptyWindow ? 'default' : summary.cacheSavedUsd === null || cacheUsdNegative ? 'amber' : 'green'}
          icon={cacheUsdNegative ? <TrendingDown size={16} /> : <TrendingUp size={16} />}
        />
        <StatCard
          label="Credits Charged"
          value={fmtCredits(summary.afterCacheCredits)}
          hint={`Before cache: ${fmtCredits(summary.beforeCacheCredits)}`}
          trend={
            summary.beforeCacheCredits > 0 || summary.cacheSavedCredits !== 0
              ? {
                  value: `${cacheCreditsNegative ? 'Net ' : 'Saved '}${fmtSignedCredits(summary.cacheSavedCredits)} cr`,
                  positive: !cacheCreditsNegative,
                }
              : undefined
          }
          tone="purple"
          icon={<Coins size={16} />}
        />
        <StatCard
          label="Uncollected Shortfall Credits"
          value={fmtCredits(summary.shortfallCredits)}
          hint={
            hasShortfall
              ? 'Usage exceeded user wallet & plan limits'
              : 'All usage covered by user balances'
          }
          tone={hasShortfall ? 'rose' : 'default'}
          icon={<ShieldAlert size={16} />}
        />
      </StatGrid>

      {/* Visual Comparison Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel
          title="Top Models by Actual Upstream USD"
          subtitle="After-cache upstream spend in selected window"
          className="hover:!transform-none"
        >
          {topActualSpendBars.length > 0 ? (
            <HBar
              data={topActualSpendBars}
              color="#36c5ff"
              valueFormat={(v) => fmtUsd(v / HBAR_USD_SCALE)}
            />
          ) : (
            <EmptyState>No upstream USD spend recorded in this window.</EmptyState>
          )}
        </Panel>

        <Panel
          title="Top Models by Cache USD Saved"
          subtitle="Upstream USD avoided through prompt cache hits"
          className="hover:!transform-none"
        >
          {topCacheSavedBars.length > 0 ? (
            <HBar
              data={topCacheSavedBars}
              color="#00FF88"
              valueFormat={(v) => fmtUsd(v / HBAR_USD_SCALE)}
            />
          ) : (
            <EmptyState>
              {negativeCacheModelsCount > 0
                ? `No positive cache savings (${negativeCacheModelsCount} model${negativeCacheModelsCount === 1 ? '' : 's'} had net negative cache-write overhead).`
                : 'No positive cache USD savings recorded in this window.'}
            </EmptyState>
          )}
        </Panel>
      </div>

      {/* Per-Model Breakdown Table */}
      <div className="space-y-3">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h3 className="m-0 text-sm uppercase tracking-wider font-sans font-semibold text-white">
              Per-Model Cost &amp; Cache Breakdown ({sortedModels.length})
            </h3>
            <p className="m-0 mt-0.5 text-xs text-[var(--muted)] font-sans">
              Click any row to inspect per-provider failover routes and cost variance
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {loading && (
              <span className="inline-flex items-center gap-1 text-xs font-sans text-[var(--muted)] mr-1">
                <RefreshCw size={12} className="animate-spin" />
                Updating
              </span>
            )}
            {SORT_OPTIONS.map((opt) => {
              const active = sortKey === opt.key
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleSort(opt.key)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-sans border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[rgba(0,217,146,0.12)] text-[var(--green)] border-[rgba(0,217,146,0.35)] font-semibold'
                      : 'bg-white/[0.03] text-slate-400 border-white/10 hover:text-white hover:border-white/20'
                  }`}
                >
                  <span>{opt.label}</span>
                  {active ? (
                    sortDir === 'desc' ? (
                      <ArrowDown size={12} />
                    ) : (
                      <ArrowUp size={12} />
                    )
                  ) : (
                    <ArrowUpDown size={12} className="opacity-50" />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {sortedModels.length === 0 ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)]">
            <EmptyState>No model usage recorded for the selected filters.</EmptyState>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] overflow-hidden">
            <TableScroll>
              <table className="w-full text-left text-sm font-sans tabular-nums m-0 border-0 bg-transparent">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-white/[0.02] text-xs font-semibold tracking-wider uppercase text-slate-300 whitespace-nowrap">
                    <th className="py-3 px-1.5 w-7" aria-label="Expand routes" />
                    <th className="py-3 px-2.5">Model</th>
                    <th className="py-3 px-2.5 text-right">Req / Err</th>
                    <th className="py-3 px-2.5 text-right">Tokens</th>
                    <th className="py-3 px-2.5 text-right">Cache</th>
                    <th className="py-3 px-2.5 text-right">Credits</th>
                    <th className="py-3 px-2.5 text-right">Upstream USD</th>
                    <th className="py-3 px-2.5 text-right">Margin</th>
                    <th className="py-3 px-2.5 text-right">Shortfall</th>
                    <th className="py-3 px-2.5">Warnings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {sortedModels.map((m: ModelAnalyticsRow) => {
                    const isExpanded = Boolean(expanded[m.modelCode])
                    const hasRoutes = m.routes.length > 0
                    return (
                      <Fragment key={m.modelCode}>
                        <tr
                          onClick={() => toggleExpand(m.modelCode)}
                          className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                        >
                          <td className="py-3 px-1.5 text-center align-top">
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              aria-label={`${isExpanded ? 'Collapse' : 'Expand'} provider routes for ${m.modelCode}`}
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleExpand(m.modelCode)
                              }}
                              className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                            >
                              {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                          </td>

                          <td className="py-3 px-2.5 align-top min-w-[175px] max-w-[235px]">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-white font-semibold text-sm leading-snug">
                                {m.modelLabel || m.modelCode}
                              </span>
                              {m.modality !== 'llm' && (
                                <Badge tone={MODALITY_TONE[m.modality]}>
                                  {m.modality.toUpperCase()}
                                </Badge>
                              )}
                            </div>
                            <div className="mt-1 flex items-center gap-1.5 flex-wrap text-xs text-slate-300">
                              <span className="font-mono text-xs text-slate-300 break-all">
                                {m.modelCode}
                              </span>
                              {hasRoutes && (
                                <span className="text-slate-400 whitespace-nowrap">
                                  · {m.routes.length} route{m.routes.length === 1 ? '' : 's'}
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-2.5 text-right align-top whitespace-nowrap">
                            <div className="text-white font-semibold">
                              {m.requests.toLocaleString()}
                            </div>
                            <div
                              className={`text-xs mt-0.5 ${
                                m.errorRatePct >= 5
                                  ? 'text-rose-300'
                                  : m.failures > 0
                                    ? 'text-amber-300'
                                    : 'text-slate-400'
                              }`}
                            >
                              {fmtPct(m.errorRatePct)} err
                              {m.failures > 0 ? ` (${m.failures.toLocaleString()})` : ''}
                            </div>
                          </td>

                          <td className="py-3 px-2.5 text-right align-top whitespace-nowrap">
                            <div className="text-white font-semibold">
                              {fmtTokens(m.totalTokens)}
                            </div>
                            <div className="text-xs text-slate-300 mt-0.5">
                              F {fmtTokens(m.freshInputTokens)} · R {fmtTokens(m.cachedReadTokens)}
                            </div>
                            <div className="text-xs text-slate-400">
                              W {fmtTokens(m.cacheWriteTokens)} · O {fmtTokens(m.outputTokens)}
                            </div>
                          </td>

                          <td className="py-3 px-2.5 text-right align-top whitespace-nowrap">
                            <div
                              className={`font-semibold ${cacheHitColorClass(m.cacheHitRatePct, m.warnings.lowCacheHitRate)}`}
                            >
                              {fmtPct(m.cacheHitRatePct)}
                            </div>
                            <div className="mt-1.5 h-1.5 w-12 ml-auto rounded-full bg-white/10 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  m.warnings.lowCacheHitRate ? 'bg-[#ffbd2e]' : 'bg-[var(--green)]'
                                }`}
                                style={{
                                  width: `${Math.max(0, Math.min(100, m.cacheHitRatePct))}%`,
                                }}
                              />
                            </div>
                          </td>

                          <td className="py-3 px-2.5 text-right align-top whitespace-nowrap">
                            <div className="text-white font-semibold">
                              {fmtCredits(m.afterCacheCredits)}
                            </div>
                            <div className="text-xs text-slate-300 mt-0.5">
                              Before {fmtCredits(m.beforeCacheCredits)}
                            </div>
                            <div className="text-xs mt-0.5">
                              {renderSavingsCredits(m.cacheSavedCredits)}
                            </div>
                          </td>

                          <td className="py-3 px-2.5 text-right align-top whitespace-nowrap">
                            {renderUpstreamUsdCell(
                              m.costKnown,
                              m.beforeCacheUsd,
                              m.afterCacheUsd,
                              m.cacheSavedUsd,
                            )}
                          </td>

                          <td className="py-3 px-2.5 text-right align-top whitespace-nowrap">
                            {renderMarginCell(m.costKnown, m.marginPct, m.marginUsd)}
                          </td>

                          <td className="py-3 px-2.5 text-right align-top whitespace-nowrap">
                            <span
                              className={
                                m.shortfallCredits > 0
                                  ? 'text-rose-300 font-semibold'
                                  : 'text-slate-400'
                              }
                            >
                              {m.shortfallCredits > 0 ? `${fmtCredits(m.shortfallCredits)}` : '0'}
                            </span>
                          </td>

                          <td className="py-3 px-2.5 align-top">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {m.warnings.missingProviderCost && (
                                <Badge tone="warn">Missing Cost</Badge>
                              )}
                              {m.warnings.lowCacheHitRate && (
                                <Badge tone="warn">Low Cache &lt;25%</Badge>
                              )}
                              {m.warnings.negativeMargin && m.costKnown && (
                                <Badge tone="danger">Negative Margin</Badge>
                              )}
                              {m.warnings.hasShortfall && (
                                <Badge tone="danger">Shortfall</Badge>
                              )}
                              {!m.warnings.missingProviderCost &&
                                !m.warnings.lowCacheHitRate &&
                                !(m.warnings.negativeMargin && m.costKnown) &&
                                !m.warnings.hasShortfall && (
                                  <span className="text-[11px] text-slate-500">OK</span>
                                )}
                            </div>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr>
                            <td colSpan={10} className="p-0">
                              <RouteSubTable modelCode={m.modelCode} routes={m.routes} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </TableScroll>
          </div>
        )}
      </div>
    </div>
  )
}
