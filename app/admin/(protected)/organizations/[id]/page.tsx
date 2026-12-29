'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  Field,
  Panel,
  SectionHeader,
  Skeleton,
  StatCard,
  StatGrid,
  TableScroll,
  errorText,
  fmtDate,
  fmtDateTime,
  statusTone,
  usd,
} from '@/components/admin/ui'
import PlanOverridePicker, {
  type OverridePlanOption,
} from '@/components/admin/PlanOverridePicker'
import type { BillingInterval } from '@/lib/plans'
import {
  allocatedCredits,
  billingStatusLabel,
  poolUsedPct,
  type Team,
  type TeamInvite,
  type TeamMember,
} from '@/lib/team'
import { useAdmin } from '../../../AdminProvider'
import { readPlanList } from '../../../types'
import {
  Building2,
  Users,
  CreditCard,
  RefreshCw,
  AlertTriangle,
  ArrowLeft,
  Mail,
  Shield,
  ShieldAlert,
  Clock,
  CheckCircle2,
  DollarSign,
  UserPlus,
} from 'lucide-react'

interface AdminTeamPayment {
  id: number
  planCode: string | null
  provider: string
  amountCents: number
  status: string
  createdAt: string
  paidAt: string | null
}

interface AdminTeamDetail extends Team {
  members: TeamMember[]
  invites: TeamInvite[]
  payments: AdminTeamPayment[]
}

type PendingAction = 'suspend' | 'resume' | 'renew' | null

/** A credit movement awaiting confirmation. Pool-level or one member's seat. */
interface CreditAdjust {
  kind: 'grant' | 'deduct' | 'seat-deduct'
  /** Only for 'seat-deduct'. */
  memberUserId?: number
  memberLabel?: string
  credits: string
  reason: string
}

export default function AdminOrganizationDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const { apiFetch, token, can } = useAdmin()
  const canManageOrg = can('organizations.manage')
  const canManageCredits = can('credits.manage')
  const canViewPlans = can('plans.view')
  const [org, setOrg] = useState<AdminTeamDetail | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState<PendingAction>(null)
  const [busy, setBusy] = useState(false)
  /** The buyable team tiers, for the admin plan override. */
  const [tiers, setTiers] = useState<OverridePlanOption[]>([])
  /** Team credit adjustment form (pool grant/deduct) + per-seat deduction. */
  const [adjust, setAdjust] = useState<CreditAdjust | null>(null)
  const [adjustBusy, setAdjustBusy] = useState(false)
  const [adjustError, setAdjustError] = useState('')

  const load = useCallback(async () => {
    const res = await apiFetch(`/admin/organizations/${id}`)
    if (res.ok) {
      setOrg((await res.json()) as AdminTeamDetail)
      setError('')
    } else {
      setError(`Could not load team (${res.status})`)
    }
  }, [apiFetch, id])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  useEffect(() => {
    if (!token || !canManageOrg || !canViewPlans) return
    void apiFetch('/admin/plans')
      .then(async (res) =>
        res.ok
          ? readPlanList(await res.json())
              .filter((p) => p.isTeamPlan)
              .map((p) => ({
                code: p.code,
                name: p.name,
                visibility: p.visibility,
                availability: p.availability,
                planKind: p.planKind,
                isTeamPlan: p.isTeamPlan,
              }))
          : [],
      )
      .then(setTiers)
      .catch(() => {})
  }, [apiFetch, token, canManageOrg, canViewPlans])

  async function changePlan(planCode: string, billingInterval: BillingInterval) {
    if (!planCode) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const res = await apiFetch(`/admin/organizations/${id}/plan`, {
        method: 'PATCH',
        body: JSON.stringify({ planCode, billingInterval }),
      })
      if (!res.ok) {
        setError(`Plan change failed: ${await errorText(res)}`)
        return
      }
      setNotice(`Plan changed to ${planCode} (${billingInterval}) — a fresh period was seeded.`)
      await load()
    } catch (e) {
      setError(`Plan change failed: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setBusy(false)
    }
  }

  async function run(action: Exclude<PendingAction, null>) {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const res = await apiFetch(`/admin/organizations/${id}/${action}`, { method: 'POST' })
      if (!res.ok) {
        setError(`Action failed (${res.status})`)
        return
      }
      setNotice(
        action === 'suspend'
          ? 'Team suspended — member seats and subscription deactivated.'
          : action === 'resume'
            ? 'Team resumed — owner and seats reactivated.'
            : 'Period renewed — pool and member quotas reseeded.',
      )
      await load()
    } finally {
      setBusy(false)
      setPending(null)
    }
  }

  const pool = org?.creditPool ?? null
  const activeMembers = (org?.members ?? []).filter((m) => m.status === 'active')

  /**
   * Submit a team credit movement. All three kinds share the backend's
   * guardrails (mandatory reason, per-action cap, audited in-transaction), so
   * the error body is surfaced verbatim — a refusal here is usually "over the
   * cap" or "adjustment disabled", both actionable by the operator.
   */
  async function submitAdjust() {
    if (!adjust) return
    const credits = Number.parseInt(adjust.credits, 10)
    if (!Number.isInteger(credits) || credits <= 0) {
      setAdjustError('Credits must be a positive whole number.')
      return
    }
    if (!adjust.reason.trim()) {
      setAdjustError('A reason is required for every credit movement.')
      return
    }
    setAdjustBusy(true)
    setAdjustError('')
    try {
      const path =
        adjust.kind === 'seat-deduct'
          ? `/admin/organizations/${id}/members/${adjust.memberUserId}/credits/deduct`
          : `/admin/organizations/${id}/credits/${adjust.kind}`
      const res = await apiFetch(path, {
        method: 'POST',
        body: JSON.stringify({ credits, reason: adjust.reason.trim() }),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string | string[] }
        const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message
        setAdjustError(msg ?? `Adjustment failed (${res.status})`)
        return
      }
      const result = (await res.json()) as {
        appliedCredits: number
        clamped?: boolean
        poolRemainingAfter?: number
        bucketCreditsAfter?: number
      }
      const applied = result.appliedCredits
      setNotice(
        `${applied > 0 ? '+' : ''}${applied.toLocaleString()} credits applied${
          adjust.kind === 'seat-deduct' ? ` to ${adjust.memberLabel ?? 'member'}` : ' to the team pool'
        }. ${
          result.poolRemainingAfter != null
            ? `Pool remaining: ${result.poolRemainingAfter.toLocaleString()}.`
            : result.bucketCreditsAfter != null
              ? `Seat remaining: ${result.bucketCreditsAfter.toLocaleString()}.`
              : ''
        }${result.clamped ? ' (clamped to the available balance)' : ''}`,
      )
      setAdjust(null)
      await load()
    } finally {
      setAdjustBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <SectionHeader
        title={org?.name ?? `Team #${id}`}
        subtitle={org ? `/${org.slug} · ${billingStatusLabel(org)}` : undefined}
        actions={
          <div className="flex items-center gap-2.5 flex-wrap">
            <Link
              href="/admin/organizations"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Teams</span>
            </Link>

            {canManageOrg && (
              <>
                <button
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors"
                  disabled={busy}
                  onClick={() => setPending('renew')}
                >
                  <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
                  <span>Renew Period</span>
                </button>

                {org?.status === 'suspended' ? (
                  <button
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition-colors"
                    disabled={busy}
                    onClick={() => setPending('resume')}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Resume Team</span>
                  </button>
                ) : (
                  <button
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 transition-colors"
                    disabled={busy}
                    onClick={() => setPending('suspend')}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Suspend Team</span>
                  </button>
                )}
              </>
            )}
          </div>
        }
      />

      {error && (
        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 flex-shrink-0 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {!org ? (
        <Skeleton height={240} />
      ) : (
        <>
          {/* KPI Stat Grid */}
          <StatGrid>
            <StatCard
              label="Active Members"
              value={activeMembers.length.toLocaleString()}
              icon={<Users className="w-4 h-4 text-emerald-400" />}
              tone="green"
            />
            <StatCard
              label="Subscription Plan"
              value={org.plan?.name ?? '—'}
              hint={org.plan ? `${usd(org.plan.priceCents)}/mo` : undefined}
              icon={<CreditCard className="w-4 h-4 text-sky-400" />}
              tone="blue"
            />
            <StatCard
              label="Pool Consumption"
              value={`${poolUsedPct(pool).toFixed(0)}%`}
              hint={pool ? `${pool.usedCredits.toLocaleString()} / ${pool.totalCredits.toLocaleString()}` : undefined}
              icon={<DollarSign className="w-4 h-4 text-purple-400" />}
              tone="purple"
            />
            <StatCard
              label="Allocated Quotas"
              value={allocatedCredits(org.members).toLocaleString()}
              hint="Sum of individual seat quotas"
              icon={<Building2 className="w-4 h-4 text-amber-400" />}
              tone="amber"
            />
          </StatGrid>

          {/* Details Overview Card */}
          <div className="p-6 rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md space-y-4">
            <h3 className="text-xs font-mono font-bold tracking-wider uppercase text-slate-200 m-0 pb-3 border-b border-white/10">
              Team Overview &amp; SSO Binding
            </h3>

            {/* The team equivalent of the personal plan override on the user page. */}
            {canManageOrg && (
              <div className="max-w-xl">
                <PlanOverridePicker
                  key={org.plan?.code ?? 'none'}
                  mode="team"
                  currentCode={org.plan?.code ?? ''}
                  plans={tiers}
                  busy={busy}
                  label="Subscription plan (starting a new period)"
                  submitLabel="Apply Team Plan"
                  helperText="Changes the tier and reseeds the pool with that tier's allowance. Unused plan credit carries; purchased credit keeps what is left. Multi-month terms refresh credits every 30 days."
                  onApply={(code, interval) => changePlan(code, interval)}
                />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-mono">
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-slate-400 text-[11px] uppercase">SSO Domain</span>
                <div className="font-semibold text-white">{org.ssoDomain ?? 'Invite Only'}</div>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-slate-400 text-[11px] uppercase">Owner Account</span>
                <div>
                  <Link href={`/admin/users/${org.adminId}`} className="text-emerald-400 hover:underline font-semibold">
                    User #{org.adminId}
                  </Link>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-slate-400 text-[11px] uppercase">Status</span>
                <div>
                  <Badge tone={statusTone(org.status)} dot>{org.status}</Badge>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-slate-400 text-[11px] uppercase">Subscription</span>
                <div className="text-slate-200">
                  {org.subscription
                    ? `${org.subscription.status} (period ends ${fmtDate(org.subscription.currentPeriodEnd)})`
                    : 'None active'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-slate-400 text-[11px] uppercase">Credit Period Ends</span>
                <div className="text-slate-200">{fmtDate(pool?.periodEnd ?? null)}</div>
              </div>

              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-slate-400 text-[11px] uppercase">Created At</span>
                <div className="text-slate-200">{fmtDateTime(org.createdAt)}</div>
              </div>
            </div>
          </div>

          {/* Team credit adjustment: pool grant/deduct. The personal user-page
              adjustment moves credit_topups, which a team never spends from —
              this is the operator's handle on the shared pool itself. */}
          <div className="p-6 rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
                <DollarSign className="w-4 h-4 text-emerald-400" />
                <span>Team Credit Pool</span>
              </div>
              {canManageCredits && (
                <div className="flex items-center gap-2">
                  <button
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition-colors disabled:opacity-50"
                    disabled={busy || adjustBusy}
                    onClick={() => { setAdjustError(''); setAdjust({ kind: 'grant', credits: '', reason: '' }) }}
                  >
                    Grant Credits
                  </button>
                  <button
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 transition-colors disabled:opacity-50"
                    disabled={busy || adjustBusy}
                    onClick={() => { setAdjustError(''); setAdjust({ kind: 'deduct', credits: '', reason: '' }) }}
                  >
                    Deduct Credits
                  </button>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-slate-400 text-[11px] uppercase">Plan Allowance</span>
                <div className="text-slate-200">{(pool?.totalCredits ?? 0).toLocaleString()}</div>
              </div>
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-slate-400 text-[11px] uppercase">Used</span>
                <div className="text-slate-200">{(pool?.usedCredits ?? 0).toLocaleString()}</div>
              </div>
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-slate-400 text-[11px] uppercase">Purchased (PAYG)</span>
                <div className="text-slate-200">{(pool?.extraCredits ?? 0).toLocaleString()}</div>
              </div>
              <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-1">
                <span className="text-slate-400 text-[11px] uppercase">Remaining</span>
                <div className="text-emerald-400 font-semibold">{(pool?.remainingCredits ?? 0).toLocaleString()}</div>
              </div>
            </div>
            <p className="m-0 text-[11px] font-mono text-slate-400 leading-snug">
              Deductions take purchased credits first, then the plan allowance (never below what
              was already spent). Every movement is capped by maxAdminCreditGrant and written to
              the audit trail with your reason. Owner-funded teams have no pool — adjust the
              owner&apos;s personal credits instead.
            </p>
          </div>

          {/* Members Table */}
          <div className="p-6 rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Team Roster ({org.members.length})</span>
              </div>
            </div>

            {org.members.length === 0 ? (
              <EmptyState>No members enrolled.</EmptyState>
            ) : (
              <div className="table-scroll au-table-wrap au-paper border border-white/10 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
                      <th className="py-2.5 px-3">Member</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3 text-right">Quota Limit</th>
                      <th className="py-2.5 px-3 text-right">Remaining</th>
                      <th className="py-2.5 px-3">Enrolled</th>
                      <th className="py-2.5 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-sans">
                    {org.members.map((m) => (
                      <tr key={m.userId} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-2.5 px-3">
                          <Link href={`/admin/users/${m.userId}`} className="font-semibold text-white hover:text-emerald-400 transition-colors">
                            {m.displayName || m.email || `User #${m.userId}`}
                          </Link>
                          {m.email && <div className="text-[11px] font-mono text-slate-400">{m.email}</div>}
                        </td>
                        <td className="py-2.5 px-3">
                          <Badge>{m.role}</Badge>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-slate-200">
                          {m.bucketQuota.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-emerald-400 font-semibold">
                          {m.bucketCredits.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-300">
                          {fmtDate(m.joinedAt)}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Badge tone={statusTone(m.status === 'active' ? 'active' : 'warn')}>
                              {m.status}
                            </Badge>
                            {canManageCredits && m.status === 'active' && m.bucketCredits > 0 && (
                              <button
                                className="px-2 py-1 rounded-md text-[10px] font-mono bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 transition-colors disabled:opacity-50"
                                disabled={busy || adjustBusy}
                                title="Deduct credits from this member's seat quota"
                                onClick={() => {
                                  setAdjustError('')
                                  setAdjust({
                                    kind: 'seat-deduct',
                                    memberUserId: m.userId,
                                    memberLabel: m.displayName || m.email || `User #${m.userId}`,
                                    credits: '',
                                    reason: '',
                                  })
                                }}
                              >
                                Deduct
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Pending Invites */}
          <div className="p-6 rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
                <UserPlus className="w-4 h-4 text-sky-400" />
                <span>Pending Invites</span>
              </div>
            </div>

            {org.invites.filter((i) => i.status === 'pending').length === 0 ? (
              <EmptyState>No pending invites.</EmptyState>
            ) : (
              <div className="table-scroll au-table-wrap au-paper border border-white/10 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
                      <th className="py-2.5 px-3">Email</th>
                      <th className="py-2.5 px-3">Role</th>
                      <th className="py-2.5 px-3">Expires</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-sans">
                    {org.invites
                      .filter((i) => i.status === 'pending')
                      .map((i) => (
                        <tr key={i.id} className="hover:bg-white/[0.02]">
                          <td className="py-2.5 px-3 font-mono text-slate-200">{i.email}</td>
                          <td className="py-2.5 px-3"><Badge>{i.role}</Badge></td>
                          <td className="py-2.5 px-3 font-mono text-slate-400">{fmtDateTime(i.expiresAt)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Payments History */}
          <div className="p-6 rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
                <CreditCard className="w-4 h-4 text-emerald-400" />
                <span>Billing &amp; Payment Transactions</span>
              </div>
            </div>

            {org.payments.length === 0 ? (
              <EmptyState>No billing records found.</EmptyState>
            ) : (
              <div className="table-scroll au-table-wrap au-paper border border-white/10 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
                      <th className="py-2.5 px-3">ID</th>
                      <th className="py-2.5 px-3">Plan</th>
                      <th className="py-2.5 px-3">Gateway</th>
                      <th className="py-2.5 px-3">Amount</th>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-sans">
                    {org.payments.map((pm) => (
                      <tr key={pm.id} className="hover:bg-white/[0.02]">
                        <td className="py-2.5 px-3 font-mono text-slate-400">#{pm.id}</td>
                        <td className="py-2.5 px-3 font-semibold text-slate-200">{pm.planCode ?? '—'}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-300">{pm.provider}</td>
                        <td className="py-2.5 px-3 font-mono text-emerald-400 font-bold">{usd(pm.amountCents)}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-300">{fmtDate(pm.paidAt ?? pm.createdAt)}</td>
                        <td className="py-2.5 px-3 text-right">
                          <Badge tone={statusTone(pm.status)}>{pm.status}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        open={pending === 'renew'}
        title="Force Period Renewal?"
        message="Reseed the credit pool and reset all member seat allocations to their monthly quota immediately."
        confirmLabel="Renew Period"
        tone="active"
        onConfirm={() => run('renew')}
        onCancel={() => setPending(null)}
      />

      <ConfirmDialog
        open={pending === 'suspend'}
        title="Suspend Organization?"
        message={`Deactivate "${org?.name}" and revoke access for all members. This can be reversed at any time.`}
        confirmLabel="Suspend Organization"
        tone="danger"
        onConfirm={() => run('suspend')}
        onCancel={() => setPending(null)}
      />

      <ConfirmDialog
        open={pending === 'resume'}
        title="Resume Organization?"
        message={`Reactivate "${org?.name}" and restore team access.`}
        confirmLabel="Resume Organization"
        tone="active"
        onConfirm={() => run('resume')}
        onCancel={() => setPending(null)}
      />

      {/* Credit adjustment dialog: amount + mandatory audited reason. Uses the
          same overlay pattern as ConfirmDialog but needs inputs, so it is
          rendered inline rather than through the message-only helper. */}
      {adjust && (
        <div className="dialog-overlay" onClick={() => !adjustBusy && setAdjust(null)}>
          <div className="dialog" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginTop: 0 }}>
              {adjust.kind === 'grant'
                ? 'Grant credits to team pool'
                : adjust.kind === 'deduct'
                  ? 'Deduct credits from team pool'
                  : `Deduct seat credits — ${adjust.memberLabel}`}
            </h3>
            <p style={{ opacity: 0.75, fontSize: '0.92rem' }}>
              {adjust.kind === 'grant'
                ? 'Adds permanent purchased credits to the shared pool. Audited with your reason.'
                : adjust.kind === 'deduct'
                  ? 'Takes purchased credits first, then the plan allowance. Clamped to what is left; never leaves a hidden debt.'
                  : 'Lowers this member\u2019s seat quota and remaining credits. The team pool is untouched. Clamped to their remaining bucket.'}
            </p>
            <div className="space-y-3">
              <Field label="Credits (positive whole number)">
                <input
                  className="admin-input w-full text-sm font-mono"
                  inputMode="numeric"
                  placeholder="e.g. 500"
                  value={adjust.credits}
                  onChange={(e) => setAdjust({ ...adjust, credits: e.target.value })}
                  disabled={adjustBusy}
                />
              </Field>
              <Field label="Audited reason (required)">
                <input
                  className="admin-input w-full text-sm"
                  placeholder="e.g. Clawback of duplicate goodwill grant"
                  value={adjust.reason}
                  onChange={(e) => setAdjust({ ...adjust, reason: e.target.value })}
                  disabled={adjustBusy}
                />
              </Field>
              {adjustError && (
                <div className="p-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 text-xs">
                  {adjustError}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.25rem' }}>
              <button className="btn-ghost" disabled={adjustBusy} onClick={() => setAdjust(null)}>
                Cancel
              </button>
              <button
                className="btn-primary"
                style={adjust.kind !== 'grant' ? { background: 'var(--red)', boxShadow: 'none', color: '#fff' } : undefined}
                disabled={adjustBusy || !adjust.credits || !adjust.reason.trim()}
                onClick={() => void submitAdjust()}
              >
                {adjustBusy ? 'Applying…' : adjust.kind === 'grant' ? 'Grant' : 'Deduct'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
