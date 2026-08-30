'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Field,
  Pagination,
  SectionHeader,
  Skeleton,
  StatCard,
  StatGrid,
} from '@/components/admin/ui'
import { AuditTable } from '@/components/admin/AuditTable'
import { useAdmin } from '../../AdminProvider'
import {
  AUDIT_ACTION_GROUPS,
  AUDIT_SENSITIVE_ACTIONS,
  type AuditList,
} from '../../types'

/**
 * The global admin audit trail: every mutating action, by whom, against what.
 *
 * Filter state lives in React state rather than the URL query string. That is a
 * deliberate choice for this codebase: `useSearchParams` forces the page into a
 * Suspense boundary under Next's static rendering, and every other admin page here
 * already keeps its filters in `useState`. Consistency wins over shareable URLs on
 * an operator-only screen.
 */
export default function AuditPage() {
  const { apiFetch, token } = useAdmin()
  const [data, setData] = useState<AuditList | null>(null)
  const [page, setPage] = useState(1)
  const [action, setAction] = useState('')
  const [actorEmail, setActorEmail] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const load = useCallback(async () => {
    const qs = new URLSearchParams({ page: String(page), pageSize: '50' })
    if (action) qs.set('action', action)
    if (from) qs.set('from', from)
    // `to` is a date input (midnight). Push it to the END of that day so
    // "to: today" includes actions taken today rather than none of them.
    if (to) qs.set('to', `${to}T23:59:59.999Z`)
    const res = await apiFetch(`/admin/audit?${qs.toString()}`)
    if (res.ok) setData((await res.json()) as AuditList)
  }, [apiFetch, page, action, from, to])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  // Operator-side filter only. The backend has no actor-email filter (it indexes
  // by actorUserId), and adding one would mean a join against a table the audit
  // log deliberately does not reference. Narrowing the current page client-side is
  // honest about its scope — the count below says how many of THIS page matched.
  const visible = (data?.items ?? []).filter((e) =>
    actorEmail
      ? (e.actor.email ?? '').toLowerCase().includes(actorEmail.toLowerCase())
      : true,
  )
  const sensitiveOnPage = visible.filter((e) =>
    AUDIT_SENSITIVE_ACTIONS.has(e.action),
  ).length

  return (
    <div>
      <SectionHeader
        title="Audit trail"
        subtitle="Every mutating admin action, attributed. Append-only — entries cannot be edited or deleted."
      />

      <div style={{ marginBottom: '1.5rem' }}>
        <StatGrid>
          <StatCard label="Entries matching filter" value={data?.total ?? '—'} />
          <StatCard
            label="Sensitive on this page"
            value={sensitiveOnPage}
            hint="Money movement or account deletion"
          />
          <StatCard
            label="Page"
            value={data ? `${data.page}` : '—'}
            hint={`${visible.length} shown`}
          />
        </StatGrid>
      </div>

      <div
        className="card"
        style={{
          padding: '1rem 1.25rem',
          marginBottom: '1.5rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '1rem',
        }}
      >
        <Field label="Action group">
          <select
            className="admin-select"
            style={{ width: '100%' }}
            value={action}
            onChange={(e) => {
              setPage(1)
              setAction(e.target.value)
            }}
          >
            {AUDIT_ACTION_GROUPS.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Operator email (this page)">
          <input
            className="admin-input"
            style={{ width: '100%' }}
            placeholder="admin@…"
            value={actorEmail}
            onChange={(e) => setActorEmail(e.target.value)}
          />
        </Field>
        <Field label="From">
          <input
            className="admin-input"
            style={{ width: '100%' }}
            type="date"
            value={from}
            onChange={(e) => {
              setPage(1)
              setFrom(e.target.value)
            }}
          />
        </Field>
        <Field label="To">
          <input
            className="admin-input"
            style={{ width: '100%' }}
            type="date"
            value={to}
            onChange={(e) => {
              setPage(1)
              setTo(e.target.value)
            }}
          />
        </Field>
      </div>

      {!data ? <Skeleton height={280} /> : <AuditTable items={visible} />}

      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onPage={setPage}
        />
      )}
    </div>
  )
}
