'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Download,
  Eye,
  Flame,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import { UserModelUsagePanel } from '@/components/admin/UserModelUsagePanel'
import {
  Badge,
  CardSkeleton,
  EmptyState,
  Field,
  Pagination,
  TableScroll,
  errorText,
  statusTone,
} from '@/components/admin/ui'
import { useAdmin } from '../../../AdminProvider'
import type { HostedModel } from '../../../types'
import { AnalyticsFilterBar, type WindowTabFilterProps } from './FilterBar'
import {
  buildAnalyticsQuery,
  downloadCsv,
  fmtCredits,
  fmtTokens,
  fmtUsd,
  resolveUserMarginDisplay,
} from './format'
import type { UsersAnalyticsResponse } from './types'

type UserBurnSortKey =
  | 'realCostUsd_desc'
  | 'remainingCredits_desc'
  | 'totalCredits_desc'
  | 'netMargin_asc'
  | 'credits_desc'
  | 'tokens_desc'
  | 'cacheHitRate_asc'
  | 'requests_desc'

const USER_SORT_OPTIONS: Array<{
  key: UserBurnSortKey
  label: string
  sort:
    | 'realCostUsd'
    | 'remainingCredits'
    | 'totalCredits'
    | 'netMargin'
    | 'credits'
    | 'tokens'
    | 'cacheHitRate'
    | 'requests'
  dir: 'asc' | 'desc'
}> = [
  { key: 'realCostUsd_desc', label: 'Highest USD Burn', sort: 'realCostUsd', dir: 'desc' },
  {
    key: 'remainingCredits_desc',
    label: 'Most Remaining Credits',
    sort: 'remainingCredits',
    dir: 'desc',
  },
  { key: 'totalCredits_desc', label: 'Highest Total Credits', sort: 'totalCredits', dir: 'desc' },
  { key: 'netMargin_asc', label: 'Worst Net Margin', sort: 'netMargin', dir: 'asc' },
  { key: 'credits_desc', label: 'Highest Credits Used', sort: 'credits', dir: 'desc' },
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
  filterBar,
  refreshTick = 0,
}: {
  filterBar: WindowTabFilterProps
  refreshTick?: number
}) {
  const { apiFetch, token } = useAdmin()
  const { filters } = filterBar

  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [modelCode, setModelCode] = useState('')
  const [onlyLossMaking, setOnlyLossMaking] = useState(false)
  const [sortOptionKey, setSortOptionKey] = useState<UserBurnSortKey>('realCostUsd_desc')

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
  const filterKey = `${baseFilterQuery}|${debouncedSearch}|${modelCode}|${onlyLossMaking}|${sortOptionKey}`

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
        modelCode: modelCode || undefined,
        onlyLossMaking: onlyLossMaking ? 'true' : undefined,
        sort: activeSort.sort,
        dir: activeSort.dir,
      }),
    [filters, page, debouncedSearch, modelCode, onlyLossMaking, activeSort],
  )

  // Load model dropdown metadata once on mount.
  useEffect(() => {
    if (!token) return
    let cancelled = false
    void (async () => {
      try {
        const modelsRes = await apiFetch('/admin/models', { cache: 'no-store' })
        if (cancelled) return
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
      <div className="space-y-5">
        <AnalyticsFilterBar {...filterBar} />
        <CardSkeleton rows={2} />
        <CardSkeleton rows={8} />
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="space-y-5">
        <AnalyticsFilterBar {...filterBar} />
        <div className="card bg-[rgba(244,107,125,0.06)] border border-[rgba(244,107,125,0.3)] rounded-xl p-6">
          <div className="flex items-center gap-2 mb-2 text-[var(--red)]">
            <AlertTriangle size={18} />
            <h3 className="m-0 font-sans font-bold text-base">Failed to load users &amp; profit</h3>
          </div>
          <p className="text-sm opacity-80 mb-4 font-mono">{error}</p>
          <button
            type="button"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-sans border border-white/10 transition-colors cursor-pointer"
            onClick={() => void load()}
          >
            <RefreshCw size={12} />
            <span>Retry</span>
          </button>
        </div>
      </div>
    )
  }

  const items = data?.items ?? []
  const lossMakingCount = data?.lossMakingCount ?? 0
  const windowDays = data?.window.windowDays ?? null

  return (
    <div className="space-y-5">
      <AnalyticsFilterBar {...filterBar} />

      {/* User Search & Filters */}
      <div className="card p-4 rounded-xl border border-[var(--border)] bg-[var(--bg2)] space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3 items-end">
          <div className="xl:col-span-6">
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
                  className="admin-input w-full !pl-9 pr-8 py-2 text-xs font-sans"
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

          <div className="xl:col-span-3">
            <Field label="Model">
              <select
                value={modelCode}
                onChange={(e) => setModelCode(e.target.value)}
                aria-label="Filter by model"
                className="admin-select w-full py-2 text-[13px] font-sans"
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
                className="admin-select w-full py-2 text-[13px] font-sans"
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
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              aria-pressed={onlyLossMaking}
              onClick={() => setOnlyLossMaking((v) => !v)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] font-sans border transition-colors cursor-pointer ${
                onlyLossMaking
                  ? 'bg-[rgba(255,51,102,0.14)] text-rose-200 border-[rgba(255,51,102,0.45)] font-semibold'
                  : 'bg-white/[0.03] text-slate-200 border-white/10 hover:text-white hover:border-white/20'
              }`}
            >
              <Flame size={14} className={onlyLossMaking ? 'text-[var(--red)]' : 'text-amber-300'} />
              <span>Loss-Making Only</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-xs font-bold ${
                  lossMakingCount > 0
                    ? 'bg-[rgba(255,51,102,0.2)] text-rose-200'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {lossMakingCount.toLocaleString()}
              </span>
            </button>

            {(debouncedSearch || modelCode || onlyLossMaking) && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('')
                  setDebouncedSearch('')
                  setModelCode('')
                  setOnlyLossMaking(false)
                }}
                className="text-xs font-sans text-slate-300 hover:text-white underline underline-offset-2 cursor-pointer"
              >
                Clear filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs font-sans text-slate-300 flex-wrap">
            {loading && (
              <span className="inline-flex items-center gap-1 text-slate-300">
                <RefreshCw size={11} className="animate-spin" />
                Updating
              </span>
            )}
            <span>
              <strong className="text-white">{(data?.total ?? 0).toLocaleString()}</strong>{' '}
              {data?.total === 1 ? 'user' : 'users'} ·{' '}
              <span className="text-[var(--muted)]">
                {data?.totals ? 'All matching' : 'On this page'}:
              </span>{' '}
              <strong className="font-mono text-[#bda2ff]">
                {fmtTokens(
                  data?.totals?.remainingCredits ??
                    items.reduce((sum, u) => sum + (u.remainingCredits ?? u.paygBalanceCredits ?? 0), 0),
                )}
              </strong>{' '}
              /{' '}
              <span className="font-mono text-white">
                {fmtTokens(
                  data?.totals?.totalCredits ??
                    items.reduce((sum, u) => sum + (u.totalCredits ?? u.periodAllocatedCredits ?? 0), 0),
                )}
              </span>{' '}
              cr left
              {data?.totals && (
                <>
                  {' · '}
                  <strong className="font-mono text-white">
                    {fmtTokens(data.totals.totalTokens)}
                  </strong>{' '}
                  tok ·{' '}
                  <strong className="font-mono text-amber-300">
                    {fmtUsd(data.totals.afterCacheUsd)}
                  </strong>
                </>
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                downloadCsv(
                  `rayu-users-compute-${filters.preset}.csv`,
                  [
                    'User ID',
                    'Display Name',
                    'Email',
                    'Plan',
                    'Top Model',
                    'Requests',
                    'Total Tokens',
                    'Credits Deducted',
                    'Remaining Credits',
                    'Total Credits',
                    'Provider Cost USD',
                    'Net Margin USD',
                  ],
                  items.map((u) => [
                    u.userId,
                    u.displayName ?? '',
                    u.email ?? '',
                    u.planName,
                    u.topModelCode ?? '',
                    u.requests,
                    u.totalTokens,
                    Number(u.creditsDeducted.toFixed(4)),
                    Number((u.remainingCredits ?? 0).toFixed(4)),
                    Number((u.totalCredits ?? 0).toFixed(4)),
                    Number(u.afterCacheUsd.toFixed(4)),
                    Number(u.netMarginVsPlanUsd.toFixed(4)),
                  ]),
                )
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-sans text-slate-200 bg-white/5 hover:bg-white/10 border border-[var(--border)] cursor-pointer"
            >
              <Download size={12} aria-hidden="true" />
              <span>CSV</span>
            </button>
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
      <div className="space-y-3">
        <div>
          <h3 className="m-0 text-base font-sans font-semibold text-white">
            Users ({data?.total ?? 0})
          </h3>
          <p className="m-0 mt-0.5 text-xs text-[var(--muted)] font-sans">
            Counts each user’s total credits vs. remaining credits · Click any row for daily
            breakdown
          </p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)]">
            <EmptyState>
              {onlyLossMaking
                ? 'No loss-making users match the current filters.'
                : 'No user usage recorded for the selected filters.'}
            </EmptyState>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] overflow-hidden">
            <TableScroll>
              <table className="w-full text-left text-sm font-sans tabular-nums m-0 border-0 bg-transparent">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-white/[0.02] text-xs font-medium whitespace-nowrap">
                    <th className="py-3 px-3">User</th>
                    <th className="py-3 px-3">Plan</th>
                    <th className="py-3 px-3">Top Model Used</th>
                    <th className="py-3 px-3 text-right">Total Credits</th>
                    <th className="py-3 px-3 text-right">Remaining Credits</th>
                    <th className="py-3 px-3 text-right">Used in Window</th>
                    <th className="py-3 px-3 text-right">Provider Cost</th>
                    <th className="py-3 px-3 text-right">Net Profit</th>
                    <th className="py-3 px-3 text-right" aria-label="Details" />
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
                        <td className="py-3 px-3 align-top max-w-[210px]">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-white font-semibold truncate">
                              {row.displayName || row.email || `User #${row.userId}`}
                            </span>
                            {row.status !== 'active' && (
                              <Badge tone={statusTone(row.status)}>{row.status}</Badge>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5 truncate">
                            {row.email ?? `#${row.userId}`} · {row.requests.toLocaleString()} req
                          </div>
                        </td>

                        <td className="py-3 px-3 align-top whitespace-nowrap">
                          <div className="text-white font-semibold">{row.planName}</div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            {row.planPriceUsd > 0 ? `${fmtUsd(row.planPriceUsd)}/mo` : 'Free'}
                            {row.paygBalanceCredits > 0
                              ? ` · PAYG ${fmtTokens(row.paygBalanceCredits)}`
                              : ''}
                          </div>
                        </td>

                        <td className="py-3 px-3 align-top max-w-[200px]">
                          {row.topModelCode ? (
                            <>
                              <div className="text-white font-semibold font-mono text-xs truncate">
                                {row.topModelCode}
                              </div>
                              <div className="text-xs text-[var(--muted)] mt-0.5 truncate">
                                {row.topModelSharePct.toFixed(0)}% of spend ·{' '}
                                {row.distinctModels} model{row.distinctModels === 1 ? '' : 's'}
                              </div>
                            </>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-right align-top whitespace-nowrap">
                          <div className="text-white font-semibold">
                            {fmtTokens(row.totalCredits ?? row.periodAllocatedCredits ?? 0)} credits
                          </div>
                          <div className="text-xs text-[var(--muted)] mt-0.5">
                            {row.periodAllocatedCredits !== null
                              ? `Plan ${fmtTokens(row.periodAllocatedCredits)}`
                              : 'Free'}
                            {row.paygBalanceCredits > 0
                              ? ` · PAYG ${fmtTokens(row.paygBalanceCredits)}`
                              : ''}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-right align-top whitespace-nowrap">
                          {(() => {
                            const total = row.totalCredits ?? row.periodAllocatedCredits ?? 0
                            const rem = row.remainingCredits ?? row.paygBalanceCredits ?? 0
                            const pctLeft = total > 0 ? Math.min(100, Math.round((rem / total) * 100)) : 0
                            return (
                              <>
                                <div className="text-[#bda2ff] font-semibold">
                                  {fmtTokens(rem)} credits
                                </div>
                                <div className="text-xs text-[var(--muted)] mt-0.5">
                                  {total > 0 ? `${pctLeft}% left` : 'No active quota'}
                                </div>
                                {total > 0 && (
                                  <div className="w-24 ml-auto h-1.5 rounded bg-white/10 overflow-hidden mt-1">
                                    <div
                                      className="h-full bg-[#895ef6] rounded"
                                      style={{ width: `${pctLeft}%` }}
                                    />
                                  </div>
                                )}
                              </>
                            )
                          })()}
                        </td>

                        <td className="py-3 px-3 text-right align-top whitespace-nowrap">
                          <div className="text-white font-semibold">
                            {fmtCredits(row.creditsDeducted)} deducted
                          </div>
                          <div className="text-xs text-[var(--muted)] mt-0.5">
                            {fmtTokens(row.totalTokens)} tok
                            {row.shortfallCredits > 0 && (
                              <span className="text-rose-300">
                                {' '}
                                · {fmtTokens(row.shortfallCredits)} short
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-right align-top whitespace-nowrap">
                          {row.afterCacheUsd > 0 || row.beforeCacheUsd !== null ? (
                            <>
                              <div className="text-white font-semibold">
                                {fmtUsd(row.afterCacheUsd)}
                              </div>
                              {row.cacheSavedUsd !== null && row.cacheSavedUsd > 0 && (
                                <div className="text-xs text-emerald-300/90 mt-0.5">
                                  Saved {fmtUsd(row.cacheSavedUsd)}
                                </div>
                              )}
                            </>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-right align-top whitespace-nowrap">
                          {margin.unknown ? (
                            <span className="text-slate-500">—</span>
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
                              <div className="text-xs text-[var(--muted)] mt-0.5">
                                {row.isLossMaking ? (
                                  <span className="text-rose-300 font-semibold">Loss-making</span>
                                ) : margin.primaryLabel === 'vs collected' ? (
                                  'vs payments'
                                ) : (
                                  'vs monthly plan'
                                )}
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-3 text-right align-top whitespace-nowrap">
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
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-sans font-medium text-slate-200 bg-white/5 hover:bg-white/10 hover:text-[var(--green)] border border-[var(--border)] transition-colors cursor-pointer"
                          >
                            <Eye size={13} />
                            <span>Inspect</span>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </TableScroll>
          </div>
        )}

        {data && (
          <Pagination
            page={page}
            pageSize={data.pageSize}
            total={data.total}
            onPage={(nextPage) => setPageState({ key: filterKey, page: nextPage })}
          />
        )}
      </div>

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
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold text-[var(--green)] bg-[rgba(137,94,246,0.1)] hover:bg-[rgba(137,94,246,0.16)] border border-[rgba(137,94,246,0.3)] transition-colors"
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