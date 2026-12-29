'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  EmptyState,
  Field,
  Pagination,
  SectionHeader,
  Skeleton,
  StatCard,
  StatGrid,
  TableScroll,
  errorText,
  fmtDateTime,
  type BadgeTone,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import {
  KeyRound,
  ShieldCheck,
  ShieldAlert,
  Filter,
  RefreshCw,
  Crown,
  Globe,
  Monitor,
  Smartphone,
  Clock,
} from 'lucide-react'

interface AdminLoginLogRow {
  id: string | number
  userId: number | null
  emailAttempted: string
  roleSnapshot: string | null
  adminRoleSlug: string | null
  outcome: string
  failureReason: string | null
  ip: string | null
  userAgent: string | null
  deviceLabel: string | null
  telegramHint: string | null
  createdAt: string
}

interface AdminLoginLogListResponse {
  items: AdminLoginLogRow[]
  total: number
  page: number
  pageSize: number
  summary: {
    successes24h: number
    failures24h: number
  }
}

const OUTCOME_OPTIONS = [
  { value: '', label: 'All outcomes' },
  { value: 'login_success', label: 'Login Success' },
  { value: 'session_replaced', label: 'Replaced by New Login' },
  { value: 'signed_out', label: 'Signed Out' },
  { value: '2fa_sent', label: '2FA Code Sent' },
  { value: '2fa_setup_started', label: '2FA Setup Started' },
  { value: '2fa_enrolled', label: '2FA Linked & Enrolled' },
  { value: 'password_failed', label: 'Password Failed' },
  { value: '2fa_failed', label: '2FA Code Failed' },
  { value: '2fa_delivery_failed', label: '2FA Delivery Failed' },
  { value: 'blocked_inactive', label: 'Blocked (Inactive)' },
  { value: 'blocked_non_admin', label: 'Blocked (Non-Admin)' },
  { value: 'kicked', label: 'Kicked / Removed' },
] as const

function outcomeBadge(outcome: string): { label: string; tone: BadgeTone } {
  switch (outcome) {
    case 'login_success':
      return { label: 'Login Success', tone: 'active' }
    case 'session_replaced':
      return { label: 'Replaced (New Device)', tone: 'warn' }
    case 'signed_out':
      return { label: 'Signed Out', tone: 'default' }
    case '2fa_enrolled':
      return { label: '2FA Enrolled', tone: 'active' }
    case '2fa_sent':
      return { label: '2FA Sent', tone: 'info' }
    case '2fa_setup_started':
      return { label: '2FA Setup Started', tone: 'purple' }
    case 'password_failed':
      return { label: 'Password Failed', tone: 'danger' }
    case '2fa_failed':
      return { label: '2FA Failed', tone: 'danger' }
    case '2fa_delivery_failed':
      return { label: '2FA Delivery Error', tone: 'warn' }
    case 'blocked_inactive':
      return { label: 'Blocked (Inactive)', tone: 'warn' }
    case 'blocked_non_admin':
      return { label: 'Blocked (Non-Admin)', tone: 'warn' }
    case 'kicked':
      return { label: 'Session Kicked', tone: 'danger' }
    default:
      return { label: outcome, tone: 'default' }
  }
}

export default function AdminLoginLogsPage() {
  const { apiFetch, token } = useAdmin()
  const [data, setData] = useState<AdminLoginLogListResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [email, setEmail] = useState('')
  const [outcome, setOutcome] = useState('')
  const [ip, setIp] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const qs = new URLSearchParams({ page: String(page), pageSize: '50' })
      if (email.trim()) qs.set('email', email.trim())
      if (outcome) qs.set('outcome', outcome)
      if (ip.trim()) qs.set('ip', ip.trim())
      if (from) qs.set('from', `${from}T00:00:00.000Z`)
      if (to) qs.set('to', `${to}T23:59:59.999Z`)

      const res = await apiFetch(`/admin/access/login-logs?${qs.toString()}`)
      if (!res.ok) {
        throw new Error(await errorText(res))
      }
      setData((await res.json()) as AdminLoginLogListResponse)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }, [apiFetch, page, email, outcome, ip, from, to])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Admin Login & 2FA Logs"
        subtitle="Immutable security telemetry for every admin sign-in attempt, Telegram 2FA enrollment/verification, failed password, and Super Admin session kick."
        actions={
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="btn-ghost inline-flex items-center gap-2 text-xs font-mono"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* KPI summary */}
      <StatGrid>
        <StatCard
          label="Matching Events"
          value={data?.total ?? '—'}
          icon={<KeyRound className="w-4 h-4 text-sky-400" />}
          tone="blue"
        />
        <StatCard
          label="Successful Logins (24h)"
          value={data?.summary.successes24h ?? '—'}
          hint="Verified with Telegram 2FA"
          icon={<ShieldCheck className="w-4 h-4 text-emerald-400" />}
          tone="green"
        />
        <StatCard
          label="Failed / Blocked (24h)"
          value={data?.summary.failures24h ?? '—'}
          hint="Bad password, bad OTP, or blocked"
          icon={<ShieldAlert className="w-4 h-4 text-rose-400" />}
          tone="rose"
        />
        <StatCard
          label="Current Page"
          value={data ? `${data.page}` : '—'}
          hint={`${data?.items.length ?? 0} rows displayed`}
          icon={<Clock className="w-4 h-4 text-purple-400" />}
          tone="purple"
        />
      </StatGrid>

      {/* Filters */}
      <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] p-5 space-y-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
            <Filter className="w-4 h-4 text-emerald-400" />
            <span>Security Log Filters</span>
          </div>
          {(email || outcome || ip || from || to) && (
            <button
              type="button"
              onClick={() => {
                setPage(1)
                setEmail('')
                setOutcome('')
                setIp('')
                setFrom('')
                setTo('')
              }}
              className="text-xs font-mono text-[var(--muted)] hover:text-white cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Field label="Admin Email">
            <input
              className="admin-input w-full font-mono text-xs"
              placeholder="admin@rayucode.com"
              value={email}
              onChange={(e) => {
                setPage(1)
                setEmail(e.target.value)
              }}
            />
          </Field>

          <Field label="Outcome">
            <select
              className="admin-select w-full font-mono text-xs"
              value={outcome}
              onChange={(e) => {
                setPage(1)
                setOutcome(e.target.value)
              }}
            >
              {OUTCOME_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="IP Address">
            <input
              className="admin-input w-full font-mono text-xs"
              placeholder="e.g. 203.0.113"
              value={ip}
              onChange={(e) => {
                setPage(1)
                setIp(e.target.value)
              }}
            />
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

      {error && (
        <div className="p-4 rounded-xl bg-[rgba(255,51,102,0.08)] border border-[rgba(255,51,102,0.28)] text-[var(--red)] text-xs font-mono">
          {error}
        </div>
      )}

      {/* Results table */}
      {!data ? (
        <Skeleton height={280} />
      ) : data.items.length === 0 ? (
        <EmptyState>No admin login events match the current filters.</EmptyState>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] overflow-hidden">
          <TableScroll variant="paper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Account</th>
                  <th>Role</th>
                  <th>Outcome</th>
                  <th>IP &amp; Device</th>
                  <th>Telegram</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((row) => {
                  const badge = outcomeBadge(row.outcome)
                  return (
                    <tr key={String(row.id)}>
                      <td className="font-mono text-xs whitespace-nowrap text-slate-300">
                        {fmtDateTime(row.createdAt)}
                      </td>
                      <td>
                        <div className="font-mono text-xs text-white font-medium">
                          {row.emailAttempted}
                        </div>
                        {row.userId != null && (
                          <div className="text-[11px] font-mono text-[var(--muted)]">
                            uid #{row.userId}
                          </div>
                        )}
                      </td>
                      <td>
                        {row.roleSnapshot === 'superadmin' ? (
                          <Badge tone="warn">
                            <Crown size={10} />
                            <span>Super Admin</span>
                          </Badge>
                        ) : row.adminRoleSlug ? (
                          <Badge tone="info">{row.adminRoleSlug}</Badge>
                        ) : row.roleSnapshot ? (
                          <Badge tone="default">{row.roleSnapshot}</Badge>
                        ) : (
                          <span className="text-xs text-[var(--muted)]">—</span>
                        )}
                      </td>
                      <td>
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5 font-mono text-xs text-slate-200">
                          <Globe size={12} className="text-[var(--muted)] shrink-0" />
                          <span>{row.ip ?? '—'}</span>
                        </div>
                        {row.deviceLabel && (
                          <div className="flex items-center gap-1.5 text-[11px] text-[var(--muted)] mt-0.5 max-w-[260px] truncate">
                            <Monitor size={11} className="shrink-0" />
                            <span title={row.userAgent ?? row.deviceLabel}>
                              {row.deviceLabel}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="font-mono text-xs text-slate-300 whitespace-nowrap">
                        {row.telegramHint ? (
                          <span className="inline-flex items-center gap-1 text-[var(--green)]">
                            <Smartphone size={12} />
                            <span>{row.telegramHint}</span>
                          </span>
                        ) : (
                          <span className="text-[var(--muted)]">—</span>
                        )}
                      </td>
                      <td className="text-xs text-slate-300 max-w-[280px]">
                        {row.failureReason ? (
                          <span className="text-rose-300/90 font-mono text-[11px]">
                            {row.failureReason}
                          </span>
                        ) : (
                          <span className="text-[var(--muted)]">—</span>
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
