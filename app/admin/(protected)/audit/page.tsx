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
import {
  ShieldAlert,
  Calendar,
  Search,
  Filter,
  FileText,
  User,
  History,
  AlertTriangle,
} from 'lucide-react'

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
    if (to) qs.set('to', `${to}T23:59:59.999Z`)
    const res = await apiFetch(`/admin/audit?${qs.toString()}`)
    if (res.ok) setData((await res.json()) as AuditList)
  }, [apiFetch, page, action, from, to])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  const visible = (data?.items ?? []).filter((e) =>
    actorEmail
      ? (e.actor.email ?? '').toLowerCase().includes(actorEmail.toLowerCase())
      : true,
  )
  const sensitiveOnPage = visible.filter((e) =>
    AUDIT_SENSITIVE_ACTIONS.has(e.action),
  ).length

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Admin Audit Trail"
        subtitle="Append-only immutable record of all mutating admin and operator operations with before/after state diffs."
      />

      {/* KPI Stats */}
      <StatGrid>
        <StatCard
          label="Total Matching Records"
          value={data?.total ?? '—'}
          icon={<History className="w-4 h-4 text-emerald-400" />}
          tone="green"
        />
        <StatCard
          label="Sensitive Operations"
          value={sensitiveOnPage}
          hint="Financial or deletion events on current page"
          icon={<ShieldAlert className="w-4 h-4 text-rose-400" />}
          tone="rose"
        />
        <StatCard
          label="Current Page"
          value={data ? `${data.page}` : '—'}
          hint={`${visible.length} entries displayed`}
          icon={<FileText className="w-4 h-4 text-sky-400" />}
          tone="blue"
        />
      </StatGrid>

      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-5 space-y-3 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
          <Filter className="w-4 h-4 text-emerald-400" />
          <span>Audit Filters</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <Field label="Action Group">
            <select
              className="admin-select w-full text-xs font-mono"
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

          <Field label="Operator Email">
            <div className="relative">
              <input
                className="admin-input w-full font-mono text-xs"
                placeholder="Filter by admin@…"
                value={actorEmail}
                onChange={(e) => setActorEmail(e.target.value)}
              />
            </div>
          </Field>

          <Field label="From Date">
            <input
              className="admin-input w-full font-mono text-xs"
              type="date"
              value={from}
              onChange={(e) => {
                setPage(1)
                setFrom(e.target.value)
              }}
            />
          </Field>

          <Field label="To Date">
            <input
              className="admin-input w-full font-mono text-xs"
              type="date"
              value={to}
              onChange={(e) => {
                setPage(1)
                setTo(e.target.value)
              }}
            />
          </Field>
        </div>
      </div>

      {/* Table */}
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
