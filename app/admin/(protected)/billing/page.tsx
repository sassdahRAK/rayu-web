'use client'

import { useCallback, useEffect, useState } from 'react'
import { ParityPanel } from '@/components/billing/ParityPanel'
import { useAdmin } from '../../AdminProvider'
import {
  Badge,
  Panel,
  SectionHeader,
  TableScroll,
  Field,
  StatCard,
  StatGrid,
} from '@/components/admin/ui'
import {
  Scale,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Sliders,
  ShieldAlert,
  Send,
  Clock,
  ShieldCheck,
} from 'lucide-react'

const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })

interface Limits {
  maxAdjustmentCredits: number
  adjustmentEnabled: boolean
  gracePeriodDays: number
  dunningRetryDays: number[]
  renewalReminderDays: number[]
  billingEngineAuthority: string
}

interface ReconciliationReport {
  accountsChecked: number
  periodsChecked: number
  orphanedUsageRecords: number
  stuckEvents: number
  healthy: boolean
  balanceDrifts: Array<{
    ownerType: string
    ownerId: number
    storedBalance: number
    summedBalance: number
    difference: number
    chainBreaks: number
    likelyCause: string
  }>
  periodDrifts: Array<{
    periodId: number
    subscriptionId: number
    storedUsed: number
    summedUsed: number
    difference: number
    likelyCause: string
  }>
}

interface StuckEvent {
  id: string
  provider: string
  externalEventId: string
  type: string
  attempts: number
  receivedAt: string
  warning: string
}

export default function AdminBillingPage() {
  const { apiFetch, token, can } = useAdmin()
  const canAdjustCredits = can('credits.manage')
  const canSwitchAuthority = can('billing.authority.manage')
  const [limits, setLimits] = useState<Limits | null>(null)
  const [report, setReport] = useState<ReconciliationReport | null>(null)
  const [stuck, setStuck] = useState<StuckEvent[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // Adjustment form
  const [ownerType, setOwnerType] = useState<'user' | 'org'>('user')
  const [ownerId, setOwnerId] = useState('')
  const [credits, setCredits] = useState('')
  const [reason, setReason] = useState('')
  const [adjustResult, setAdjustResult] = useState<string | null>(null)
  const [adjusting, setAdjusting] = useState(false)

  const api = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T> => {
      const res = await apiFetch(path, {
        ...init,
        cache: 'no-store',
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string | string[] }
        const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message
        throw new Error(msg ?? `${path} failed with ${res.status}`)
      }
      return (await res.json()) as T
    },
    [apiFetch],
  )

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const [l, r, s] = await Promise.all([
        api<Limits>('/admin/billing/limits'),
        api<ReconciliationReport>('/admin/billing/reconciliation'),
        api<StuckEvent[]>('/admin/billing/payment-events/stuck'),
      ])
      setLimits(l)
      setReport(r)
      setStuck(s)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [api, token])

  useEffect(() => {
    void load()
  }, [load])

  const submitAdjustment = async () => {
    setAdjusting(true)
    setAdjustResult(null)
    setError(null)
    try {
      const r = await api<{
        applied: number
        balanceAfter: number
        shortfall: number
        note: string | null
      }>('/admin/billing/adjust', {
        method: 'POST',
        body: JSON.stringify({
          ownerType,
          ownerId: Number.parseInt(ownerId, 10),
          credits: Number.parseFloat(credits),
          reason,
        }),
      })
      setAdjustResult(
        `Applied ${fmt(r.applied)} credits. New balance ${fmt(r.balanceAfter)}.` +
          (r.note ? ` ${r.note}` : ''),
      )
      setCredits('')
      setReason('')
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setAdjusting(false)
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Billing Operations"
        subtitle="Ledger reconciliation, cutover parity audit, stuck event queue, and manual credit adjustments."
        actions={
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium text-[var(--text)] bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>{loading ? 'Reconciling…' : 'Re-check Ledger'}</span>
          </button>
        }
      />

      {error && (
        <div className="p-4 rounded-xl border border-[rgba(255,51,102,0.3)] bg-[rgba(255,51,102,0.08)] text-[var(--red)] text-sm font-mono flex items-start gap-2.5">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Cutover Parity Panel */}
      <ParityPanel
        token={token}
        apiFetch={apiFetch}
        canSwitchAuthority={canSwitchAuthority}
      />

      {/* Integrity & Reconciliation */}
      <Panel
        title="Ledger Reconciliation & Integrity"
        subtitle="Detective control monitoring ledger immutability and balance drift"
        right={
          report && (
            <Badge
              tone={report.healthy ? 'active' : 'danger'}
              dot={true}
            >
              {report.healthy ? 'BALANCES SYNCHRONIZED' : 'DRIFT DETECTED'}
            </Badge>
          )
        }
      >
        {report && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 flex-wrap text-xs font-mono text-[var(--muted)] pb-2 border-b border-[var(--border)]">
              <span>Accounts Verified: <strong className="text-white">{report.accountsChecked}</strong></span>
              <span>•</span>
              <span>Billing Periods: <strong className="text-white">{report.periodsChecked}</strong></span>
              <span>•</span>
              <span>Status: <strong className={report.healthy ? 'text-[var(--green)]' : 'text-[var(--red)]'}>
                {report.healthy ? 'Consistent' : 'Action Required'}
              </strong></span>
            </div>

            {report.balanceDrifts.length > 0 && (
              <div>
                <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--red)] mb-2 flex items-center gap-1.5">
                  <ShieldAlert size={14} />
                  <span>Balance Drift Discrepancies ({report.balanceDrifts.length})</span>
                </h4>
                <TableScroll variant="paper">
                  <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[rgba(3,5,7,0.5)]">
                    <table className="w-full text-left text-xs font-mono m-0 border-0 bg-transparent">
                      <thead>
                        <tr className="border-b border-[var(--border)] bg-white/[0.02]">
                          <th className="py-2.5 px-3 uppercase text-[var(--muted)]">Owner</th>
                          <th className="py-2.5 px-3 text-right uppercase text-[var(--muted)]">Stored</th>
                          <th className="py-2.5 px-3 text-right uppercase text-[var(--muted)]">Ledger Sum</th>
                          <th className="py-2.5 px-3 text-right uppercase text-[var(--muted)]">Diff</th>
                          <th className="py-2.5 px-3 uppercase text-[var(--muted)]">Likely Cause</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {report.balanceDrifts.map((d) => (
                          <tr key={`${d.ownerType}-${d.ownerId}`} className="hover:bg-white/[0.02]">
                            <td className="py-2 px-3 text-white font-medium">
                              {d.ownerType}:{d.ownerId}
                            </td>
                            <td className="py-2 px-3 text-right text-[var(--text)]">
                              {fmt(d.storedBalance)}
                            </td>
                            <td className="py-2 px-3 text-right text-[var(--text)]">
                              {fmt(d.summedBalance)}
                            </td>
                            <td className="py-2 px-3 text-right text-[var(--red)] font-bold">
                              {d.difference > 0 ? '+' : ''}
                              {fmt(d.difference)}
                            </td>
                            <td className="py-2 px-3 text-[var(--muted)]">{d.likelyCause}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </TableScroll>
              </div>
            )}

            {report.periodDrifts.length > 0 && (
              <div className="p-3 rounded-lg bg-white/[0.02] border border-[var(--border)]">
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#ffbd2e] mb-2">
                  Period Usage Drift ({report.periodDrifts.length})
                </h4>
                <ul className="space-y-1 text-xs font-mono text-[var(--text)] m-0 pl-4 list-disc">
                  {report.periodDrifts.map((p) => (
                    <li key={p.periodId}>
                      Period {p.periodId} (sub #{p.subscriptionId}): recorded {fmt(p.storedUsed)} vs sum {fmt(p.summedUsed)} — {p.likelyCause}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {report.orphanedUsageRecords > 0 && (
              <div className="p-3 rounded-lg bg-[rgba(255,51,102,0.08)] border border-[rgba(255,51,102,0.25)] text-[var(--red)] text-xs font-mono">
                {report.orphanedUsageRecords} orphaned usage record(s) charged credit without ledger entries. Investigate database consistency.
              </div>
            )}
          </div>
        )}
      </Panel>

      {/* Stuck Payment Events */}
      <Panel
        title="Stuck Payment Event Queue"
        subtitle="Unfinished webhook transactions requiring manual retry or inspection"
      >
        {stuck.length === 0 ? (
          <div className="p-4 rounded-lg bg-[rgba(137,94,246,0.04)] border border-[rgba(137,94,246,0.18)] flex items-center gap-3">
            <CheckCircle2 size={18} className="text-[var(--green)] shrink-0" />
            <span className="text-xs font-mono text-white">
              Queue clear. All provider payment events completed successfully.
            </span>
          </div>
        ) : (
          <TableScroll variant="paper">
            <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[rgba(3,5,7,0.5)]">
              <table className="w-full text-left text-xs font-mono m-0 border-0 bg-transparent">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-white/[0.02]">
                    <th className="py-2.5 px-3 uppercase text-[var(--muted)]">Provider</th>
                    <th className="py-2.5 px-3 uppercase text-[var(--muted)]">Event ID</th>
                    <th className="py-2.5 px-3 uppercase text-[var(--muted)]">Type</th>
                    <th className="py-2.5 px-3 text-right uppercase text-[var(--muted)]">Attempts</th>
                    <th className="py-2.5 px-3 uppercase text-[var(--muted)]">Received</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {stuck.map((e) => (
                    <tr key={e.id} className="hover:bg-white/[0.02]">
                      <td className="py-2 px-3 text-white font-medium">{e.provider}</td>
                      <td className="py-2 px-3 text-[var(--green)]">{e.externalEventId}</td>
                      <td className="py-2 px-3 text-[var(--muted)]">{e.type}</td>
                      <td className="py-2 px-3 text-right text-white">{e.attempts}</td>
                      <td className="py-2 px-3 text-[var(--muted)]">
                        {new Date(e.receivedAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TableScroll>
        )}
      </Panel>

      {/* Manual Credit Adjustment (Super Admin / credits.manage only) */}
      {canAdjustCredits && (
      <Panel
        title="Manual Credit Adjustment"
        subtitle="Audited ledger intervention for customer support & goodwill credits"
      >
        {limits && !limits.adjustmentEnabled ? (
          <div className="p-4 rounded-lg bg-white/[0.03] border border-[var(--border)] text-xs font-mono text-[var(--muted)]">
            Manual adjustments disabled. Set <code>maxAdminCreditGrant &gt; 0</code> to enable.
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-xs font-mono text-[var(--muted)] m-0">
              Direct balance movement is recorded in the permanent audit ledger. Maximum adjustment cap:{' '}
              <strong className="text-white">{limits ? fmt(limits.maxAdjustmentCredits) : '—'} credits</strong>.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <Field label="Target Owner">
                <select
                  value={ownerType}
                  onChange={(e) => setOwnerType(e.target.value as 'user' | 'org')}
                  className="admin-select w-full text-xs font-mono"
                >
                  <option value="user">User</option>
                  <option value="org">Team / Org</option>
                </select>
              </Field>

              <Field label="Owner ID">
                <input
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                  placeholder="e.g. 1"
                  inputMode="numeric"
                  className="admin-input w-full text-xs font-mono"
                />
              </Field>

              <Field label="Credits (± )">
                <input
                  value={credits}
                  onChange={(e) => setCredits(e.target.value)}
                  placeholder="e.g. 500 or -200"
                  className="admin-input w-full text-xs font-mono"
                />
              </Field>

              <div className="sm:col-span-4">
                <Field label="Audited Reason (Required)">
                  <input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="e.g. Goodwill credit after scheduled platform maintenance"
                    className="admin-input w-full text-xs font-mono"
                  />
                </Field>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={adjusting || !ownerId || !credits || !reason.trim()}
                onClick={() => void submitAdjustment()}
                className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-mono font-semibold cursor-pointer disabled:opacity-50"
              >
                <Send size={13} />
                <span>{adjusting ? 'Applying Adjustment…' : 'Apply Adjustment'}</span>
              </button>

              {adjustResult && (
                <span className="text-xs font-mono text-[var(--green)] flex items-center gap-1.5">
                  <CheckCircle2 size={14} />
                  <span>{adjustResult}</span>
                </span>
              )}
            </div>
          </div>
        )}
      </Panel>
      )}

      {/* Lifecycle Configuration */}
      {limits && (
        <Panel
          title="Billing Lifecycle Parameters"
          subtitle="Configured dunning rules and renewal triggers"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
            <div className="p-3 rounded-lg bg-white/[0.02] border border-[var(--border)]">
              <span className="text-[var(--muted)] block mb-1">GRACE PERIOD</span>
              <strong className="text-white text-sm">{limits.gracePeriodDays} days</strong>
            </div>
            <div className="p-3 rounded-lg bg-white/[0.02] border border-[var(--border)]">
              <span className="text-[var(--muted)] block mb-1">DUNNING RETRIES</span>
              <strong className="text-white text-sm">Day {limits.dunningRetryDays.join(', ')}</strong>
            </div>
            <div className="p-3 rounded-lg bg-white/[0.02] border border-[var(--border)]">
              <span className="text-[var(--muted)] block mb-1">RENEWAL REMINDERS</span>
              <strong className="text-white text-sm">T-{limits.renewalReminderDays.join(', ')} days</strong>
            </div>
            <div className="p-3 rounded-lg bg-white/[0.02] border border-[var(--border)]">
              <span className="text-[var(--muted)] block mb-1">AUTHORITY</span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Badge tone="active">{limits.billingEngineAuthority.toUpperCase()}</Badge>
              </div>
            </div>
          </div>
        </Panel>
      )}
    </div>
  )
}
