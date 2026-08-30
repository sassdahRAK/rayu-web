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
import { AdminUser, PlanAdminView, USER_SORTS, UserList } from '../../types'

const STATUSES = ['all', 'active', 'suspended', 'banned', 'deleted'] as const
const ACTIVITY = ['all', 'active', 'inactive'] as const
const PAYING = [
  { value: 'all', label: 'all' },
  { value: 'true', label: 'paying' },
  { value: 'false', label: 'never paid' },
] as const

export default function UsersPage() {
  const { apiFetch, token } = useAdmin()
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
      if (res.ok) {
        const body = (await res.json()) as { plans: PlanAdminView[] }
        setPlanCodes(body.plans.map((p) => p.code))
      }
    })()
  }, [apiFetch, token])

  // EVERY filter is now applied server-side, so these rows and `data.total`
  // describe the same population. This list previously filtered `status` here in
  // the browser over the 20 already-fetched rows while the total and page count
  // still reflected the unfiltered query — so filtering "banned" showed only the
  // banned users that happened to be on the current page and reported a count for
  // something else entirely.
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

  /**
   * Download the filtered set as CSV.
   *
   * Fetched through `apiFetch` rather than by navigating to the URL, because the
   * admin session lives in an Authorization header — a plain link would arrive
   * unauthenticated. The blob is then handed to a synthetic anchor.
   */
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
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `rayu-users-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      setMsg('Export downloaded. The download is recorded in the audit trail.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div>
      <SectionHeader
        title="Users"
        subtitle="Search, moderate, and inspect accounts. All filters are applied server-side, so counts always match the rows."
        actions={
          <button
            className="btn-ghost"
            onClick={exportCsv}
            disabled={exporting}
            title="Exports the current filter set, sorted by lifetime spend"
          >
            {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
        }
      />

      <div
        className="card"
        style={{
          padding: '1rem 1.25rem',
          marginBottom: '1.25rem',
          display: 'grid',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', gap: '0.6rem' }}>
          <input
            className="admin-input"
            style={{ flex: 1 }}
            placeholder="Search by email or name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setPage(1)
                setQuery(search)
              }
            }}
          />
          <button
            className="btn-primary"
            onClick={() => {
              setPage(1)
              setQuery(search)
            }}
          >
            Search
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <div className="seg" title="Account status">
            {STATUSES.map((s) => (
              <button
                key={s}
                className={status === s ? 'active' : ''}
                onClick={() => resetPage(setStatus)(s)}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="seg" title="Activity in the last 30 days">
            {ACTIVITY.map((a) => (
              <button
                key={a}
                className={activity === a ? 'active' : ''}
                onClick={() => resetPage(setActivity)(a)}
              >
                {a === 'inactive' ? 'non-active' : a}
              </button>
            ))}
          </div>
          <div className="seg" title="Has at least one paid payment">
            {PAYING.map((p) => (
              <button
                key={p.value}
                className={paying === p.value ? 'active' : ''}
                onClick={() => resetPage(setPaying)(p.value)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '1rem',
          }}
        >
          <Field label="Plan">
            <select
              className="admin-select"
              style={{ width: '100%' }}
              value={plan}
              onChange={(e) => resetPage(setPlan)(e.target.value)}
            >
              <option value="all">All plans</option>
              {planCodes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sort">
            <select
              className="admin-select"
              style={{ width: '100%' }}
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
            <div style={{ fontSize: '0.7rem', opacity: 0.45, marginTop: 2 }}>
              Sort by spend is available in the CSV export.
            </div>
          </Field>
        </div>
      </div>

      {msg && (
        <p
          style={{
            fontSize: '0.85rem',
            color: msg.startsWith('Export failed') ? 'var(--red)' : 'var(--green)',
          }}
        >
          {msg}
        </p>
      )}

      {selected.size > 0 && (
        <div
          className="card"
          style={{
            padding: '0.75rem 1rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <span style={{ fontSize: '0.85rem', opacity: 0.7 }}>
            {selected.size} selected
          </span>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.5rem' }}>
            <button
              className="btn-ghost"
              style={{ padding: '6px 14px' }}
              onClick={() => setBulk({ status: 'active' })}
            >
              Activate
            </button>
            <button
              className="btn-ghost"
              style={{
                padding: '6px 14px',
                color: '#ffbd2e',
                borderColor: 'rgba(255,189,46,0.3)',
              }}
              onClick={() => setBulk({ status: 'suspended' })}
            >
              Suspend
            </button>
            <button
              className="btn-ghost"
              style={{
                padding: '6px 14px',
                color: 'var(--red)',
                borderColor: 'rgba(255,51,102,0.3)',
              }}
              onClick={() => setBulk({ status: 'banned' })}
            >
              Ban
            </button>
          </div>
        </div>
      )}

      {!data ? (
        <Skeleton height={240} />
      ) : visible.length === 0 ? (
        <EmptyState>No users match these filters.</EmptyState>
      ) : (
        <TableScroll>
          <table style={{ marginTop: 0 }}>
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  <input
                    type="checkbox"
                    checked={selected.size === visible.length && visible.length > 0}
                    onChange={toggleAll}
                  />
                </th>
                <th>Email</th>
                <th>Name</th>
                <th>Plan</th>
                <th>Credits</th>
                <th>Spend</th>
                <th>Keys</th>
                <th>Status</th>
                <th>Last active</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((u) => (
                <tr key={u.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selected.has(u.id)}
                      onChange={() => toggle(u.id)}
                    />
                  </td>
                  <td>
                    <Link
                      href={`/admin/users/${u.id}`}
                      style={{ color: 'var(--green)' }}
                    >
                      {u.email ?? (
                        <span style={{ opacity: 0.6, fontStyle: 'italic' }}>
                          erased
                        </span>
                      )}
                    </Link>
                    {u.emailVerified === false && u.email && (
                      <span
                        style={{
                          marginLeft: '0.4rem',
                          fontSize: '0.68rem',
                          opacity: 0.55,
                        }}
                        title="Email not verified"
                      >
                        unverified
                      </span>
                    )}
                  </td>
                  <td>{u.displayName ?? '—'}</td>
                  <td>
                    {u.planCode ? (
                      <span>
                        {u.planCode}
                        {!!u.planPriceCents && u.planPriceCents > 0 && (
                          <span style={{ opacity: 0.5, fontSize: '0.75rem' }}>
                            {' '}
                            {usd(u.planPriceCents)}
                          </span>
                        )}
                      </span>
                    ) : (
                      <span style={{ opacity: 0.5 }}>—</span>
                    )}
                  </td>
                  <td style={{ fontFamily: 'DM Mono, monospace' }}>
                    {(u.topupBalance ?? 0).toLocaleString()}
                  </td>
                  <td style={{ fontFamily: 'DM Mono, monospace' }}>
                    {u.lifetimeSpendCents ? usd(u.lifetimeSpendCents) : '—'}
                  </td>
                  <td style={{ fontFamily: 'DM Mono, monospace' }}>
                    {u.activeApiKeys ? u.activeApiKeys : '—'}
                  </td>
                  <td>
                    <Badge tone={statusTone(u.status)}>{u.status}</Badge>
                  </td>
                  <td
                    style={{
                      fontFamily: 'DM Mono, monospace',
                      fontSize: '0.8rem',
                    }}
                  >
                    {u.lastActiveAt ? (
                      fmtDate(u.lastActiveAt)
                    ) : (
                      <span style={{ opacity: 0.5 }}>Never</span>
                    )}
                  </td>
                  <td>
                    <Link
                      href={`/admin/users/${u.id}`}
                      className="btn-ghost"
                      style={{ padding: '4px 12px', fontSize: '0.8rem' }}
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
        title="Apply to selected users?"
        message={`Set ${selected.size} user(s) to "${bulk?.status}".`}
        confirmLabel={busy ? 'Working…' : 'Apply'}
        tone={bulk?.status === 'banned' ? 'danger' : 'default'}
        onConfirm={() => bulk && applyBulk(bulk.status)}
        onCancel={() => setBulk(null)}
      />
    </div>
  )
}
