'use client'

import Link from 'next/link'
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Activity,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  Coins,
  Cpu,
  DollarSign,
  Eye,
  Users,
  X,
} from 'lucide-react'
import { UserModelUsagePanel } from '@/components/admin/UserModelUsagePanel'
import { Badge, CardSkeleton, Panel, StatCard, TableScroll, errorText } from '@/components/admin/ui'
import { useAdmin } from '../../../AdminProvider'
import {
  DailyStackedComputeChart,
  type DailyGroupBy,
  type DailyMetric,
} from './DailyCharts'
import { AnalyticsFilterBar, type WindowTabFilterProps } from './FilterBar'
import {
  buildAnalyticsQuery,
  buildBillingQuery,
  fmtCredits,
  fmtPct,
  fmtTokens,
  fmtUsd,
  hasAllActualCostUnknown,
} from './format'
import type {
  CurrentBalancesResponse,
  DailyAnalyticsResponse,
  ModelsAnalyticsResponse,
  ProviderStockResponse,
  ProviderStockRow,
  UsersAnalyticsResponse,
} from './types'

type Report<T> = { key: string; data: T; error?: never } | { key: string; data?: never; error: string }

function useReport<T>(path: string, refreshTick: number) {
  const { apiFetch, token } = useAdmin()
  const [result, setResult] = useState<Report<T> | null>(null)
  const [attempt, setAttempt] = useState(0)
  const key = `${path}|${refreshTick}|${attempt}`

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    async function load() {
      try {
        const response = await apiFetch(path, { cache: 'no-store', signal: controller.signal })
        if (!response.ok) throw new Error(await errorText(response))
        const data = (await response.json()) as T
        if (!controller.signal.aborted) setResult({ key, data })
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult({ key, error: error instanceof Error ? error.message : 'Request failed' })
        }
      }
    }
    void load()
    return () => controller.abort()
  }, [apiFetch, key, path, token])

  return {
    result: token && result?.key === key ? result : null,
    retry: () => setAttempt((n) => n + 1),
  }
}

function ReportContent<T>({
  report,
  children,
}: {
  report: ReturnType<typeof useReport<T>>
  children: (data: T) => ReactNode
}) {
  if (!report.result) return <CardSkeleton rows={2} />
  if (report.result.error !== undefined) {
    return (
      <div className="rounded-lg border border-rose-500/25 p-4 text-sm text-rose-200" role="alert">
        <p className="m-0">{report.result.error}</p>
        <button className="mt-2 underline underline-offset-2 cursor-pointer" type="button" onClick={report.retry}>
          Retry
        </button>
      </div>
    )
  }
  return children(report.result.data)
}

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 })
const utc = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
})

function dateTime(iso: string) {
  return `${utc.format(new Date(iso))} UTC`
}

function UsageStats({
  data,
  dailyCostUsd,
  hasEstimatedCost,
}: {
  data: ModelsAnalyticsResponse
  dailyCostUsd?: number
  hasEstimatedCost?: boolean
}) {
  const { summary } = data
  const displayCost =
    dailyCostUsd !== undefined && dailyCostUsd > summary.afterCacheUsd
      ? dailyCostUsd
      : summary.afterCacheUsd
  const costUnknown = hasAllActualCostUnknown({
    requests: summary.requests,
    beforeCacheUsd: summary.beforeCacheUsd,
    afterCacheUsd: displayCost,
  })
  return (
    <div className="[display:grid] grid-cols-2 gap-3 [&_.stat-cell]:p-4">
      <StatCard
        label="Tokens computed"
        value={fmtTokens(summary.totalTokens)}
        hint={`${fmtTokens(summary.inputTokens)} in (${fmtPct(summary.cacheHitRatePct)} cached) · ${fmtTokens(summary.outputTokens)} out`}
        tone="green"
        icon={<Cpu size={16} />}
      />
      <StatCard
        label="Provider cost"
        value={
          costUnknown ? (
            <span className="text-amber-300">Cost unknown</span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span>{fmtUsd(displayCost)}</span>
              {hasEstimatedCost && <Badge tone="warn">Est.</Badge>}
            </span>
          )
        }
        hint={
          costUnknown
            ? 'Configure $/1M wholesale cost in All Models'
            : summary.beforeCacheUsd !== null
              ? `Without cache: ${fmtUsd(summary.beforeCacheUsd)}`
              : `${summary.requests.toLocaleString()} req · ${summary.activeUsers.toLocaleString()} users`
        }
        tone="amber"
        icon={<DollarSign size={16} />}
      />
      <StatCard
        label="Credits deducted"
        value={fmtCredits(summary.creditsDeducted)}
        hint={`${fmtCredits(summary.afterCacheCredits)} billed${
          summary.shortfallCredits > 0 ? ` · ${fmtCredits(summary.shortfallCredits)} unfunded` : ''
        }`}
        tone="purple"
        icon={<Coins size={16} />}
      />
      <StatCard
        label="Active users & requests"
        value={`${number.format(summary.activeUsers)} users`}
        hint={`${number.format(summary.requests)} req${
          summary.failures > 0 ? ` · ${number.format(summary.failures)} failed` : ''
        }`}
        tone="blue"
        icon={<Activity size={16} />}
      />
    </div>
  )
}

function BalanceStats({
  data,
  openForecast,
}: {
  data: CurrentBalancesResponse
  openForecast: () => void
}) {
  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <strong className="text-3xl font-mono tracking-tight text-[var(--green)]">
            {fmtCredits(data.totalCredits)}
          </strong>
          <span className="text-sm text-[var(--muted)]">usable credits left</span>
        </div>
        <button
          type="button"
          onClick={openForecast}
          className="inline-flex items-center gap-1 text-xs text-[var(--green)] hover:underline cursor-pointer"
        >
          <span>Est. tokens per model</span>
          <ArrowUpRight size={13} />
        </button>
      </div>
      <dl className="m-0 [display:grid] grid-cols-3 gap-2 border-y border-[var(--border)] py-2.5 text-xs">
        {[
          ['All registered', data.registeredUsers],
          ['In filter group', data.matchingUsers],
          ['Paid users', data.paidUsers],
        ].map(([label, value]) => (
          <div key={String(label)}>
            <dt className="text-[var(--muted)]">{label}</dt>
            <dd className="ml-0 mt-0.5 font-mono text-base text-white">
              {number.format(Number(value))}
            </dd>
          </div>
        ))}
      </dl>
      <dl className="m-0 space-y-1.5 text-xs">
        {[
          { label: 'Personal plans (expiring)', value: data.personalPlanCredits },
          { label: 'Personal PAYG (permanent)', value: data.personalPaygCredits },
          { label: 'Shared team wallets', value: data.teamCredits },
        ].map(({ label, value }) => (
          <div key={label} className="flex justify-between gap-2">
            <dt className="text-[var(--muted)]">{label}</dt>
            <dd className="m-0 font-mono text-slate-200">{fmtCredits(value)}</dd>
          </div>
        ))}
        {(data.expiringWithin7dCredits ?? 0) > 0 && (
          <div className="flex justify-between gap-2 pt-1 border-t border-[var(--border)] text-amber-200">
            <dt>Expiring within 7 days</dt>
            <dd className="m-0 font-mono font-semibold">{fmtCredits(data.expiringWithin7dCredits)}</dd>
          </div>
        )}
      </dl>
    </div>
  )
}

type ModelRank = 'totalTokens' | 'creditsDeducted' | 'afterCacheUsd' | 'requests'
type TopUserSort = 'tokens' | 'credits' | 'realCostUsd'

function ModelRanking({ data, rank }: { data: ModelsAnalyticsResponse; rank: ModelRank }) {
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const rows = [...data.models].sort(
    (a, b) => b[rank] - a[rank] || a.modelCode.localeCompare(b.modelCode),
  )
  const top = rows[0]?.[rank] ?? 0
  if (!rows.length) {
    return <p className="text-sm text-[var(--muted)]">No model usage matches this window and filter.</p>
  }

  return (
    <TableScroll>
      <table className="w-full min-w-[680px] border-collapse text-left text-xs font-sans">
        <thead>
          <tr className="border-b border-[var(--border)] text-[var(--muted)] uppercase">
            <th scope="col" className="px-3 py-2">Model</th>
            <th scope="col" className="px-3 py-2 text-right">Requests</th>
            <th scope="col" className="px-3 py-2 text-right">Tokens</th>
            <th scope="col" className="px-3 py-2 text-right">Credits deducted</th>
            <th scope="col" className="px-3 py-2 text-right">Upstream cost</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {rows.map((row) => {
            const expanded = Boolean(open[row.modelCode])
            return (
              <Fragment key={row.modelCode}>
                <tr className="hover:bg-white/[0.02]">
                  <td className="px-3 py-2.5">
                    <button
                      type="button"
                      aria-expanded={expanded}
                      className="inline-flex items-center gap-1.5 text-left font-semibold text-white hover:text-[var(--green)] cursor-pointer"
                      onClick={() => setOpen((prev) => ({ ...prev, [row.modelCode]: !expanded }))}
                    >
                      {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                      <span>{row.modelLabel}</span>
                    </button>
                    {top > 0 && (
                      <div className="ml-5 mt-1 h-1 max-w-[9rem] rounded bg-white/5" aria-hidden="true">
                        <div
                          className="h-full rounded bg-[var(--green)]/70"
                          style={{ width: `${(row[rank] / top) * 100}%` }}
                        />
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-slate-200">
                    {number.format(row.requests)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-white font-semibold">
                    <div>{fmtTokens(row.totalTokens)}</div>
                    <div className="text-[11px] font-normal text-[var(--muted)]">
                      {fmtPct(row.cacheHitRatePct)} cache
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-[var(--green)] font-semibold">
                    {fmtCredits(row.creditsDeducted)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-slate-200">
                    {fmtUsd(row.costKnown ? row.afterCacheUsd : null)}
                  </td>
                </tr>
                {expanded &&
                  row.routes.map((route) => (
                    <tr key={`${route.providerCode}:${route.modality}`} className="bg-white/[0.025]">
                      <td className="py-2 pl-8 pr-3">
                        <span className="font-mono text-[var(--muted)]">{route.providerCode}</span>
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-300">
                        {number.format(route.requests)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-300">
                        {fmtTokens(route.totalTokens)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-200">
                        {fmtCredits(route.creditsDeducted)}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-300">
                        {fmtUsd(route.costKnown ? route.afterCacheUsd : null)}
                      </td>
                    </tr>
                  ))}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </TableScroll>
  )
}

function ProviderRollupTable({ data }: { data: ModelsAnalyticsResponse }) {
  const rows = useMemo(() => {
    const byProv = new Map<
      string,
      {
        providerCode: string
        models: Set<string>
        requests: number
        totalTokens: number
        creditsDeducted: number
        afterCacheUsd: number
        anyCostKnown: boolean
      }
    >()
    for (const m of data.models) {
      for (const r of m.routes) {
        const cur = byProv.get(r.providerCode) ?? {
          providerCode: r.providerCode,
          models: new Set<string>(),
          requests: 0,
          totalTokens: 0,
          creditsDeducted: 0,
          afterCacheUsd: 0,
          anyCostKnown: false,
        }
        cur.models.add(m.modelCode)
        cur.requests += r.requests
        cur.totalTokens += r.totalTokens
        cur.creditsDeducted += r.creditsDeducted
        cur.afterCacheUsd += r.afterCacheUsd
        cur.anyCostKnown = cur.anyCostKnown || r.costKnown
        byProv.set(r.providerCode, cur)
      }
    }
    const list = [...byProv.values()].sort(
      (a, b) => b.totalTokens - a.totalTokens || b.afterCacheUsd - a.afterCacheUsd,
    )
    const grandTokens = list.reduce((s, x) => s + x.totalTokens, 0)
    return list.map((x) => ({
      ...x,
      modelCount: x.models.size,
      sharePct: grandTokens > 0 ? (x.totalTokens / grandTokens) * 100 : 0,
    }))
  }, [data])

  if (!rows.length) {
    return <p className="text-sm text-[var(--muted)]">No provider traffic in this window.</p>
  }

  return (
    <TableScroll>
      <table className="w-full min-w-[460px] border-collapse text-left text-xs font-sans">
        <thead>
          <tr className="border-b border-[var(--border)] text-[var(--muted)] uppercase">
            <th scope="col" className="px-3 py-2">Provider</th>
            <th scope="col" className="px-3 py-2 text-right">Tokens</th>
            <th scope="col" className="px-3 py-2 text-right">Credits</th>
            <th scope="col" className="px-3 py-2 text-right">Cost</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {rows.map((row) => (
            <tr key={row.providerCode} className="hover:bg-white/[0.02]">
              <td className="px-3 py-2.5">
                <div className="font-mono font-semibold text-white">{row.providerCode}</div>
                <div className="text-[11px] text-[var(--muted)]">
                  {row.modelCount} model{row.modelCount === 1 ? '' : 's'} · {row.requests.toLocaleString()} req ·{' '}
                  {fmtPct(row.sharePct)}
                </div>
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums text-white font-semibold">
                {fmtTokens(row.totalTokens)}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums text-[var(--green)] font-semibold">
                {fmtCredits(row.creditsDeducted)}
              </td>
              <td className="px-3 py-2.5 text-right tabular-nums text-slate-200">
                {fmtUsd(row.anyCostKnown ? row.afterCacheUsd : null)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  )
}

function stockAmount(value: number | null, unit: ProviderStockRow['unit']) {
  if (value === null) return '—'
  if (unit === 'usd') return fmtUsd(value)
  return `${value > 0 && value < 1 ? number.format(value) : fmtTokens(value)} tokens`
}

function StockTable({ data }: { data: ProviderStockResponse }) {
  if (!data.providers.length) {
    return <p className="text-sm text-[var(--muted)]">No provider budgets or recent usage.</p>
  }
  return (
    <>
      <p className="mb-3 mt-0 text-sm text-[var(--muted)]">
        Purchase estimates use system-wide burn over the last {data.lookbackDays} days. Balance
        coverage uses the selected group’s recent model and provider mix.
      </p>
      <TableScroll>
        <table className="w-full min-w-[920px] border-collapse text-left text-xs font-sans">
          <thead>
            <tr className="border-b border-[var(--border)] text-[var(--muted)] uppercase">
              <th scope="col" className="px-3 py-2">Provider / budget</th>
              <th scope="col" className="px-3 py-2 text-right">Stock left</th>
              <th scope="col" className="px-3 py-2 text-right">Daily burn</th>
              <th scope="col" className="px-3 py-2 text-right">Days left</th>
              <th scope="col" className="px-3 py-2 text-right">{data.horizonDays}d demand</th>
              <th scope="col" className="px-3 py-2 text-right">Cover balances</th>
              <th scope="col" className="px-3 py-2 text-right">Suggested purchase</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {data.providers.map((row) => (
              <tr key={`${row.providerName}:${row.budgetId ?? row.modelCode ?? '*'}`}>
                <td className="px-3 py-2.5">
                  <div className="font-semibold text-white">{row.providerLabel}</div>
                  <div className="text-[11px] text-[var(--muted)]">
                    {[row.modelCode, row.budgetLabel].filter(Boolean).join(' · ')}
                  </div>
                  {row.resetAt && (
                    <div className="text-[11px] text-[var(--muted)]">Resets {dateTime(row.resetAt)}</div>
                  )}
                  {row.expiresAt && (
                    <div className="text-[11px] text-[var(--muted)]">Ends {dateTime(row.expiresAt)}</div>
                  )}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-200">
                  {stockAmount(row.stock, row.unit)}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-200">
                  {stockAmount(row.dailyBurn, row.unit)}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-200">
                  {row.daysLeft === null ? '—' : `${row.daysLeft.toFixed(1)}d`}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-200">
                  {stockAmount(row.expectedDemand, row.unit)}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums text-slate-200">
                  {stockAmount(row.balanceCoverage, row.unit)}
                </td>
                <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                  {row.status === 'stock_unknown' ? (
                    <Badge tone="warn">Stock unknown</Badge>
                  ) : row.status === 'overlapping_budgets' ? (
                    <Badge tone="warn">Overlapping budgets</Badge>
                  ) : row.status === 'insufficient_history' ? (
                    <Badge tone="warn">Insufficient history</Badge>
                  ) : row.recommendedBuy === 0 ? (
                    <span className="text-[var(--green)]">Covered</span>
                  ) : row.unit === 'tokens' && row.recommendedBuy !== null ? (
                    `${fmtTokens(row.recommendedBuy)} tokens`
                  ) : (
                    stockAmount(row.recommendedBuy, row.unit)
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </>
  )
}

export function OverviewTab({
  filterBar,
  refreshTick,
  openBudgets,
  openDaily,
  openForecast,
  openUsers,
}: {
  filterBar: WindowTabFilterProps
  refreshTick: number
  openBudgets: () => void
  openDaily: (day?: string) => void
  openForecast: () => void
  openUsers: () => void
}) {
  const [rank, setRank] = useState<ModelRank>('totalTokens')
  const [userSort, setUserSort] = useState<TopUserSort>('tokens')
  const [chartMetric, setChartMetric] = useState<DailyMetric>('cost')
  const [chartGroupBy, setChartGroupBy] = useState<DailyGroupBy>('model')
  const [horizon, setHorizon] = useState<7 | 30>(30)
  const [selectedUser, setSelectedUser] = useState<{
    userId: number
    email: string | null
    displayName: string | null
  } | null>(null)
  const drawerRef = useRef<HTMLDivElement>(null)
  const drawerOpen = selectedUser !== null

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedUser(null)
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    drawerRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [drawerOpen])

  const billing = buildBillingQuery(filterBar.filters)
  const analyticsQuery = buildAnalyticsQuery(filterBar.filters)

  // When viewing a 1-day preset (today / 24h / yesterday), show the last 7 days in the daily
  // trend chart so the admin immediately sees today's bar in context against the past week.
  const trendFilter = useMemo(() => {
    const p = filterBar.filters.preset
    if (p === 'today' || p === '24h' || p === 'yesterday') {
      return { ...filterBar.filters, preset: '7d' as const }
    }
    return filterBar.filters
  }, [filterBar.filters])

  const usage = useReport<ModelsAnalyticsResponse>(
    `/admin/model-analytics/models?${analyticsQuery}`,
    refreshTick,
  )
  const balances = useReport<CurrentBalancesResponse>(
    `/admin/model-analytics/balances?${billing}`,
    refreshTick,
  )
  const dailyTrend = useReport<DailyAnalyticsResponse>(
    `/admin/model-analytics/daily?${buildAnalyticsQuery(trendFilter)}`,
    refreshTick,
  )
  const topUsers = useReport<UsersAnalyticsResponse>(
    `/admin/model-analytics/users?${buildAnalyticsQuery(filterBar.filters, {
      page: 1,
      pageSize: 10,
      sort: userSort,
      dir: 'desc',
    })}`,
    refreshTick,
  )
  const stock = useReport<ProviderStockResponse>(
    `/admin/model-analytics/stock-outlook?${billing}&horizon=${horizon}`,
    refreshTick,
  )
  const window = usage.result?.data?.window

  return (
    <div className="space-y-4">
      <AnalyticsFilterBar {...filterBar} />

      {/* Top Row: Usage Summary + Usable Remaining Credits */}
      <div className="[display:grid] gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel
          title="Usage & Compute Cost"
          subtitle={
            window
              ? `${window.from ? dateTime(window.from) : 'All recorded activity'} – ${dateTime(window.to)}`
              : 'Selected reporting window'
          }
          className="hover:!transform-none"
        >
          <ReportContent report={usage}>
            {(data) => (
              <UsageStats
                data={data}
                dailyCostUsd={
                  filterBar.filters.preset !== 'today' &&
                  filterBar.filters.preset !== '24h' &&
                  filterBar.filters.preset !== 'yesterday'
                    ? dailyTrend.result?.data?.totals.effectiveCostUsd
                    : undefined
                }
                hasEstimatedCost={
                  filterBar.filters.preset !== 'today' &&
                  filterBar.filters.preset !== '24h' &&
                  filterBar.filters.preset !== 'yesterday'
                    ? dailyTrend.result?.data?.totals.hasEstimatedCost
                    : undefined
                }
              />
            )}
          </ReportContent>
        </Panel>

        <Panel
          title="Usable Remaining Credits"
          subtitle={
            balances.result?.data
              ? `As of ${dateTime(balances.result.data.asOf)} · Filtered by active cohort`
              : 'Spendable credits across active wallets'
          }
          className="hover:!transform-none"
        >
          <ReportContent report={balances}>
            {(data) => <BalanceStats data={data} openForecast={openForecast} />}
          </ReportContent>
        </Panel>
      </div>

      {/* Daily Compute & Cost Trend */}
      <Panel
        title="Daily Model & Provider Compute"
        subtitle={
          filterBar.filters.preset === 'today' ||
          filterBar.filters.preset === '24h' ||
          filterBar.filters.preset === 'yesterday'
            ? `Last 7 calendar days (${filterBar.filters.tz ?? 'UTC'}) · Click any day bar for full daily ledger`
            : `Calendar days in ${filterBar.filters.tz ?? 'UTC'} · Click any day bar to drill down`
        }
        className="hover:!transform-none"
        right={
          <div className="flex items-center gap-2 flex-wrap">
            <div className="seg" role="group" aria-label="Overview daily chart metric">
              {(
                [
                  { id: 'cost', label: 'Cost ($)' },
                  { id: 'tokens', label: 'Tokens' },
                  { id: 'credits', label: 'Credits' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={chartMetric === m.id}
                  className={chartMetric === m.id ? 'active' : ''}
                  onClick={() => setChartMetric(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="seg" role="group" aria-label="Overview daily chart grouping">
              <button
                type="button"
                aria-pressed={chartGroupBy === 'model'}
                className={chartGroupBy === 'model' ? 'active' : ''}
                onClick={() => setChartGroupBy('model')}
              >
                Models
              </button>
              <button
                type="button"
                aria-pressed={chartGroupBy === 'provider'}
                className={chartGroupBy === 'provider' ? 'active' : ''}
                onClick={() => setChartGroupBy('provider')}
              >
                Providers
              </button>
            </div>
            <button
              type="button"
              onClick={() => openDaily()}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-[var(--green)] hover:underline cursor-pointer"
            >
              Full daily ledger <ArrowUpRight size={13} />
            </button>
          </div>
        }
      >
        <ReportContent report={dailyTrend}>
          {(data) => (
            <DailyStackedComputeChart
              days={data.days}
              metric={chartMetric}
              groupBy={chartGroupBy}
              onSelectDay={(day) => openDaily(day)}
              height={210}
            />
          )}
        </ReportContent>
      </Panel>

      {/* Models + Providers Side-by-Side */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-7">
          <Panel
            title="Models Computed"
            subtitle="Expand any model row to inspect per-provider failover routes"
            className="hover:!transform-none"
            right={
              <label className="flex items-center gap-2 whitespace-nowrap text-xs text-[var(--muted)]">
                Rank by
                <select
                  className="admin-select py-1.5 text-xs"
                  value={rank}
                  onChange={(e) => setRank(e.target.value as ModelRank)}
                >
                  <option value="totalTokens">Tokens</option>
                  <option value="creditsDeducted">Credits deducted</option>
                  <option value="afterCacheUsd">Upstream cost</option>
                  <option value="requests">Requests</option>
                </select>
              </label>
            }
          >
            <ReportContent report={usage}>
              {(data) => <ModelRanking data={data} rank={rank} />}
            </ReportContent>
          </Panel>
        </div>

        <div className="xl:col-span-5">
          <Panel
            title="Providers Computed"
            subtitle="Total tokens, credits, and upstream cost per provider"
            className="hover:!transform-none"
          >
            <ReportContent report={usage}>
              {(data) => <ProviderRollupTable data={data} />}
            </ReportContent>
          </Panel>
        </div>
      </div>

      {/* Top Compute Users in Selected Window (e.g. Today 24h) */}
      <Panel
        title="Top Compute Users in Window"
        subtitle="Users consuming the most tokens, credits, or provider cost — click any row to inspect daily model usage"
        className="hover:!transform-none"
        right={
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="seg" role="group" aria-label="Rank top users">
              {(
                [
                  { id: 'tokens', label: 'Most Tokens' },
                  { id: 'credits', label: 'Most Credits' },
                  { id: 'realCostUsd', label: 'Highest Cost' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={userSort === opt.id}
                  className={userSort === opt.id ? 'active' : ''}
                  onClick={() => setUserSort(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={openUsers}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-[var(--green)] hover:underline cursor-pointer"
            >
              All users <ArrowUpRight size={13} />
            </button>
          </div>
        }
      >
        <ReportContent report={topUsers}>
          {(data) =>
            data.items.length === 0 ? (
              <p className="text-sm text-[var(--muted)] m-0">
                No users consumed compute in this window and filter.
              </p>
            ) : (
              <TableScroll>
                <table className="w-full min-w-[820px] border-collapse text-left text-xs font-sans tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--muted)] uppercase">
                      <th scope="col" className="px-3 py-2">#</th>
                      <th scope="col" className="px-3 py-2">User</th>
                      <th scope="col" className="px-3 py-2">Plan</th>
                      <th scope="col" className="px-3 py-2">Top Model</th>
                      <th scope="col" className="px-3 py-2 text-right">Requests</th>
                      <th scope="col" className="px-3 py-2 text-right">Tokens</th>
                      <th scope="col" className="px-3 py-2 text-right">Credits Deducted</th>
                      <th scope="col" className="px-3 py-2 text-right">Remaining Credits</th>
                      <th scope="col" className="px-3 py-2 text-right">Provider Cost</th>
                      <th scope="col" className="px-3 py-2 text-right" aria-label="Inspect" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {data.items.map((u, idx) => (
                      <tr
                        key={u.userId}
                        onClick={() =>
                          setSelectedUser({
                            userId: u.userId,
                            email: u.email,
                            displayName: u.displayName,
                          })
                        }
                        className="hover:bg-white/[0.03] cursor-pointer"
                      >
                        <td className="px-3 py-2.5 font-mono text-[var(--muted)]">#{idx + 1}</td>
                        <td className="px-3 py-2.5 max-w-[200px]">
                          <div className="font-semibold text-white truncate">
                            {u.displayName || u.email || `User #${u.userId}`}
                          </div>
                          {u.email && u.displayName && (
                            <div className="text-[11px] text-[var(--muted)] truncate">{u.email}</div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <Badge tone={u.planPriceUsd > 0 ? 'active' : 'default'}>{u.planName}</Badge>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-200 max-w-[150px] truncate">
                          {u.topModelCode ?? '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-200">
                          {u.requests.toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 text-right text-white font-semibold">
                          {fmtTokens(u.totalTokens)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[var(--green)] font-semibold">
                          {fmtCredits(u.creditsDeducted)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-200">
                          {fmtCredits(u.remainingCredits ?? u.paygBalanceCredits ?? 0)}
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-200">
                          {u.afterCacheUsd > 0 || u.beforeCacheUsd !== null
                            ? fmtUsd(u.afterCacheUsd)
                            : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedUser({
                                userId: u.userId,
                                email: u.email,
                                displayName: u.displayName,
                              })
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/5 hover:bg-white/10 text-slate-200 hover:text-[var(--green)] border border-[var(--border)] cursor-pointer"
                          >
                            <Eye size={11} aria-hidden="true" />
                            <span>Inspect</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            )
          }
        </ReportContent>
      </Panel>

      {/* Provider Stock Outlook */}
      <Panel
        title="Provider Stock Outlook"
        subtitle={stock.result?.data ? `As of ${dateTime(stock.result.data.asOf)}` : undefined}
        className="hover:!transform-none"
        right={
          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <div className="seg" role="group" aria-label="Forecast horizon">
              {([7, 30] as const).map((days) => (
                <button
                  type="button"
                  key={days}
                  className={horizon === days ? 'active' : ''}
                  aria-pressed={horizon === days}
                  onClick={() => setHorizon(days)}
                >
                  {days} days
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={openForecast}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-sky-300 hover:underline cursor-pointer"
            >
              Next-month forecast <ArrowUpRight size={13} />
            </button>
            <button
              type="button"
              onClick={openBudgets}
              className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-[var(--green)] hover:underline cursor-pointer"
            >
              Manage budgets <ArrowUpRight size={13} />
            </button>
          </div>
        }
      >
        <ReportContent report={stock}>{(data) => <StockTable data={data} />}</ReportContent>
      </Panel>

      {/* Slide-over User Inspector Drawer */}
      {selectedUser && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm !m-0"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedUser(null)
          }}
        >
          <div
            ref={drawerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={`Model usage for ${selectedUser.displayName || selectedUser.email || `User #${selectedUser.userId}`}`}
            className="w-full max-w-5xl h-full overflow-y-auto bg-[var(--bg2)] border-l border-white/10 shadow-2xl outline-none"
          >
            <div className="sticky top-0 z-10 bg-[var(--bg2)]/95 backdrop-blur border-b border-white/10 px-6 py-4 flex items-center justify-between gap-4 flex-wrap">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="m-0 text-base font-bold text-white font-sans truncate">
                    {selectedUser.displayName || selectedUser.email || `User #${selectedUser.userId}`}
                  </h2>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">
                    #{selectedUser.userId}
                  </span>
                </div>
                <p className="m-0 mt-0.5 text-xs font-mono text-[var(--muted)] truncate">
                  {selectedUser.email ?? 'No email on account'}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Link
                  href={`/admin/users/${selectedUser.userId}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold text-[var(--green)] bg-[rgba(137,94,246,0.1)] hover:bg-[rgba(137,94,246,0.16)] border border-[rgba(137,94,246,0.3)] transition-colors"
                >
                  <span>Full User Profile</span>
                  <ArrowUpRight size={13} />
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  aria-label="Close user inspector"
                  className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="p-6">
              <UserModelUsagePanel
                userId={selectedUser.userId}
                filters={filterBar.filters}
                refreshTick={refreshTick}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
