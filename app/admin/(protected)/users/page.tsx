'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  Field,
  Pagination,
  SectionHeader,
  Skeleton,
  TableScroll,
  errorText,
  fmtDate,
  statusTone,
  usd,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import { saveBlob } from '@/lib/download'
import { AdminUser, USER_SORTS, UserList, readPlanList } from '../../types'
import {
  Search,
  Download,
  CheckCircle2,
  PauseCircle,
  Ban,
  Eye,
  Loader2,
  X,
  Coins,
  Key,
} from 'lucide-react'

const STATUSES = ['all', 'active', 'suspended', 'banned', 'deleted'] as const
const ACTIVITY = ['all', 'active', 'inactive'] as const
const PAYING = [
  { value: 'all', label: 'all users' },
  { value: 'true', label: 'paying' },
  { value: 'false', label: 'free only' },
] as const

export default function UsersPage() {
  const { apiFetch, token, can } = useAdmin()
  const canExport = can('users.export')
  const canBulkStatus = can('users.delete')
  const [data, setData] = useState<UserList | null>(null)
  const [planCodes, setPlanCodes] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<(typeof STATUSES)[number]>('all')
  const [activity, setActivity] = useState<(typeof ACTIVITY)[number]>('all')
  const [plan, setPlan] = useState('all')
  const [paying, setPaying] = useState<string>('all')
  const [sort, setSort] = useState<string>('recent')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [bulk, setBulk] = useState<{ status: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [msg, setMsg] = useState('')

  /** The filter query string, shared by the list and the CSV export. */
  const filterParams = useCallback(() => {
    const qs = new URLSearchParams()
    if (query) qs.set('search', query)
    if (status !== 'all') qs.set('status', status)
    if (activity !== 'all') qs.set('activity', activity)
    if (plan !== 'all') qs.set('plan', plan)
    if (paying !== 'all') qs.set('hasPayments', paying)
    return qs
  }, [query, status, activity, plan, paying])

  const load = useCallback(async () => {
    const qs = filterParams()
    qs.set('page', String(page))
    qs.set('pageSize', '20')
    qs.set('sort', sort)
    const res = await apiFetch(`/admin/users?${qs.toString()}`)
    if (res.ok) setData((await res.json()) as UserList)
  }, [apiFetch, page, sort, filterParams])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  useEffect(() => {
    if (!token) return
    void (async () => {
      const res = await apiFetch('/admin/plans')
      if (res.ok) setPlanCodes(readPlanList(await res.json()).map((p) => p.code))
    })()
  }, [apiFetch, token])

  const visible: AdminUser[] = data?.items ?? []

  function resetPage<T>(setter: (v: T) => void) {
    return (v: T) => {
      setPage(1)
      setSelected(new Set())
      setter(v)
    }
  }

  function toggle(id: number) {
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  function toggleAll() {
    setSelected((s) =>
      s.size === visible.length ? new Set() : new Set(visible.map((u) => u.id)),
    )
  }

  async function applyBulk(newStatus: string) {
    setBusy(true)
    try {
      await apiFetch('/admin/users/bulk-status', {
        method: 'PATCH',
        body: JSON.stringify({ ids: [...selected], status: newStatus }),
      })
      setSelected(new Set())
      setBulk(null)
      await load()
    } finally {
      setBusy(false)
    }
  }

  async function exportCsv() {
    setExporting(true)
    setMsg('')
    try {
      const res = await apiFetch(`/admin/users/export.csv?${filterParams().toString()}`)
      if (!res.ok) {
        setMsg(`Export failed: ${await errorText(res)}`)
        return
      }
      const blob = await res.blob()
      saveBlob(blob, `rayu-users-${new Date().toISOString().slice(0, 10)}.csv`)
      setMsg('Export downloaded. Recorded in audit trail.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="User Management"
        subtitle="Search, moderate, inspect developer accounts, and review billing telemetry."
        actions={
          canExport ? (
            <button
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium text-[var(--text)] bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer disabled:opacity-50"
              onClick={exportCsv}
              disabled={exporting}
              title="Exports the current filter set as CSV"
            >
              {exporting ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Download size={13} />
              )}
              <span>{exporting ? 'Exporting…' : 'Export CSV'}</span>
            </button>
          ) : undefined
        }
      />

      {/* Filter Control Card */}
      <div className="card p-5 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--bg2)] shadow-sm">
        {/* Search row */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--muted)]">
              <Search size={15} />
            </div>
            <input
              className="admin-input w-full pl-9 pr-8 py-2 text-sm"
              placeholder="Search users by email, name, or account ID…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setPage(1)
                  setQuery(search)
                }
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setQuery('')
                  setPage(1)
                }}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--muted)] hover:text-white"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <button
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-mono font-semibold"
            onClick={() => {
              setPage(1)
              setQuery(search)
            }}
          >
            <Search size={13} />
            <span>Search</span>
          </button>
        </div>

        {/* Status and Activity Segmented Controls */}
        <div className="flex gap-3 flex-wrap items-center">
          <div className="seg text-xs" title="Account status">
            {STATUSES.map((s) => (
              <button
                key={s}
                className={`capitalize px-3 py-1.5 text-xs font-mono ${status === s ? 'active' : ''}`}
                onClick={() => resetPage(setStatus)(s)}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="seg text-xs" title="Activity in the last 30 days">
            {ACTIVITY.map((a) => (
              <button
                key={a}
                className={`capitalize px-3 py-1.5 text-xs font-mono ${activity === a ? 'active' : ''}`}
                onClick={() => resetPage(setActivity)(a)}
              >
                {a === 'inactive' ? 'non-active' : a}
              </button>
            ))}
          </div>
          <div className="seg text-xs" title="Has at least one paid payment">
            {PAYING.map((p) => (
              <button
                key={p.value}
                className={`capitalize px-3 py-1.5 text-xs font-mono ${paying === p.value ? 'active' : ''}`}
                onClick={() => resetPage(setPaying)(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Plan and Sort Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-[var(--border)]">
          <Field label="Tier Filter">
            <select
              className="admin-select w-full text-xs font-mono"
              value={plan}
              onChange={(e) => resetPage(setPlan)(e.target.value)}
            >
              <option value="all">All Plans</option>
              {planCodes.map((c) => (
                <option key={c} value={c}>
                  {c.toUpperCase()}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sort Strategy">
            <select
              className="admin-select w-full text-xs font-mono"
              value={sort}
              onChange={(e) => {
                setPage(1)
                setSort(e.target.value)
              }}
            >
              {USER_SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      {msg && (
        <div
          className={`p-3 rounded-lg text-xs font-mono border ${
            msg.startsWith('Export failed')
              ? 'bg-[rgba(255,51,102,0.08)] border-[rgba(255,51,102,0.25)] text-[var(--red)]'
              : 'bg-[rgba(137,94,246,0.08)] border-[rgba(137,94,246,0.25)] text-[var(--green)]'
          }`}
        >
          {msg}
        </div>
      )}

      {/* Bulk action toolbar */}
      {canBulkStatus && selected.size > 0 && (
        <div className="p-3 px-4 rounded-xl border border-[rgba(137,94,246,0.25)] bg-[rgba(137,94,246,0.05)] backdrop-blur-md flex items-center justify-between gap-4 flex-wrap shadow-lg">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--green)] animate-pulse" />
            <span className="text-xs font-mono font-medium text-white">
              {selected.size} user{selected.size > 1 ? 's' : ''} selected
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-white/10 hover:bg-[rgba(137,94,246,0.15)] hover:text-[var(--green)] text-white border border-white/10 transition-colors"
              onClick={() => setBulk({ status: 'active' })}
            >
              <CheckCircle2 size={13} />
              <span>Activate</span>
            </button>
            <button
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-white/10 hover:bg-[rgba(255,189,46,0.15)] hover:text-[#ffbd2e] text-white border border-white/10 transition-colors"
              onClick={() => setBulk({ status: 'suspended' })}
            >
              <PauseCircle size={13} />
              <span>Suspend</span>
            </button>
            <button
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-white/10 hover:bg-[rgba(255,51,102,0.15)] hover:text-[var(--red)] text-white border border-white/10 transition-colors"
              onClick={() => setBulk({ status: 'banned' })}
            >
              <Ban size={13} />
              <span>Ban</span>
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      {!data ? (
        <div className="card p-6 rounded-xl border border-[var(--border)]">
          <Skeleton height={260} />
        </div>
      ) : visible.length === 0 ? (
        <div className="card p-10 rounded-xl border border-[var(--border)]">
          <EmptyState>No accounts match the selected filter criteria.</EmptyState>
        </div>
      ) : (
        <TableScroll>
          <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[rgba(3,5,7,0.4)] shadow-sm">
            <table className="w-full text-left border-collapse text-sm m-0 border-0 bg-transparent">
              <thead>
                <tr className="border-b border-[var(--border)] bg-white/[0.03]">
                  {canBulkStatus && (
                    <th className="py-3 px-4 w-10">
                      <input
                        type="checkbox"
                        className="cursor-pointer"
                        checked={selected.size === visible.length && visible.length > 0}
                        onChange={toggleAll}
                      />
                    </th>
                  )}
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    User Account
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Display Name
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Plan
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Credits
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Spend
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Keys
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Status
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Last Active
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {visible.map((u) => {
                  const isSelected = selected.has(u.id)
                  return (
                    <tr
                      key={u.id}
                      className={`hover:bg-white/[0.03] transition-colors group ${
                        isSelected ? 'bg-[rgba(137,94,246,0.03)]' : ''
                      }`}
                    >
                      {canBulkStatus && (
                        <td className="py-3 px-4">
                          <input
                            type="checkbox"
                            className="cursor-pointer"
                            checked={isSelected}
                            onChange={() => toggle(u.id)}
                          />
                        </td>
                      )}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-[rgba(137,94,246,0.15)] to-white/5 border border-[var(--border)] flex items-center justify-center text-xs font-mono font-bold text-[var(--green)] shrink-0">
                            {(u.displayName?.[0] || u.email?.[0] || '?').toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/users/${u.id}`}
                              className="font-mono text-sm text-white group-hover:text-[var(--green)] transition-colors truncate block max-w-[220px]"
                            >
                              {u.email ?? (
                                <span className="opacity-50 italic">erased</span>
                              )}
                            </Link>
                            {u.emailVerified === false && u.email && (
                              <span className="text-[10px] text-[var(--red)] font-mono opacity-70">
                                unverified
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[var(--text)] font-sans text-sm">
                        {u.displayName ?? '—'}
                      </td>
                      <td className="py-3 px-4">
                        {u.planCode ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-mono bg-white/5 border border-white/10 text-white">
                            <span>{u.planCode.toUpperCase()}</span>
                            {!!u.planPriceCents && u.planPriceCents > 0 && (
                              <span className="opacity-50 text-[10px]">
                                {usd(u.planPriceCents)}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span className="opacity-40 text-xs font-mono">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-white">
                        {(u.topupBalance ?? 0).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[var(--green)]">
                        {u.lifetimeSpendCents ? usd(u.lifetimeSpendCents) : '—'}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[var(--muted)]">
                        {u.activeApiKeys ?? '—'}
                      </td>
                      <td className="py-3 px-4">
                        <Badge tone={statusTone(u.status)} dot={u.status === 'active'}>
                          {u.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[var(--muted)]">
                        {u.lastActiveAt ? (
                          fmtDate(u.lastActiveAt)
                        ) : (
                          <span className="opacity-40">Never</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/admin/users/${u.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono text-[var(--text)] bg-white/5 hover:bg-white/10 hover:text-[var(--green)] border border-[var(--border)] transition-colors"
                        >
                          <Eye size={12} />
                          <span>Inspect</span>
                        </Link>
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
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onPage={setPage}
        />
      )}

      <ConfirmDialog
        open={!!bulk}
        title="Apply Bulk Status Update?"
        message={`Are you sure you want to set ${selected.size} selected user(s) to status "${bulk?.status}"?`}
        confirmLabel={busy ? 'Updating…' : 'Apply changes'}
        tone={bulk?.status === 'banned' ? 'danger' : 'default'}
        onConfirm={() => bulk && applyBulk(bulk.status)}
        onCancel={() => setBulk(null)}
      />
    </div>
  )
}
