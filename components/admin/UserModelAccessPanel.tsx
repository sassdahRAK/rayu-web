'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react'
import { useAdmin } from '@/app/admin/AdminProvider'
import {
  Badge,
  EmptyState,
  Panel,
  Skeleton,
  StatCard,
  StatGrid,
  TableScroll,
  errorText,
  fmtDateTime,
} from './ui'

export type UserModelPermission = 'inherit' | 'grant' | 'deny'

interface UserModelOverrideView {
  id: number
  permission: 'grant' | 'deny'
  expiresAt: string | null
  isExpired: boolean
  reason: string | null
  grantedByEmail: string | null
  grantedByName: string | null
  createdAt: string
  updatedAt: string
}

interface UserModelRowView {
  id: number
  code: string
  label: string
  description: string | null
  providerName: string
  providerLabel: string
  providers: string[]
  enabled: boolean
  globallyAvailable: boolean
  accessMode: 'public' | 'restricted'
  requestable?: boolean
  allowedPlanCodes: string[]
  subscriptionEligible: boolean
  teamEligible: boolean
  paygEligible: boolean
  effectiveAccess: boolean
  accessSource:
    | 'disabled'
    | 'denied'
    | 'assigned_grant'
    | 'subscription'
    | 'team_plan'
    | 'payg'
    | 'policy_required'
    | 'request_required'
    | 'request_pending'
    | 'request_rejected'
    | 'restricted'
    | 'plan_required'
  policy?: {
    id: number
    slug: string
    title: string
    riskLevel: string
    version: number
    isActive: boolean
    requiresPolicyAcceptance: boolean
    recordPrompts: boolean
  } | null
  policyAcceptedVersion?: number | null
  policyAcceptanceRequired?: boolean
  recordPrompts?: boolean
  pendingRequestId?: number | null
  override: UserModelOverrideView | null
}

interface ModelAccessAuditEntry {
  id: number
  createdAt: string
  actorUserId: number | null
  actorEmail: string | null
  targetUserId: number | null
  modelCode: string
  modelLabel: string | null
  previousPermission: UserModelPermission
  newPermission: UserModelPermission
  previousExpiresAt: string | null
  newExpiresAt: string | null
  reason: string | null
}

interface UserModelAccessResponse {
  user: {
    id: number
    email: string | null
    displayName: string | null
    status: string
    role: string
    personalPlanCode: string
    personalPlanName: string
    teamPlanCode: string | null
    teamPlanName: string | null
    hasPaygBalance: boolean
  }
  summary: {
    totalModels: number
    enabledModels: number
    effectiveAccessCount: number
    activeGrantCount: number
    activeDenyCount: number
    expiredOverrideCount: number
  }
  models: UserModelRowView[]
  audit: ModelAccessAuditEntry[]
}

interface PendingAssignmentChange {
  model: UserModelRowView
  previousPermission: UserModelPermission
  previousExpiresAt: string | null
  permission: UserModelPermission
  expiresAt: string | null
}

type FilterMode = 'all' | 'overridden' | 'accessible' | 'restricted' | 'disabled'
type ExpiryPreset = 'permanent' | '7d' | '14d' | '30d' | 'custom'

const PERMISSION_LABELS: Record<UserModelPermission, string> = {
  inherit: 'Inherit Subscription Access',
  grant: 'Grant Access',
  deny: 'Deny Access',
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function resolvePresetExpiry(preset: ExpiryPreset, customLocal: string): string | null {
  if (preset === 'permanent') return null
  if (preset === 'custom') {
    if (!customLocal.trim()) return null
    const d = new Date(customLocal)
    return Number.isNaN(d.getTime()) ? null : d.toISOString()
  }
  const days = preset === '7d' ? 7 : preset === '14d' ? 14 : 30
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
}

function currentEffectivePermission(row: UserModelRowView): UserModelPermission {
  if (!row.override || row.override.isExpired) return 'inherit'
  return row.override.permission
}

function accessSourceBadge(row: UserModelRowView, planName: string, teamPlanName: string | null) {
  switch (row.accessSource) {
    case 'disabled':
      return <Badge tone="default">Globally Disabled</Badge>
    case 'denied':
      return <Badge tone="danger">Denied (Override)</Badge>
    case 'assigned_grant':
      return <Badge tone="purple">Assigned (Grant)</Badge>
    case 'subscription':
      return <Badge tone="active">Subscription ({planName})</Badge>
    case 'team_plan':
      return <Badge tone="info">Team ({teamPlanName ?? 'Team'})</Badge>
    case 'payg':
      return <Badge tone="info">PAYG Wallet</Badge>
    case 'policy_required':
      return <Badge tone="warn">Awaiting Policy Accept</Badge>
    case 'request_pending':
      return <Badge tone="info">Request Pending</Badge>
    case 'request_rejected':
      return <Badge tone="danger">Request Declined</Badge>
    case 'request_required':
      return <Badge tone="warn">Request Required</Badge>
    case 'restricted':
      return <Badge tone="warn">Assigned Only (Locked)</Badge>
    case 'plan_required':
      return <Badge tone="default">Not on Plan</Badge>
  }
}

function permissionBadge(perm: UserModelPermission) {
  if (perm === 'grant') return <Badge tone="purple">Grant Access</Badge>
  if (perm === 'deny') return <Badge tone="danger">Deny Access</Badge>
  return <Badge tone="default">Inherit Subscription</Badge>
}

export function UserModelAccessPanel({
  userId,
  onChanged,
}: {
  userId: number
  onChanged?: () => void
}) {
  const { apiFetch, token, can } = useAdmin()
  const canManage = can('models.access.manage')

  const [data, setData] = useState<UserModelAccessResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadErr, setLoadErr] = useState('')
  const [statusMsg, setStatusMsg] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null)

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterMode>('all')
  const [selectedCodes, setSelectedCodes] = useState<Set<string>>(() => new Set())

  // Bulk toolbar state
  const [bulkPerm, setBulkPerm] = useState<UserModelPermission>('grant')
  const [bulkPreset, setBulkPreset] = useState<ExpiryPreset>('permanent')
  const [bulkCustomExpiry, setBulkCustomExpiry] = useState('')

  // Per-row staged edits (code -> { permission, expiresAt })
  const [staged, setStaged] = useState<
    Record<string, { permission: UserModelPermission; expiresAt: string | null }>
  >({})

  // Confirmation modal state
  const [pendingConfirm, setPendingConfirm] = useState<PendingAssignmentChange[] | null>(null)
  const [confirmReason, setConfirmReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveErr, setSaveErr] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setLoadErr('')
    try {
      const res = await apiFetch(`/admin/users/${userId}/model-access`)
      if (!res.ok) {
        setLoadErr(await errorText(res))
        return
      }
      const payload = (await res.json()) as UserModelAccessResponse
      setData(payload)
      setStaged({})
      setSelectedCodes(new Set())
    } catch (e) {
      setLoadErr(e instanceof Error ? e.message : 'Failed to load user model access')
    } finally {
      setLoading(false)
    }
  }, [apiFetch, userId])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  const filteredModels = useMemo(() => {
    if (!data) return []
    const q = search.trim().toLowerCase()
    return data.models.filter((m) => {
      if (filter === 'overridden' && !m.override) return false
      if (filter === 'accessible' && !m.effectiveAccess) return false
      if (filter === 'restricted' && m.accessMode !== 'restricted') return false
      if (filter === 'disabled' && m.globallyAvailable) return false
      if (!q) return true
      return (
        m.code.toLowerCase().includes(q) ||
        m.label.toLowerCase().includes(q) ||
        m.providerLabel.toLowerCase().includes(q) ||
        m.providers.some((p) => p.toLowerCase().includes(q))
      )
    })
  }, [data, search, filter])

  const stagedChanges = useMemo<PendingAssignmentChange[]>(() => {
    if (!data) return []
    const byCode = new Map(data.models.map((m) => [m.code, m]))
    const out: PendingAssignmentChange[] = []
    for (const [code, draft] of Object.entries(staged)) {
      const model = byCode.get(code)
      if (!model) continue
      const prevPerm = currentEffectivePermission(model)
      const prevExp = model.override && !model.override.isExpired ? model.override.expiresAt : null
      const samePerm = prevPerm === draft.permission
      const sameExp =
        (prevExp == null && draft.expiresAt == null) ||
        (prevExp != null &&
          draft.expiresAt != null &&
          new Date(prevExp).getTime() === new Date(draft.expiresAt).getTime())
      // Allow saving 'inherit' to clear an expired override row too.
      const clearingExpired = draft.permission === 'inherit' && Boolean(model.override?.isExpired)
      if (!samePerm || !sameExp || clearingExpired) {
        out.push({
          model,
          previousPermission: model.override ? model.override.permission : 'inherit',
          previousExpiresAt: model.override?.expiresAt ?? null,
          permission: draft.permission,
          expiresAt: draft.permission === 'inherit' ? null : draft.expiresAt,
        })
      }
    }
    return out
  }, [data, staged])

  const stagedChangeCodes = useMemo(
    () => new Set(stagedChanges.map((c) => c.model.code)),
    [stagedChanges],
  )

  function toggleSelect(code: string) {
    setSelectedCodes((prev) => {
      const next = new Set(prev)
      if (next.has(code)) next.delete(code)
      else next.add(code)
      return next
    })
  }

  function toggleSelectAllVisible() {
    const visibleCodes = filteredModels.map((m) => m.code)
    const allSelected = visibleCodes.length > 0 && visibleCodes.every((c) => selectedCodes.has(c))
    setSelectedCodes((prev) => {
      const next = new Set(prev)
      if (allSelected) {
        for (const c of visibleCodes) next.delete(c)
      } else {
        for (const c of visibleCodes) next.add(c)
      }
      return next
    })
  }

  function stageRow(
    model: UserModelRowView,
    permission: UserModelPermission,
    expiresAt: string | null,
  ) {
    setStaged((prev) => ({
      ...prev,
      [model.code]: {
        permission,
        expiresAt: permission === 'inherit' ? null : expiresAt,
      },
    }))
  }

  function openBulkReview() {
    if (!data || selectedCodes.size === 0) return
    setSaveErr('')
    if (bulkPerm !== 'inherit' && bulkPreset === 'custom') {
      if (!bulkCustomExpiry.trim()) {
        setStatusMsg({
          text: 'Choose a custom expiration date/time or select Permanent.',
          tone: 'err',
        })
        return
      }
      const parsed = new Date(bulkCustomExpiry)
      if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        setStatusMsg({
          text: 'Custom expiration date must be in the future.',
          tone: 'err',
        })
        return
      }
    }
    const targetExp =
      bulkPerm === 'inherit' ? null : resolvePresetExpiry(bulkPreset, bulkCustomExpiry)
    const changes: PendingAssignmentChange[] = data.models
      .filter((m) => selectedCodes.has(m.code))
      .map((model) => ({
        model,
        previousPermission: model.override ? model.override.permission : 'inherit',
        previousExpiresAt: model.override?.expiresAt ?? null,
        permission: bulkPerm,
        expiresAt: targetExp,
      }))
    setConfirmReason('')
    setPendingConfirm(changes)
  }

  function openStagedReview() {
    if (stagedChanges.length === 0) return
    setSaveErr('')
    for (const c of stagedChanges) {
      if (c.permission !== 'inherit' && c.expiresAt) {
        const d = new Date(c.expiresAt)
        if (Number.isNaN(d.getTime()) || d.getTime() <= Date.now()) {
          setStatusMsg({
            text: `Expiration date for ${c.model.label} must be in the future.`,
            tone: 'err',
          })
          return
        }
      }
    }
    setConfirmReason('')
    setPendingConfirm(stagedChanges)
  }

  async function commitConfirmation() {
    if (!pendingConfirm || pendingConfirm.length === 0) return
    setSaving(true)
    setSaveErr('')
    setStatusMsg(null)
    try {
      const res = await apiFetch(`/admin/users/${userId}/model-access`, {
        method: 'PUT',
        body: JSON.stringify({
          assignments: pendingConfirm.map((c) => ({
            modelCode: c.model.code,
            permission: c.permission,
            expiresAt: c.permission === 'inherit' ? null : c.expiresAt,
          })),
          reason: confirmReason.trim() || null,
        }),
      })
      if (!res.ok) {
        setSaveErr(await errorText(res))
        return
      }
      const payload = (await res.json()) as UserModelAccessResponse & { changedCount: number }
      setData({
        user: payload.user,
        summary: payload.summary,
        models: payload.models,
        audit: payload.audit,
      })
      setStaged({})
      setSelectedCodes(new Set())
      setPendingConfirm(null)
      setConfirmReason('')
      setStatusMsg({
        text:
          payload.changedCount > 0
            ? `Saved ${payload.changedCount} model assignment change${payload.changedCount === 1 ? '' : 's'} and synced gateway access immediately.`
            : 'No changes were required — assignments already matched.',
        tone: 'ok',
      })
      onChanged?.()
    } catch (e) {
      setSaveErr(e instanceof Error ? e.message : 'Failed to save assignments')
    } finally {
      setSaving(false)
    }
  }

  if (loading && !data) return <Skeleton height={340} />
  if (loadErr) {
    return (
      <Panel title="Specific User Model Assignment">
        <div className="flex items-center justify-between gap-3 text-xs text-rose-300 font-mono">
          <span>{loadErr}</span>
          <button className="btn-ghost text-xs py-1 px-3" onClick={() => void load()}>
            Retry
          </button>
        </div>
      </Panel>
    )
  }
  if (!data) return null

  const allVisibleSelected =
    filteredModels.length > 0 && filteredModels.every((m) => selectedCodes.has(m.code))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <StatGrid>
        <StatCard
          label="Accessible Models"
          value={data.summary.effectiveAccessCount}
          hint={`of ${data.summary.enabledModels} globally enabled (${data.summary.totalModels} total)`}
        />
        <StatCard
          label="Assigned Grants"
          value={data.summary.activeGrantCount}
          hint="active per-user grants independent of plan"
        />
        <StatCard
          label="Explicit Denies"
          value={data.summary.activeDenyCount}
          hint={
            data.summary.expiredOverrideCount > 0
              ? `${data.summary.expiredOverrideCount} expired override(s)`
              : 'blocked even if included in plan'
          }
        />
        <StatCard
          label="Baseline Eligibility"
          value={data.user.personalPlanName}
          hint={
            [
              data.user.teamPlanName ? `Team: ${data.user.teamPlanName}` : null,
              data.user.hasPaygBalance ? 'PAYG funded' : 'No PAYG balance',
            ]
              .filter(Boolean)
              .join(' · ')
          }
        />
      </StatGrid>

      {statusMsg && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-mono flex items-center justify-between gap-3 ${
            statusMsg.tone === 'ok'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          <span className="flex items-center gap-2">
            {statusMsg.tone === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            )}
            {statusMsg.text}
          </span>
          <button
            type="button"
            className="opacity-70 hover:opacity-100"
            onClick={() => setStatusMsg(null)}
            aria-label="Dismiss status message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <Panel
        title="Model Assignment"
        right={
          <div className="flex items-center gap-2 flex-wrap">
            {canManage && stagedChanges.length > 0 && (
              <>
                <button
                  type="button"
                  className="btn-ghost text-xs py-1 px-2.5"
                  onClick={() => setStaged({})}
                >
                  Discard ({stagedChanges.length})
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 transition-colors"
                  onClick={openStagedReview}
                >
                  <Check className="w-3.5 h-3.5" />
                  Review &amp; Save ({stagedChanges.length})
                </button>
              </>
            )}
            <button
              type="button"
              className="btn-ghost text-xs py-1 px-2.5 inline-flex items-center gap-1.5"
              onClick={() => void load()}
              disabled={loading}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Search & filter controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                className="admin-input w-full text-xs pl-8"
                placeholder="Search model name, code, or provider…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  ['all', 'All'],
                  ['overridden', 'Assigned / Overridden'],
                  ['accessible', 'Accessible'],
                  ['restricted', 'Assigned-Only Models'],
                  ['disabled', 'Disabled'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                    filter === key
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                      : 'bg-white/[0.03] text-slate-400 border-white/10 hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Multi-select bulk assignment toolbar */}
          {canManage && selectedCodes.size > 0 && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] p-3 flex flex-wrap items-center gap-3">
              <span className="text-xs font-mono font-semibold text-emerald-300">
                {selectedCodes.size} model{selectedCodes.size === 1 ? '' : 's'} selected
              </span>
              <select
                className="admin-select text-xs py-1"
                value={bulkPerm}
                onChange={(e) => setBulkPerm(e.target.value as UserModelPermission)}
                aria-label="Bulk permission state"
              >
                <option value="grant">Grant Access</option>
                <option value="deny">Deny Access</option>
                <option value="inherit">Inherit Subscription Access</option>
              </select>

              {bulkPerm !== 'inherit' && (
                <>
                  <select
                    className="admin-select text-xs py-1"
                    value={bulkPreset}
                    onChange={(e) => setBulkPreset(e.target.value as ExpiryPreset)}
                    aria-label="Bulk expiration preset"
                  >
                    <option value="permanent">Permanent</option>
                    <option value="7d">Expires in 7 days</option>
                    <option value="14d">Expires in 14 days</option>
                    <option value="30d">Expires in 30 days</option>
                    <option value="custom">Custom date…</option>
                  </select>
                  {bulkPreset === 'custom' && (
                    <input
                      type="datetime-local"
                      className="admin-input text-xs py-1"
                      value={bulkCustomExpiry}
                      onChange={(e) => setBulkCustomExpiry(e.target.value)}
                    />
                  )}
                </>
              )}

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  className="btn-ghost text-xs py-1 px-2.5"
                  onClick={() => setSelectedCodes(new Set())}
                >
                  Clear
                </button>
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 transition-colors"
                  onClick={openBulkReview}
                >
                  Review &amp; Apply ({selectedCodes.size})
                </button>
              </div>
            </div>
          )}

          {!canManage && (
            <div className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2 text-[11px] font-mono text-slate-400">
              Read-only view. Editing per-user model assignments requires the{' '}
              <code>models.access.manage</code> permission.
            </div>
          )}

          {filteredModels.length === 0 ? (
            <EmptyState>No models match the current filter.</EmptyState>
          ) : (
            <TableScroll>
              <table style={{ marginTop: 0 }}>
                <thead>
                  <tr>
                    {canManage && (
                      <th style={{ width: 36 }}>
                        <input
                          type="checkbox"
                          checked={allVisibleSelected}
                          onChange={toggleSelectAllVisible}
                          aria-label="Select all visible models"
                        />
                      </th>
                    )}
                    <th>Model</th>
                    <th>Provider(s)</th>
                    <th>Release Status</th>
                    <th>Effective Access</th>
                    <th>Permission Override</th>
                    <th>Expiration</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredModels.map((m) => {
                    const draft = staged[m.code]
                    const activePerm: UserModelPermission = draft
                      ? draft.permission
                      : currentEffectivePermission(m)
                    const activeExpiryIso: string | null = draft
                      ? draft.expiresAt
                      : m.override && !m.override.isExpired
                        ? m.override.expiresAt
                        : null
                    const isDirty = stagedChangeCodes.has(m.code)

                    return (
                      <tr
                        key={m.code}
                        className={isDirty ? 'bg-emerald-500/[0.04]' : undefined}
                      >
                        {canManage && (
                          <td>
                            <input
                              type="checkbox"
                              checked={selectedCodes.has(m.code)}
                              onChange={() => toggleSelect(m.code)}
                              aria-label={`Select model ${m.code}`}
                            />
                          </td>
                        )}
                        <td>
                          <div className="font-medium text-slate-100 text-xs">{m.label}</div>
                          <div className="font-mono text-[11px] text-slate-400">{m.code}</div>
                        </td>
                        <td>
                          <div className="flex flex-wrap gap-1">
                            {m.providers.map((p) => (
                              <span
                                key={p}
                                className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-white/5 border border-white/10 text-slate-300"
                              >
                                {p}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <div className="flex flex-col gap-1 items-start">
                            {!m.globallyAvailable ? (
                              <Badge tone="danger">
                                {m.enabled ? 'Provider Disabled' : 'Globally Disabled'}
                              </Badge>
                            ) : m.accessMode === 'restricted' ? (
                              <Badge tone="warn">Assigned Only</Badge>
                            ) : (
                              <Badge tone="active">Released (Public)</Badge>
                            )}
                          </div>
                        </td>
                        <td>
                          <div className="flex flex-col gap-1 items-start">
                            <span className="inline-flex items-center gap-1.5 text-xs font-mono">
                              {m.effectiveAccess ? (
                                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <ShieldAlert className="w-3.5 h-3.5 text-slate-500" />
                              )}
                              {accessSourceBadge(m, data.user.personalPlanName, data.user.teamPlanName)}
                            </span>
                            {m.override?.isExpired && (
                              <span className="text-[10px] font-mono text-amber-400">
                                Previous {m.override.permission} expired {fmtDateTime(m.override.expiresAt!)}
                              </span>
                            )}
                            {m.policy?.isActive && m.policy.requiresPolicyAcceptance && (
                              <span className="text-[10px] font-mono text-slate-400">
                                {m.policyAcceptedVersion != null && m.policyAcceptedVersion >= m.policy.version
                                  ? `Policy v${m.policyAcceptedVersion} accepted`
                                  : `Needs Policy v${m.policy.version}`}
                                {m.recordPrompts ? ' · Recorded' : ''}
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          {canManage ? (
                            <select
                              className="admin-select text-xs py-1"
                              value={activePerm}
                              aria-label={`Permission for ${m.code}`}
                              onChange={(e) => {
                                const nextPerm = e.target.value as UserModelPermission
                                stageRow(
                                  m,
                                  nextPerm,
                                  nextPerm === 'inherit' ? null : activeExpiryIso,
                                )
                              }}
                            >
                              <option value="inherit">Inherit Subscription Access</option>
                              <option value="grant">Grant Access</option>
                              <option value="deny">Deny Access</option>
                            </select>
                          ) : (
                            permissionBadge(activePerm)
                          )}
                        </td>
                        <td>
                          {activePerm === 'inherit' ? (
                            <span className="text-[11px] font-mono text-slate-500">
                              {m.override?.isExpired && canManage ? (
                                <button
                                  type="button"
                                  className="text-amber-300 hover:underline"
                                  onClick={() => stageRow(m, 'inherit', null)}
                                >
                                  Clear expired row
                                </button>
                              ) : (
                                '—'
                              )}
                            </span>
                          ) : canManage ? (
                            <div className="flex flex-col gap-1">
                              <input
                                type="datetime-local"
                                className="admin-input text-[11px] py-0.5 px-1.5 font-mono"
                                value={toDatetimeLocalValue(activeExpiryIso)}
                                aria-label={`Expiration for ${m.code}`}
                                onChange={(e) => {
                                  const raw = e.target.value
                                  if (!raw) {
                                    stageRow(m, activePerm, null)
                                    return
                                  }
                                  const parsed = new Date(raw)
                                  if (Number.isNaN(parsed.getTime())) return
                                  stageRow(m, activePerm, parsed.toISOString())
                                }}
                              />
                              <div className="flex items-center gap-1.5 text-[10px] font-mono">
                                <button
                                  type="button"
                                  className="text-slate-400 hover:text-emerald-300"
                                  onClick={() =>
                                    stageRow(
                                      m,
                                      activePerm,
                                      new Date(Date.now() + 7 * 86_400_000).toISOString(),
                                    )
                                  }
                                >
                                  +7d
                                </button>
                                <button
                                  type="button"
                                  className="text-slate-400 hover:text-emerald-300"
                                  onClick={() =>
                                    stageRow(
                                      m,
                                      activePerm,
                                      new Date(Date.now() + 30 * 86_400_000).toISOString(),
                                    )
                                  }
                                >
                                  +30d
                                </button>
                                {activeExpiryIso && (
                                  <button
                                    type="button"
                                    className="text-slate-400 hover:text-white"
                                    onClick={() => stageRow(m, activePerm, null)}
                                  >
                                    Permanent
                                  </button>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] font-mono text-slate-300">
                              {activeExpiryIso ? fmtDateTime(activeExpiryIso) : 'Permanent'}
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </TableScroll>
          )}
        </div>
      </Panel>

      {/* Assignment Audit History */}
      <Panel title="Model Assignment Audit History">
        {data.audit.length === 0 ? (
          <EmptyState>No individual model assignments recorded for this user yet.</EmptyState>
        ) : (
          <TableScroll>
            <table style={{ marginTop: 0 }}>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Model</th>
                  <th>Permission Change</th>
                  <th>Expiration</th>
                  <th>Administrator</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {data.audit.map((entry) => (
                  <tr key={entry.id}>
                    <td className="font-mono text-[11px] text-slate-300 whitespace-nowrap">
                      {fmtDateTime(entry.createdAt)}
                    </td>
                    <td>
                      <div className="text-xs text-slate-100">
                        {entry.modelLabel || entry.modelCode}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {entry.modelCode}
                      </div>
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {permissionBadge(entry.previousPermission)}
                        <span className="text-slate-500 font-mono text-xs">→</span>
                        {permissionBadge(entry.newPermission)}
                      </div>
                    </td>
                    <td className="font-mono text-[11px] text-slate-300 whitespace-nowrap">
                      {entry.newPermission === 'inherit'
                        ? '—'
                        : entry.newExpiresAt
                          ? fmtDateTime(entry.newExpiresAt)
                          : 'Permanent'}
                    </td>
                    <td className="font-mono text-[11px] text-slate-300">
                      {entry.actorEmail ?? (entry.actorUserId ? `Admin #${entry.actorUserId}` : '—')}
                    </td>
                    <td className="text-xs text-slate-300 max-w-[260px]">
                      {entry.reason ? (
                        entry.reason
                      ) : (
                        <span className="text-slate-500 italic">No reason provided</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
      </Panel>

      {/* Confirmation Summary Modal */}
      {pendingConfirm && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm model assignment changes"
        >
          <div className="w-full max-w-2xl rounded-2xl border border-white/15 bg-[#0e1015] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <h3 className="m-0 text-sm font-semibold text-white">
                  Confirm Specific User Model Assignment
                </h3>
              </div>
              <button
                type="button"
                className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
                onClick={() => !saving && setPendingConfirm(null)}
                aria-label="Close confirmation dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs font-mono flex flex-wrap gap-x-6 gap-y-1">
                <span>
                  <span className="text-slate-400">Target User:</span>{' '}
                  <strong className="text-white">
                    {data.user.displayName || data.user.email || `User #${data.user.id}`}
                  </strong>{' '}
                  {data.user.email ? `(${data.user.email})` : ''}
                </span>
                <span>
                  <span className="text-slate-400">Plan:</span>{' '}
                  <strong className="text-emerald-300">{data.user.personalPlanName}</strong>
                </span>
              </div>

              {pendingConfirm.some(
                (c) => !c.model.globallyAvailable && c.permission === 'grant',
              ) && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2.5">
                  <Lock className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
                  <span>
                    One or more selected models are currently <strong>globally disabled</strong>.
                    Global disable remains authoritative — this grant will be saved, and the user
                    will gain access only after the model is re-enabled globally.
                  </span>
                </div>
              )}

              <div className="border border-white/10 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-black/50 border-b border-white/10 text-slate-400 font-mono text-[11px] uppercase">
                    <tr>
                      <th className="py-2 px-3">Model</th>
                      <th className="py-2 px-3">Previous → New Permission</th>
                      <th className="py-2 px-3">Expiration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {pendingConfirm.map((c) => (
                      <tr key={c.model.code}>
                        <td className="py-2 px-3">
                          <div className="text-slate-100 font-medium">{c.model.label}</div>
                          <div className="font-mono text-[11px] text-slate-500">{c.model.code}</div>
                        </td>
                        <td className="py-2 px-3">
                          <div className="inline-flex items-center gap-1.5 flex-wrap">
                            {permissionBadge(c.previousPermission)}
                            <span className="text-slate-500 font-mono">→</span>
                            {permissionBadge(c.permission)}
                          </div>
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-slate-300">
                          {c.permission === 'inherit' ? (
                            <span className="text-slate-500">Cleared (inherit)</span>
                          ) : c.expiresAt ? (
                            <span className="inline-flex items-center gap-1">
                              <CalendarClock className="w-3.5 h-3.5 text-emerald-400" />
                              {fmtDateTime(c.expiresAt)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-slate-400" />
                              Permanent
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-mono text-slate-300">
                  Audit Reason / Note{' '}
                  <span className="text-slate-500">(recorded in audit history)</span>
                </label>
                <textarea
                  className="admin-input w-full text-xs min-h-[72px]"
                  maxLength={500}
                  placeholder="e.g. 7-day beta testing access for enterprise pilot user"
                  value={confirmReason}
                  onChange={(e) => setConfirmReason(e.target.value)}
                />
              </div>

              {saveErr && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs font-mono text-rose-300 flex items-center gap-2">
                  <XCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{saveErr}</span>
                </div>
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-white/10 bg-black/40 flex items-center justify-end gap-2.5">
              <button
                type="button"
                className="btn-ghost text-xs py-1.5 px-4"
                disabled={saving}
                onClick={() => setPendingConfirm(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-mono font-semibold bg-emerald-500 hover:bg-emerald-400 text-black transition-colors disabled:opacity-50"
                disabled={saving}
                onClick={() => void commitConfirmation()}
              >
                {saving
                  ? 'Saving & Syncing…'
                  : `Confirm ${pendingConfirm.length} Change${pendingConfirm.length === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
