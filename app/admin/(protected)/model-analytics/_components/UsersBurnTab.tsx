'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Eye,
  Flame,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import { UpstreamUsdCell, UserModelUsagePanel } from '@/components/admin/UserModelUsagePanel'
import {
  Badge,
  CardSkeleton,
  EmptyState,
  Field,
  Pagination,
  Panel,
  TableScroll,
  errorText,
  statusTone,
} from '@/components/admin/ui'
import { useAdmin } from '../../../AdminProvider'
import { type HostedModel, readPlanList } from '../../../types'
import {
  type AnalyticsFilterState,
  buildAnalyticsQuery,
  fmtCredits,
  fmtPct,
  fmtSignedCredits,
  fmtTokens,
  fmtUsd,
  resolveUserMarginDisplay,
} from './format'
import type { UsersAnalyticsResponse } from './types'

type UserBurnSortKey =
  | 'realCostUsd_desc'
  | 'netMargin_asc'
  | 'credits_desc'
  | 'tokens_desc'
  | 'cacheHitRate_asc'
  | 'requests_desc'

const USER_SORT_OPTIONS: Array<{
  key: UserBurnSortKey
  label: string
  sort: 'realCostUsd' | 'netMargin' | 'credits' | 'tokens' | 'cacheHitRate' | 'requests'
  dir: 'asc' | 'desc'
}> = [
  { key: 'realCostUsd_desc', label: 'Highest USD Burn', sort: 'realCostUsd', dir: 'desc' },
  { key: 'netMargin_asc', label: 'Worst Net Margin', sort: 'netMargin', dir: 'asc' },
  { key: 'credits_desc', label: 'Highest Credits', sort: 'credits', dir: 'desc' },
  { key: 'tokens_desc', label: 'Highest Tokens', sort: 'tokens', dir: 'desc' },
  { key: 'cacheHitRate_asc', label: 'Lowest Cache Hit %', sort: 'cacheHitRate', dir: 'asc' },
  { key: 'requests_desc', label: 'Most Requests', sort: 'requests', dir: 'desc' },
]

const PAGE_SIZE = 25

/**
 * Tab 2 (Users & Burn): Paginated per-user burn, cache efficiency, plan/PAYG
 * position, and net margin table with debounced search, loss-making filter chip,
 * and a right-side slide-over inspector drawer.
 */
export function UsersBurnTab({
  filters,
  refreshTick = 0,
}: {
  filters: AnalyticsFilterState
  refreshTick?: number
}) {
  const { apiFetch, token } = useAdmin()

  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [planCode, setPlanCode] = useState('')
  const [modelCode, setModelCode] = useState('')
  const [onlyLossMaking, setOnlyLossMaking] = useState(false)
  const [sortOptionKey, setSortOptionKey] = useState<UserBurnSortKey>('realCostUsd_desc')

  const [plans, setPlans] = useState<Array<{ code: string; name: string }>>([])
  const [models, setModels] = useState<HostedModel[]>([])

  const [data, setData] = useState<UsersAnalyticsResponse | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [selectedUser, setSelectedUser] = useState<{
    userId: number
    email: string | null
    displayName: string | null
  } | null>(null)

  const reqSeqRef = useRef(0)
  const drawerRef = useRef<HTMLDivElement>(null)

  // Debounce search input by 300ms
  useEffect(() => {
    const trimmed = searchInput.trim()
    if (trimmed === debouncedSearch) return
    const id = setTimeout(() => setDebouncedSearch(trimmed), 300)
    return () => clearTimeout(id)
  }, [searchInput, debouncedSearch])

  const baseFilterQuery = useMemo(() => buildAnalyticsQuery(filters), [filters])
  const filterKey = `${baseFilterQuery}|${debouncedSearch}|${planCode}|${modelCode}|${onlyLossMaking}|${sortOptionKey}`

  // Key page state to active filterKey so any filter change lands on page 1 on the same render.
  const [pageState, setPageState] = useState<{ key: string; page: number }>({
    key: filterKey,
    page: 1,
  })
  const page = pageState.key === filterKey ? pageState.page : 1

  const activeSort = useMemo(
    () => USER_SORT_OPTIONS.find((s) => s.key === sortOptionKey) ?? USER_SORT_OPTIONS[0],
    [sortOptionKey],
  )

  const query = useMemo(
    () =>
      buildAnalyticsQuery(filters, {
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        planCode: planCode || undefined,
        modelCode: modelCode || undefined,
        onlyLossMaking: onlyLossMaking ? 'true' : undefined,
        sort: activeSort.sort,
        dir: activeSort.dir,
      }),
    [filters, page, debouncedSearch, planCode, modelCode, onlyLossMaking, activeSort],
  )

  // Load plan & model dropdown metadata once on mount
  useEffect(() => {
    if (!token) return
    let cancelled = false
    void (async () => {
      try {
        const [plansRes, modelsRes] = await Promise.all([
          apiFetch('/admin/plans', { cache: 'no-store' }),
          apiFetch('/admin/models', { cache: 'no-store' }),
        ])
        if (cancelled) return
        if (plansRes.ok) {
          const list = readPlanList(await plansRes.json()).map((p) => ({
            code: p.code,
            name: p.name,
          }))
          if (!list.some((p) => p.code === 'free')) {
            list.unshift({ code: 'free', name: 'Free' })
          }
          setPlans(list)
        }
        if (modelsRes.ok) {
          const modelList = (await modelsRes.json()) as HostedModel[]
          setModels([...modelList].sort((a, b) => a.code.localeCompare(b.code)))
        }
      } catch {
        // Dropdown options are non-critical; table still renders without them.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [apiFetch, token])

  const load = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setLoading(true)
    setError(null)
    try {
      const res = await apiFetch(`/admin/model-analytics/users?${query}`, {
        cache: 'no-store',
      })
      if (seq !== reqSeqRef.current) return
      if (!res.ok) {
        setError(await errorText(res))
        return
      }
      const payload = (await res.json()) as UsersAnalyticsResponse
      if (seq !== reqSeqRef.current) return
      setData(payload)
    } catch (err) {
      if (seq !== reqSeqRef.current) return
      setError(err instanceof Error ? err.message : 'Failed to load user burn analytics')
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

  if (!loaded && !data) {
    return (
      <div className="space-y-6">
        <CardSkeleton rows={2} />
        <CardSkeleton rows={8} />
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="card bg-[rgba(255,51,102,0.05)] border border-[rgba(255,51,102,0.3)] rounded-xl p-6">
        <div className="flex items-center gap-2 mb-2 text-[var(--red)]">
          <AlertTriangle size={18} />
          <h3 className="m-0 font-sans font-bold text-base">Failed to load users &amp; burn</h3>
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

  const items = data?.items ?? []
  const lossMakingCount = data?.lossMakingCount ?? 0
  const windowDays = data?.window.windowDays ?? null

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="card p-5 rounded-xl border border-[var(--border)] bg-[var(--bg2)] space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3 items-end">
          <div className="xl:col-span-4">
            <Field label="Search User">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)] pointer-events-none"
                />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setDebouncedSearch(searchInput.trim())
                  }}
                  placeholder="Email, display name, or user ID…"
                  aria-label="Search user by email, name, or ID"
                  className="admin-input w-full pl-9 pr-8 py-2 text-xs font-mono"
                />
                {searchInput && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchInput('')
                      setDebouncedSearch('')
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-white cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>
            </Field>
          </div>

          <div className="xl:col-span-2">
            <Field label="Plan">
              <select
                value={planCode}
                onChange={(e) => setPlanCode(e.target.value)}
                aria-label="Filter by plan"
                className="admin-select w-full py-2 text-xs font-mono"
              >
                <option value="">All Plans</option>
                {plans.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="xl:col-span-3">
            <Field label="Model">
              <select
                value={modelCode}
                onChange={(e) => setModelCode(e.target.value)}
                aria-label="Filter by model"
                className="admin-select w-full py-2 text-xs font-mono"
              >
                <option value="">All Models</option>
                {models.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.label ? `${m.label} (${m.code})` : m.code}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="xl:col-span-3">
            <Field label="Sort By">
              <select
                value={sortOptionKey}
                onChange={(e) => setSortOptionKey(e.target.value as UserBurnSortKey)}
                aria-label="Sort users"
                className="admin-select w-full py-2 text-xs font-mono"
              >
                {USER_SORT_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-[var(--border)]">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              aria-pressed={onlyLossMaking}
              onClick={() => setOnlyLossMaking((v) => !v)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors cursor-pointer ${
                onlyLossMaking
                  ? 'bg-[rgba(255,51,102,0.14)] text-rose-200 border-[rgba(255,51,102,0.45)] font-semibold'
                  : 'bg-white/[0.03] text-slate-300 border-white/10 hover:text-white hover:border-white/20'
              }`}
            >
              <Flame size={13} className={onlyLossMaking ? 'text-[var(--red)]' : 'text-amber-300'} />
              <span>Loss-Making Only</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                  lossMakingCount > 0
                    ? 'bg-[rgba(255,51,102,0.2)] text-rose-200'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {lossMakingCount.toLocaleString()}
              </span>
            </button>

            {(debouncedSearch || planCode || modelCode || onlyLossMaking) && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('')
                  setDebouncedSearch('')
                  setPlanCode('')
                  setModelCode('')
                  setOnlyLossMaking(false)
                }}
                className="text-xs font-mono text-[var(--muted)] hover:text-white underline underline-offset-2 cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-[var(--muted)]">
            {loading && (
              <span className="inline-flex items-center gap-1 text-slate-300">
                <RefreshCw size={11} className="animate-spin" />
                Updating
              </span>
            )}
            <span>
              <strong className="text-white">{(data?.total ?? 0).toLocaleString()}</strong> active user
              {data?.total === 1 ? '' : 's'} in window
            </span>
          </div>
        </div>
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

      {/* Paginated User Burn Table */}
      <Panel
        title={`Per-User Burn & Margin (${data?.total ?? 0})`}
        subtitle="Click any row to open the detailed model & daily burn drawer"
        className="hover:!transform-none"
      >
        {items.length === 0 ? (
          <EmptyState>
            {onlyLossMaking
              ? 'No loss-making users match the current filters.'
              : 'No user usage recorded for the selected filters.'}
          </EmptyState>
        ) : (
          <TableScroll>
            <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[rgba(3,5,7,0.5)]">
              <table className="w-full text-left text-xs font-mono m-0 border-0 bg-transparent">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-white/[0.02] text-[11px] uppercase text-[var(--muted)]">
                    <th className="py-2.5 px-3">User</th>
                    <th className="py-2.5 px-3">Plan</th>
                    <th className="py-2.5 px-3">Most-Used Model</th>
                    <th className="py-2.5 px-3 text-right">Tokens</th>
                    <th className="py-2.5 px-3 text-right">Credits (Before → After)</th>
                    <th className="py-2.5 px-3 text-right">Upstream USD (Before → After)</th>
                    <th className="py-2.5 px-3 text-right">Net Margin</th>
                    <th className="py-2.5 px-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {items.map((row) => {
                    const margin = resolveUserMarginDisplay({
                      requests: row.requests,
                      beforeCacheUsd: row.beforeCacheUsd,
                      afterCacheUsd: row.afterCacheUsd,
                      planPriceUsd: row.planPriceUsd,
                      collectedInWindowUsd: row.collectedInWindowUsd,
                      netMarginVsPlanUsd: row.netMarginVsPlanUsd,
                      netMarginVsCollectedUsd: row.netMarginVsCollectedUsd,
                      windowDays,
                    })

                    return (
                      <tr
                        key={row.userId}
                        onClick={() =>
                          setSelectedUser({
                            userId: row.userId,
                            email: row.email,
                            displayName: row.displayName,
                          })
                        }
                        className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                      >
                        <td className="py-2.5 px-3 align-top">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-white font-semibold font-sans text-sm">
                              {row.displayName || row.email || `User #${row.userId}`}
                            </span>
                            {row.status !== 'active' && (
                              <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5 truncate max-w-[220px]">
                            {row.email ?? 'No email'} · #{row.userId}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {row.requests.toLocaleString()} req
                            {row.failures > 0 ? ` (${row.failures.toLocaleString()} err)` : ''}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className="text-white font-semibold font-sans">
                              {row.planName}
                            </span>
                            <span className="text-slate-400">
                              {row.planPriceUsd > 0 ? `${fmtUsd(row.planPriceUsd)}/mo` : 'Free'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {row.periodAllocatedCredits !== null
                              ? `Period: ${fmtCredits(row.periodUsedCredits ?? 0)} / ${fmtCredits(row.periodAllocatedCredits)} cr`
                              : `Collected: ${fmtUsd(row.collectedInWindowUsd)}`}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            PAYG: {fmtCredits(row.paygBalanceCredits)} cr
                          </div>
                        </td>

                        <td className="py-2.5 px-3 align-top whitespace-nowrap">
                          {row.topModelCode ? (
                            <>
                              <div className="text-white font-semibold">{row.topModelCode}</div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                {fmtPct(row.topModelSharePct)} share · {row.distinctModels} model
                                {row.distinctModels === 1 ? '' : 's'}
                              </div>
                            </>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>

                        <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                          <div className="text-white font-semibold">
                            {fmtTokens(row.totalTokens)}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Read {fmtTokens(row.cachedReadTokens)}
                          </div>
                          <div
                            className={`text-[11px] font-semibold ${
                              row.cacheHitRatePct >= 50
                                ? 'text-emerald-300'
                                : row.cacheHitRatePct >= 25
                                  ? 'text-sky-300'
                                  : 'text-slate-400'
                            }`}
                          >
                            Hit {fmtPct(row.cacheHitRatePct)}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                          <div className="text-slate-300">
                            {fmtCredits(row.beforeCacheCredits)} →{' '}
                            <span className="text-white font-semibold">
                              {fmtCredits(row.afterCacheCredits)}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Plan {fmtCredits(row.subscriptionCredits)} · PAYG{' '}
                            {fmtCredits(row.paygCredits)}
                          </div>
                          <div className="text-[11px]">
                            <span className="text-slate-500">
                              Team {fmtCredits(row.teamPoolCredits)}
                            </span>
                            {' · '}
                            <span
                              className={
                                row.shortfallCredits > 0
                                  ? 'text-rose-300 font-semibold'
                                  : 'text-slate-500'
                              }
                            >
                              Shortfall {fmtCredits(row.shortfallCredits)}
                            </span>
                            {row.cacheSavedCredits !== 0 && (
                              <span className="text-emerald-300/90">
                                {' '}
                                · Saved {fmtSignedCredits(row.cacheSavedCredits)}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                          <UpstreamUsdCell
                            beforeCacheUsd={row.beforeCacheUsd}
                            afterCacheUsd={row.afterCacheUsd}
                            cacheSavedUsd={row.cacheSavedUsd}
                            requests={row.requests}
                            unknownSubtext={
                              row.beforeCacheUsd === null && row.afterCacheUsd === 0
                                ? 'No provider cost'
                                : (row.modelsWithMissingCost ?? 0) > 0
                                  ? `Savings unknown (+${row.modelsWithMissingCost} unpriced)`
                                  : 'Savings unknown'
                            }
                          />
                          {row.beforeCacheUsd !== null && (row.modelsWithMissingCost ?? 0) > 0 && (
                            <div className="text-[11px] text-amber-300/90 mt-0.5">
                              (+{row.modelsWithMissingCost} unpriced)
                            </div>
                          )}
                        </td>

                        <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                          {margin.unknown ? (
                            <div>
                              <div className="text-amber-300 font-semibold">Cost unknown</div>
                              <div className="text-[11px] text-slate-500">No provider cost</div>
                            </div>
                          ) : (
                            <div>
                              <div
                                className={
                                  row.isLossMaking
                                    ? 'text-[var(--red)] font-bold'
                                    : margin.primaryUsd >= 0
                                      ? 'text-emerald-300 font-semibold'
                                      : 'text-amber-300 font-semibold'
                                }
                              >
                                {fmtUsd(margin.primaryUsd)}
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                {margin.primaryLabel}
                                {row.isLossMaking && (
                                  <span className="text-rose-300 font-semibold"> · Loss</span>
                                )}
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="py-2.5 px-3 text-right align-top whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedUser({
                                userId: row.userId,
                                email: row.email,
                                displayName: row.displayName,
                              })
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono text-[var(--text)] bg-white/5 hover:bg-white/10 hover:text-[var(--green)] border border-[var(--border)] transition-colors cursor-pointer"
                          >
                            <Eye size={12} />
                            <span>Inspect</span>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </TableScroll>
        )}

        {data && (
          <Pagination
            page={page}
            pageSize={data.pageSize}
            total={data.total}
            onPage={(nextPage) => setPageState({ key: filterKey, page: nextPage })}
          />
        )}
      </Panel>

      {/* Right-Side Slide-Over Inspector Drawer */}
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
                    {selectedUser.displayName ||
                      selectedUser.email ||
                      `User #${selectedUser.userId}`}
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold text-[var(--green)] bg-[rgba(0,255,136,0.1)] hover:bg-[rgba(0,255,136,0.16)] border border-[rgba(0,255,136,0.3)] transition-colors"
                >
                  <span>Open Full User Profile</span>
                  <ArrowUpRight size={13} />
                </Link>
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  aria-label="Close user inspector"
                  className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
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