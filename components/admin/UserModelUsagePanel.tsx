'use client'

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Coins,
  Cpu,
  DollarSign,
  Flame,
  RefreshCw,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { BarChart } from '@/components/Charts'
import { useAdmin } from '@/app/admin/AdminProvider'
import {
  type AnalyticsFilterState,
  buildAnalyticsQuery,
  describeUpstreamUsd,
  fmtCredits,
  fmtPct,
  fmtSignedCredits,
  fmtTokens,
  fmtUsd,
  hasAllActualCostUnknown,
  resolveUserMarginDisplay,
} from '@/app/admin/(protected)/model-analytics/_components/format'
import type {
  RouteAnalyticsRow,
  UsageModality,
  UserDetailModelRow,
  UserModelDetailResponse,
} from '@/app/admin/(protected)/model-analytics/_components/types'
import {
  Badge,
  CardSkeleton,
  EmptyState,
  Panel,
  StatCard,
  StatGrid,
  TableScroll,
  errorText,
} from './ui'

type LocalPreset = 'today' | '7d' | '30d' | '90d' | 'all'

const LOCAL_PRESETS: Array<{ value: LocalPreset; label: string }> = [
  { value: 'today', label: 'Today (24h)' },
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
  { value: '90d', label: '90d' },
  { value: 'all', label: 'All' },
]

const MODALITY_TONE: Record<UsageModality, 'info' | 'purple' | 'warn' | 'default'> = {
  llm: 'info',
  ocr: 'purple',
  image: 'purple',
  video: 'warn',
  audio: 'default',
}

// Scale sub-dollar USD values into 1e-4 dollar units so BarChart's Math.max(1, ...) floor
// and Math.round(max * t) axis ticks stay legible on low-spend days.
const USD_CHART_SCALE = 1e4

function renderSavingsCreditsLine(saved: number) {
  if (saved < 0) {
    return <span className="text-amber-300">Saved {fmtSignedCredits(saved)} cr</span>
  }
  if (saved > 0) {
    return <span className="text-emerald-300">Saved {fmtCredits(saved)} cr</span>
  }
  return <span className="text-slate-500">Saved 0 cr</span>
}

/** Renders Before -> After upstream USD spend and cache savings while guarding unknown costs. */
export function UpstreamUsdCell({
  beforeCacheUsd,
  afterCacheUsd,
  cacheSavedUsd,
  costKnown,
  requests,
  unknownSubtext = 'Savings unknown',
}: {
  beforeCacheUsd: number | null
  afterCacheUsd: number
  cacheSavedUsd: number | null
  costKnown?: boolean
  requests?: number
  unknownSubtext?: string
}) {
  const view = describeUpstreamUsd({
    beforeCacheUsd,
    afterCacheUsd,
    cacheSavedUsd,
    costKnown,
    requests,
  })
  if (view.kind === 'zero') {
    return (
      <>
        <div className="text-slate-300">$0.00</div>
        <div className="text-[11px] text-slate-500 mt-0.5">Saved $0.00</div>
      </>
    )
  }
  if (view.kind === 'unknown') {
    return (
      <>
        <div className="text-amber-300 font-semibold">Cost unknown</div>
        <div className="text-[11px] text-amber-300/80 mt-0.5">{unknownSubtext}</div>
      </>
    )
  }
  if (view.kind === 'partial') {
    return (
      <>
        <div>
          <span className="text-amber-300 font-semibold">Cost unknown</span>{' '}
          <span className="text-slate-400">→ {view.afterText}</span>
        </div>
        <div className="text-[11px] text-amber-300/80 mt-0.5">{unknownSubtext}</div>
      </>
    )
  }
  return (
    <>
      <div className="text-slate-300">
        {view.beforeText} → <span className="text-white font-semibold">{view.afterText}</span>
      </div>
      <div className="text-[11px] mt-0.5">
        {view.savedUsd === null ? (
          <span className="text-amber-300">Savings unknown</span>
        ) : view.savedUsd < 0 ? (
          <span className="text-amber-300">Saved {fmtUsd(view.savedUsd)}</span>
        ) : view.savedUsd > 0 ? (
          <span className="text-emerald-300">Saved {fmtUsd(view.savedUsd)}</span>
        ) : (
          <span className="text-slate-500">Saved $0.00</span>
        )}
      </div>
    </>
  )
}

function UserRouteSubRows({ routes }: { routes: RouteAnalyticsRow[] }) {
  if (routes.length === 0) return null
  return (
    <div className="p-3 bg-[rgba(3,5,7,0.65)] rounded-lg border border-[var(--border)] overflow-x-auto">
      <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)] mb-2">
        Per-Provider Routes ({routes.length})
      </div>
      <table className="w-full text-left text-xs font-mono m-0 border-0 bg-transparent">
        <thead>
          <tr className="border-b border-[var(--border)] text-[11px] text-[var(--muted)] uppercase">
            <th className="py-1.5 px-2.5">Provider</th>
            <th className="py-1.5 px-2.5 text-right">Requests</th>
            <th className="py-1.5 px-2.5 text-right">Tokens</th>
            <th className="py-1.5 px-2.5 text-right">Hit %</th>
            <th className="py-1.5 px-2.5 text-right">Credits</th>
            <th className="py-1.5 px-2.5 text-right">Upstream USD</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {routes.map((r) => (
            <tr key={`${r.modelCode}-${r.providerCode}-${r.modality}`} className="hover:bg-white/[0.02]">
              <td className="py-1.5 px-2.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-white font-semibold">{r.providerCode}</span>
                  {!r.costKnown && <Badge tone="warn">Cost unknown</Badge>}
                  {r.usedFallbackRates && <Badge tone="default">Fallback rate</Badge>}
                </div>
              </td>
              <td className="py-1.5 px-2.5 text-right text-slate-200">
                {r.requests.toLocaleString()}
                {r.failures > 0 && (
                  <span className="block text-[11px] text-rose-300">
                    {r.failures.toLocaleString()} err
                  </span>
                )}
              </td>
              <td className="py-1.5 px-2.5 text-right text-slate-300 whitespace-nowrap">
                <div>{fmtTokens(r.totalTokens)}</div>
                <div className="text-[11px] text-slate-500">
                  F:{fmtTokens(r.freshInputTokens)} · R:{fmtTokens(r.cachedReadTokens)} · W:
                  {fmtTokens(r.cacheWriteTokens)} · O:{fmtTokens(r.outputTokens)}
                </div>
              </td>
              <td className="py-1.5 px-2.5 text-right text-slate-200">{fmtPct(r.cacheHitRatePct)}</td>
              <td className="py-1.5 px-2.5 text-right whitespace-nowrap">
                <span className="text-slate-300">{fmtCredits(r.beforeCacheCredits)} → </span>
                <span className="text-white font-semibold">{fmtCredits(r.afterCacheCredits)}</span>
              </td>
              <td className="py-1.5 px-2.5 text-right whitespace-nowrap">
                <UpstreamUsdCell
                  beforeCacheUsd={r.beforeCacheUsd}
                  afterCacheUsd={r.afterCacheUsd}
                  cacheSavedUsd={r.cacheSavedUsd}
                  costKnown={r.costKnown}
                  requests={r.requests}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Reusable per-user model consumption, cache efficiency, daily USD burn,
 * funding split, and net margin panel.
 *
 * When `filters` is omitted (e.g. on `/admin/users/[id]`), renders its own
 * compact `7d / 30d / 90d / All` preset toggle. When `filters` is passed
 * from `/admin/model-analytics`, follows the parent filter bar.
 */
export function UserModelUsagePanel({
  userId,
  filters,
  refreshTick = 0,
}: {
  userId: number
  filters?: AnalyticsFilterState
  refreshTick?: number
}) {
  const { apiFetch, token } = useAdmin()

  const [localPreset, setLocalPreset] = useState<LocalPreset>('30d')
  const [localIncludeMedia, setLocalIncludeMedia] = useState(false)
  const [localRefreshTick, setLocalRefreshTick] = useState(0)

  const [data, setData] = useState<UserModelDetailResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [dailyMetric, setDailyMetric] = useState<'usd' | 'tokens' | 'credits'>('usd')

  const reqSeqRef = useRef(0)

  const effectiveFilters = useMemo<AnalyticsFilterState>(
    () =>
      filters ?? {
        preset: localPreset,
        scope: 'all',
        includeMedia: localIncludeMedia,
      },
    [filters, localPreset, localIncludeMedia],
  )

  const query = useMemo(() => buildAnalyticsQuery(effectiveFilters), [effectiveFilters])
  const validUserId = Number.isInteger(userId) && userId > 0

  const load = useCallback(async () => {
    if (!validUserId) {
      setError('Invalid user ID')
      return
    }
    const seq = ++reqSeqRef.current
    setLoading(true)
    setError(null)
    try {
      const res = await apiFetch(`/admin/model-analytics/users/${userId}?${query}`, {
        cache: 'no-store',
      })
      if (seq !== reqSeqRef.current) return
      if (!res.ok) {
        setError(await errorText(res))
        return
      }
      const payload = (await res.json()) as UserModelDetailResponse
      if (seq !== reqSeqRef.current) return
      setData(payload)
      setExpanded({})
    } catch (err) {
      if (seq !== reqSeqRef.current) return
      setError(err instanceof Error ? err.message : 'Failed to load user model usage')
    } finally {
      if (seq === reqSeqRef.current) {
        setLoading(false)
      }
    }
  }, [apiFetch, userId, validUserId, query])

  useEffect(() => {
    setError(null)
  }, [userId])

  useEffect(() => {
    if (token && validUserId) {
      void load()
    }
  }, [token, validUserId, refreshTick, localRefreshTick, load])

  const activeData = data && data.user.id === userId ? data : null

  if (!activeData && loading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card p-5 rounded-xl border border-[var(--border)]">
              <div className="skeleton h-4 w-1/2 mb-3" />
              <div className="skeleton h-8 w-3/4 mb-2" />
              <div className="skeleton h-3 w-2/3" />
            </div>
          ))}
        </div>
        <CardSkeleton rows={4} />
        <CardSkeleton rows={5} />
      </div>
    )
  }

  if (!activeData && error) {
    return (
      <div className="card bg-[rgba(255,51,102,0.05)] border border-[rgba(255,51,102,0.3)] rounded-xl p-6">
        <div className="flex items-center gap-2 mb-2 text-[var(--red)]">
          <AlertTriangle size={18} />
          <h3 className="m-0 font-sans font-bold text-base">Failed to load user model usage</h3>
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

  if (!activeData) return null

  const { user, summary, models, daily, dailyByModel = [], window: win } = activeData
  const emptyWindow = summary.requests === 0
  const allActualCostUnknown = hasAllActualCostUnknown({
    requests: summary.requests,
    beforeCacheUsd: summary.beforeCacheUsd,
    afterCacheUsd: summary.afterCacheUsd,
  })
  const margin = resolveUserMarginDisplay({
    requests: summary.requests,
    beforeCacheUsd: summary.beforeCacheUsd,
    afterCacheUsd: summary.afterCacheUsd,
    planPriceUsd: user.planPriceUsd,
    collectedInWindowUsd: user.collectedInWindowUsd,
    netMarginVsPlanUsd: summary.netMarginVsPlanUsd,
    netMarginVsCollectedUsd: summary.netMarginVsCollectedUsd,
    windowDays: win.windowDays,
  })

  const chartData = daily.map((d) => ({
    label: d.day.slice(5),
    value:
      dailyMetric === 'tokens'
        ? d.tokens
        : dailyMetric === 'credits'
          ? Math.round(d.credits * 100)
          : (d.effectiveCostUsd ?? d.realCostUsd) * USD_CHART_SCALE,
  }))

  const peakDay = daily.reduce<(typeof daily)[number] | null>(
    (best, cur) => {
      if (!best) return cur
      if (dailyMetric === 'tokens') return cur.tokens > best.tokens ? cur : best
      if (dailyMetric === 'credits') return cur.credits > best.credits ? cur : best
      return (cur.effectiveCostUsd ?? cur.realCostUsd) > (best.effectiveCostUsd ?? best.realCostUsd)
        ? cur
        : best
    },
    null,
  )

  const modelsMissingCostCount =
    summary.modelsWithMissingCost ?? models.filter((m) => m.beforeCacheUsd === null).length

  const periodAllocatedCredits = Math.max(0, user.periodAllocatedCredits ?? 0)
  const periodUsedCredits = Math.max(0, user.periodUsedCredits ?? 0)
  const subRemainingCredits =
    user.periodAllocatedCredits !== null && user.periodUsedCredits !== null
      ? Math.max(0, periodAllocatedCredits - periodUsedCredits)
      : 0
  const paygRemainingCredits = Math.max(0, user.paygBalanceCredits ?? 0)
  const paygSpentInWindow = Math.max(0, summary.paygCredits ?? 0)
  const totalUserCredits = periodAllocatedCredits + paygRemainingCredits + paygSpentInWindow
  const remainingUserCredits = subRemainingCredits + paygRemainingCredits
  const usedUserCredits = Math.max(0, totalUserCredits - remainingUserCredits)
  const remainingPct =
    totalUserCredits > 0 ? Math.min(100, Math.round((remainingUserCredits / totalUserCredits) * 100)) : 0
  const usedPct = totalUserCredits > 0 ? 100 - remainingPct : 0
  const remainingExactPct =
    totalUserCredits > 0 ? Math.max(0, Math.min(100, (remainingUserCredits / totalUserCredits) * 100)) : 0
  const usedExactPct = 100 - remainingExactPct

  const providerMap = new Map<
    string,
    { providerCode: string; credits: number; usd: number; tokens: number; requests: number }
  >()
  for (const m of models) {
    for (const r of m.routes) {
      const key = r.providerCode || 'unassigned'
      const cur = providerMap.get(key) ?? {
        providerCode: key,
        credits: 0,
        usd: 0,
        tokens: 0,
        requests: 0,
      }
      cur.credits += r.afterCacheCredits
      cur.usd += r.afterCacheUsd
      cur.tokens += r.totalTokens
      cur.requests += r.requests
      providerMap.set(key, cur)
    }
  }
  const providerBreakdown = Array.from(providerMap.values()).sort(
    (a, b) => b.credits - a.credits || b.usd - a.usd || b.tokens - a.tokens,
  )
  const totalProviderCredits = providerBreakdown.reduce((s, p) => s + p.credits, 0)
  const periodEndLabel = user.periodEnd ? String(user.periodEnd).slice(0, 10) : null

  return (
    <div className="space-y-6">
      {/* Compact filter bar (self-contained when filters prop is omitted) */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap text-xs font-mono text-[var(--muted)]">
          <span>
            Window:{' '}
            <strong className="text-white">
              {win.windowDays ? `${win.windowDays}d (${win.preset})` : 'All time'}
            </strong>
          </span>
          <span>·</span>
          <span>
            <strong className="text-slate-200">{summary.requests.toLocaleString()}</strong> requests
            {summary.failures > 0 && (
              <span className="text-rose-300"> ({summary.failures.toLocaleString()} failed)</span>
            )}
          </span>
          {filters && (
            <>
              <span>·</span>
              <span>
                Scope: <strong className="text-slate-200 capitalize">{filters.scope}</strong>
              </span>
              {filters.includeMedia && (
                <>
                  <span>·</span>
                  <Badge tone="purple">Includes Media</Badge>
                </>
              )}
            </>
          )}
          {summary.isLossMaking && !allActualCostUnknown && (
            <Badge tone="danger">Loss-Making</Badge>
          )}
          {loading && (
            <span className="inline-flex items-center gap-1 text-slate-400">
              <RefreshCw size={11} className="animate-spin" />
              Updating
            </span>
          )}
        </div>

        {!filters && (
          <div className="flex items-center gap-3 flex-wrap">
            <label className="inline-flex items-center gap-2 text-xs font-mono text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={localIncludeMedia}
                onChange={(e) => setLocalIncludeMedia(e.target.checked)}
                className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
              />
              <span>Include Media</span>
            </label>

            <div className="seg" role="group" aria-label="Time window preset">
              {LOCAL_PRESETS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  aria-pressed={localPreset === p.value}
                  className={localPreset === p.value ? 'active' : ''}
                  onClick={() => setLocalPreset(p.value)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setLocalRefreshTick((t) => t + 1)}
              disabled={loading}
              aria-label="Refresh user model usage"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono text-[var(--text)] bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        )}
      </div>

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

      {/* User plan position & margin summary strip */}
      <StatGrid>
        <StatCard
          label="Plan & Price"
          value={
            <span className="flex items-baseline gap-2 flex-wrap">
              <span>{user.planName}</span>
              <span className="text-sm font-normal text-slate-400">
                {user.planPriceUsd > 0 ? `${fmtUsd(user.planPriceUsd)}/mo` : 'Free'}
              </span>
            </span>
          }
          hint={
            user.periodAllocatedCredits !== null
              ? `${fmtCredits(user.periodUsedCredits ?? 0)} / ${fmtCredits(user.periodAllocatedCredits)} cr used`
              : `Plan code: ${user.planCode}`
          }
          tone="blue"
          icon={<Cpu size={16} />}
        />

        <StatCard
          label="Collected in Window"
          value={fmtUsd(user.collectedInWindowUsd)}
          hint={win.windowDays ? `Paid in ${win.windowDays}d window` : 'Paid all time'}
          tone="default"
          icon={<Wallet size={16} />}
        />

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
              ? `${summary.requests.toLocaleString()} req · no provider cost set`
              : emptyWindow
                ? 'No usage in window'
                : summary.beforeCacheUsd !== null
                  ? modelsMissingCostCount > 0
                    ? `Before cache: ${fmtUsd(summary.beforeCacheUsd)} (+${modelsMissingCostCount} unpriced)`
                    : `Before cache: ${fmtUsd(summary.beforeCacheUsd)}`
                  : `Excludes ${modelsMissingCostCount} unpriced model${modelsMissingCostCount === 1 ? '' : 's'} (+${modelsMissingCostCount} unpriced)`
          }
          tone={allActualCostUnknown ? 'amber' : 'green'}
          icon={<Flame size={16} />}
        />

        <StatCard
          label="Net Margin"
          value={
            margin.unknown ? (
              <span className="text-amber-300">Cost unknown</span>
            ) : (
              fmtUsd(margin.primaryUsd)
            )
          }
          trend={
            !margin.unknown && summary.isLossMaking
              ? { value: 'Loss-making', positive: false }
              : undefined
          }
          hint={
            margin.unknown
              ? 'Set provider cost to evaluate'
              : `${margin.primaryLabel} · ${margin.secondaryLabel}: ${fmtUsd(margin.secondaryUsd)}`
          }
          tone={margin.unknown ? 'amber' : summary.isLossMaking ? 'rose' : 'green'}
          icon={
            !margin.unknown && summary.isLossMaking ? (
              <TrendingDown size={16} />
            ) : (
              <TrendingUp size={16} />
            )
          }
        />

        <StatCard
          label="Cache Hit %"
          value={fmtPct(summary.cacheHitRatePct)}
          hint={
            summary.cacheSavedUsd !== null
              ? `${fmtTokens(summary.cachedReadTokens)} read · ${fmtUsd(summary.cacheSavedUsd)} saved`
              : `${fmtTokens(summary.cachedReadTokens)} read of ${fmtTokens(summary.inputTokens)} in`
          }
          tone={
            summary.cacheHitRatePct >= 50
              ? 'green'
              : summary.inputTokens >= 50_000 && summary.cacheHitRatePct < 25
                ? 'amber'
                : 'blue'
          }
          icon={<DollarSign size={16} />}
        />

        <StatCard
          label="PAYG Balance"
          value={fmtCredits(user.paygBalanceCredits)}
          hint={`${fmtCredits(summary.paygCredits)} cr spent from PAYG`}
          tone="purple"
          icon={<Coins size={16} />}
        />

        <StatCard
          label="Shortfall"
          value={fmtCredits(summary.shortfallCredits)}
          hint={`Plan ${fmtCredits(summary.subscriptionCredits)} · Team ${fmtCredits(summary.teamPoolCredits)} cr`}
          tone={summary.shortfallCredits > 0 ? 'rose' : 'default'}
          icon={<ShieldAlert size={16} />}
        />
      </StatGrid>

      {/* Detailed Total Credit vs Remaining Credit & Provider Graph for This User */}
      <Panel
        title="Total Credit vs. Remaining Credit Graph"
        subtitle={
          periodEndLabel
            ? `Subscription + PAYG credit breakdown · Active period ends ${periodEndLabel}`
            : 'Detailed Subscription + PAYG credit breakdown and provider load for this user'
        }
        className="hover:!transform-none"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg3)] p-3">
              <div className="text-[11px] font-sans text-sky-300 font-medium">Total Credits</div>
              <div className="text-lg font-bold font-mono text-white mt-0.5">
                {fmtCredits(totalUserCredits)} cr
              </div>
              <div className="text-[11px] font-mono text-[var(--muted)] mt-0.5">
                Plan {fmtCredits(periodAllocatedCredits)} · PAYG {fmtCredits(paygRemainingCredits + paygSpentInWindow)}
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg3)] p-3">
              <div className="text-[11px] font-sans text-amber-300 font-medium">Used Credits</div>
              <div className="text-lg font-bold font-mono text-amber-200 mt-0.5">
                {fmtCredits(usedUserCredits)} cr{' '}
                <span className="text-xs font-normal text-[var(--muted)]">({usedPct}%)</span>
              </div>
              <div className="text-[11px] font-mono text-[var(--muted)] mt-0.5">
                Plan used {fmtCredits(periodUsedCredits)} · PAYG spent {fmtCredits(paygSpentInWindow)}
              </div>
            </div>

            <div className="rounded-lg border border-[rgba(61,189,132,0.35)] bg-[rgba(61,189,132,0.06)] p-3">
              <div className="text-[11px] font-sans text-[#5fd19c] font-medium">
                Remaining Credits
              </div>
              <div className="text-lg font-bold font-mono text-[#5fd19c] mt-0.5">
                {fmtCredits(remainingUserCredits)} cr{' '}
                <span className="text-xs font-normal text-[var(--text)]">({remainingPct}%)</span>
              </div>
              <div className="text-[11px] font-mono text-[var(--muted)] mt-0.5">
                Plan left {fmtCredits(subRemainingCredits)} · PAYG left {fmtCredits(paygRemainingCredits)}
              </div>
            </div>
          </div>

          {/* Stacked Total vs Remaining Visual Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[var(--muted)]">Credit Pool Allocation Graph</span>
              <span className="text-white">
                <strong className="text-[#5fd19c]">{fmtCredits(remainingUserCredits)}</strong> /{' '}
                {fmtCredits(totalUserCredits)} credits remaining
              </span>
            </div>
            <div className="h-4 w-full rounded-md bg-slate-800 overflow-hidden flex border border-[var(--border)]">
              {totalUserCredits > 0 ? (
                <>
                  {remainingExactPct > 0 && (
                    <div
                      className="h-full bg-[#3dbd84]"
                      style={{ width: `${remainingExactPct}%` }}
                      title={`Remaining: ${fmtCredits(remainingUserCredits)} cr (${remainingPct}%)`}
                    />
                  )}
                  {usedExactPct > 0 && (
                    <div
                      className="h-full bg-slate-600/75"
                      style={{ width: `${usedExactPct}%` }}
                      title={`Used: ${fmtCredits(usedUserCredits)} cr (${usedPct}%)`}
                    />
                  )}
                </>
              ) : (
                <div className="h-full w-full flex items-center justify-center text-[11px] text-[var(--muted)] font-sans">
                  No active subscription or PAYG credits on this account
                </div>
              )}
            </div>
            <div className="flex items-center gap-4 flex-wrap text-[11px] font-sans text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#3dbd84]" /> Remaining Credits (
                {fmtCredits(remainingUserCredits)} · {remainingPct}%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-600/75" /> Used Credits (
                {fmtCredits(usedUserCredits)} · {usedPct}%)
              </span>
            </div>
          </div>

          {/* Actual Past Usage Breakdown by Provider (credits consumed so far) */}
          {providerBreakdown.length > 0 && (
            <div className="pt-3 border-t border-[var(--border)] space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-sans flex-wrap">
                <span className="font-semibold text-white">
                  Credits Used by Upstream Route (In Window)
                </span>
                <span className="text-[11px] text-[var(--muted)]">
                  Remaining credits work across all models and providers
                </span>
              </div>
              <div className="space-y-2">
                {providerBreakdown.map((p) => {
                  const sharePct =
                    totalProviderCredits > 0 ? (p.credits / totalProviderCredits) * 100 : 0
                  return (
                    <div key={p.providerCode} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs font-mono flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="text-slate-200 font-semibold">{p.providerCode}</span>
                          <span className="text-[11px] text-[var(--muted)]">
                            {sharePct.toFixed(1)}% · {p.requests.toLocaleString()} req ·{' '}
                            {fmtTokens(p.tokens)} tok
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="text-white">Used {fmtCredits(p.credits)} cr</span>
                          <span className="text-amber-300">{fmtUsd(p.usd)}</span>
                        </div>
                      </div>
                      <div className="h-2 w-full rounded bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded bg-[#60a5fa]"
                          style={{ width: `${Math.max(sharePct > 0 ? 2 : 0, sharePct)}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </Panel>

      {/* Daily Compute & Burn Chart */}
      <Panel
        title="Daily Compute & Upstream Burn"
        subtitle={
          daily.length > 0
            ? `Across ${daily.length} active day${daily.length === 1 ? '' : 's'} (${win.tz ?? 'UTC'})`
            : `Over selected window (${win.tz ?? 'UTC'})`
        }
        right={
          <div className="flex items-center gap-3 flex-wrap">
            {peakDay && (dailyMetric !== 'usd' || !allActualCostUnknown) && (
              <span className="text-xs font-mono text-[var(--muted)]">
                Peak: <strong className="text-white">{peakDay.day}</strong> (
                {dailyMetric === 'tokens'
                  ? fmtTokens(peakDay.tokens)
                  : dailyMetric === 'credits'
                    ? `${fmtCredits(peakDay.credits)} cr`
                    : fmtUsd(peakDay.effectiveCostUsd ?? peakDay.realCostUsd)}
                )
              </span>
            )}
            <div className="seg" role="group" aria-label="User daily chart metric">
              {(
                [
                  { id: 'usd', label: 'Cost ($)' },
                  { id: 'tokens', label: 'Tokens' },
                  { id: 'credits', label: 'Credits' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={dailyMetric === opt.id}
                  className={dailyMetric === opt.id ? 'active' : ''}
                  onClick={() => setDailyMetric(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        }
        className="hover:!transform-none"
      >
        {daily.length === 0 ? (
          <EmptyState>No daily usage recorded in this window.</EmptyState>
        ) : (
          <div className="space-y-3">
            {dailyMetric === 'usd' && allActualCostUnknown && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/[0.06] px-3 py-2 text-xs font-mono text-amber-200">
                Upstream provider cost is not configured for this user&apos;s models in this window,
                so daily USD burn is recorded as $0.00. Switch to Tokens or Credits to inspect daily volume.
              </div>
            )}
            <BarChart
              data={chartData}
              height={190}
              color={
                dailyMetric === 'tokens'
                  ? '#36c5ff'
                  : dailyMetric === 'credits'
                    ? '#a78bfa'
                    : summary.isLossMaking && !allActualCostUnknown
                      ? '#FF3366'
                      : '#00FF88'
              }
              valueFormat={(v) =>
                dailyMetric === 'tokens'
                  ? fmtTokens(v)
                  : dailyMetric === 'credits'
                    ? fmtCredits(v / 100)
                    : fmtUsd(v / USD_CHART_SCALE)
              }
            />
            <div className="flex items-center justify-between gap-3 flex-wrap text-xs font-mono text-[var(--muted)] pt-1 border-t border-[var(--border)]">
              <span>
                Window credits: <strong className="text-white">{fmtCredits(summary.afterCacheCredits)}</strong>{' '}
                (before cache: {fmtCredits(summary.beforeCacheCredits)})
              </span>
              <span>
                Total tokens: <strong className="text-slate-200">{fmtTokens(summary.totalTokens)}</strong>
              </span>
            </div>
          </div>
        )}
      </Panel>

      {/* Daily x Model Compute Breakdown */}
      {dailyByModel.length > 0 && (
        <Panel
          title={`Daily Usage by Model (${dailyByModel.length} rows)`}
          subtitle={`Per-day breakdown showing exactly which models & providers this user ran (${win.tz ?? 'UTC'})`}
          className="hover:!transform-none"
        >
          <TableScroll>
            <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[rgba(3,5,7,0.5)] max-h-[340px] overflow-y-auto">
              <table className="w-full text-left text-xs font-mono tabular-nums m-0 border-0 bg-transparent">
                <thead className="sticky top-0 bg-[var(--bg2)] z-10">
                  <tr className="border-b border-[var(--border)] text-[11px] uppercase text-[var(--muted)]">
                    <th scope="col" className="py-2 px-3">Date</th>
                    <th scope="col" className="py-2 px-3">Model &amp; Provider</th>
                    <th scope="col" className="py-2 px-3 text-right">Requests</th>
                    <th scope="col" className="py-2 px-3 text-right">Tokens (In / Cache / Out)</th>
                    <th scope="col" className="py-2 px-3 text-right">Credits</th>
                    <th scope="col" className="py-2 px-3 text-right">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {dailyByModel.map((row) => (
                    <tr
                      key={`${row.day}:${row.modelCode}:${row.providerCode}`}
                      className="hover:bg-white/[0.02]"
                    >
                      <td className="py-2 px-3 text-slate-300 whitespace-nowrap">{row.day}</td>
                      <td className="py-2 px-3">
                        <div className="text-white font-sans font-medium">{row.modelLabel}</div>
                        <div className="text-[11px] text-[var(--muted)]">
                          {row.modelCode} · {row.providerCode}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right text-slate-200">
                        {row.requests.toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        <div className="text-white font-semibold">{fmtTokens(row.totalTokens)}</div>
                        <div className="text-[11px] text-[var(--muted)]">
                          In {fmtTokens(row.inputTokens)} · R {fmtTokens(row.cachedReadTokens)} · Out{' '}
                          {fmtTokens(row.outputTokens)}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right text-[var(--green)] font-semibold">
                        {fmtCredits(row.credits)}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap">
                        {row.costKnown === false && row.effectiveCostUsd === 0 ? (
                          <span className="text-amber-300">Cost unknown</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-white">
                            <span>{fmtUsd(row.effectiveCostUsd)}</span>
                            {row.hasEstimatedCost && <Badge tone="warn">Est.</Badge>}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TableScroll>
        </Panel>
      )}

      {/* Per-Model Breakdown Table */}
      <Panel
        title={`Per-Model Breakdown (${models.length})`}
        subtitle="4-bucket tokens, cache savings, funding split, and upstream USD per model (click a row to inspect routes)"
        className="hover:!transform-none"
      >
        {models.length === 0 ? (
          <EmptyState>No model usage recorded for this user in the selected window.</EmptyState>
        ) : (
          <TableScroll>
            <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[rgba(3,5,7,0.5)]">
              <table className="w-full text-left text-xs font-mono m-0 border-0 bg-transparent">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-white/[0.02] text-[11px] uppercase text-[var(--muted)]">
                    <th className="py-2.5 px-2 w-8" aria-label="Expand routes" />
                    <th className="py-2.5 px-3">Model</th>
                    <th className="py-2.5 px-3 text-right">Requests</th>
                    <th className="py-2.5 px-3 text-right">Tokens (Fresh / Read / Write / Out)</th>
                    <th className="py-2.5 px-3 text-right">Cache Hit %</th>
                    <th className="py-2.5 px-3 text-right">Credits (Before → After)</th>
                    <th className="py-2.5 px-3 text-right">Funding Split</th>
                    <th className="py-2.5 px-3 text-right">Upstream USD (Before → After)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {models.map((m: UserDetailModelRow) => {
                    const isExpanded = Boolean(expanded[m.modelCode])
                    const hasRoutes = m.routes.length > 0
                    const costKnown = m.beforeCacheUsd !== null
                    return (
                      <Fragment key={m.modelCode}>
                        <tr
                          onClick={() => {
                            if (hasRoutes) {
                              setExpanded((prev) => ({
                                ...prev,
                                [m.modelCode]: !prev[m.modelCode],
                              }))
                            }
                          }}
                          className={`hover:bg-white/[0.03] transition-colors ${hasRoutes ? 'cursor-pointer' : ''}`}
                        >
                          <td className="py-2.5 px-2 text-center align-top">
                            {hasRoutes && (
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                aria-label={`${isExpanded ? 'Collapse' : 'Expand'} routes for ${m.modelCode}`}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setExpanded((prev) => ({
                                    ...prev,
                                    [m.modelCode]: !prev[m.modelCode],
                                  }))
                                }}
                                className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                              >
                                {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              </button>
                            )}
                          </td>

                          <td className="py-2.5 px-3 align-top">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-white font-semibold font-sans text-sm">
                                {m.modelLabel || m.modelCode}
                              </span>
                              {m.modality !== 'llm' && (
                                <Badge tone={MODALITY_TONE[m.modality]}>
                                  {m.modality.toUpperCase()}
                                </Badge>
                              )}
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">
                              <span className="font-mono">{m.modelCode}</span>
                              {hasRoutes
                                ? ` · ${m.routes.length} route${m.routes.length === 1 ? '' : 's'}`
                                : ''}
                            </div>
                          </td>

                          <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                            <div className="text-white font-semibold">
                              {m.requests.toLocaleString()}
                            </div>
                            {m.failures > 0 && (
                              <div className="text-[11px] text-rose-300 mt-0.5">
                                {m.failures.toLocaleString()} failed
                              </div>
                            )}
                          </td>

                          <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                            <div className="text-white font-semibold">
                              Total {fmtTokens(m.totalTokens)}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              Fresh {fmtTokens(m.freshInputTokens)} · Read{' '}
                              {fmtTokens(m.cachedReadTokens)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Write {fmtTokens(m.cacheWriteTokens)} · Out {fmtTokens(m.outputTokens)}
                            </div>
                          </td>

                          <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                            <div
                              className={`font-semibold ${
                                m.cacheHitRatePct >= 50
                                  ? 'text-emerald-300'
                                  : m.cacheHitRatePct >= 25
                                    ? 'text-sky-300'
                                    : 'text-slate-300'
                              }`}
                            >
                              {fmtPct(m.cacheHitRatePct)}
                            </div>
                            <div className="mt-1 h-1.5 w-16 ml-auto rounded-full bg-white/10 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[var(--green)]"
                                style={{
                                  width: `${Math.max(0, Math.min(100, m.cacheHitRatePct))}%`,
                                }}
                              />
                            </div>
                          </td>

                          <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                            <div className="text-slate-300">
                              {fmtCredits(m.beforeCacheCredits)} →{' '}
                              <span className="text-white font-semibold">
                                {fmtCredits(m.afterCacheCredits)}
                              </span>
                            </div>
                            <div className="text-[11px] mt-0.5">
                              {renderSavingsCreditsLine(m.cacheSavedCredits)}
                            </div>
                          </td>

                          <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                            <div className="text-slate-300">
                              Plan {fmtCredits(m.subscriptionCredits)} · PAYG{' '}
                              {fmtCredits(m.paygCredits)}
                            </div>
                            <div className="text-[11px] mt-0.5">
                              <span className="text-slate-500">
                                Team {fmtCredits(m.teamPoolCredits)}
                              </span>
                              {' · '}
                              <span
                                className={
                                  m.shortfallCredits > 0
                                    ? 'text-rose-300 font-semibold'
                                    : 'text-slate-500'
                                }
                              >
                                Shortfall {fmtCredits(m.shortfallCredits)}
                              </span>
                            </div>
                          </td>

                          <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                            <UpstreamUsdCell
                              beforeCacheUsd={m.beforeCacheUsd}
                              afterCacheUsd={m.afterCacheUsd}
                              cacheSavedUsd={m.cacheSavedUsd}
                              costKnown={costKnown}
                              requests={m.requests}
                            />
                          </td>
                        </tr>

                        {isExpanded && hasRoutes && (
                          <tr className="bg-[rgba(255,255,255,0.015)]">
                            <td colSpan={8} className="p-3">
                              <UserRouteSubRows routes={m.routes} />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </TableScroll>
        )}
      </Panel>
    </div>
  )
}