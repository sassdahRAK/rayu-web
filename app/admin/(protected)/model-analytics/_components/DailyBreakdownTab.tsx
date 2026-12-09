'use client'

import Link from 'next/link'
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  ChevronRight,
  Coins,
  Cpu,
  DollarSign,
  Download,
  Eye,
  RefreshCw,
  Users,
  X,
} from 'lucide-react'
import { UserModelUsagePanel } from '@/components/admin/UserModelUsagePanel'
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
  DailyStackedComputeChart,
  type DailyGroupBy,
  type DailyMetric,
} from './DailyCharts'
import { AnalyticsFilterBar, type WindowTabFilterProps } from './FilterBar'
import {
  buildAnalyticsQuery,
  downloadCsv,
  fmtCredits,
  fmtDeltaPct,
  fmtPct,
  fmtTokens,
  fmtUsd,
} from './format'
import type {
  DailyAnalyticsResponse,
  DailyBucketRow,
  UserBurnRow,
  UsersAnalyticsResponse,
} from './types'

type DaySubTab = 'models' | 'providers' | 'users'
type DayUserSort = 'tokens' | 'credits' | 'realCostUsd'

function DayTopUsersPanel({
  day,
  filters,
  modelCode,
  onInspectUser,
}: {
  day: string
  filters: WindowTabFilterProps['filters']
  modelCode?: string
  onInspectUser: (u: { userId: number; email: string | null; displayName: string | null }) => void
}) {
  const { apiFetch, token } = useAdmin()
  const [sort, setSort] = useState<DayUserSort>('tokens')
  const [data, setData] = useState<UsersAnalyticsResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    const dayFilter = {
      ...filters,
      preset: 'custom' as const,
      from: day,
      to: day,
    }
    const qs = buildAnalyticsQuery(dayFilter, {
      page: 1,
      pageSize: 15,
      modelCode: modelCode || undefined,
      sort,
      dir: 'desc',
    })
    void (async () => {
      try {
        const res = await apiFetch(`/admin/model-analytics/users?${qs}`, {
          cache: 'no-store',
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(await errorText(res))
        const payload = (await res.json()) as UsersAnalyticsResponse
        if (!controller.signal.aborted) setData(payload)
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load day top users')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    })()
    return () => controller.abort()
  }, [apiFetch, token, day, filters, modelCode, sort])

  if (loading && !data) {
    return <div className="py-4 px-4 text-xs text-[var(--muted)] font-mono">Loading users for {day}…</div>
  }
  if (error) {
    return <div className="py-3 px-4 text-xs text-rose-300 font-mono">{error}</div>
  }
  const items: UserBurnRow[] = data?.items ?? []

  return (
    <div className="space-y-2.5 p-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs text-[var(--muted)] font-sans">
          Showing top {items.length} of {(data?.total ?? 0).toLocaleString()} active user
          {data?.total === 1 ? '' : 's'} on <strong className="text-white font-mono">{day}</strong>
        </span>
        <div className="seg" role="group" aria-label={`Rank users on ${day}`}>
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
              aria-pressed={sort === opt.id}
              className={sort === opt.id ? 'active' : ''}
              onClick={() => setSort(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="text-xs text-[var(--muted)] py-3">No user activity matched on {day}.</div>
      ) : (
        <TableScroll>
          <table className="w-full text-left text-xs font-sans tabular-nums m-0 border-0 bg-transparent">
            <thead>
              <tr className="border-b border-[var(--border)] text-[11px] text-[var(--muted)] uppercase">
                <th scope="col" className="py-2 px-2.5">#</th>
                <th scope="col" className="py-2 px-2.5">User</th>
                <th scope="col" className="py-2 px-2.5">Plan</th>
                <th scope="col" className="py-2 px-2.5">Top Model</th>
                <th scope="col" className="py-2 px-2.5 text-right">Requests</th>
                <th scope="col" className="py-2 px-2.5 text-right">Total Tokens</th>
                <th scope="col" className="py-2 px-2.5 text-right">Credits Deducted</th>
                <th scope="col" className="py-2 px-2.5 text-right">Provider Cost</th>
                <th scope="col" className="py-2 px-2.5 text-right" aria-label="Inspect" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {items.map((u, idx) => (
                <tr
                  key={u.userId}
                  onClick={() =>
                    onInspectUser({
                      userId: u.userId,
                      email: u.email,
                      displayName: u.displayName,
                    })
                  }
                  className="hover:bg-white/[0.03] cursor-pointer"
                >
                  <td className="py-2 px-2.5 font-mono text-[var(--muted)]">#{idx + 1}</td>
                  <td className="py-2 px-2.5">
                    <div className="text-white font-medium truncate max-w-[190px]">
                      {u.displayName || u.email || `User #${u.userId}`}
                    </div>
                    {u.email && u.displayName && (
                      <div className="text-[11px] text-[var(--muted)] truncate max-w-[190px]">
                        {u.email}
                      </div>
                    )}
                  </td>
                  <td className="py-2 px-2.5 whitespace-nowrap">
                    <Badge tone={u.planPriceUsd > 0 ? 'active' : 'default'}>{u.planName}</Badge>
                  </td>
                  <td className="py-2 px-2.5 font-mono text-slate-200 truncate max-w-[140px]">
                    {u.topModelCode ?? '—'}
                  </td>
                  <td className="py-2 px-2.5 text-right text-slate-200">
                    {u.requests.toLocaleString()}
                  </td>
                  <td className="py-2 px-2.5 text-right text-white font-semibold">
                    {fmtTokens(u.totalTokens)}
                  </td>
                  <td className="py-2 px-2.5 text-right text-[var(--green)] font-semibold">
                    {fmtCredits(u.creditsDeducted)}
                  </td>
                  <td className="py-2 px-2.5 text-right text-slate-200">
                    {u.afterCacheUsd > 0 || u.beforeCacheUsd !== null ? fmtUsd(u.afterCacheUsd) : '—'}
                  </td>
                  <td className="py-2 px-2.5 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onInspectUser({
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
      )}
    </div>
  )
}

function DayExpandedDetails({
  row,
  filters,
  modelCode,
  onInspectUser,
}: {
  row: DailyBucketRow
  filters: WindowTabFilterProps['filters']
  modelCode?: string
  onInspectUser: (u: { userId: number; email: string | null; displayName: string | null }) => void
}) {
  const [subTab, setSubTab] = useState<DaySubTab>('models')

  return (
    <div className="bg-white/[0.02] border-l-2 border-[var(--green)]/60">
      <div className="px-4 py-2.5 border-b border-[var(--border)] flex items-center justify-between gap-3 flex-wrap bg-white/[0.015]">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-mono font-bold text-white">{row.day}</span>
          <span className="text-xs text-[var(--muted)]">
            {row.models.length} model{row.models.length === 1 ? '' : 's'} · {row.providers.length}{' '}
            provider{row.providers.length === 1 ? '' : 's'} · {row.activeUsers.toLocaleString()} active user
            {row.activeUsers === 1 ? '' : 's'}
          </span>
        </div>
        <div className="seg" role="group" aria-label={`Detail breakdown for ${row.day}`}>
          <button
            type="button"
            aria-pressed={subTab === 'models'}
            className={subTab === 'models' ? 'active' : ''}
            onClick={() => setSubTab('models')}
          >
            By Model ({row.models.length})
          </button>
          <button
            type="button"
            aria-pressed={subTab === 'providers'}
            className={subTab === 'providers' ? 'active' : ''}
            onClick={() => setSubTab('providers')}
          >
            By Provider ({row.providers.length})
          </button>
          <button
            type="button"
            aria-pressed={subTab === 'users'}
            className={subTab === 'users' ? 'active' : ''}
            onClick={() => setSubTab('users')}
          >
            Top Users ({row.activeUsers})
          </button>
        </div>
      </div>

      {subTab === 'models' && (
        row.models.length === 0 ? (
          <div className="p-4 text-xs text-[var(--muted)]">No model usage on {row.day}.</div>
        ) : (
          <div className="p-3">
            <TableScroll>
              <table className="w-full text-left text-xs font-sans tabular-nums m-0 border-0 bg-transparent">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[11px] text-[var(--muted)] uppercase">
                    <th scope="col" className="py-2 px-2.5">Model &amp; Routes</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Requests</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Input / Cache / Output</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Total Tokens</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Credits Deducted</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Provider Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {row.models.map((m) => (
                    <tr key={m.modelCode} className="hover:bg-white/[0.02]">
                      <td className="py-2 px-2.5">
                        <div className="text-white font-semibold">{m.modelLabel}</div>
                        <div className="text-[11px] font-mono text-[var(--muted)] mt-0.5">
                          {m.modelCode} ·{' '}
                          {m.routes.map((r) => r.providerLabel || r.providerCode).join(', ')}
                        </div>
                      </td>
                      <td className="py-2 px-2.5 text-right text-slate-200">
                        {m.requests.toLocaleString()}
                        {m.failures > 0 && (
                          <div className="text-[11px] text-rose-300">{m.failures} err</div>
                        )}
                      </td>
                      <td className="py-2 px-2.5 text-right text-slate-300 whitespace-nowrap">
                        <div>
                          In {fmtTokens(m.inputTokens)} · Out {fmtTokens(m.outputTokens)}
                        </div>
                        <div className="text-[11px] text-[var(--muted)]">
                          Cache hit {fmtPct(m.cacheHitRatePct)} ({fmtTokens(m.cachedReadTokens)})
                        </div>
                      </td>
                      <td className="py-2 px-2.5 text-right text-white font-semibold">
                        {fmtTokens(m.totalTokens)}
                      </td>
                      <td className="py-2 px-2.5 text-right text-[var(--green)] font-semibold">
                        {fmtCredits(m.creditsDeducted)}
                      </td>
                      <td className="py-2 px-2.5 text-right whitespace-nowrap">
                        {m.costKnown || m.effectiveCostUsd > 0 ? (
                          <div className="inline-flex items-center gap-1.5">
                            <span className="text-white font-semibold">
                              {fmtUsd(m.effectiveCostUsd)}
                            </span>
                            {m.hasEstimatedCost && (
                              <Badge tone="warn">Est.</Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-amber-300">Cost unknown</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </div>
        )
      )}

      {subTab === 'providers' && (
        row.providers.length === 0 ? (
          <div className="p-4 text-xs text-[var(--muted)]">No provider usage on {row.day}.</div>
        ) : (
          <div className="p-3">
            <TableScroll>
              <table className="w-full text-left text-xs font-sans tabular-nums m-0 border-0 bg-transparent">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[11px] text-[var(--muted)] uppercase">
                    <th scope="col" className="py-2 px-2.5">Provider</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Models</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Requests</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Total Tokens</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Credits Deducted</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Provider Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {row.providers.map((p) => (
                    <tr key={p.providerCode} className="hover:bg-white/[0.02]">
                      <td className="py-2 px-2.5">
                        <div className="text-white font-semibold">{p.providerLabel}</div>
                        <div className="text-[11px] font-mono text-[var(--muted)]">{p.providerCode}</div>
                      </td>
                      <td className="py-2 px-2.5 text-right text-slate-300">{p.modelCount}</td>
                      <td className="py-2 px-2.5 text-right text-slate-200">
                        {p.requests.toLocaleString()}
                      </td>
                      <td className="py-2 px-2.5 text-right text-white font-semibold">
                        {fmtTokens(p.totalTokens)}
                      </td>
                      <td className="py-2 px-2.5 text-right text-[var(--green)] font-semibold">
                        {fmtCredits(p.creditsDeducted)}
                      </td>
                      <td className="py-2 px-2.5 text-right whitespace-nowrap">
                        {p.costKnown || p.effectiveCostUsd > 0 ? (
                          <span className="inline-flex items-center gap-1.5">
                            <span className="text-white font-semibold">{fmtUsd(p.effectiveCostUsd)}</span>
                            {p.hasEstimatedCost && <Badge tone="warn">Est.</Badge>}
                          </span>
                        ) : (
                          <span className="text-amber-300">Cost unknown</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </div>
        )
      )}

      {subTab === 'users' && (
        <DayTopUsersPanel
          day={row.day}
          filters={filters}
          modelCode={modelCode}
          onInspectUser={onInspectUser}
        />
      )}
    </div>
  )
}

/**
 * Dedicated Daily Breakdown tab: day-by-day compute cost, token volume, and credits
 * broken down by model, provider, and active users, with interactive stacked chart
 * and CSV export.
 */
export function DailyBreakdownTab({
  filterBar,
  refreshTick = 0,
  initialSelectedDay = null,
}: {
  filterBar: WindowTabFilterProps
  refreshTick?: number
  initialSelectedDay?: string | null
}) {
  const { apiFetch, token } = useAdmin()
  const { filters } = filterBar

  const [metric, setMetric] = useState<DailyMetric>('cost')
  const [groupBy, setGroupBy] = useState<DailyGroupBy>('model')
  const [modelFilter, setModelFilter] = useState('')
  const [providerFilter, setProviderFilter] = useState('')
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>(() =>
    initialSelectedDay ? { [initialSelectedDay]: true } : {},
  )
  const [selectedDay, setSelectedDay] = useState<string | null>(initialSelectedDay)
  const [selectedUser, setSelectedUser] = useState<{
    userId: number
    email: string | null
    displayName: string | null
  } | null>(null)
  const [knownModels, setKnownModels] = useState<Array<{ code: string; label: string }>>([])
  const [knownProviders, setKnownProviders] = useState<Array<{ code: string; label: string }>>([])

  const [data, setData] = useState<DailyAnalyticsResponse | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const reqSeqRef = useRef(0)
  const drawerRef = useRef<HTMLDivElement>(null)
  const drawerOpen = selectedUser !== null

  useEffect(() => {
    if (!initialSelectedDay) return
    setSelectedDay(initialSelectedDay)
    setExpandedDays((prev) => ({ ...prev, [initialSelectedDay]: true }))
  }, [initialSelectedDay])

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

  const query = useMemo(
    () =>
      buildAnalyticsQuery(filters, {
        modelCode: modelFilter || undefined,
        providerCode: providerFilter || undefined,
      }),
    [filters, modelFilter, providerFilter],
  )

  const load = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setLoading(true)
    setError(null)
    try {
      const res = await apiFetch(`/admin/model-analytics/daily?${query}`, { cache: 'no-store' })
      if (seq !== reqSeqRef.current) return
      if (!res.ok) {
        setError(await errorText(res))
        return
      }
      const payload = (await res.json()) as DailyAnalyticsResponse
      if (seq !== reqSeqRef.current) return
      setData(payload)
      // Preserve full dropdown option lists so picking one model/provider doesn't hide all others.
      if (!modelFilter) {
        setKnownModels(
          payload.modelTotals.map((m) => ({ code: m.modelCode, label: m.modelLabel })),
        )
      }
      if (!providerFilter) {
        setKnownProviders(
          payload.providerTotals.map((p) => ({ code: p.providerCode, label: p.providerLabel })),
        )
      }
    } catch (err) {
      if (seq !== reqSeqRef.current) return
      setError(err instanceof Error ? err.message : 'Failed to load daily breakdown')
    } finally {
      if (seq === reqSeqRef.current) {
        setLoaded(true)
        setLoading(false)
      }
    }
  }, [apiFetch, query, modelFilter, providerFilter])

  useEffect(() => {
    if (token) void load()
  }, [token, refreshTick, load])

  const modelOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const m of knownModels) map.set(m.code, m.label)
    for (const m of data?.modelTotals ?? []) map.set(m.modelCode, m.modelLabel)
    if (modelFilter && !map.has(modelFilter)) map.set(modelFilter, modelFilter)
    return [...map.entries()].map(([code, label]) => ({ code, label }))
  }, [knownModels, data, modelFilter])

  const providerOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const p of knownProviders) map.set(p.code, p.label)
    for (const p of data?.providerTotals ?? []) map.set(p.providerCode, p.providerLabel)
    if (providerFilter && !map.has(providerFilter)) map.set(providerFilter, providerFilter)
    return [...map.entries()].map(([code, label]) => ({ code, label }))
  }, [knownProviders, data, providerFilter])

  const tableDays = useMemo(() => [...(data?.days ?? [])].reverse(), [data])

  function handleSelectDay(day: string) {
    setSelectedDay(day)
    setExpandedDays((prev) => ({ ...prev, [day]: true }))
  }

  function handleExportCsv() {
    if (!data) return
    const headers = [
      'Day',
      'Model Code',
      'Model Label',
      'Provider Code',
      'Provider Label',
      'Requests',
      'Failures',
      'Input Tokens',
      'Cached Read Tokens',
      'Cache Write Tokens',
      'Output Tokens',
      'Total Tokens',
      'Credits Billed',
      'Credits Deducted',
      'Recorded Cost USD',
      'Effective Cost USD',
      'Includes Catalog Estimate',
    ]
    const rows: Array<Array<string | number>> = []
    for (const d of data.days) {
      for (const m of d.models) {
        for (const r of m.routes) {
          rows.push([
            d.day,
            m.modelCode,
            m.modelLabel,
            r.providerCode,
            r.providerLabel,
            r.requests,
            r.failures,
            r.inputTokens,
            r.cachedReadTokens,
            r.cacheWriteTokens,
            r.outputTokens,
            r.totalTokens,
            Number(r.creditsBilled.toFixed(6)),
            Number(r.creditsDeducted.toFixed(6)),
            Number(r.recordedCostUsd.toFixed(6)),
            Number(r.effectiveCostUsd.toFixed(6)),
            r.hasEstimatedCost ? 'yes' : 'no',
          ])
        }
      }
    }
    downloadCsv(`rayu-daily-model-cost-${data.window.preset}.csv`, headers, rows)
  }

  if (!loaded && !data) {
    return (
      <div className="space-y-5">
        <AnalyticsFilterBar {...filterBar} />
        <CardSkeleton rows={4} />
        <CardSkeleton rows={6} />
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="space-y-5">
        <AnalyticsFilterBar {...filterBar} />
        <div className="card bg-[rgba(255,51,102,0.06)] border border-[rgba(255,51,102,0.3)] rounded-xl p-6">
          <div className="flex items-center gap-2 mb-2 text-[var(--red)]">
            <AlertTriangle size={18} />
            <h3 className="m-0 font-sans font-bold text-base">Failed to load daily breakdown</h3>
          </div>
          <p className="text-sm opacity-80 mb-4 font-mono">{error}</p>
          <button
            type="button"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-sans border border-white/10 cursor-pointer"
            onClick={() => void load()}
          >
            <RefreshCw size={12} /> Retry
          </button>
        </div>
      </div>
    )
  }

  if (!data) return null
  const { totals, comparison } = data
  const allTotalCostUnknown =
    totals.requests > 0 &&
    totals.effectiveCostUsd === 0 &&
    data.modelTotals.length > 0 &&
    data.modelTotals.every((m) => !m.costKnown)
  const costDeltaText = fmtDeltaPct(comparison?.costDeltaPct)
  const tokDeltaText = fmtDeltaPct(comparison?.tokensDeltaPct)

  return (
    <div className="space-y-5">
      <AnalyticsFilterBar {...filterBar} />

      {/* Daily KPIs */}
      <StatGrid>
        <StatCard
          label="Total Provider Cost"
          value={
            allTotalCostUnknown ? (
              <span className="text-amber-300">Cost unknown</span>
            ) : (
              <span className="inline-flex items-center gap-2">
                <span>{fmtUsd(totals.effectiveCostUsd)}</span>
                {totals.hasEstimatedCost && <Badge tone="warn">Est.</Badge>}
              </span>
            )
          }
          hint={
            allTotalCostUnknown
              ? 'Configure $/1M wholesale cost in All Models'
              : `Avg ${fmtUsd(totals.avgDailyCostUsd)}/day · Recorded ${fmtUsd(totals.recordedCostUsd)}`
          }
          trend={
            costDeltaText && comparison
              ? {
                  value: `${costDeltaText} vs ${comparison.previousDay.slice(5)}`,
                  positive: (comparison.costDeltaPct ?? 0) <= 0,
                }
              : undefined
          }
          tone="amber"
          icon={<DollarSign size={16} />}
        />
        <StatCard
          label="Total Tokens Computed"
          value={fmtTokens(totals.totalTokens)}
          hint={`Avg ${fmtTokens(totals.avgDailyTokens)}/day · ${fmtPct(totals.cacheHitRatePct)} cache hit`}
          trend={
            tokDeltaText && comparison
              ? {
                  value: `${tokDeltaText} vs ${comparison.previousDay.slice(5)}`,
                  positive: (comparison.tokensDeltaPct ?? 0) >= 0,
                }
              : undefined
          }
          tone="green"
          icon={<Cpu size={16} />}
        />
        <StatCard
          label="Credits Deducted"
          value={fmtCredits(totals.creditsDeducted)}
          hint={`Avg ${fmtCredits(totals.avgDailyCredits)}/day · ${fmtCredits(totals.creditsBilled)} billed`}
          tone="purple"
          icon={<Coins size={16} />}
        />
        <StatCard
          label="Active Days & Users"
          value={`${totals.activeDaysCount} / ${totals.daysCount} days`}
          hint={`${totals.activeUsers.toLocaleString()} unique users · ${totals.requests.toLocaleString()} req`}
          tone="blue"
          icon={<Users size={16} />}
        />
      </StatGrid>

      {/* Stacked Daily Trend Chart + Controls */}
      <Panel
        title="Daily Compute Trend"
        subtitle={`Calendar days in ${data.window.tz ?? 'UTC'} · Switch between Cost, Tokens, and Credits`}
        className="hover:!transform-none"
        right={
          <div className="flex items-center gap-2 flex-wrap">
            <div className="seg" role="group" aria-label="Chart metric">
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
                  aria-pressed={metric === m.id}
                  className={metric === m.id ? 'active' : ''}
                  onClick={() => setMetric(m.id)}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="seg" role="group" aria-label="Stack grouping">
              <button
                type="button"
                aria-pressed={groupBy === 'model'}
                className={groupBy === 'model' ? 'active' : ''}
                onClick={() => setGroupBy('model')}
              >
                By Model
              </button>
              <button
                type="button"
                aria-pressed={groupBy === 'provider'}
                className={groupBy === 'provider' ? 'active' : ''}
                onClick={() => setGroupBy('provider')}
              >
                By Provider
              </button>
            </div>
          </div>
        }
      >
        <DailyStackedComputeChart
          days={data.days}
          metric={metric}
          groupBy={groupBy}
          selectedDay={selectedDay}
          onSelectDay={handleSelectDay}
        />
      </Panel>

      {/* Provider & Model Rollup Summary Side-by-Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel
          title="Provider Compute Totals"
          subtitle="Total tokens, credits, and upstream cost per provider in selected window"
          className="hover:!transform-none"
        >
          {data.providerTotals.length === 0 ? (
            <EmptyState>No provider activity in this window.</EmptyState>
          ) : (
            <TableScroll>
              <table className="w-full text-left text-xs font-sans tabular-nums m-0 border-0 bg-transparent">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[11px] text-[var(--muted)] uppercase">
                    <th scope="col" className="py-2 px-2.5">Provider</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Requests</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Total Tokens</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Credits</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {data.providerTotals.map((p) => (
                    <tr key={p.providerCode} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-2.5">
                        <div className="text-white font-semibold">{p.providerLabel}</div>
                        <div className="text-[11px] font-mono text-[var(--muted)]">
                          {p.providerCode} · {p.modelCount} model{p.modelCount === 1 ? '' : 's'}
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-slate-200">
                        {p.requests.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-white font-semibold">
                        {fmtTokens(p.totalTokens)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[var(--green)] font-semibold">
                        {fmtCredits(p.creditsDeducted)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                        {p.costKnown || p.effectiveCostUsd > 0 ? (
                          <span className="inline-flex items-center gap-1">
                            <span className="text-white font-semibold">{fmtUsd(p.effectiveCostUsd)}</span>
                            {p.hasEstimatedCost && <Badge tone="warn">Est.</Badge>}
                          </span>
                        ) : (
                          <span className="text-amber-300">Unknown</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          )}
        </Panel>

        <Panel
          title="Model Compute Totals"
          subtitle="Total tokens, cache hit %, credits, and upstream cost per model"
          className="hover:!transform-none"
        >
          {data.modelTotals.length === 0 ? (
            <EmptyState>No model activity in this window.</EmptyState>
          ) : (
            <TableScroll>
              <table className="w-full text-left text-xs font-sans tabular-nums m-0 border-0 bg-transparent">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[11px] text-[var(--muted)] uppercase">
                    <th scope="col" className="py-2 px-2.5">Model</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Requests</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Total Tokens</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Credits</th>
                    <th scope="col" className="py-2 px-2.5 text-right">Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {data.modelTotals.map((m) => (
                    <tr key={m.modelCode} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 px-2.5">
                        <div className="text-white font-semibold">{m.modelLabel}</div>
                        <div className="text-[11px] font-mono text-[var(--muted)]">
                          {m.modelCode} · {fmtPct(m.cacheHitRatePct)} cache
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-slate-200">
                        {m.requests.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-white font-semibold">
                        {fmtTokens(m.totalTokens)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right text-[var(--green)] font-semibold">
                        {fmtCredits(m.creditsDeducted)}
                      </td>
                      <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                        {m.costKnown || m.effectiveCostUsd > 0 ? (
                          <span className="inline-flex items-center gap-1">
                            <span className="text-white font-semibold">{fmtUsd(m.effectiveCostUsd)}</span>
                            {m.hasEstimatedCost && <Badge tone="warn">Est.</Badge>}
                          </span>
                        ) : (
                          <span className="text-amber-300">Unknown</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          )}
        </Panel>
      </div>

      {/* Expandable Day-by-Day Ledger Table */}
      <Panel
        title={`Day-by-Day Compute Ledger (${tableDays.length} days)`}
        subtitle="Click any date row to inspect its exact model, provider, and top user breakdown"
        className="hover:!transform-none"
        right={
          <div className="flex items-center gap-2 flex-wrap">
            {loading && (
              <span className="inline-flex items-center gap-1 text-xs text-[var(--muted)]">
                <RefreshCw size={12} className="animate-spin" /> Updating
              </span>
            )}
            <select
              aria-label="Filter daily table by model"
              value={modelFilter}
              onChange={(e) => setModelFilter(e.target.value)}
              className="admin-select py-1.5 text-xs"
            >
              <option value="">All models</option>
              {modelOptions.map((m) => (
                <option key={m.code} value={m.code}>
                  {m.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter daily table by provider"
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value)}
              className="admin-select py-1.5 text-xs"
            >
              <option value="">All providers</option>
              {providerOptions.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-sans font-medium text-slate-200 bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer"
            >
              <Download size={13} aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        }
      >
        {tableDays.length === 0 ? (
          <EmptyState>No days in this window.</EmptyState>
        ) : (
          <TableScroll>
            <table className="w-full min-w-[780px] text-left text-sm font-sans tabular-nums m-0 border-0 bg-transparent">
              <thead>
                <tr className="border-b border-[var(--border)] bg-white/[0.02] text-xs font-medium text-[var(--muted)] whitespace-nowrap">
                  <th scope="col" className="py-2.5 px-2 w-8" aria-label="Expand day" />
                  <th scope="col" className="py-2.5 px-3">Date ({data.window.tz ?? 'UTC'})</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Active Users</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Requests</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Input / Cache / Output</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Total Tokens</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Credits Deducted</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Provider Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {tableDays.map((d) => {
                  const isOpen = Boolean(expandedDays[d.day])
                  const isSelected = selectedDay === d.day
                  return (
                    <Fragment key={d.day}>
                      <tr
                        onClick={() => {
                          setSelectedDay(d.day)
                          setExpandedDays((prev) => ({ ...prev, [d.day]: !isOpen }))
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[rgba(137,94,246,0.05)]' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="py-3 px-2 text-center">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-label={`${isOpen ? 'Collapse' : 'Expand'} breakdown for ${d.day}`}
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedDay(d.day)
                              setExpandedDays((prev) => ({ ...prev, [d.day]: !isOpen }))
                            }}
                            className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                          >
                            {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                          </button>
                        </td>
                        <td className="py-3 px-3">
                          <div className="inline-flex items-center gap-2 font-mono font-semibold text-white">
                            <Calendar size={13} className="text-[var(--muted)]" aria-hidden="true" />
                            <span>{d.day}</span>
                          </div>
                          {d.models.length > 0 && (
                            <div className="text-xs text-[var(--muted)] mt-0.5 truncate max-w-[220px]">
                              Top: {d.models[0].modelLabel}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-200">
                          {d.activeUsers.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right text-slate-200">
                          {d.requests.toLocaleString()}
                          {d.failures > 0 && (
                            <div className="text-xs text-rose-300">{d.failures} err</div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right text-xs text-slate-300 whitespace-nowrap">
                          <div>
                            In {fmtTokens(d.inputTokens)} · Out {fmtTokens(d.outputTokens)}
                          </div>
                          <div className="text-[11px] text-[var(--muted)]">
                            Cache {fmtPct(d.cacheHitRatePct)} ({fmtTokens(d.cachedReadTokens)})
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right text-white font-semibold">
                          {fmtTokens(d.totalTokens)}
                        </td>
                        <td className="py-3 px-3 text-right text-[var(--green)] font-semibold">
                          {fmtCredits(d.creditsDeducted)}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          {d.requests > 0 &&
                          d.effectiveCostUsd === 0 &&
                          d.models.length > 0 &&
                          d.models.every((m) => !m.costKnown) ? (
                            <span className="text-amber-300">Cost unknown</span>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <span className="text-white font-semibold">
                                {fmtUsd(d.effectiveCostUsd)}
                              </span>
                              {d.hasEstimatedCost && <Badge tone="warn">Est.</Badge>}
                            </div>
                          )}
                        </td>
                      </tr>
                      {isOpen && (
                        <tr>
                          <td colSpan={8} className="p-0">
                            <DayExpandedDetails
                              row={d}
                              filters={filters}
                              modelCode={modelFilter || undefined}
                              onInspectUser={setSelectedUser}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </TableScroll>
        )}
      </Panel>

      {/* User Inspector Drawer */}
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
                <h2 className="m-0 text-base font-bold text-white font-sans truncate">
                  {selectedUser.displayName || selectedUser.email || `User #${selectedUser.userId}`}
                </h2>
                <p className="m-0 mt-0.5 text-xs font-mono text-[var(--muted)] truncate">
                  {selectedUser.email ?? `#${selectedUser.userId}`}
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
                filters={filters}
                refreshTick={refreshTick}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
