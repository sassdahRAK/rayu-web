'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Edit3,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react'
import {
  Badge,
  CardSkeleton,
  ConfirmDialog,
  EmptyState,
  Panel,
  TableScroll,
  errorText,
} from '@/components/admin/ui'
import { useAdmin } from '../../../AdminProvider'
import type { HostedModel, Provider } from '../../../types'
import { MoneyAndPlanComparisonChart, ProviderForecastGraph } from './AnalyticsGraphs'
import { BudgetDialog } from './BudgetDialog'
import { fmtCredits, fmtPct, fmtTokens, fmtUsd } from './format'
import type {
  BudgetType,
  CapacityOverview,
  ProviderBudgetItem,
  ResetCycle,
  StockPurchaseForecastResponse,
} from './types'

const RESET_CYCLE_LABELS: Record<ResetCycle, string> = {
  none: 'Fixed Period',
  daily: 'Daily UTC',
  monthly: 'Monthly UTC',
}

function fmtUtcDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function fmtUtcDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return (
    d.toLocaleString('en-US', {
      timeZone: 'UTC',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }) + ' UTC'
  )
}

function progressToneClass(usedPct: number): string {
  if (usedPct >= 90) return 'bg-[var(--red)]'
  if (usedPct >= 75) return 'bg-[#ffbd2e]'
  return 'bg-[var(--green)]'
}

/**
 * Tab 1 (Capacity & Budgets): Displays upstream provider/model capacity vs. active user
 * credit liability, highlights unbudgeted active LLM providers, and provides full CRUD
 * management of USD budgets and flat-rate token quotas.
 */
export function CapacityTab({ refreshTick = 0 }: { refreshTick?: number }) {
  const { apiFetch, token } = useAdmin()

  const [overview, setOverview] = useState<CapacityOverview | null>(null)
  const [forecast, setForecast] = useState<StockPurchaseForecastResponse | null>(null)
  const [planScope, setPlanScope] = useState<'paid' | 'all' | 'free'>('paid')
  const [planCode, setPlanCode] = useState('')
  const [planSearch, setPlanSearch] = useState('')
  const [forecastLoading, setForecastLoading] = useState(false)
  const [providers, setProviders] = useState<Provider[]>([])
  const [models, setModels] = useState<HostedModel[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingBudget, setEditingBudget] = useState<ProviderBudgetItem | null>(null)
  const [prefillProviderId, setPrefillProviderId] = useState<number | null>(null)
  const [prefillBudgetType, setPrefillBudgetType] = useState<BudgetType>('usd_budget')
  const [expandedModels, setExpandedModels] = useState<Record<number, boolean>>({})
  const [deleteTarget, setDeleteTarget] = useState<ProviderBudgetItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  const load = useCallback(async () => {
    setError(null)
    setForecastLoading(true)
    try {
      const sp = new URLSearchParams()
      sp.set('planScope', planScope)
      if (planCode.trim()) sp.set('planCode', planCode.trim())

      const [capRes, forecastRes, provRes, modRes] = await Promise.all([
        apiFetch('/admin/model-analytics/capacity', { cache: 'no-store' }),
        apiFetch(`/admin/model-analytics/forecast?${sp.toString()}`, { cache: 'no-store' }),
        apiFetch('/admin/providers', { cache: 'no-store' }),
        apiFetch('/admin/models', { cache: 'no-store' }),
      ])
      if (!capRes.ok) {
        setError(await errorText(capRes))
        return
      }
      const capData = (await capRes.json()) as CapacityOverview
      setOverview(capData)

      if (forecastRes.ok) {
        setForecast((await forecastRes.json()) as StockPurchaseForecastResponse)
      }

      if (provRes.ok) {
        setProviders((await provRes.json()) as Provider[])
      } else {
        setActionError(`Failed to load providers: ${await errorText(provRes)}`)
      }
      if (modRes.ok) {
        setModels((await modRes.json()) as HostedModel[])
      } else {
        const modErr = await errorText(modRes)
        setActionError((prev) => prev ?? `Failed to load models: ${modErr}`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load capacity overview')
    } finally {
      setLoaded(true)
      setForecastLoading(false)
    }
  }, [apiFetch, planScope, planCode])

  useEffect(() => {
    if (token) void load()
  }, [token, refreshTick, load])

  useEffect(() => {
    if (!deleteTarget) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) {
        setDeleteTarget(null)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [deleteTarget, deleting])

  function openCreate(
    providerId: number | null = null,
    budgetType: BudgetType = 'usd_budget',
  ) {
    setActionError(null)
    setEditingBudget(null)
    setPrefillProviderId(providerId)
    setPrefillBudgetType(budgetType)
    setDialogOpen(true)
  }

  function openEdit(budget: ProviderBudgetItem) {
    setActionError(null)
    setEditingBudget(budget)
    setPrefillProviderId(null)
    setDialogOpen(true)
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return
    const target = deleteTarget
    setDeleting(true)
    setActionError(null)
    try {
      const res = await apiFetch(`/admin/model-analytics/budgets/${target.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        setActionError(await errorText(res))
        setDeleteTarget(null)
        return
      }
      setDeleteTarget(null)
      await load()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete budget')
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  if (!loaded && !overview) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card p-5 rounded-xl border border-[var(--border)]">
              <div className="skeleton h-4 w-1/2 mb-3" />
              <div className="skeleton h-8 w-3/4 mb-2" />
              <div className="skeleton h-3 w-2/3" />
            </div>
          ))}
        </div>
        <CardSkeleton rows={5} />
      </div>
    )
  }

  if (error && !overview) {
    return (
      <div className="card bg-[rgba(255,51,102,0.05)] border border-[rgba(255,51,102,0.3)] rounded-xl p-6">
        <div className="flex items-center gap-2 mb-2 text-[var(--red)]">
          <AlertTriangle size={18} />
          <h3 className="m-0 font-sans font-bold text-base">Failed to load capacity & budgets</h3>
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

  if (!overview) return null

  const { totals, budgets, unbudgetedProviders } = overview

  const totalUserCredits = forecast?.summary.totalUserCredits ?? totals.activeUserCreditLiability.totalCredits
  const remainingUserCredits =
    forecast?.summary.totalRemainingUserCredits ?? totals.activeUserCreditLiability.totalCredits
  const usedUserCredits = Math.max(0, totalUserCredits - remainingUserCredits)
  const remainingPct =
    totalUserCredits > 0 ? Math.min(100, Math.round((remainingUserCredits / totalUserCredits) * 100)) : 0
  const top1Provider = forecast?.summary.topRecommendedProviders[0] ?? null
  const top2Provider = forecast?.summary.topRecommendedProviders[1] ?? null
  const scopeLabel = planCode
    ? `${planCode} users`
    : planScope === 'paid'
      ? 'paid / PAYG users'
      : planScope === 'free'
        ? 'free users'
        : 'all users'

  return (
    <div className="space-y-5">
      {(error || actionError) && (
        <div
          role="alert"
          className="p-3.5 rounded-xl border border-[rgba(255,51,102,0.3)] bg-[rgba(255,51,102,0.08)] text-[var(--red)] text-xs font-mono flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle size={15} className="shrink-0" />
            <span>{error ?? actionError}</span>
          </div>
          <button
            type="button"
            className="text-xs underline underline-offset-2 hover:text-white cursor-pointer"
            onClick={() => {
              setError(null)
              setActionError(null)
            }}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Compact Top Filter Bar */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="text-xs font-sans font-medium text-[var(--muted)]">
            Count credits from
          </span>
          <div className="seg" role="group" aria-label="Forecast plan scope">
            {(
              [
                { id: 'paid', label: 'Paid Plans Only' },
                { id: 'all', label: 'All Plans' },
                { id: 'free', label: 'Free Only' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={planScope === opt.id}
                className={planScope === opt.id ? 'active' : ''}
                onClick={() => {
                  setPlanScope(opt.id)
                  setPlanCode('')
                  setPlanSearch('')
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            value={planCode}
            onChange={(e) => {
              const val = e.target.value
              setPlanCode(val)
              setPlanSearch('')
              if (val && forecast) {
                const matched = forecast.byPlan.find(
                  (p) => p.planCode.toLowerCase() === val.toLowerCase(),
                )
                if (matched) setPlanScope(matched.isPaid ? 'paid' : 'free')
              }
            }}
            aria-label="Filter forecast by specific plan"
            className="admin-select py-1.5 px-2.5 text-xs font-sans max-w-[185px]"
          >
            <option value="">All matching plans</option>
            {(forecast?.byPlan ?? []).map((p) => (
              <option key={p.planCode} value={p.planCode}>
                {p.planName} ({p.isPaid ? 'Paid' : 'Free'} · {p.userCount.toLocaleString()} users)
              </option>
            ))}
          </select>

          <input
            type="text"
            value={planSearch}
            onChange={(e) => {
              const raw = e.target.value
              setPlanSearch(raw)
              const q = raw.trim().toLowerCase()
              if (!q) {
                setPlanCode('')
                return
              }
              if (q === 'only pay' || q === 'only paid' || q === 'paid') {
                setPlanScope('paid')
                setPlanCode('')
                return
              }
              if (q === 'free' || q === 'only free') {
                setPlanScope('free')
                setPlanCode('')
                return
              }
              const match = forecast?.byPlan.find(
                (p) =>
                  p.planName.toLowerCase().includes(q) || p.planCode.toLowerCase().includes(q),
              )
              if (match) {
                setPlanScope(match.isPaid ? 'paid' : 'free')
                setPlanCode(match.planCode)
              }
            }}
            placeholder="Type plan (e.g. only pay, Pro)…"
            aria-label="Type plan name or only pay to filter forecast"
            className="admin-input py-1.5 px-2.5 text-xs font-sans w-40"
          />
        </div>

        <div className="flex items-center gap-2.5">
          {forecastLoading && (
            <span className="inline-flex items-center gap-1 text-xs font-sans text-[var(--muted)]">
              <RefreshCw size={12} className="animate-spin" />
              Updating…
            </span>
          )}
          <button
            type="button"
            className="btn-primary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
            onClick={() => openCreate(null, 'token_quota')}
          >
            <Plus size={13} />
            <span>Add Stock Limit</span>
          </button>
        </div>
      </div>

      {/* Above-the-Fold 3 Clear Answers */}
      {forecast && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-4 space-y-1.5">
              <div className="text-xs font-sans font-medium text-sky-300">
                User Total Credits
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-white">
                  {fmtTokens(totalUserCredits)}
                </span>
                <span className="text-xs font-sans text-[var(--muted)]">credits</span>
              </div>
              <div className="text-xs font-sans text-[var(--muted)]">
                <strong className="font-mono text-[var(--text)]">
                  {forecast.summary.totalUsersWithRemainingCredits.toLocaleString()}
                </strong>{' '}
                {scopeLabel} ·{' '}
                <span className="font-mono text-sky-300">
                  {fmtUsd(forecast.summary.totalEstimatedValueUsd)}
                </span>{' '}
                collected value
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-4 space-y-1.5">
              <div className="text-xs font-sans font-medium text-[#5fd19c]">
                User Remaining Credits
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-[#5fd19c]">
                  {fmtTokens(remainingUserCredits)}
                </span>
                <span className="text-xs font-sans text-[var(--muted)]">credits</span>
              </div>
              <div className="text-xs font-sans text-[var(--muted)]">
                <strong className="font-mono text-[var(--text)]">{remainingPct}%</strong> left to
                serve · <span className="font-mono">{fmtTokens(usedUserCredits)}</span> used
              </div>
            </div>

            <div className="rounded-xl border border-[rgba(61,189,132,0.35)] bg-[rgba(61,189,132,0.06)] p-4 space-y-1.5">
              <div className="text-xs font-sans font-medium text-[#5fd19c]">
                Buy Stock Next Month From
              </div>
              {top1Provider ? (
                <>
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <span className="text-xl font-bold font-sans text-white truncate">
                      #1 {top1Provider.providerLabel}
                    </span>
                    <span className="text-sm font-bold font-mono text-[#5fd19c]">
                      {top1Provider.recommendedBuyUsd !== null
                        ? fmtUsd(top1Provider.recommendedBuyUsd)
                        : `${fmtTokens(top1Provider.recommendedBuyTokens)} tok`}
                    </span>
                  </div>
                  <div className="text-xs font-sans text-[var(--muted)] truncate">
                    {forecast.summary.totalRecommendedBuyUsd > 0 ? (
                      <>
                        Total shortfall{' '}
                        <strong className="font-mono text-white">
                          {fmtUsd(forecast.summary.totalRecommendedBuyUsd)}
                        </strong>
                      </>
                    ) : (
                      <span>{fmtTokens(top1Provider.recommendedBuyTokens)} tok needed</span>
                    )}
                    {top2Provider && (
                      <>
                        {' '}
                        · #2 <span className="text-[var(--text)]">{top2Provider.providerLabel}</span>{' '}
                        (
                        <span className="font-mono">
                          {top2Provider.recommendedBuyUsd !== null
                            ? fmtUsd(top2Provider.recommendedBuyUsd)
                            : `${fmtTokens(top2Provider.recommendedBuyTokens)} tok`}
                        </span>
                        )
                      </>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="text-xl font-bold font-sans text-white">No shortfall</div>
                  <div className="text-xs font-sans text-[var(--muted)]">
                    Switch to All Plans or wait for active usage
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Full-Width Single-Column Graphs (plenty of room for text) */}
          <div className="space-y-5">
            <ProviderForecastGraph providers={forecast.providers} />
            <MoneyAndPlanComparisonChart
              forecast={forecast}
              currentTotalStockUsd={totals.remainingUsd}
              selectedPlanCode={planCode}
              onSelectPlanCode={(code) => {
                setPlanCode(code)
                if (code) {
                  const matched = forecast.byPlan.find(
                    (p) => p.planCode.toLowerCase() === code.toLowerCase(),
                  )
                  if (matched) setPlanScope(matched.isPaid ? 'paid' : 'free')
                }
              }}
            />
          </div>

          {forecast.providers.length > 0 && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] overflow-hidden">
              <TableScroll>
                <table className="w-full text-left text-sm font-sans tabular-nums m-0 border-0 bg-transparent">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-white/[0.02] text-xs font-medium whitespace-nowrap">
                      <th className="py-2.5 px-3">Provider</th>
                      <th className="py-2.5 px-3 text-right">User Share</th>
                      <th className="py-2.5 px-3 text-right">Projected Need</th>
                      <th className="py-2.5 px-3 text-right">Current Stock</th>
                      <th className="py-2.5 px-3 text-right">Recommended to Buy</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {forecast.providers.map((p) => {
                      const isCovered = p.action === 'covered'
                      return (
                        <tr key={p.providerName} className="hover:bg-white/[0.02]">
                          <td className="py-2.5 px-3">
                            <div className="text-white font-semibold">{p.providerLabel}</div>
                            <div className="text-xs font-mono text-[var(--muted)]">
                              {p.providerName}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-200">
                            {p.trafficSharePct.toFixed(1)}%
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="text-white font-semibold font-mono">
                              {p.projectedUsdNeeded !== null
                                ? fmtUsd(p.projectedUsdNeeded)
                                : `${fmtTokens(p.projectedTokensNeeded)} tok`}
                            </div>
                            <div className="text-xs text-[var(--muted)] font-mono">
                              {fmtTokens(p.projectedCreditsNeeded)} cr ·{' '}
                              {fmtTokens(p.projectedTokensNeeded)} tok
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <div className="text-[#5fd19c] font-mono font-semibold">
                              {p.currentStockUsd > 0
                                ? fmtUsd(p.currentStockUsd)
                                : `${fmtTokens(p.currentStockTokens)} tok`}
                            </div>
                            <div className="text-xs text-[var(--muted)] font-mono">
                              {fmtTokens(p.currentStockCredits)} cr covered
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {isCovered ? (
                              <Badge tone="active">Covered</Badge>
                            ) : (
                              <div>
                                <div
                                  className={`font-mono font-semibold ${
                                    p.costKnown ? 'text-rose-300' : 'text-amber-300'
                                  }`}
                                >
                                  {p.recommendedBuyUsd !== null
                                    ? fmtUsd(p.recommendedBuyUsd)
                                    : `${fmtTokens(p.recommendedBuyTokens)} tokens`}
                                </div>
                                <div className="text-xs text-[var(--muted)] font-mono">
                                  {p.costKnown
                                    ? `${fmtTokens(p.recommendedBuyTokens)} tok`
                                    : 'No $/1M · Token Quota ready'}
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {p.providerId !== null && (
                              <button
                                type="button"
                                onClick={() =>
                                  openCreate(p.providerId, p.costKnown ? 'usd_budget' : 'token_quota')
                                }
                                className="btn-ghost inline-flex items-center gap-1 text-xs py-1 px-2.5"
                              >
                                <Plus size={12} />
                                <span>Add Stock</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </TableScroll>
            </div>
          )}
        </div>
      )}

      {/* Unbudgeted Active Providers */}
      {unbudgetedProviders.length > 0 && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={18} className="text-[#ffbd2e] shrink-0 mt-0.5" />
              <div>
                <h3 className="m-0 text-sm font-semibold text-amber-200 font-sans">
                  Active providers without stock limits ({unbudgetedProviders.length})
                </h3>
                <p className="m-0 mt-0.5 text-xs text-amber-200/75 font-sans">
                  Rayu only subtracts traffic logged through Rayu. Providers with no $/1M cost set
                  can still track Token Quota right away.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {unbudgetedProviders.map((p) => {
              const tokenQuotaOnly = p.realCostUsd30d === 0 && p.tokens30d > 0
              return (
                <div
                  key={p.providerId}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-lg border border-[var(--border)] bg-[var(--bg2)]"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">
                      {p.providerLabel || p.providerName}
                    </div>
                    <div className="text-xs font-mono text-[var(--muted)] truncate">
                      {p.providerName}
                    </div>
                    <div className="text-xs font-sans text-amber-200/90 mt-1">
                      30d: <span className="font-mono">{fmtTokens(p.tokens30d)}</span> tok ·{' '}
                      {tokenQuotaOnly ? (
                        <span className="text-[var(--muted)]">No $/1M · Token Quota ready</span>
                      ) : (
                        <span className="font-mono">{fmtUsd(p.realCostUsd30d)}</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openCreate(p.providerId, tokenQuotaOnly ? 'token_quota' : 'usd_budget')
                    }
                    className="btn-ghost shrink-0 inline-flex items-center gap-1 text-xs py-1.5 px-3 border-amber-500/30 text-amber-200 hover:bg-amber-500/15 hover:border-amber-400/50"
                  >
                    <Plus size={13} />
                    <span>Add Stock</span>
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Configured Budgets */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h3 className="m-0 text-base font-sans font-semibold text-white">
            Configured Stock &amp; Budgets ({budgets.length})
          </h3>
        </div>

        {budgets.length === 0 ? (
          <Panel className="hover:!transform-none">
            <EmptyState>
              <div className="space-y-3">
                <p className="m-0 text-sm text-slate-300 font-sans">
                  No upstream provider budgets configured yet.
                </p>
                <button
                  type="button"
                  className="btn-primary inline-flex items-center gap-1.5 text-xs py-2 px-4"
                  onClick={() => openCreate(null)}
                >
                  <Plus size={14} />
                  <span>Add First Budget</span>
                </button>
              </div>
            </EmptyState>
          </Panel>
        ) : (
          <div className="space-y-5">
            {budgets.map((b) => {
              const clampedPct = Math.max(0, Math.min(100, b.usedPct))
              const isTokenQuota = b.budgetType === 'token_quota'
              const capTokens = Number(b.tokenQuota)
              const capUsd = b.budgetCents / 100

              return (
                <Panel
                  key={b.id}
                  className={`hover:!transform-none ${!b.active ? 'opacity-75' : ''}`}
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-[var(--border)]">
                    <div className="space-y-2 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="m-0 text-base font-bold text-white font-sans">{b.label}</h4>
                        <Badge tone="info">{b.providerLabel || b.providerName}</Badge>
                        {b.modelCode ? (
                          <Badge tone="purple">{b.modelCode}</Badge>
                        ) : (
                          <Badge tone="default">All provider models</Badge>
                        )}
                        <Badge tone="default">
                          {isTokenQuota ? 'Token Quota' : 'USD Budget'}
                        </Badge>
                        <Badge tone="default">{RESET_CYCLE_LABELS[b.resetCycle]}</Badge>
                        <Badge tone={b.active ? 'active' : 'default'} dot={b.active}>
                          {b.active ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>

                      <div className="text-xs font-mono text-[var(--muted)] flex items-center gap-3 flex-wrap">
                        <span>
                          Effective window:{' '}
                          <span className="text-slate-300">
                            {fmtUtcDate(b.effectiveWindowStart)} →{' '}
                            {fmtUtcDateTime(b.effectiveWindowEnd)}
                          </span>
                        </span>
                        {b.periodEnd && (
                          <>
                            <span>•</span>
                            <span>
                              Ends:{' '}
                              <span className="text-slate-300">{fmtUtcDate(b.periodEnd)}</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(b)}
                        className="btn-ghost inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
                      >
                        <Edit3 size={13} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(b)}
                        className="btn-ghost inline-flex items-center gap-1.5 text-xs py-1.5 px-3 text-rose-300 hover:text-rose-200 hover:border-rose-500/40"
                      >
                        <Trash2 size={13} />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>

                  {/* Utilization Progress & Summary */}
                  <div className="mt-4 space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-mono mb-1.5 flex-wrap">
                        <span className="text-slate-300">
                          {isTokenQuota ? (
                            <>
                              Used <strong className="text-white">{fmtTokens(b.usedTokens)}</strong>{' '}
                              of <strong className="text-white">{fmtTokens(capTokens)}</strong>{' '}
                              tokens ({fmtPct(b.usedPct)})
                            </>
                          ) : (
                            <>
                              Spent{' '}
                              <strong className="text-white">{fmtUsd(b.usedRealCostUsd)}</strong> of{' '}
                              <strong className="text-white">{fmtUsd(capUsd)}</strong> (
                              {fmtPct(b.usedPct)})
                            </>
                          )}
                        </span>
                        <span className="text-emerald-300 font-semibold">
                          {isTokenQuota
                            ? `Remaining: ${fmtTokens(b.remainingTokens)} tokens`
                            : `Remaining: ${fmtUsd(b.remainingUsd)}`}
                        </span>
                      </div>

                      <div
                        className="h-2.5 w-full rounded-full bg-white/5 border border-white/10 overflow-hidden"
                        role="progressbar"
                        aria-valuenow={Math.round(clampedPct)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${b.label} utilization`}
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${progressToneClass(clampedPct)}`}
                          style={{ width: `${clampedPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div className="p-3 rounded-lg bg-[rgba(3,5,7,0.45)] border border-[var(--border)]">
                        <div className="text-[11px] font-mono uppercase text-[var(--muted)]">
                          Used in Cycle
                        </div>
                        <div className="text-sm font-mono font-bold text-white mt-1">
                          {isTokenQuota
                            ? `${fmtTokens(b.usedTokens)} tok`
                            : fmtUsd(b.usedRealCostUsd)}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {isTokenQuota
                            ? `${fmtCredits(b.usedCredits)} cr · ${fmtUsd(b.usedRealCostUsd)}`
                            : `${fmtTokens(b.usedTokens)} tok · ${fmtCredits(b.usedCredits)} cr`}
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-[rgba(3,5,7,0.45)] border border-[var(--border)]">
                        <div className="text-[11px] font-mono uppercase text-[var(--muted)]">
                          {isTokenQuota ? 'Remaining Tokens' : 'Est. Tokens Left'}
                        </div>
                        <div className="text-sm font-mono font-bold text-white mt-1">
                          {fmtTokens(
                            isTokenQuota ? b.remainingTokens : b.estimatedRemainingTokens,
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {isTokenQuota
                            ? 'Quota remainder'
                            : b.estimatedRemainingTokens === null
                              ? b.models.length === 0
                                ? 'No models on provider'
                                : 'Set model costs to estimate'
                              : 'Weighted by model mix'}
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-[rgba(3,5,7,0.45)] border border-[var(--border)]">
                        <div className="text-[11px] font-mono uppercase text-[var(--muted)]">
                          Est. Rayu Credits Left
                        </div>
                        <div className="text-sm font-mono font-bold text-white mt-1">
                          {fmtCredits(b.estimatedRemainingCredits)}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {b.estimatedRemainingCredits === null
                            ? b.models.length === 0
                              ? 'Add models to estimate'
                              : 'Set model costs to estimate'
                            : 'Equivalent user credit pool'}
                        </div>
                      </div>

                      <div className="p-3 rounded-lg bg-[rgba(3,5,7,0.45)] border border-[var(--border)]">
                        <div className="text-[11px] font-mono uppercase text-[var(--muted)]">
                          {isTokenQuota ? 'Effective $/1M' : 'Remaining USD'}
                        </div>
                        <div className="text-sm font-mono font-bold text-white mt-1">
                          {isTokenQuota
                            ? b.effectiveCostPer1MUsd !== null
                              ? `${fmtUsd(b.effectiveCostPer1MUsd)}/1M`
                              : '—'
                            : fmtUsd(b.remainingUsd)}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {isTokenQuota
                            ? b.planCostCents > 0
                              ? `${fmtUsd(b.planCostCents / 100)} flat plan`
                              : 'No flat plan cost set'
                            : `Cap ${fmtUsd(capUsd)}`}
                        </div>
                      </div>
                    </div>

                    {b.notes && (
                      <p className="m-0 text-xs text-slate-400 font-sans bg-white/[0.02] border border-white/5 rounded-lg px-3 py-2">
                        {b.notes}
                      </p>
                    )}

                    {/* Nested Per-Model Capacity Table (collapsible for multi-model providers) */}
                    {(() => {
                      const modelsOpen =
                        expandedModels[b.id] ?? b.models.length <= 3
                      return (
                        <div className="pt-1">
                          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedModels((prev) => ({
                                  ...prev,
                                  [b.id]: !modelsOpen,
                                }))
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-[var(--text)] hover:text-white cursor-pointer"
                            >
                              {modelsOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                              <span>Per-model capacity ({b.models.length})</span>
                            </button>
                            <span className="text-xs font-sans text-[var(--muted)]">
                              If 100% of remaining stock goes to one model
                            </span>
                          </div>

                          {modelsOpen && (
                            b.models.length === 0 ? (
                              <div className="text-xs font-sans text-[var(--muted)] py-3 px-3 rounded-lg border border-[var(--border)] bg-[var(--bg3)]">
                                No hosted models currently routed through this provider.
                              </div>
                            ) : (
                              <TableScroll>
                                <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg3)]">
                                  <table className="w-full text-left text-xs font-sans tabular-nums m-0 border-0 bg-transparent">
                                    <thead>
                                      <tr className="border-b border-[var(--border)] bg-white/[0.02]">
                                        <th className="py-2.5 px-3">Model</th>
                                        <th className="py-2.5 px-3 text-right">Blended cost / 1M</th>
                                        <th className="py-2.5 px-3 text-right">Credits / 1M</th>
                                        <th className="py-2.5 px-3 text-right">Used in cycle</th>
                                        <th className="py-2.5 px-3 text-right">Tokens left</th>
                                        <th className="py-2.5 px-3 text-right">Credits covered</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--border)]">
                                      {b.models.map((m) => (
                                        <tr key={m.code} className="hover:bg-white/[0.02]">
                                          <td className="py-2 px-3">
                                            <div className="text-white font-medium font-sans">
                                              {m.label || m.code}
                                            </div>
                                            <div className="text-xs font-mono text-[var(--muted)]">{m.code}</div>
                                          </td>
                                          <td className="py-2 px-3 text-right">
                                            {m.blendedCostUsdPer1M !== null ? (
                                              <span className="text-slate-200">
                                                {fmtUsd(m.blendedCostUsdPer1M)}
                                              </span>
                                            ) : (
                                              <span className="text-amber-300">Cost unknown</span>
                                            )}
                                          </td>
                                          <td className="py-2 px-3 text-right text-slate-200">
                                            {fmtCredits(m.blendedCreditsPer1M)}
                                          </td>
                                          <td className="py-2 px-3 text-right text-slate-300">
                                            {fmtTokens(m.usedTokensInWindow)}
                                          </td>
                                          <td className="py-2 px-3 text-right text-sky-300 font-semibold">
                                            {fmtTokens(m.availableTokens)}
                                          </td>
                                          <td className="py-2 px-3 text-right text-emerald-300 font-semibold">
                                            {fmtCredits(m.availableCredits)}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </TableScroll>
                            )
                          )}
                        </div>
                      )
                    })()}
                  </div>
                </Panel>
              )
            })}
          </div>
        )}
      </div>

      <BudgetDialog
        open={dialogOpen}
        budget={editingBudget}
        initialProviderId={prefillProviderId}
        initialBudgetType={prefillBudgetType}
        providers={providers}
        models={models}
        onClose={() => setDialogOpen(false)}
        onSaved={load}
      />

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Provider Budget"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.label}" (${deleteTarget.providerLabel || deleteTarget.providerName})? Historical usage records are kept, and this action is recorded in the admin audit log.`
            : ''
        }
        confirmLabel={deleting ? 'Deleting…' : 'Delete Budget'}
        tone="danger"
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          if (!deleting) setDeleteTarget(null)
        }}
      />
    </div>
  )
}
