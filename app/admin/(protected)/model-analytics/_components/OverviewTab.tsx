'use client'

import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { Activity, ArrowUpRight, ChevronDown, ChevronRight, Coins, Cpu, Users } from 'lucide-react'
import { Badge, CardSkeleton, Panel, StatCard, TableScroll, errorText } from '@/components/admin/ui'
import { useAdmin } from '../../../AdminProvider'
import { AnalyticsFilterBar, type WindowTabFilterProps } from './FilterBar'
import { buildAnalyticsQuery, buildBillingQuery, fmtTokens, fmtUsd } from './format'
import type {
  CurrentBalancesResponse,
  ModelsAnalyticsResponse,
  ModelsAnalyticsSummary,
  ProviderStockResponse,
  ProviderStockRow,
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
  report, children,
}: {
  report: ReturnType<typeof useReport<T>>
  children: (data: T) => ReactNode
}) {
  if (!report.result) return <CardSkeleton rows={2} />
  if (report.result.error !== undefined) {
    return (
      <div className="rounded-lg border border-rose-500/25 p-4 text-sm text-rose-200" role="alert">
        <p className="m-0">{report.result.error}</p>
        <button className="mt-2 underline underline-offset-2" type="button" onClick={report.retry}>
          Retry
        </button>
      </div>
    )
  }
  return children(report.result.data)
}

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 6 })
const utc = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
  hourCycle: 'h23', timeZone: 'UTC',
})

function dateTime(iso: string) {
  return `${utc.format(new Date(iso))} UTC`
}

function UsageStats({ summary }: { summary: ModelsAnalyticsSummary }) {
  return (
    <div className="[display:grid] grid-cols-2 gap-3 [&_.stat-cell]:p-4">
      <StatCard label="Tokens used" value={fmtTokens(summary.totalTokens)}
        hint={`${fmtTokens(summary.inputTokens)} input · ${fmtTokens(summary.outputTokens)} output`}
        tone="green" icon={<Cpu size={16} />} />
      <StatCard label="Credits deducted" value={number.format(summary.creditsDeducted)}
        hint={`${number.format(summary.afterCacheCredits)} billed${summary.shortfallCredits > 0
          ? ` · ${number.format(summary.shortfallCredits)} unfunded` : ''}`}
        tone="green" icon={<Coins size={16} />} />
      <StatCard label="Users with usage" value={number.format(summary.activeUsers)} icon={<Users size={16} />} />
      <StatCard label="Requests" value={number.format(summary.requests)}
        hint={summary.failures > 0 ? `${number.format(summary.failures)} failed` : undefined}
        icon={<Activity size={16} />} />
    </div>
  )
}

function BalanceStats({ data }: { data: CurrentBalancesResponse }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <strong className="text-3xl font-mono tracking-tight text-[var(--green)]">
          {number.format(data.totalCredits)}
        </strong>
        <span className="text-sm text-[var(--muted)]">credits left</span>
      </div>
      <dl className="m-0 [display:grid] grid-cols-3 gap-2 border-y border-[var(--border)] py-3 text-xs">
        {[
          ['All registered users', data.registeredUsers],
          ['Users in group', data.matchingUsers],
          ['Paid users in group', data.paidUsers],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-[var(--muted)]">{label}</dt>
            <dd className="ml-0 mt-0.5 font-mono text-base">{number.format(Number(value))}</dd>
          </div>
        ))}
      </dl>
      <dl className="m-0 space-y-1.5 text-sm">
        {[
          { label: 'Personal plans', value: data.personalPlanCredits },
          { label: 'Personal PAYG', value: data.personalPaygCredits },
          { label: 'Shared team wallets', value: data.teamCredits },
        ].map(({ label, value }) => (
          <div key={label} className="flex justify-between gap-2">
            <dt className="text-[var(--muted)]">{label}</dt>
            <dd className="m-0 font-mono">{number.format(value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

type ModelRank = 'totalTokens' | 'creditsDeducted' | 'requests'

function ModelRanking({ data, rank }: { data: ModelsAnalyticsResponse; rank: ModelRank }) {
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const rows = [...data.models].sort((a, b) => b[rank] - a[rank] || a.modelCode.localeCompare(b.modelCode))
  const top = rows[0]?.[rank] ?? 0
  if (!rows.length) return <p className="text-sm text-[var(--muted)]">No model usage matches this window and filter.</p>

  return (
    <TableScroll>
      <table className="w-full min-w-[690px] border-collapse text-left">
        <thead>
          <tr>
            <th scope="col" className="px-3 py-2">Model</th>
            <th scope="col" className="px-3 py-2 text-right">Requests</th>
            <th scope="col" className="px-3 py-2 text-right">Tokens</th>
            <th scope="col" className="px-3 py-2 text-right">Credits billed</th>
            <th scope="col" className="px-3 py-2 text-right">Credits deducted</th>
            <th scope="col" className="px-3 py-2 text-right">Upstream cost</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {rows.map((row) => {
            const expanded = Boolean(open[row.modelCode])
            return (
              <Fragment key={row.modelCode}>
                <tr>
                  <td className="px-3 py-2.5">
                    <button type="button" aria-expanded={expanded}
                      className="inline-flex items-center gap-2 text-left font-semibold hover:text-[var(--green)]"
                      onClick={() => setOpen((prev) => ({ ...prev, [row.modelCode]: !expanded }))}>
                      {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      {row.modelLabel}
                    </button>
                    {top > 0 && (
                      <div className="ml-5 mt-1.5 h-1 max-w-[10rem] rounded bg-white/5" aria-hidden="true">
                        <div className="h-full rounded bg-[var(--green)]/70" style={{ width: `${(row[rank] / top) * 100}%` }} />
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{number.format(row.requests)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{number.format(row.totalTokens)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{number.format(row.afterCacheCredits)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{number.format(row.creditsDeducted)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{fmtUsd(row.costKnown ? row.afterCacheUsd : null)}</td>
                </tr>
                {expanded && row.routes.map((route) => (
                  <tr key={`${route.providerCode}:${route.modality}`} className="bg-white/[0.025]">
                    <td className="py-2 pl-9 pr-3"><span className="text-[var(--muted)]">{route.providerCode}</span></td>
                    <td className="px-3 py-2 text-right tabular-nums">{number.format(route.requests)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{number.format(route.totalTokens)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{number.format(route.afterCacheCredits)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{number.format(route.creditsDeducted)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{fmtUsd(route.costKnown ? route.afterCacheUsd : null)}</td>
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

function stockAmount(value: number | null, unit: ProviderStockRow['unit']) {
  if (value === null) return '—'
  if (unit === 'usd') return fmtUsd(value)
  return `${value > 0 && value < 1 ? number.format(value) : fmtTokens(value)} tokens`
}

function StockTable({ data }: { data: ProviderStockResponse }) {
  if (!data.providers.length) return <p className="text-sm text-[var(--muted)]">No provider budgets or recent usage.</p>
  return (
    <>
      <p className="mb-3 mt-0 text-sm text-[var(--muted)]">
        Purchase estimates use system-wide burn over the last {data.lookbackDays} days.
        Balance coverage uses the selected group’s recent model and provider mix.
      </p>
      <TableScroll>
        <table className="w-full min-w-[920px] border-collapse text-left">
          <thead>
            <tr>
              <th scope="col" className="px-3 py-2">Provider / budget</th>
              <th scope="col" className="px-3 py-2 text-right">Stock left</th>
              <th scope="col" className="px-3 py-2 text-right">Daily burn</th>
              <th scope="col" className="px-3 py-2 text-right">Days left at current burn</th>
              <th scope="col" className="px-3 py-2 text-right">{data.horizonDays}d demand</th>
              <th scope="col" className="px-3 py-2 text-right">Cover balances</th>
              <th scope="col" className="px-3 py-2 text-right">Suggested purchase</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {data.providers.map((row) => (
              <tr key={`${row.providerName}:${row.budgetId ?? row.modelCode ?? '*'}`}>
                <td className="px-3 py-2.5">
                  <div className="font-semibold">{row.providerLabel}</div>
                  <div className="text-xs text-[var(--muted)]">
                    {[row.modelCode, row.budgetLabel].filter(Boolean).join(' · ')}
                  </div>
                  {row.resetAt && <div className="text-xs text-[var(--muted)]">Resets {dateTime(row.resetAt)}</div>}
                  {row.expiresAt && <div className="text-xs text-[var(--muted)]">Ends {dateTime(row.expiresAt)}</div>}
                  {row.budgetUpdatedAt && <div className="text-xs text-[var(--muted)]">Updated {dateTime(row.budgetUpdatedAt)}</div>}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{stockAmount(row.stock, row.unit)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{stockAmount(row.dailyBurn, row.unit)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{row.daysLeft === null ? '—' : row.daysLeft.toFixed(1)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{stockAmount(row.expectedDemand, row.unit)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{stockAmount(row.balanceCoverage, row.unit)}</td>
                <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                  {row.status === 'stock_unknown' ? <Badge tone="warn">Stock unknown</Badge>
                    : row.status === 'overlapping_budgets' ? <Badge tone="warn">Overlapping budgets</Badge>
                    : row.status === 'insufficient_history' ? <Badge tone="warn">Insufficient history</Badge>
                    : row.recommendedBuy === 0 ? <span className="text-[var(--green)]">Covered</span>
                    : row.unit === 'tokens' && row.recommendedBuy !== null
                      ? `${number.format(row.recommendedBuy)} tokens` : stockAmount(row.recommendedBuy, row.unit)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </>
  )
}

export function OverviewTab({ filterBar, refreshTick, openBudgets }: {
  filterBar: WindowTabFilterProps
  refreshTick: number
  openBudgets: () => void
}) {
  const [rank, setRank] = useState<ModelRank>('totalTokens')
  const [horizon, setHorizon] = useState<7 | 30>(7)
  const billing = buildBillingQuery(filterBar.filters)
  const usage = useReport<ModelsAnalyticsResponse>(
    `/admin/model-analytics/models?${buildAnalyticsQuery(filterBar.filters)}`, refreshTick,
  )
  const balances = useReport<CurrentBalancesResponse>(`/admin/model-analytics/balances?${billing}`, refreshTick)
  const stock = useReport<ProviderStockResponse>(
    `/admin/model-analytics/stock-outlook?${billing}&horizon=${horizon}`, refreshTick,
  )
  const window = usage.result?.data?.window

  return (
    <div className="space-y-4">
      <AnalyticsFilterBar {...filterBar} />
      <div className="[display:grid] gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Panel title="Usage" subtitle={window
          ? `${window.from ? dateTime(window.from) : 'All recorded activity'} – ${dateTime(window.to)}`
          : 'Selected reporting window'}>
          <ReportContent report={usage}>{({ summary }) => <UsageStats summary={summary} />}</ReportContent>
        </Panel>
        <Panel title="Current balances" subtitle={balances.result?.data
          ? `As of ${dateTime(balances.result.data.asOf)}` : 'Spendable credits'}>
          <ReportContent report={balances}>{(data) => <BalanceStats data={data} />}</ReportContent>
        </Panel>
      </div>
      <Panel title="Top models" right={(
        <label className="flex items-center gap-2 whitespace-nowrap text-xs text-[var(--muted)]">
          Rank by
          <select className="admin-select py-1.5 text-xs" value={rank}
            onChange={(e) => setRank(e.target.value as ModelRank)}>
            <option value="totalTokens">Tokens</option>
            <option value="creditsDeducted">Credits deducted</option>
            <option value="requests">Requests</option>
          </select>
        </label>
      )}>
        <ReportContent report={usage}>{(data) => <ModelRanking data={data} rank={rank} />}</ReportContent>
      </Panel>
      <Panel title="Provider stock outlook" subtitle={stock.result?.data
        ? `As of ${dateTime(stock.result.data.asOf)}` : undefined} right={(
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div className="seg" role="group" aria-label="Forecast horizon">
            {([7, 30] as const).map((days) => (
              <button type="button" key={days} className={horizon === days ? 'active' : ''}
                aria-pressed={horizon === days} onClick={() => setHorizon(days)}>{days} days</button>
            ))}
          </div>
          <button type="button" onClick={openBudgets}
            className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-[var(--green)] hover:underline">
            Manage budgets <ArrowUpRight size={13} />
          </button>
        </div>
      )}>
        <ReportContent report={stock}>{(data) => <StockTable data={data} />}</ReportContent>
      </Panel>
    </div>
  )
}
