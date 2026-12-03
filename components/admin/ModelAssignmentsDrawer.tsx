'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  RefreshCw,
  Search,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import { useAdmin } from '@/app/admin/AdminProvider'
import type { HostedModel } from '@/app/admin/types'
import { Badge, EmptyState, Skeleton, errorText, fmtDateTime } from './ui'

type Permission = 'inherit' | 'grant' | 'deny'
type ExpiryPreset = 'permanent' | '7d' | '14d' | '30d' | 'custom'

interface AssignmentItem {
  id: number
  userId: number
  userEmail: string | null
  userDisplayName: string | null
  userStatus: string
  permission: 'grant' | 'deny'
  expiresAt: string | null
  isExpired: boolean
  reason: string | null
  grantedByEmail: string | null
  grantedByName: string | null
  policyAccepted?: boolean
  policyAcceptedVersion?: number | null
  policyAcceptedAt?: string | null
  identityVerifiedAt?: string | null
  createdAt: string
  updatedAt: string
}

interface ModelAssignmentsResponse {
  model: {
    id: number
    code: string
    label: string
    enabled: boolean
    providerEnabled: boolean
    providerName: string
    providerLabel: string
    accessMode: 'public' | 'restricted'
    modelType?: 'general' | 'assignment'
    identityVerificationMode?: 'none' | 'optional' | 'required'
    requestable?: boolean
    policy?: {
      id: number
      title: string
      version: number
      requiresPolicyAcceptance: boolean
      recordPrompts: boolean
    } | null
    allowedPlanCodes: string[]
  }
  summary: {
    activeGrants: number
    activeDenies: number
    expiredCount: number
    pendingRequests?: number
  }
  page: number
  pageSize: number
  total: number
  items: AssignmentItem[]
}

interface UserSearchCandidate {
  id: number
  email: string | null
  displayName: string | null
  status: string
}

function resolveExpiry(preset: ExpiryPreset, customLocal: string): string | null {
  if (preset === 'permanent') return null
  if (preset === 'custom') {
    if (!customLocal.trim()) return null
    const d = new Date(customLocal)
    return Number.isNaN(d.getTime()) ? null : d.toISOString()
  }
  const days = preset === '7d' ? 7 : preset === '14d' ? 14 : 30
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
}

export function ModelAssignmentsDrawer({
  model,
  onClose,
  onChanged,
}: {
  model: HostedModel
  onClose: () => void
  onChanged?: () => void
}) {
  const { apiFetch, can } = useAdmin()
  const canManage = can('models.access.manage')
  const canViewPrompts = can('model_prompts.view')

  const [data, setData] = useState<ModelAssignmentsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [flash, setFlash] = useState('')

  // Assigned list filter
  const [listSearch, setListSearch] = useState('')
  const [permFilter, setPermFilter] = useState<'all' | 'grant' | 'deny'>('all')
  const [page, setPage] = useState(1)

  // Multi-user search & assignment picker
  const [userQuery, setUserQuery] = useState('')
  const [emailInput, setEmailInput] = useState('')
  const [resolvingEmails, setResolvingEmails] = useState(false)
  const [emailResolveNote, setEmailResolveNote] = useState('')
  const [candidates, setCandidates] = useState<UserSearchCandidate[]>([])
  const [searchingUsers, setSearchingUsers] = useState(false)
  const [selectedUsers, setSelectedUsers] = useState<UserSearchCandidate[]>([])
  const [assignPerm, setAssignPerm] = useState<Permission>('grant')
  const [expiryPreset, setExpiryPreset] = useState<ExpiryPreset>('permanent')
  const [customExpiry, setCustomExpiry] = useState('')

  // Confirmation step
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTargetUsers, setConfirmTargetUsers] = useState<UserSearchCandidate[]>([])
  const [confirmPerm, setConfirmPerm] = useState<Permission>('grant')
  const [confirmExpiresAt, setConfirmExpiresAt] = useState<string | null>(null)
  const [confirmReason, setConfirmReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveErr, setSaveErr] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setErr('')
    try {
      const qs = new URLSearchParams({
        page: String(page),
        pageSize: '20',
        permission: permFilter,
      })
      if (listSearch.trim()) qs.set('search', listSearch.trim())
      const res = await apiFetch(
        `/admin/models/${encodeURIComponent(model.code)}/assignments?${qs.toString()}`,
      )
      if (!res.ok) {
        setErr(await errorText(res))
        return
      }
      setData((await res.json()) as ModelAssignmentsResponse)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load model assignments')
    } finally {
      setLoading(false)
    }
  }, [apiFetch, model.code, page, permFilter, listSearch])

  useEffect(() => {
    void load()
  }, [load])

  // Debounced user search for multi-user assignment
  useEffect(() => {
    if (!canManage) return
    const q = userQuery.trim()
    if (q.length < 2) {
      setCandidates([])
      return
    }
    const timer = setTimeout(async () => {
      setSearchingUsers(true)
      try {
        const res = await apiFetch(
          `/admin/users?search=${encodeURIComponent(q)}&page=1&pageSize=10`,
        )
        if (res.ok) {
          const payload = (await res.json()) as {
            items?: Array<{
              id: number
              email: string | null
              displayName: string | null
              status: string
            }>
          }
          setCandidates(payload.items ?? [])
        }
      } finally {
        setSearchingUsers(false)
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [apiFetch, canManage, userQuery])

  function addSelectedUser(u: UserSearchCandidate) {
    setSelectedUsers((prev) => (prev.some((x) => x.id === u.id) ? prev : [...prev, u]))
    setUserQuery('')
    setCandidates([])
  }

  function removeSelectedUser(id: number) {
    setSelectedUsers((prev) => prev.filter((u) => u.id !== id))
  }

  async function resolveVerifiedEmails() {
    const emails = emailInput
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (emails.length === 0) return
    setResolvingEmails(true)
    setEmailResolveNote('')
    try {
      const res = await apiFetch(
        `/admin/models/${encodeURIComponent(model.code)}/assignments/resolve-emails`,
        {
          method: 'POST',
          body: JSON.stringify({ emails }),
        },
      )
      if (!res.ok) {
        setEmailResolveNote(await errorText(res))
        return
      }
      const payload = (await res.json()) as {
        matched: UserSearchCandidate[]
        unverifiedEmails: string[]
        notFoundEmails: string[]
      }
      if (payload.matched.length > 0) {
        setSelectedUsers((prev) => {
          const seen = new Set(prev.map((u) => u.id))
          const next = [...prev]
          for (const u of payload.matched) {
            if (!seen.has(u.id)) {
              seen.add(u.id)
              next.push(u)
            }
          }
          return next
        })
      }
      const warnings: string[] = []
      if (payload.unverifiedEmails.length > 0) {
        warnings.push(`Unverified email(s) skipped: ${payload.unverifiedEmails.join(', ')}`)
      }
      if (payload.notFoundEmails.length > 0) {
        warnings.push(`Not found: ${payload.notFoundEmails.join(', ')}`)
      }
      setEmailResolveNote(
        warnings.length > 0
          ? warnings.join(' · ')
          : `Matched ${payload.matched.length} verified account(s) by user ID.`,
      )
      setEmailInput('')
    } catch (e) {
      setEmailResolveNote(e instanceof Error ? e.message : 'Failed to resolve emails')
    } finally {
      setResolvingEmails(false)
    }
  }

  function startBulkReview() {
    if (selectedUsers.length === 0) return
    setSaveErr('')
    if (assignPerm !== 'inherit' && expiryPreset === 'custom') {
      const parsed = new Date(customExpiry)
      if (!customExpiry.trim() || Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
        setSaveErr('Custom expiration date must be in the future.')
        return
      }
    }
    setConfirmTargetUsers(selectedUsers)
    setConfirmPerm(assignPerm)
    setConfirmExpiresAt(
      assignPerm === 'inherit' ? null : resolveExpiry(expiryPreset, customExpiry),
    )
    setConfirmReason('')
    setConfirmOpen(true)
  }

  function startSingleRevoke(item: AssignmentItem) {
    setSaveErr('')
    setConfirmTargetUsers([
      {
        id: item.userId,
        email: item.userEmail,
        displayName: item.userDisplayName,
        status: item.userStatus,
      },
    ])
    setConfirmPerm('inherit')
    setConfirmExpiresAt(null)
    setConfirmReason('')
    setConfirmOpen(true)
  }

  async function commitBulk() {
    if (confirmTargetUsers.length === 0) return
    setSaving(true)
    setSaveErr('')
    setFlash('')
    try {
      const res = await apiFetch(
        `/admin/models/${encodeURIComponent(model.code)}/assignments`,
        {
          method: 'PUT',
          body: JSON.stringify({
            userIds: confirmTargetUsers.map((u) => u.id),
            permission: confirmPerm,
            expiresAt: confirmPerm === 'inherit' ? null : confirmExpiresAt,
            reason: confirmReason.trim() || null,
          }),
        },
      )
      if (!res.ok) {
        setSaveErr(await errorText(res))
        return
      }
      const result = (await res.json()) as { changedCount: number }
      setConfirmOpen(false)
      setSelectedUsers([])
      setFlash(
        result.changedCount > 0
          ? `Updated ${result.changedCount} user assignment${result.changedCount === 1 ? '' : 's'} and synced gateway access.`
          : 'No user assignments needed changes.',
      )
      await load()
      onChanged?.()
    } catch (e) {
      setSaveErr(e instanceof Error ? e.message : 'Failed to save assignments')
    } finally {
      setSaving(false)
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`User assignments for ${model.code}`}
    >
      <div className="w-full max-w-2xl h-full bg-[#0e1015] border-l border-white/15 flex flex-col shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Users className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <h3 className="m-0 text-sm font-semibold text-white truncate">
                Specific User Model Assignment
              </h3>
              {model.modelType === 'assignment' || model.accessMode === 'restricted' ? (
                <Badge tone="warn">Assignment Model</Badge>
              ) : (
                <Badge tone="active">General</Badge>
              )}
              {(data?.summary.pendingRequests ?? 0) > 0 && (
                <Link
                  href={`/admin/model-access-requests?modelCode=${encodeURIComponent(model.code)}`}
                  className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25"
                >
                  {data?.summary.pendingRequests} Pending Request
                  {data?.summary.pendingRequests === 1 ? '' : 's'} →
                </Link>
              )}
              {!model.enabled && <Badge tone="danger">Globally Disabled</Badge>}
            </div>
            <div className="text-xs font-mono text-slate-400 mt-0.5 truncate">
              {model.label} · <code>{model.code}</code>
            </div>
          </div>
          <button
            type="button"
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white"
            onClick={onClose}
            aria-label="Close assigned users drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {!model.enabled && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2">
              <Lock className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-400" />
              <span>
                This model is currently <strong>globally disabled</strong>. Global disable stays
                authoritative: assignments can be prepared here, but users cannot access the model
                until it is enabled globally.
              </span>
            </div>
          )}

          {flash && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-mono text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{flash}</span>
            </div>
          )}

          {/* Multi-user assignment builder */}
          {canManage && (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                <UserPlus className="w-3.5 h-3.5 text-emerald-400" />
                Assign or Restrict Users
              </div>

              <div className="flex items-center gap-2">
                <input
                  className="admin-input flex-1 text-xs font-mono"
                  placeholder="Lookup by verified email (comma or space separated)…"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      void resolveVerifiedEmails()
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={resolvingEmails || !emailInput.trim()}
                  onClick={() => void resolveVerifiedEmails()}
                  className="btn-ghost text-xs py-1.5 px-3 shrink-0"
                >
                  {resolvingEmails ? 'Checking…' : 'Find Verified Email'}
                </button>
              </div>
              {emailResolveNote && (
                <div className="text-[11px] font-mono text-amber-300">{emailResolveNote}</div>
              )}

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  className="admin-input w-full text-xs pl-8"
                  placeholder="Search users by email, name, or user ID to select one or multiple…"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                />
                {(candidates.length > 0 || searchingUsers) && (
                  <div className="absolute z-20 left-0 right-0 mt-1 rounded-xl border border-white/15 bg-[#12151d] shadow-xl max-h-52 overflow-y-auto">
                    {searchingUsers ? (
                      <div className="px-3 py-2 text-xs font-mono text-slate-400">
                        Searching users…
                      </div>
                    ) : (
                      candidates.map((u) => {
                        const already = selectedUsers.some((s) => s.id === u.id)
                        return (
                          <button
                            key={u.id}
                            type="button"
                            disabled={already}
                            onClick={() => addSelectedUser(u)}
                            className="w-full text-left px-3 py-2 text-xs hover:bg-white/5 flex items-center justify-between gap-2 disabled:opacity-40"
                          >
                            <span className="truncate text-slate-200">
                              <strong className="font-mono text-emerald-300">#{u.id}</strong>{' '}
                              {u.email || u.displayName || 'Unnamed user'}
                              {u.displayName && u.email ? ` · ${u.displayName}` : ''}
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">
                              {already ? 'Selected' : '+ Select'}
                            </span>
                          </button>
                        )
                      })
                    )}
                  </div>
                )}
              </div>

              {selectedUsers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedUsers.map((u) => (
                    <span
                      key={u.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-emerald-500/15 text-emerald-200 border border-emerald-500/30"
                    >
                      #{u.id} {u.email || u.displayName}
                      <button
                        type="button"
                        onClick={() => removeSelectedUser(u.id)}
                        className="hover:text-white"
                        aria-label={`Remove user #${u.id}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  className="admin-select text-xs py-1.5"
                  value={assignPerm}
                  onChange={(e) => setAssignPerm(e.target.value as Permission)}
                >
                  <option value="grant">Grant Access</option>
                  <option value="deny">Deny Access</option>
                  <option value="inherit">Inherit Subscription Access (Remove Override)</option>
                </select>

                {assignPerm !== 'inherit' && (
                  <>
                    <select
                      className="admin-select text-xs py-1.5"
                      value={expiryPreset}
                      onChange={(e) => setExpiryPreset(e.target.value as ExpiryPreset)}
                    >
                      <option value="permanent">Permanent</option>
                      <option value="7d">7 days</option>
                      <option value="14d">14 days</option>
                      <option value="30d">30 days</option>
                      <option value="custom">Custom date…</option>
                    </select>
                    {expiryPreset === 'custom' && (
                      <input
                        type="datetime-local"
                        className="admin-input text-xs py-1"
                        value={customExpiry}
                        onChange={(e) => setCustomExpiry(e.target.value)}
                      />
                    )}
                  </>
                )}

                <button
                  type="button"
                  disabled={selectedUsers.length === 0}
                  onClick={startBulkReview}
                  className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-500/40 disabled:opacity-40 transition-colors"
                >
                  Review &amp; Apply ({selectedUsers.length})
                </button>
              </div>

              {saveErr && !confirmOpen && (
                <div className="text-xs font-mono text-rose-300">{saveErr}</div>
              )}
            </div>
          )}

          {/* Current overrides list */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                <span>
                  Active Grants:{' '}
                  <strong className="text-emerald-300">{data?.summary.activeGrants ?? 0}</strong>
                </span>
                <span className="text-slate-600">·</span>
                <span>
                  Active Denies:{' '}
                  <strong className="text-rose-300">{data?.summary.activeDenies ?? 0}</strong>
                </span>
              </div>

              <div className="flex items-center gap-2">
                <select
                  className="admin-select text-xs py-1"
                  value={permFilter}
                  onChange={(e) => {
                    setPermFilter(e.target.value as 'all' | 'grant' | 'deny')
                    setPage(1)
                  }}
                >
                  <option value="all">All overrides</option>
                  <option value="grant">Granted only</option>
                  <option value="deny">Denied only</option>
                </select>
                <button
                  type="button"
                  className="btn-ghost text-xs py-1 px-2"
                  onClick={() => void load()}
                  aria-label="Refresh assigned users"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                className="admin-input w-full text-xs pl-8"
                placeholder="Filter currently assigned users…"
                value={listSearch}
                onChange={(e) => {
                  setListSearch(e.target.value)
                  setPage(1)
                }}
              />
            </div>

            {err && (
              <div className="text-xs font-mono text-rose-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                {err}
              </div>
            )}

            {loading && !data ? (
              <Skeleton height={180} />
            ) : !data || data.items.length === 0 ? (
              <EmptyState>No specific user overrides configured for this model yet.</EmptyState>
            ) : (
              <div className="border border-white/10 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-black/50 border-b border-white/10 text-slate-400 font-mono text-[11px] uppercase">
                    <tr>
                      <th className="py-2 px-3">User</th>
                      <th className="py-2 px-3">Permission</th>
                      <th className="py-2 px-3">Expiration</th>
                      <th className="py-2 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {data.items.map((item) => (
                      <tr key={item.id}>
                        <td className="py-2 px-3">
                          <Link
                            href={`/admin/users/${item.userId}`}
                            className="text-slate-100 hover:text-emerald-300 font-medium"
                          >
                            {item.userEmail || item.userDisplayName || `User #${item.userId}`}
                          </Link>
                          <div className="text-[10px] font-mono text-slate-500">
                            #{item.userId}
                            {item.reason ? ` · ${item.reason}` : ''}
                          </div>
                        </td>
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <Badge tone={item.permission === 'grant' ? 'purple' : 'danger'}>
                              {item.permission === 'grant' ? 'Grant Access' : 'Deny Access'}
                            </Badge>
                            {item.isExpired && <Badge tone="warn">Expired</Badge>}
                            {data.model.policy?.requiresPolicyAcceptance &&
                              item.permission === 'grant' &&
                              !item.isExpired && (
                                <Badge tone={item.policyAccepted ? 'active' : 'warn'}>
                                  {item.policyAccepted
                                    ? `Policy v${item.policyAcceptedVersion ?? data.model.policy.version}`
                                    : 'Awaiting Policy'}
                                </Badge>
                              )}
                            {data.model.identityVerificationMode === 'required' &&
                              item.permission === 'grant' &&
                              !item.isExpired && (
                                <Badge tone={item.identityVerifiedAt ? 'active' : 'warn'}>
                                  {item.identityVerifiedAt ? 'ID Verified' : 'ID Pending'}
                                </Badge>
                              )}
                          </div>
                        </td>
                        <td className="py-2 px-3 font-mono text-[11px] text-slate-300">
                          {item.expiresAt ? fmtDateTime(item.expiresAt) : 'Permanent'}
                        </td>
                        <td className="py-2 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2.5">
                            {canViewPrompts && (
                              <Link
                                href={`/admin/prompt-logs?userSearch=${encodeURIComponent(item.userEmail || String(item.userId))}&modelCode=${encodeURIComponent(model.code)}`}
                                className="text-[11px] font-mono text-sky-300 hover:underline"
                              >
                                Prompts
                              </Link>
                            )}
                            {canManage && (
                              <button
                                type="button"
                                className="text-[11px] font-mono text-rose-300 hover:underline"
                                onClick={() => startSingleRevoke(item)}
                              >
                                Revoke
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

            {data && totalPages > 1 && (
              <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                <span>
                  Page {data.page} of {totalPages} ({data.total} total)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn-ghost text-xs py-1 px-2.5"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    className="btn-ghost text-xs py-1 px-2.5"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Summary Dialog */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm bulk user model assignment"
        >
          <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0e1015] shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
              <h4 className="m-0 text-sm font-semibold text-white">Confirm Assignment Summary</h4>
              <button
                type="button"
                className="text-slate-400 hover:text-white"
                onClick={() => !saving && setConfirmOpen(false)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 space-y-1.5 font-mono">
                <div>
                  <span className="text-slate-400">Model:</span>{' '}
                  <strong className="text-white">{model.label}</strong> ({model.code})
                </div>
                <div>
                  <span className="text-slate-400">Permission:</span>{' '}
                  <strong className="text-emerald-300">
                    {confirmPerm === 'grant'
                      ? 'Grant Access'
                      : confirmPerm === 'deny'
                        ? 'Deny Access'
                        : 'Inherit Subscription Access (Remove Override)'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400">Expiration:</span>{' '}
                  <strong className="text-slate-200">
                    {confirmPerm === 'inherit'
                      ? 'Cleared'
                      : confirmExpiresAt
                        ? fmtDateTime(confirmExpiresAt)
                        : 'Permanent'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400">
                    Target User{confirmTargetUsers.length === 1 ? '' : 's'} (
                    {confirmTargetUsers.length}):
                  </span>{' '}
                  <span className="text-slate-200">
                    {confirmTargetUsers
                      .map((u) => `#${u.id} ${u.email || u.displayName || ''}`.trim())
                      .join(', ')}
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block font-mono text-slate-300">Audit Reason / Note</label>
                <textarea
                  className="admin-input w-full text-xs min-h-[68px]"
                  maxLength={500}
                  placeholder="e.g. Granting 7-day preview access to beta cohort"
                  value={confirmReason}
                  onChange={(e) => setConfirmReason(e.target.value)}
                />
              </div>

              {saveErr && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 font-mono flex items-center gap-2">
                  <XCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{saveErr}</span>
                </div>
              )}
            </div>
            <div className="px-5 py-3 border-t border-white/10 bg-black/40 flex justify-end gap-2">
              <button
                type="button"
                className="btn-ghost text-xs py-1.5 px-3"
                disabled={saving}
                onClick={() => setConfirmOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="px-4 py-1.5 rounded-lg text-xs font-mono font-semibold bg-emerald-500 hover:bg-emerald-400 text-black disabled:opacity-50"
                disabled={saving}
                onClick={() => void commitBulk()}
              >
                {saving ? 'Saving…' : 'Confirm & Apply'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
