'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Clock,
  Coins,
  Cpu,
  Download,
  RefreshCw,
  Search,
  TrendingUp,
  Wallet,
} from 'lucide-react'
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
import { ForecastTrajectoryChart } from './DailyCharts'
import {
  downloadCsv,
  fmtCredits,
  fmtDeltaPct,
  fmtPct,
  fmtTokens,
  fmtUsd,
  type ScopeKey,
} from './format'
import type {
  CreditStockPlanResponse,
  ModelCreditStockRow,
  NextMonthForecastResponse,
  NextMonthModelPrediction,
} from './types'

type StockSortKey =
  | 'estimatedMixTokens'
  | 'estimatedMixUsd'
  | 'allocatedCredits'
  | 'singleModelCeilingTokens'
  | 'singleModelCeilingUsd'

type ForecastCohortPreset = 'paid' | 'all' | 'subscriber' | 'payg' | 'free'

const COHORT_PILLS: Array<{ id: ForecastCohortPreset; label: string }> = [
  { id: 'paid', label: 'Paid Users (Exclude Free)' },
  { id: 'all', label: 'All Users' },
  { id: 'subscriber', label: 'Paid Subscribers' },
  { id: 'payg', label: 'PAYG Buyers' },
  { id: 'free', label: 'Free Only' },
]

export function ForecastTab({
  plans,
  tz,
  refreshTick = 0,
  openBudgets,
}: {
  plans: Array<{ code: string; name: string }>
  tz: string
  refreshTick?: number
  openBudgets: () => void
}) {
  const { apiFetch, token } = useAdmin()

  // Default to Paid Users (excluding Free plan) for stock preparation.
  const [cohort, setCohort] = useState<ForecastCohortPreset>('paid')
  const [scope, setScope] = useState<ScopeKey>('all')
  const [billingPlan, setBillingPlan] = useState('')
  const [lookbackDays, setLookbackDays] = useState<7 | 14 | 30 | 90>(30)
  const [horizonDays, setHorizonDays] = useState<30 | 60 | 90>(30)
  const [utilizationPct, setUtilizationPct] = useState<number>(100)
  const [trajectoryMetric, setTrajectoryMetric] = useState<'cost' | 'tokens'>('cost')

  const [modelSearch, setModelSearch] = useState('')
  const [sortKey, setSortKey] = useState<StockSortKey>('estimatedMixTokens')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')

  const [stockData, setStockData] = useState<CreditStockPlanResponse | null>(null)
  const [forecastData, setForecastData] = useState<NextMonthForecastResponse | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const reqSeqRef = useRef(0)

  const queryPair = useMemo(() => {
    const base = new URLSearchParams()
    base.set('scope', scope)
    if (cohort !== 'all') base.set('cohort', cohort)
    if (cohort === 'paid') base.set('excludeFreePlan', 'true')
    if (billingPlan) base.set('billingPlan', billingPlan)

    const stockParams = new URLSearchParams(base)
    stockParams.set('lookbackDays', String(lookbackDays))
    stockParams.set('utilizationPct', String(utilizationPct))

    const fcParams = new URLSearchParams(base)
    fcParams.set('horizonDays', String(horizonDays))
    if (tz && tz !== 'UTC') fcParams.set('tz', tz)

    return {
      stockQs: stockParams.toString(),
      forecastQs: fcParams.toString(),
    }
  }, [cohort, scope, billingPlan, lookbackDays, utilizationPct, horizonDays, tz])

  const load = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setLoading(true)
    setError(null)
    try {
      const [stockRes, fcRes] = await Promise.all([
        apiFetch(`/admin/model-analytics/credit-stock-plan?${queryPair.stockQs}`, {
          cache: 'no-store',
        }),
        apiFetch(`/admin/model-analytics/next-month-forecast?${queryPair.forecastQs}`, {
          cache: 'no-store',
        }),
      ])
      if (seq !== reqSeqRef.current) return
      if (!stockRes.ok) throw new Error(await errorText(stockRes))
      if (!fcRes.ok) throw new Error(await errorText(fcRes))
      const [stockPayload, fcPayload] = (await Promise.all([
        stockRes.json(),
        fcRes.json(),
      ])) as [CreditStockPlanResponse, NextMonthForecastResponse]
      if (seq !== reqSeqRef.current) return
      setStockData(stockPayload)
      setForecastData(fcPayload)
    } catch (err) {
      if (seq !== reqSeqRef.current) return
      setError(err instanceof Error ? err.message : 'Failed to load stock & next-month forecast')
    } finally {
      if (seq === reqSeqRef.current) {
        setLoaded(true)
        setLoading(false)
      }
    }
  }, [apiFetch, queryPair])

  useEffect(() => {
    if (token) void load()
  }, [token, refreshTick, load])

  const forecastByModel = useMemo(() => {
    const map = new Map<string, NextMonthModelPrediction>()
    for (const m of forecastData?.forecast.models ?? []) {
      map.set(m.modelCode, m)
    }
    return map
  }, [forecastData])

  const filteredModels = useMemo(() => {
    const rows = stockData?.plan.models ?? []
    const q = modelSearch.trim().toLowerCase()
    const filtered = q
      ? rows.filter(
          (m) =>
            m.modelCode.toLowerCase().includes(q) ||
            m.modelLabel.toLowerCase().includes(q) ||
            m.primaryProviderLabel.toLowerCase().includes(q) ||
            m.primaryProviderCode.toLowerCase().includes(q),
        )
      : rows

    const valOf = (m: ModelCreditStockRow, k: StockSortKey): number => {
      const v = m[k]
      return v === null || v === undefined ? -1 : v
    }

    return [...filtered].sort((a, b) => {
      const diff = valOf(a, sortKey) - valOf(b, sortKey)
      return sortDir === 'asc' ? diff : -diff
    })
  }, [stockData, modelSearch, sortKey, sortDir])

  function handleSort(key: StockSortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortKey(key)
      setSortDir('desc')
    }
  }

  function handleExportCsv() {
    if (!stockData) return
    const headers = [
      'Model Code',
      'Model Label',
      'Primary Provider',
      'Mix Share %',
      'Allocated Remaining Credits',
      'Est. Mix Tokens Needed',
      'Est. Input Tokens',
      'Est. Cached Read Tokens',
      'Est. Output Tokens',
      'Est. Mix Cost USD',
      '100% Single-Model Ceiling Tokens',
      '100% Single-Model Ceiling USD',
      `Next ${horizonDays}d Predicted Tokens`,
      `Next ${horizonDays}d Predicted Cost USD`,
      'Rate Source',
    ]
    const rows = filteredModels.map((m) => {
      const pred = forecastByModel.get(m.modelCode)
      return [
        m.modelCode,
        m.modelLabel,
        m.primaryProviderLabel,
        Number(m.mixSharePct.toFixed(2)),
        Number(m.allocatedCredits.toFixed(2)),
        m.estimatedMixTokens,
        m.estimatedInputTokens,
        m.estimatedCachedReadTokens,
        m.estimatedOutputTokens,
        m.estimatedMixUsd !== null ? Number(m.estimatedMixUsd.toFixed(4)) : '',
        m.singleModelCeilingTokens,
        m.singleModelCeilingUsd !== null ? Number(m.singleModelCeilingUsd.toFixed(4)) : '',
        pred?.predictedNextMonthTokens ?? 0,
        pred?.predictedNextMonthCostUsd != null
          ? Number(pred.predictedNextMonthCostUsd.toFixed(4))
          : '',
        m.rateSource,
      ]
    })
    downloadCsv(`rayu-stock-plan-${cohort}-${horizonDays}d.csv`, headers, rows)
  }

  if (!loaded && !stockData) {
    return (
      <div className="space-y-5">
        <CardSkeleton rows={3} />
        <CardSkeleton rows={5} />
        <CardSkeleton rows={6} />
      </div>
    )
  }

  if (error && !stockData) {
    return (
      <div className="card bg-[rgba(255,51,102,0.06)] border border-[rgba(255,51,102,0.3)] rounded-xl p-6">
        <div className="flex items-center gap-2 mb-2 text-[var(--red)]">
          <AlertTriangle size={18} />
          <h3 className="m-0 font-sans font-bold text-base">Failed to load stock forecast</h3>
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
    )
  }

  if (!stockData || !forecastData) return null

  const { balances, plan } = stockData
  const { forecast } = forecastData
  const observedUtil = forecast.renewals.observedPlanUtilizationPct
  const roundedObserved =
    observedUtil !== null && observedUtil >= 5 && observedUtil < 98
      ? Math.round(observedUtil)
      : null
  const utilPresets: Array<{ pct: number; label: string }> = [
    { pct: 100, label: '100% Full' },
    { pct: 50, label: roundedObserved === 50 ? '50% (Observed)' : '50%' },
    { pct: 25, label: roundedObserved === 25 ? '25% (Observed)' : '25%' },
  ]
  if (roundedObserved !== null && roundedObserved !== 50 && roundedObserved !== 25) {
    utilPresets.splice(1, 0, { pct: roundedObserved, label: `Observed (${roundedObserved}%)` })
  }
  if (!utilPresets.some((o) => o.pct === utilizationPct)) {
    utilPresets.splice(1, 0, { pct: utilizationPct, label: `${utilizationPct}%` })
  }
  const trendLabel = fmtDeltaPct(forecast.trendPct)
  const horizonMonths = forecast.horizonDays / 30
  const horizonRenewalCredits = forecast.renewals.projectedRenewalCredits * horizonMonths

  const sortHeader = (key: StockSortKey, label: string, alignRight = true) => {
    const active = sortKey === key
    return (
      <th
        scope="col"
        aria-sort={active ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}
        className={`py-2.5 px-3 ${alignRight ? 'text-right' : 'text-left'}`}
      >
        <button
          type="button"
          onClick={() => handleSort(key)}
          className={`inline-flex items-center gap-1 font-medium cursor-pointer hover:text-white ${
            active ? 'text-[var(--green)]' : 'text-[var(--muted)]'
          }`}
        >
          <span>{label}</span>
          {active &&
            (sortDir === 'desc' ? (
              <ArrowDown size={12} aria-hidden="true" />
            ) : (
              <ArrowUp size={12} aria-hidden="true" />
            ))}
        </button>
      </th>
    )
  }

  return (
    <div className="space-y-5">
      {/* Stock Preparation Controls */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] px-4 py-3.5 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-sans font-medium text-[var(--muted)]">
              Usable Credit Cohort
            </span>
            <div className="seg flex-wrap" role="group" aria-label="Usable credit cohort">
              {COHORT_PILLS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={cohort === opt.id}
                  className={cohort === opt.id ? 'active' : ''}
                  onClick={() => {
                    const next = opt.id as ForecastCohortPreset
                    setCohort(next)
                    if (
                      billingPlan &&
                      ((next === 'free' && billingPlan.toLowerCase() !== 'free') ||
                        ((next === 'paid' || next === 'subscriber') &&
                          billingPlan.toLowerCase() === 'free'))
                    ) {
                      setBillingPlan('')
                    }
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {loading && (
              <span className="inline-flex items-center gap-1 text-xs text-[var(--muted)]">
                <RefreshCw size={12} className="animate-spin" /> Updating
              </span>
            )}
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-sans font-medium text-slate-200 bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer"
            >
              <Download size={13} aria-hidden="true" />
              <span>Export Model Plan CSV</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap pt-2.5 border-t border-[var(--border)]">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="seg" role="group" aria-label="Account scope">
              {(['all', 'personal', 'team'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={scope === s}
                  className={scope === s ? 'active' : ''}
                  onClick={() => setScope(s)}
                >
                  {s === 'all' ? 'All Wallets' : s === 'personal' ? 'Personal' : 'Team'}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
              Plan
              <select
                value={billingPlan}
                onChange={(e) => {
                  const nextPlan = e.target.value
                  setBillingPlan(nextPlan)
                  if (nextPlan.toLowerCase() === 'free' && (cohort === 'paid' || cohort === 'subscriber')) {
                    setCohort('all')
                  } else if (nextPlan && nextPlan.toLowerCase() !== 'free' && cohort === 'free') {
                    setCohort('all')
                  }
                }}
                className="admin-select py-1.5 text-xs"
              >
                <option value="">All plans</option>
                {plans.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
              Mix Lookback
              <select
                value={lookbackDays}
                onChange={(e) => setLookbackDays(Number(e.target.value) as 7 | 14 | 30 | 90)}
                className="admin-select py-1.5 text-xs"
              >
                <option value={7}>Last 7 days</option>
                <option value={14}>Last 14 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
              Forecast Horizon
              <select
                value={horizonDays}
                onChange={(e) => setHorizonDays(Number(e.target.value) as 30 | 60 | 90)}
                className="admin-select py-1.5 text-xs"
              >
                <option value={30}>Next 30 days (1 mo)</option>
                <option value={60}>Next 60 days (2 mo)</option>
                <option value={90}>Next 90 days (3 mo)</option>
              </select>
            </label>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-[var(--muted)]">Assume Credit Utilization:</span>
            <div className="seg" role="group" aria-label="Utilization assumption">
              {utilPresets.map((opt) => (
                <button
                  key={opt.pct}
                  type="button"
                  aria-pressed={utilizationPct === opt.pct}
                  className={utilizationPct === opt.pct ? 'active' : ''}
                  onClick={() => setUtilizationPct(opt.pct)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Warnings Banner */}
      {forecast.warnings.length > 0 && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-4 py-3 space-y-1 text-xs text-amber-200">
          {forecast.warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2">
              <AlertTriangle size={14} className="text-[#ffbd2e] shrink-0 mt-0.5" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Section 1: Usable Remaining Credits KPI Strip */}
      <StatGrid>
        <StatCard
          label="Total Usable Remaining Credits"
          value={fmtCredits(balances.totalCredits)}
          hint={`${balances.walletsWithCredits.toLocaleString()} wallets · ${balances.paidUsers.toLocaleString()} paid users`}
          tone="green"
          icon={<Coins size={16} />}
        />
        <StatCard
          label="Est. Tokens Needed (Mix)"
          value={fmtTokens(plan.summary.totalEstimatedTokensNeeded)}
          hint={
            plan.summary.totalEstimatedUsdNeeded !== null
              ? `At ${utilizationPct}% utilization · Est. ${fmtUsd(plan.summary.totalEstimatedUsdNeeded)} upstream`
              : `At ${utilizationPct}% utilization · Upstream cost unknown`
          }
          tone="blue"
          icon={<Cpu size={16} />}
        />
        <StatCard
          label="Expiring vs Permanent Credits"
          value={fmtCredits(balances.nonExpiringCredits ?? balances.personalPaygCredits)}
          hint={`Permanent PAYG · ${fmtCredits(balances.expiringWithin7dCredits ?? 0)} exp ≤7d · ${fmtCredits(balances.expiringWithin30dCredits ?? 0)} exp 8–30d`}
          tone="purple"
          icon={<Clock size={16} />}
        />
        <StatCard
          label={
            forecast.horizonDays === 30
              ? 'Next-Month Renewal Grants'
              : `Next ${forecast.horizonDays}d Renewal Grants`
          }
          value={fmtCredits(horizonRenewalCredits)}
          hint={`${forecast.renewals.activePaidSubscriptions} personal + ${forecast.renewals.activeTeamSubscriptions} team · MRR ${fmtUsd(forecast.renewals.activePaidMrrUsd)}`}
          tone="amber"
          icon={<Wallet size={16} />}
        />
      </StatGrid>

      {/* Section 2: Next-Month Cost Prediction (3 Scenarios + Margin + Chart) */}
      <Panel
        title={`Next ${forecast.horizonDays}-Day Cost & Profit Prediction`}
        subtitle={`Based on ${forecast.activeDaysInLookback} active days in last ${forecast.lookbackDays}d · Confidence: ${forecast.confidence.toUpperCase()}`}
        className="hover:!transform-none"
        right={
          <div className="flex items-center gap-2">
            <Badge
              tone={
                forecast.confidence === 'high'
                  ? 'active'
                  : forecast.confidence === 'medium'
                    ? 'warn'
                    : 'danger'
              }
            >
              {forecast.confidence} confidence
            </Badge>
            {trendLabel && (
              <Badge tone={forecast.trendPct > 10 ? 'warn' : 'info'}>
                Momentum {trendLabel}
              </Badge>
            )}
          </div>
        }
      >
        <div className="space-y-5">
          {/* 3 Scenario Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { key: 'conservative', data: forecast.scenarios.conservative, highlight: false },
              { key: 'expected', data: forecast.scenarios.expected, highlight: true },
              { key: 'ceiling', data: forecast.scenarios.ceiling, highlight: false },
            ].map(({ key, data: sc, highlight }) => (
              <div
                key={key}
                className={`rounded-xl p-4 border space-y-2 ${
                  highlight
                    ? 'border-[rgba(137,94,246,0.4)] bg-[rgba(137,94,246,0.05)]'
                    : 'border-[var(--border)] bg-[var(--bg3)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
                    {sc.label}
                  </span>
                  {highlight && <Badge tone="active">Recommended</Badge>}
                </div>
                <div className="text-2xl font-bold font-mono text-white">
                  {sc.costUsd !== null ? fmtUsd(sc.costUsd) : 'Cost unknown'}
                </div>
                <div className="text-xs font-mono text-slate-300 flex items-center gap-3 flex-wrap">
                  <span>{fmtTokens(sc.tokens)} tokens</span>
                  <span>·</span>
                  <span>{fmtCredits(sc.credits)} credits</span>
                </div>
                {sc.grossMarginUsd !== null && (
                  <div
                    className={`text-xs font-mono font-semibold ${
                      sc.grossMarginUsd >= 0 ? 'text-[#bda2ff]' : 'text-rose-300'
                    }`}
                  >
                    Est. Gross Profit: {sc.grossMarginUsd >= 0 ? '+' : ''}
                    {fmtUsd(sc.grossMarginUsd)}
                    {sc.grossMarginPct !== null ? ` (${fmtPct(sc.grossMarginPct)})` : ''}
                  </div>
                )}
                <p className="m-0 text-[11px] text-[var(--muted)] font-sans">{sc.description}</p>
              </div>
            ))}
          </div>

          {/* Unit Economics Strip */}
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg3)] px-4 py-3 flex items-center justify-between gap-4 flex-wrap text-xs font-sans">
            <div className="flex items-center gap-2 flex-wrap">
              <TrendingUp size={14} className="text-[var(--green)]" aria-hidden="true" />
              <span className="text-[var(--muted)]">
                Next {forecast.horizonDays}d Cashflow:
              </span>
              <span className="font-mono text-sky-300 font-semibold">
                {fmtUsd(forecast.unitEconomics.projectedRevenueUsd)} est. rev
              </span>
              <span className="text-[var(--muted)]">
                (MRR {fmtUsd(forecast.unitEconomics.activePaidMrrUsd)} + 30d PAYG{' '}
                {fmtUsd(forecast.unitEconomics.recent30dPaygRevenueUsd)}
                {horizonMonths !== 1 ? ` × ${horizonMonths} mo` : ''})
              </span>
              <span className="text-[var(--muted)]">−</span>
              <span className="font-mono text-amber-300 font-semibold">
                {forecast.unitEconomics.projectedAiCostUsd !== null
                  ? `${fmtUsd(forecast.unitEconomics.projectedAiCostUsd)} expected AI cost`
                  : 'AI cost unknown'}
              </span>
              <span className="text-[var(--muted)]">=</span>
              <span
                className={`font-mono font-bold ${
                  (forecast.unitEconomics.projectedGrossProfitUsd ?? 0) >= 0
                    ? 'text-[var(--green)]'
                    : 'text-rose-300'
                }`}
              >
                {forecast.unitEconomics.projectedGrossProfitUsd !== null
                  ? `${forecast.unitEconomics.projectedGrossProfitUsd >= 0 ? '+' : ''}${fmtUsd(forecast.unitEconomics.projectedGrossProfitUsd)} (${fmtPct(forecast.unitEconomics.projectedGrossMarginPct)})`
                  : '—'}
              </span>
            </div>

            <div className="seg" role="group" aria-label="Trajectory metric">
              <button
                type="button"
                aria-pressed={trajectoryMetric === 'cost'}
                className={trajectoryMetric === 'cost' ? 'active' : ''}
                onClick={() => setTrajectoryMetric('cost')}
              >
                Daily Cost ($)
              </button>
              <button
                type="button"
                aria-pressed={trajectoryMetric === 'tokens'}
                className={trajectoryMetric === 'tokens' ? 'active' : ''}
                onClick={() => setTrajectoryMetric('tokens')}
              >
                Daily Tokens
              </button>
            </div>
          </div>

          {/* 30d History + Forecast Trajectory Chart */}
          <ForecastTrajectoryChart
            trajectory={forecast.trajectory}
            metric={trajectoryMetric}
          />
        </div>
      </Panel>

      {/* Section 3: Per-Model Estimated Tokens & Cost Needed for Usable Remaining Credits */}
      <Panel
        title="Estimated Tokens & Cost Needed per Model (For Total Usable Remaining Credits)"
        subtitle={`Distributes ${fmtCredits(plan.effectiveCreditsPlanned)} usable credits (${utilizationPct}% of ${fmtCredits(plan.usableCreditsTotal)}) using last ${plan.lookbackDays}d cohort mix — plus 100% single-model ceiling`}
        className="hover:!transform-none"
        right={
          <div className="relative">
            <Search
              size={13}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={modelSearch}
              onChange={(e) => setModelSearch(e.target.value)}
              placeholder="Filter model or provider…"
              aria-label="Filter stock plan models"
              className="admin-input !pl-8 py-1.5 text-xs font-sans w-48"
            />
          </div>
        }
      >
        {filteredModels.length === 0 ? (
          <EmptyState>No models match the current filter.</EmptyState>
        ) : (
          <TableScroll>
            <table className="w-full min-w-[980px] text-left text-xs font-sans tabular-nums m-0 border-0 bg-transparent">
              <thead>
                <tr className="border-b border-[var(--border)] bg-white/[0.02] whitespace-nowrap">
                  <th scope="col" className="py-2.5 px-3 text-[var(--muted)] font-medium">
                    Model &amp; Provider
                  </th>
                  <th scope="col" className="py-2.5 px-3 text-right text-[var(--muted)] font-medium">
                    Mix Share
                  </th>
                  {sortHeader('allocatedCredits', 'Allocated Credits')}
                  {sortHeader('estimatedMixTokens', 'Est. Tokens Needed')}
                  {sortHeader('estimatedMixUsd', 'Est. Upstream USD')}
                  <th scope="col" className="py-2.5 px-3 text-right text-[var(--muted)] font-medium">
                    Next {horizonDays}d Predicted
                  </th>
                  {sortHeader('singleModelCeilingTokens', '100% Single-Model Ceiling')}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredModels.map((m) => {
                  const pred = forecastByModel.get(m.modelCode)
                  return (
                    <tr key={m.modelCode} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-3 align-top">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-white font-semibold text-sm">{m.modelLabel}</span>
                          {m.rateSource === 'catalog_fallback' && (
                            <Badge tone="default">Catalog rate</Badge>
                          )}
                          {m.costSource === 'estimated' && <Badge tone="warn">Est. cost</Badge>}
                          {m.costSource === 'unknown' && <Badge tone="warn">No $/1M</Badge>}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--muted)] mt-0.5">
                          {m.modelCode} · {m.primaryProviderLabel} ·{' '}
                          {fmtTokens(m.observedTokensPerCredit)} tok/cr
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right align-top text-slate-200 whitespace-nowrap">
                        <div className="font-semibold">{fmtPct(m.mixSharePct)}</div>
                        {m.lookbackTokens > 0 && (
                          <div className="text-[11px] text-[var(--muted)]">
                            {lookbackDays}d: {fmtTokens(m.lookbackTokens)}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right align-top text-slate-200 whitespace-nowrap">
                        <div className="font-semibold">{fmtCredits(m.allocatedCredits)}</div>
                      </td>

                      <td className="py-3 px-3 text-right align-top whitespace-nowrap">
                        <div className="text-[var(--green)] font-bold text-sm">
                          {fmtTokens(m.estimatedMixTokens)}
                        </div>
                        {m.estimatedMixTokens > 0 && (
                          <div className="text-[11px] text-[var(--muted)] mt-0.5">
                            In {fmtTokens(m.estimatedInputTokens)} · Cache{' '}
                            {fmtTokens(m.estimatedCachedReadTokens)} · Out{' '}
                            {fmtTokens(m.estimatedOutputTokens)}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right align-top whitespace-nowrap">
                        <div className="text-white font-semibold text-sm">
                          {m.estimatedMixUsd !== null ? fmtUsd(m.estimatedMixUsd) : '—'}
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right align-top whitespace-nowrap">
                        {pred ? (
                          <>
                            <div className="text-sky-300 font-semibold">
                              {fmtTokens(pred.predictedNextMonthTokens)} tok
                            </div>
                            <div className="text-[11px] text-slate-300 mt-0.5">
                              {pred.predictedNextMonthCostUsd !== null
                                ? fmtUsd(pred.predictedNextMonthCostUsd)
                                : 'Cost unknown'}
                              {pred.trendPct !== null && (
                                <span
                                  className={
                                    pred.trendPct > 0 ? ' text-amber-300' : ' text-emerald-300'
                                  }
                                >
                                  {' '}
                                  ({fmtDeltaPct(pred.trendPct)})
                                </span>
                              )}
                            </div>
                          </>
                        ) : (
                          <span className="text-[var(--muted)]">—</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right align-top whitespace-nowrap">
                        <div className="text-slate-200 font-semibold">
                          {fmtTokens(m.singleModelCeilingTokens)} tok
                        </div>
                        <div className="text-[11px] text-[var(--muted)] mt-0.5">
                          {m.singleModelCeilingUsd !== null
                            ? fmtUsd(m.singleModelCeilingUsd)
                            : 'Cost unknown'}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </TableScroll>
        )}
      </Panel>

      {/* Section 4: Provider Stock Prep & Plan Liability Breakdown Side-by-Side / Stacked */}
      <Panel
        title="Provider Stock Preparation & Runway"
        subtitle="Compare current configured provider budgets against both next-month demand and remaining user credit coverage"
        className="hover:!transform-none"
        right={
          <button
            type="button"
            onClick={openBudgets}
            className="inline-flex items-center gap-1 text-xs font-sans text-[var(--green)] hover:underline cursor-pointer"
          >
            <span>Manage Provider Budgets</span>
            <ArrowUpRight size={13} />
          </button>
        }
      >
        {forecast.providers.length === 0 ? (
          <EmptyState>No provider usage or budgets recorded yet.</EmptyState>
        ) : (
          <TableScroll>
            <table className="w-full min-w-[920px] text-left text-xs font-sans tabular-nums m-0 border-0 bg-transparent">
              <thead>
                <tr className="border-b border-[var(--border)] bg-white/[0.02] text-[var(--muted)] uppercase">
                  <th scope="col" className="py-2.5 px-3">Provider</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Current Stock</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Daily Burn</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Runway</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Next {horizonDays}d Need</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Cover Remaining Credits</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Recommended Top-Up</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {forecast.providers.map((p) => (
                  <tr key={p.providerName} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-3">
                      <div className="text-white font-semibold text-sm">{p.providerLabel}</div>
                      <div className="text-[11px] font-mono text-[var(--muted)]">{p.providerName}</div>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {p.hasActiveBudget ? (
                        <>
                          {p.currentStockUsd !== null && (
                            <div className="text-white font-semibold">{fmtUsd(p.currentStockUsd)}</div>
                          )}
                          {p.currentStockTokens !== null && (
                            <div className="text-[11px] text-slate-300">
                              {fmtTokens(p.currentStockTokens)} tok
                            </div>
                          )}
                        </>
                      ) : (
                        <span className="text-[var(--muted)]">Not set</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="text-slate-200">{fmtTokens(p.dailyBurnTokens)} tok/d</div>
                      {p.dailyBurnUsd !== null && (
                        <div className="text-[11px] text-[var(--muted)]">
                          {fmtUsd(p.dailyBurnUsd)}/d
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap font-mono font-semibold">
                      {p.runwayDays !== null ? (
                        <span
                          className={
                            p.runwayDays < 7
                              ? 'text-rose-300'
                              : p.runwayDays < 14
                                ? 'text-amber-300'
                                : 'text-[#bda2ff]'
                          }
                        >
                          {p.runwayDays.toFixed(1)}d
                        </span>
                      ) : (
                        <span className="text-[var(--muted)]">—</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="text-white font-semibold">
                        {fmtTokens(p.predictedNextMonthTokens)} tok
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {p.predictedNextMonthUsd !== null ? fmtUsd(p.predictedNextMonthUsd) : '—'}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="text-sky-300 font-semibold">
                        {fmtTokens(p.liabilityCoverageTokens)} tok
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {p.liabilityCoverageUsd !== null ? fmtUsd(p.liabilityCoverageUsd) : '—'}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {p.recommendedTopUpUsd !== null && p.recommendedTopUpUsd > 0.01 ? (
                        <>
                          <div className="text-amber-300 font-bold text-sm">
                            +{fmtUsd(p.recommendedTopUpUsd)}
                          </div>
                          {p.recommendedTopUpTokens !== null && p.recommendedTopUpTokens > 0 && (
                            <div className="text-[11px] text-[var(--muted)]">
                              +{fmtTokens(p.recommendedTopUpTokens)} tok
                            </div>
                          )}
                        </>
                      ) : p.recommendedTopUpTokens !== null && p.recommendedTopUpTokens > 0 ? (
                        <div className="text-amber-300 font-bold">
                          +{fmtTokens(p.recommendedTopUpTokens)} tok
                        </div>
                      ) : (
                        <span className="text-[var(--green)] font-semibold">Covered</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      {p.alertLevel === 'critical' && <Badge tone="danger">Critical (&lt;7d)</Badge>}
                      {p.alertLevel === 'warning' && <Badge tone="warn">Top-up soon</Badge>}
                      {p.alertLevel === 'unconfigured' && <Badge tone="default">Add budget</Badge>}
                      {p.alertLevel === 'healthy' && <Badge tone="active">Healthy</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
      </Panel>

      {/* Section 5: Plan-by-Plan Usable Credit Breakdown */}
      {(balances.byPlan ?? []).length > 0 && (
        <Panel
          title="Usable Remaining Credits by Plan Tier"
          subtitle="Breakdown of active wallets, allocated vs remaining credits, utilization %, and monthly plan revenue"
          className="hover:!transform-none"
        >
          <TableScroll>
            <table className="w-full min-w-[740px] text-left text-xs font-sans tabular-nums m-0 border-0 bg-transparent">
              <thead>
                <tr className="border-b border-[var(--border)] bg-white/[0.02] text-[var(--muted)] uppercase">
                  <th scope="col" className="py-2.5 px-3">Plan</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Active Wallets</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Period Allocated</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Plan Remaining</th>
                  <th scope="col" className="py-2.5 px-3 text-right">PAYG Remaining</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Total Usable</th>
                  <th scope="col" className="py-2.5 px-3 text-right">Utilization</th>
                  <th scope="col" className="py-2.5 px-3 text-right">MRR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {(balances.byPlan ?? []).map((row) => (
                  <tr key={row.planCode} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <span className="text-white font-semibold">{row.planName}</span>
                        <Badge tone={row.isPaid ? 'active' : 'default'}>
                          {row.isPaid ? 'Paid' : 'Free'}
                        </Badge>
                      </div>
                      <div className="text-[11px] font-mono text-[var(--muted)]">
                        {row.planCode}
                        {row.planPriceUsd > 0 ? ` · ${fmtUsd(row.planPriceUsd)}/mo` : ''}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-200">
                      {row.walletsWithCredits.toLocaleString()} / {row.walletCount.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-300">
                      {fmtCredits(row.allocatedCredits)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-200">
                      {fmtCredits(row.planRemainingCredits)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-purple-300">
                      {fmtCredits(row.paygRemainingCredits)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[var(--green)] font-bold">
                      {fmtCredits(row.remainingCredits)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-200">
                      {fmtPct(row.utilizationPct)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-white font-semibold">
                      {fmtUsd(row.mrrUsd)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </Panel>
      )}
    </div>
  )
}
