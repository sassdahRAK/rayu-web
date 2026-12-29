'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Badge,
  EmptyState,
  Field,
  Panel,
  SectionHeader,
  Skeleton,
  StatCard,
  StatGrid,
  TableScroll,
  Tabs,
  errorText,
  fmtDateTime,
  statusTone,
} from '@/components/admin/ui'
import { useAdmin, type AdminSessionInfo } from '../../AdminProvider'
import {
  AdminCurrentSessionCard,
  AdminDeviceIcon,
} from '@/components/admin/AdminCurrentSessionCard'
import {
  canAssignPermission,
  canKickActiveSession,
  canManageRole,
  getStaffActionPolicy,
} from './accessControlRules'
import {
  Crown,
  ShieldCheck,
  UserPlus,
  UserCheck,
  KeyRound,
  LogOut,
  Trash2,
  Pencil,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Smartphone,
  AlertTriangle,
  ArrowRightLeft,
  Check,
  X,
  Users,
  Sliders,
  Globe,
} from 'lucide-react'

interface PermissionDef {
  key: string
  label: string
  group: string
  kind: 'view' | 'modify'
  description: string
  superAdminOnly: boolean
}

interface AdminRoleItem {
  id: number
  slug: string
  name: string
  description: string | null
  isSystem: boolean
  permissions: string[]
  memberCount: number
  createdAt: string
  updatedAt: string
}

interface AdminStaffItem {
  id: number
  email: string | null
  displayName: string | null
  role: string
  isSuperAdmin: boolean
  status: string
  hasPassword: boolean
  tokenVersion: number
  adminRole: { id: number; slug: string; name: string } | null
  grantPermissions: string[]
  revokePermissions: string[]
  effectivePermissions: string[]
  mustChangePassword: boolean
  notes: string | null
  twoFactor: {
    linked: boolean
    hint: string | null
    telegramUsername: string | null
    verifiedAt: string | null
    lastVerifiedAt: string | null
  }
  lastLogin: {
    at: string
    ip: string | null
    deviceLabel: string | null
  } | null
  online?: boolean
  activeSession?: AdminSessionInfo | null
  createdAt: string
}

interface PromotionCandidate {
  id: number
  email: string | null
  displayName: string | null
  hasPassword: boolean
  createdAt: string
}

function groupPermissions(defs: PermissionDef[]): Array<[string, PermissionDef[]]> {
  const map = new Map<string, PermissionDef[]>()
  for (const def of defs) {
    const arr = map.get(def.group) ?? []
    arr.push(def)
    map.set(def.group, arr)
  }
  return [...map.entries()]
}

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-3xl',
}: {
  title: string
  subtitle?: string
  onClose: () => void
  children: React.ReactNode
  maxWidth?: string
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-2xl border border-[var(--border-bright)] bg-[var(--bg2)] shadow-2xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--border)] bg-white/[0.02]">
          <div>
            <h3 className="m-0 text-base font-bold text-white font-sans">{title}</h3>
            {subtitle && (
              <p className="m-0 mt-0.5 text-xs text-[var(--muted)] font-sans">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
        <div className="p-6 overflow-y-auto space-y-5">{children}</div>
      </div>
    </div>
  )
}

/**
 * Grouped permission checkbox matrix supporting BOTH:
 *  - Role mode: toggle exact permissions assigned to a role.
 *  - User override mode: displays the selected base role's baseline and lets the
 *    admin explicitly Grant (+) or Revoke (-) individual assignable keys.
 * Super Admin can assign all catalog permissions; delegated admins are bounded
 * to permissions they themselves hold (`canAssign`).
 */
function PermissionMatrix({
  catalog,
  mode,
  canAssign = (def) => !def.superAdminOnly,
  selected = [],
  onChangeSelected,
  roleBaseline = [],
  grants = [],
  revokes = [],
  onChangeOverrides,
}: {
  catalog: PermissionDef[]
  mode: 'role' | 'override'
  canAssign?: (def: PermissionDef) => boolean
  selected?: string[]
  onChangeSelected?: (next: string[]) => void
  roleBaseline?: string[]
  grants?: string[]
  revokes?: string[]
  onChangeOverrides?: (next: { grants: string[]; revokes: string[] }) => void
}) {
  const groups = useMemo(() => groupPermissions(catalog), [catalog])
  const selectedSet = useMemo(() => new Set(selected), [selected])
  const baselineSet = useMemo(() => new Set(roleBaseline), [roleBaseline])
  const grantSet = useMemo(() => new Set(grants), [grants])
  const revokeSet = useMemo(() => new Set(revokes), [revokes])

  const assignable = useMemo(
    () => catalog.filter((d) => canAssign(d)),
    [catalog, canAssign],
  )
  const assignableKeySet = useMemo(
    () => new Set(assignable.map((d) => d.key)),
    [assignable],
  )

  const toggleRoleKey = (key: string) => {
    if (!onChangeSelected) return
    const next = new Set(selectedSet)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    onChangeSelected([...next])
  }

  const toggleOverrideKey = (key: string) => {
    if (!onChangeOverrides) return
    const inBase = baselineSet.has(key)
    const nextGrants = new Set(grantSet)
    const nextRevokes = new Set(revokeSet)
    const currentlyEffective = (inBase && !nextRevokes.has(key)) || nextGrants.has(key)

    if (currentlyEffective) {
      // Turn OFF
      nextGrants.delete(key)
      if (inBase) nextRevokes.add(key)
    } else {
      // Turn ON
      nextRevokes.delete(key)
      if (!inBase) nextGrants.add(key)
    }
    onChangeOverrides({ grants: [...nextGrants], revokes: [...nextRevokes] })
  }

  return (
    <div className="space-y-4">
      {mode === 'role' && onChangeSelected && (
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <button
            type="button"
            onClick={() =>
              onChangeSelected(
                assignable.filter((d) => d.kind === 'view').map((d) => d.key),
              )
            }
            className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-[var(--border)] text-slate-200 cursor-pointer"
          >
            Select All View
          </button>
          <button
            type="button"
            onClick={() => onChangeSelected(assignable.map((d) => d.key))}
            className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-[var(--border)] text-slate-200 cursor-pointer"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={() => onChangeSelected([])}
            className="px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-[var(--border)] text-[var(--muted)] hover:text-white cursor-pointer"
          >
            Clear All
          </button>
          <span className="ml-auto text-[var(--muted)]">
            {selectedSet.size} / {assignable.length} enabled
          </span>
        </div>
      )}

      {mode === 'override' && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--muted)]">
          <span>
            Checkboxes show effective permissions (base role + per-user overrides).
          </span>
          {onChangeOverrides && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  onChangeOverrides({
                    grants: assignable
                      .filter((d) => !baselineSet.has(d.key))
                      .map((d) => d.key),
                    revokes: [],
                  })
                }
                className="text-emerald-400 hover:text-white cursor-pointer"
              >
                Grant All
              </button>
              <button
                type="button"
                onClick={() =>
                  onChangeOverrides({
                    grants: [],
                    revokes: [...baselineSet].filter((k) => assignableKeySet.has(k)),
                  })
                }
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                Clear All
              </button>
              {(grants.length > 0 || revokes.length > 0) && (
                <button
                  type="button"
                  onClick={() => onChangeOverrides({ grants: [], revokes: [] })}
                  className="text-sky-400 hover:text-white cursor-pointer"
                >
                  Reset overrides ({grants.length > 0 ? `+${grants.length}` : ''}
                  {grants.length > 0 && revokes.length > 0 ? ' / ' : ''}
                  {revokes.length > 0 ? `-${revokes.length}` : ''})
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="space-y-3">
        {groups.map(([groupName, items]) => (
          <div
            key={groupName}
            className="rounded-xl border border-white/10 bg-white/[0.015] overflow-hidden"
          >
            <div className="px-3.5 py-2 border-b border-white/10 bg-white/[0.025] flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-200">
                {groupName}
              </span>
              <span className="text-[10px] font-mono text-[var(--muted)]">
                {items.filter((i) => canAssign(i)).length} / {items.length} assignable
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-white/[0.04]">
              {items.map((def) => {
                const superLocked = def.superAdminOnly
                const outsideCeiling = !superLocked && !canAssign(def)
                const locked = superLocked || outsideCeiling
                const inBase = baselineSet.has(def.key)
                const isGranted = grantSet.has(def.key)
                const isRevoked = revokeSet.has(def.key)
                const checked = superLocked
                  ? false
                  : mode === 'role'
                    ? selectedSet.has(def.key)
                    : (inBase && !isRevoked) || isGranted

                return (
                  <label
                    key={def.key}
                    className={`flex items-start gap-3 p-3 bg-[var(--bg2)] transition-colors ${
                      locked
                        ? 'opacity-60 cursor-not-allowed'
                        : 'hover:bg-white/[0.03] cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      disabled={locked}
                      checked={checked}
                      onChange={() =>
                        mode === 'role'
                          ? toggleRoleKey(def.key)
                          : toggleOverrideKey(def.key)
                      }
                      className="mt-1 accent-[var(--green)]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-medium text-white">
                          {def.label}
                        </span>
                        <span
                          className={`text-[9px] font-mono uppercase px-1.5 py-0.2 rounded border ${
                            def.kind === 'view'
                              ? 'bg-sky-500/10 text-sky-300 border-sky-500/25'
                              : 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                          }`}
                        >
                          {def.kind}
                        </span>
                        {superLocked && (
                          <span className="inline-flex items-center gap-1 text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-rose-500/10 text-rose-300 border border-rose-500/30">
                            <Lock size={9} />
                            Super Admin Only
                          </span>
                        )}
                        {outsideCeiling && (
                          <span className="inline-flex items-center gap-1 text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-white/5 text-slate-400 border border-white/15">
                            <Lock size={9} />
                            Not in your role
                          </span>
                        )}
                        {!locked && mode === 'override' && isGranted && (
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                            +Granted
                          </span>
                        )}
                        {!locked && mode === 'override' && isRevoked && (
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                            -Revoked
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--muted)] mt-0.5 leading-snug">
                        {def.description}
                      </div>
                    </div>
                  </label>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function AccessControlPage() {
  const { apiFetch, token, me, isSuperAdmin, can, adminSession, refreshAccess, logout } = useAdmin()
  const [tab, setTab] = useState<'staff' | 'sessions' | 'roles'>('staff')
  const [catalog, setCatalog] = useState<PermissionDef[]>([])
  const [roles, setRoles] = useState<AdminRoleItem[]>([])
  const [staff, setStaff] = useState<AdminStaffItem[]>([])
  const [activeSessions, setActiveSessions] = useState<AdminSessionInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [banner, setBanner] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)

  // --- Create Admin Modal ---
  const [createOpen, setCreateOpen] = useState(false)
  const [createEmail, setCreateEmail] = useState('')
  const [createName, setCreateName] = useState('')
  const [createPassword, setCreatePassword] = useState('')
  const [createRoleId, setCreateRoleId] = useState<number>(0)
  const [createChatId, setCreateChatId] = useState('')
  const [createNotes, setCreateNotes] = useState('')
  const [createGrants, setCreateGrants] = useState<string[]>([])
  const [createRevokes, setCreateRevokes] = useState<string[]>([])
  const [createReason, setCreateReason] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // --- Promote Existing User Modal ---
  const [promoteOpen, setPromoteOpen] = useState(false)
  const [candidateQuery, setCandidateQuery] = useState('')
  const [candidates, setCandidates] = useState<PromotionCandidate[]>([])
  const [selectedCandidate, setSelectedCandidate] = useState<PromotionCandidate | null>(null)
  const [promoteRoleId, setPromoteRoleId] = useState<number>(0)
  const [promotePassword, setPromotePassword] = useState('')
  const [promoteChatId, setPromoteChatId] = useState('')
  const [promoteReason, setPromoteReason] = useState('')
  const [promoteGrants, setPromoteGrants] = useState<string[]>([])
  const [promoteRevokes, setPromoteRevokes] = useState<string[]>([])

  // --- Edit Admin Staff Modal ---
  const [editingStaff, setEditingStaff] = useState<AdminStaffItem | null>(null)
  const [editName, setEditName] = useState('')
  const [editStatus, setEditStatus] = useState<'active' | 'suspended'>('active')
  const [editRoleId, setEditRoleId] = useState<number>(0)
  const [editGrants, setEditGrants] = useState<string[]>([])
  const [editRevokes, setEditRevokes] = useState<string[]>([])
  const [editPassword, setEditPassword] = useState('')
  const [editChatId, setEditChatId] = useState('')
  const [editNotes, setEditNotes] = useState('')
  const [editReason, setEditReason] = useState('')

  // --- Kick / Kick Session / Reset 2FA / Remove Staff Action Modal ---
  const [actionModal, setActionModal] = useState<
    | {
        kind: 'kick' | 'reset-2fa' | 'remove'
        target: AdminStaffItem
      }
    | {
        kind: 'kick-session'
        targetSession: AdminSessionInfo
      }
    | null
  >(null)
  const [actionReason, setActionReason] = useState('')
  const [removeMode, setRemoveMode] = useState<'demote' | 'suspend'>('demote')

  // --- Transfer Super Admin Modal ---
  const [transferOpen, setTransferOpen] = useState(false)
  const [transferTargetId, setTransferTargetId] = useState<number>(0)
  const [transferPassword, setTransferPassword] = useState('')
  const [transferReason, setTransferReason] = useState('')
  const [transferChallenge, setTransferChallenge] = useState<{
    challengeId: string
    hint: string
  } | null>(null)
  const [transferCode, setTransferCode] = useState('')

  // --- Role Create / Edit Modal ---
  const [roleModal, setRoleModal] = useState<{
    mode: 'create' | 'edit'
    role?: AdminRoleItem
  } | null>(null)
  const [roleSlug, setRoleSlug] = useState('')
  const [roleName, setRoleName] = useState('')
  const [roleDescription, setRoleDescription] = useState('')
  const [rolePermissions, setRolePermissions] = useState<string[]>([])

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [permRes, rolesRes, staffRes, sessionsRes] = await Promise.all([
        apiFetch('/admin/access/permissions'),
        apiFetch('/admin/access/roles'),
        apiFetch('/admin/access/staff'),
        apiFetch('/admin/access/sessions'),
      ])
      if (permRes.ok) {
        const body = (await permRes.json()) as { permissions: PermissionDef[] }
        setCatalog(body.permissions ?? [])
      }
      if (rolesRes.ok) {
        const body = (await rolesRes.json()) as { items: AdminRoleItem[] }
        setRoles(body.items ?? [])
      }
      if (staffRes.ok) {
        const body = (await staffRes.json()) as { items: AdminStaffItem[] }
        setStaff(body.items ?? [])
      } else if (staffRes.status !== 401) {
        throw new Error(await errorText(staffRes))
      }
      if (sessionsRes.ok) {
        const body = (await sessionsRes.json()) as { items: AdminSessionInfo[] }
        setActiveSessions(body.items ?? [])
      } else if (sessionsRes.status !== 401) {
        throw new Error(await errorText(sessionsRes))
      }
    } catch (err) {
      setBanner({ tone: 'err', text: err instanceof Error ? err.message : String(err) })
    } finally {
      setLoading(false)
    }
  }, [apiFetch])

  useEffect(() => {
    if (token) void loadAll()
  }, [token, loadAll])

  // Debounced candidate lookup when Promote modal is open
  useEffect(() => {
    if (!promoteOpen || !token) return
    const timer = setTimeout(() => {
      void (async () => {
        const qs = new URLSearchParams()
        if (candidateQuery.trim()) qs.set('q', candidateQuery.trim())
        const res = await apiFetch(`/admin/access/staff/candidates?${qs.toString()}`)
        if (res.ok) {
          const body = (await res.json()) as { items: PromotionCandidate[] }
          setCandidates(body.items ?? [])
        }
      })()
    }, 200)
    return () => clearTimeout(timer)
  }, [promoteOpen, candidateQuery, apiFetch, token])

  const canAssignDef = useCallback(
    (def: PermissionDef) => canAssignPermission(def, isSuperAdmin, can),
    [isSuperAdmin, can],
  )

  const assignableRoles = useMemo(
    () => roles.filter((r) => canManageRole(r, isSuperAdmin, can)),
    [roles, isSuperAdmin, can],
  )

  const defaultRoleId = useMemo(() => {
    const viewer = assignableRoles.find((r) => r.slug === 'viewer')
    return viewer?.id ?? assignableRoles[0]?.id ?? 0
  }, [assignableRoles])

  const roleBaselineFor = useCallback(
    (roleId: number) => roles.find((r) => r.id === roleId)?.permissions ?? [],
    [roles],
  )

  const openCreateModal = () => {
    setCreateEmail('')
    setCreateName('')
    setCreatePassword('')
    setCreateRoleId(defaultRoleId)
    setCreateChatId('')
    setCreateNotes('')
    setCreateGrants([])
    setCreateRevokes([])
    setCreateReason('')
    setCreateOpen(true)
  }

  const openPromoteModal = () => {
    setCandidateQuery('')
    setSelectedCandidate(null)
    setPromoteRoleId(defaultRoleId)
    setPromotePassword('')
    setPromoteChatId('')
    setPromoteReason('')
    setPromoteGrants([])
    setPromoteRevokes([])
    setPromoteOpen(true)
  }

  const openEditStaffModal = (member: AdminStaffItem) => {
    setEditingStaff(member)
    setEditName(member.displayName ?? '')
    setEditStatus(member.status === 'suspended' ? 'suspended' : 'active')
    setEditRoleId(member.adminRole?.id ?? defaultRoleId)
    setEditGrants(member.grantPermissions ?? [])
    setEditRevokes(member.revokePermissions ?? [])
    setEditPassword('')
    setEditChatId('')
    setEditNotes(member.notes ?? '')
    setEditReason('')
  }

  const openCreateRoleModal = () => {
    setRoleSlug('')
    setRoleName('')
    setRoleDescription('')
    setRolePermissions([])
    setRoleModal({ mode: 'create' })
  }

  const openEditRoleModal = (role: AdminRoleItem) => {
    setRoleSlug(role.slug)
    setRoleName(role.name)
    setRoleDescription(role.description ?? '')
    setRolePermissions(role.permissions)
    setRoleModal({ mode: 'edit', role })
  }

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setBanner(null)
    try {
      const res = await apiFetch('/admin/access/staff', {
        method: 'POST',
        body: JSON.stringify({
          email: createEmail.trim(),
          displayName: createName.trim(),
          password: createPassword,
          adminRoleId: createRoleId,
          grantPermissions: createGrants,
          revokePermissions: createRevokes,
          ...(createChatId.trim() ? { telegramChatId: createChatId.trim() } : {}),
          ...(createNotes.trim() ? { notes: createNotes.trim() } : {}),
          ...(createReason.trim() ? { reason: createReason.trim() } : {}),
        }),
      })
      if (!res.ok) throw new Error(await errorText(res))
      setCreateOpen(false)
      setBanner({
        tone: 'ok',
        text: `Created admin ${createEmail.trim()}. On first login they will link their personal Telegram 2FA.`,
      })
      await loadAll()
    } catch (err) {
      setBanner({ tone: 'err', text: err instanceof Error ? err.message : String(err) })
    } finally {
      setSubmitting(false)
    }
  }

  const handlePromoteUser = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedCandidate) return
    setSubmitting(true)
    setBanner(null)
    try {
      const res = await apiFetch('/admin/access/staff/promote', {
        method: 'POST',
        body: JSON.stringify({
          userId: selectedCandidate.id,
          adminRoleId: promoteRoleId,
          grantPermissions: promoteGrants,
          revokePermissions: promoteRevokes,
          ...(promotePassword ? { password: promotePassword } : {}),
          ...(promoteChatId.trim() ? { telegramChatId: promoteChatId.trim() } : {}),
          reason: promoteReason.trim(),
        }),
      })
      if (!res.ok) throw new Error(await errorText(res))
      setPromoteOpen(false)
      setBanner({
        tone: 'ok',
        text: `Promoted ${selectedCandidate.email ?? `user#${selectedCandidate.id}`} to admin.`,
      })
      await loadAll()
    } catch (err) {
      setBanner({ tone: 'err', text: err instanceof Error ? err.message : String(err) })
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateStaff = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingStaff) return
    setSubmitting(true)
    setBanner(null)
    try {
      const payload: Record<string, unknown> = {
        displayName: editName.trim(),
        ...(editPassword ? { newPassword: editPassword } : {}),
        ...(editChatId.trim() ? { telegramChatId: editChatId.trim() } : {}),
        ...(editReason.trim() ? { reason: editReason.trim() } : {}),
      }
      if (!editingStaff.isSuperAdmin) {
        payload.status = editStatus
        payload.adminRoleId = editRoleId
        payload.grantPermissions = editGrants
        payload.revokePermissions = editRevokes
        payload.notes = editNotes.trim()
      }
      const res = await apiFetch(`/admin/access/staff/${editingStaff.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      })
      if (!res.ok) throw new Error(await errorText(res))
      setEditingStaff(null)
      setBanner({
        tone: 'ok',
        text: `Updated access profile for ${editingStaff.email ?? `admin#${editingStaff.id}`}.`,
      })
      await loadAll()
    } catch (err) {
      setBanner({ tone: 'err', text: err instanceof Error ? err.message : String(err) })
    } finally {
      setSubmitting(false)
    }
  }

  const handleStaffAction = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!actionModal) return
    setSubmitting(true)
    setBanner(null)
    try {
      let res: Response
      if (actionModal.kind === 'kick-session') {
        const { targetSession } = actionModal
        res = await apiFetch(`/admin/access/sessions/${targetSession.id}/kick`, {
          method: 'POST',
          body: JSON.stringify({ reason: actionReason.trim() }),
        })
        if (!res.ok) throw new Error(await errorText(res))
        setActionModal(null)
        setActionReason('')
        setBanner({
          tone: 'ok',
          text: `Ended active session for ${targetSession.email ?? `user#${targetSession.userId}`} (${targetSession.lastIp ?? targetSession.ip ?? 'unknown IP'}).`,
        })
        await loadAll()
        return
      }

      const { kind, target } = actionModal
      if (kind === 'kick') {
        res = await apiFetch(`/admin/access/staff/${target.id}/kick`, {
          method: 'POST',
          body: JSON.stringify({ reason: actionReason.trim() }),
        })
      } else if (kind === 'reset-2fa') {
        res = await apiFetch(`/admin/access/staff/${target.id}/reset-2fa`, {
          method: 'POST',
          body: JSON.stringify({ reason: actionReason.trim() }),
        })
      } else {
        res = await apiFetch(`/admin/access/staff/${target.id}`, {
          method: 'DELETE',
          body: JSON.stringify({ mode: removeMode, reason: actionReason.trim() }),
        })
      }
      if (!res.ok) throw new Error(await errorText(res))
      setActionModal(null)
      setActionReason('')
      const verb =
        kind === 'kick'
          ? 'Kicked active sessions for'
          : kind === 'reset-2fa'
            ? 'Reset Telegram 2FA and ended sessions for'
            : removeMode === 'suspend'
              ? 'Removed and suspended'
              : 'Demoted to regular user:'
      setBanner({ tone: 'ok', text: `${verb} ${target.email ?? `user#${target.id}`}.` })
      await loadAll()
    } catch (err) {
      setBanner({ tone: 'err', text: err instanceof Error ? err.message : String(err) })
    } finally {
      setSubmitting(false)
    }
  }

  const handleStartTransferChallenge = async () => {
    setSubmitting(true)
    setBanner(null)
    try {
      const res = await apiFetch('/admin/access/transfer-superadmin/challenge', {
        method: 'POST',
      })
      if (!res.ok) throw new Error(await errorText(res))
      const body = (await res.json()) as {
        twoFactorRequired: boolean
        challengeId?: string
        hint?: string
      }
      if (body.twoFactorRequired && body.challengeId) {
        setTransferChallenge({
          challengeId: body.challengeId,
          hint: body.hint ?? 'Telegram',
        })
        setBanner({
          tone: 'ok',
          text: `Verification code sent to ${body.hint ?? 'your Telegram'}. Enter it below to complete transfer.`,
        })
      } else {
        setTransferChallenge({ challengeId: '', hint: '2FA disabled' })
      }
    } catch (err) {
      setBanner({ tone: 'err', text: err instanceof Error ? err.message : String(err) })
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmTransfer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!transferTargetId) return
    setSubmitting(true)
    setBanner(null)
    try {
      const res = await apiFetch('/admin/access/transfer-superadmin', {
        method: 'POST',
        body: JSON.stringify({
          targetUserId: transferTargetId,
          currentPassword: transferPassword,
          ...(transferChallenge?.challengeId
            ? { challengeId: transferChallenge.challengeId, twoFactorCode: transferCode }
            : {}),
          reason: transferReason.trim(),
        }),
      })
      if (!res.ok) throw new Error(await errorText(res))
      setTransferOpen(false)
      // Current Super Admin has been demoted & tokenVersion bumped; sign out cleanly.
      logout('session_ended')
    } catch (err) {
      setBanner({ tone: 'err', text: err instanceof Error ? err.message : String(err) })
    } finally {
      setSubmitting(false)
    }
  }

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!roleModal) return
    setSubmitting(true)
    setBanner(null)
    try {
      const res =
        roleModal.mode === 'create'
          ? await apiFetch('/admin/access/roles', {
              method: 'POST',
              body: JSON.stringify({
                slug: roleSlug.trim().toLowerCase(),
                name: roleName.trim(),
                description: roleDescription.trim() || undefined,
                permissions: rolePermissions,
              }),
            })
          : await apiFetch(`/admin/access/roles/${roleModal.role!.id}`, {
              method: 'PATCH',
              body: JSON.stringify({
                name: roleName.trim(),
                description: roleDescription.trim(),
                permissions: rolePermissions,
              }),
            })
      if (!res.ok) throw new Error(await errorText(res))
      setRoleModal(null)
      setBanner({
        tone: 'ok',
        text:
          roleModal.mode === 'create'
            ? `Created custom role "${roleName.trim()}".`
            : `Updated role "${roleName.trim()}". Permissions apply immediately.`,
      })
      await loadAll()
    } catch (err) {
      setBanner({ tone: 'err', text: err instanceof Error ? err.message : String(err) })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteRole = async (role: AdminRoleItem) => {
    if (!window.confirm(`Delete custom role "${role.name}"?`)) return
    setBanner(null)
    try {
      const res = await apiFetch(`/admin/access/roles/${role.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error(await errorText(res))
      setBanner({ tone: 'ok', text: `Deleted custom role "${role.name}".` })
      await loadAll()
    } catch (err) {
      setBanner({ tone: 'err', text: err instanceof Error ? err.message : String(err) })
    }
  }

  const activeSuperAdmin = staff.find((s) => s.isSuperAdmin)
  const linked2faCount = staff.filter((s) => s.twoFactor.linked).length
  const eligibleSuccessors = staff.filter(
    (s) => !s.isSuperAdmin && s.status === 'active',
  )

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Admin Access Control (RBAC)"
        subtitle="Manage the single Super Admin, delegated admin accounts, custom role permission matrices, mandatory per-admin Telegram 2FA, and instant session kicks."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className="btn-ghost inline-flex items-center gap-1.5 text-xs font-mono"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={openPromoteModal}
              className="btn-ghost inline-flex items-center gap-1.5 text-xs font-mono"
            >
              <UserCheck size={14} />
              <span>Promote User</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="btn-primary inline-flex items-center gap-1.5 text-xs"
            >
              <UserPlus size={14} />
              <span>Create Admin</span>
            </button>
          </div>
        }
      />

      {banner && (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs font-mono ${
            banner.tone === 'ok'
              ? 'bg-[rgba(137,94,246,0.08)] border-[rgba(137,94,246,0.28)] text-[var(--green)]'
              : 'bg-[rgba(255,51,102,0.08)] border-[rgba(255,51,102,0.3)] text-[var(--red)]'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* KPI cards */}
      <StatGrid>
        <StatCard
          label="Active Super Admin"
          value={
            <span className="text-base font-mono truncate block">
              {activeSuperAdmin?.email ?? me?.email ?? '—'}
            </span>
          }
          hint="Single exclusive owner (DB-enforced)"
          icon={<Crown className="w-4 h-4 text-amber-400" />}
          tone="amber"
        />
        <StatCard
          label="Admin Team"
          value={staff.length}
          hint={`${activeSessions.length} signed in now · ${staff.filter((s) => !s.isSuperAdmin).length} delegated`}
          icon={<Users className="w-4 h-4 text-sky-400" />}
          tone="blue"
        />
        <StatCard
          label="Telegram 2FA Linked"
          value={`${linked2faCount} / ${staff.length}`}
          hint="Personal per-admin Telegram chat"
          icon={<Smartphone className="w-4 h-4 text-emerald-400" />}
          tone="green"
        />
        <StatCard
          label="Roles Defined"
          value={roles.length}
          hint={`${roles.filter((r) => !r.isSystem).length} custom · ${roles.filter((r) => r.isSystem).length} preset`}
          icon={<Sliders className="w-4 h-4 text-purple-400" />}
          tone="purple"
        />
      </StatGrid>

      <AdminCurrentSessionCard
        session={adminSession}
        refreshing={loading}
        onRefresh={() => {
          void loadAll()
          void refreshAccess()
        }}
      />

      <Tabs
        active={tab}
        onChange={(id) => {
          const nextTab = id as 'staff' | 'sessions' | 'roles'
          setTab(nextTab)
          if (nextTab === 'sessions') {
            void loadAll()
            void refreshAccess()
          }
        }}
        tabs={[
          { id: 'staff', label: 'Admin Team', badge: staff.length },
          { id: 'sessions', label: 'Active Sessions', badge: activeSessions.length },
          { id: 'roles', label: 'Roles & Permission Matrix', badge: roles.length },
        ]}
      />

      {loading ? (
        <Skeleton height={300} />
      ) : tab === 'staff' ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] overflow-hidden">
            <TableScroll variant="paper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Admin Account</th>
                    <th>Role &amp; Access</th>
                    <th>Telegram 2FA</th>
                    <th>Active Session &amp; Last Login</th>
                    <th>Status</th>
                    <th className="text-right">Controls</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((member) => (
                    <tr key={member.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white text-sm">
                            {member.displayName || member.email?.split('@')[0] || `User #${member.id}`}
                          </span>
                          {member.id === me?.id && (
                            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/10 text-slate-300">
                              YOU
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-xs text-[var(--muted)]">
                          {member.email ?? `uid#${member.id}`} · #{member.id}
                        </div>
                        {member.notes && (
                          <div className="text-[11px] text-slate-400 mt-0.5 max-w-[260px] truncate">
                            {member.notes}
                          </div>
                        )}
                      </td>
                      <td>
                        {member.isSuperAdmin ? (
                          <div className="space-y-1">
                            <Badge tone="warn">
                              <Crown size={11} />
                              <span>Super Admin (Full Control)</span>
                            </Badge>
                            <div className="text-[11px] font-mono text-[var(--muted)]">
                              All {member.effectivePermissions.length} permissions · Super Admin owner
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Badge tone="info">
                                {member.adminRole?.name ?? 'Viewer (Fallback)'}
                              </Badge>
                              {member.grantPermissions.length > 0 && (
                                <Badge tone="active">+{member.grantPermissions.length} grant</Badge>
                              )}
                              {member.revokePermissions.length > 0 && (
                                <Badge tone="danger">-{member.revokePermissions.length} revoke</Badge>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-[var(--muted)]">
                              {member.effectivePermissions.length} effective permission(s)
                            </div>
                          </div>
                        )}
                      </td>
                      <td>
                        {member.twoFactor.linked ? (
                          <div>
                            <Badge tone="active">
                              <ShieldCheck size={11} />
                              <span>{member.twoFactor.hint ?? 'Linked'}</span>
                            </Badge>
                            {member.twoFactor.telegramUsername && (
                              <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                                @{member.twoFactor.telegramUsername}
                              </div>
                            )}
                          </div>
                        ) : (
                          <Badge tone="warn">Pending 1st-Login Setup</Badge>
                        )}
                      </td>
                      <td>
                        {member.activeSession ? (
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Badge tone="active">
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)]" />
                                <span>Online Now</span>
                              </Badge>
                              {member.activeSession.isCurrentSession && (
                                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/10 text-emerald-300">
                                  THIS DEVICE
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-xs text-slate-200 flex items-center gap-1.5">
                              <AdminDeviceIcon
                                deviceType={member.activeSession.deviceType}
                                size={12}
                                className="text-emerald-400 shrink-0"
                              />
                              <span>
                                {member.activeSession.lastIp ?? member.activeSession.ip ?? '—'}
                              </span>
                            </div>
                            <div className="font-mono text-[11px] text-[var(--muted)] truncate max-w-[260px]">
                              {member.activeSession.deviceLabel || 'Unknown client'} · active{' '}
                              {fmtDateTime(member.activeSession.lastActiveAt)}
                            </div>
                          </div>
                        ) : member.lastLogin ? (
                          <div className="space-y-0.5">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)]">
                              Offline · Last seen {fmtDateTime(member.lastLogin.at)}
                            </span>
                            <div className="font-mono text-[11px] text-slate-400">
                              {member.lastLogin.ip ?? '—'}
                              {member.lastLogin.deviceLabel
                                ? ` · ${member.lastLogin.deviceLabel}`
                                : ''}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--muted)]">Never signed in</span>
                        )}
                      </td>
                      <td>
                        <Badge tone={statusTone(member.status)}>{member.status}</Badge>
                      </td>
                      <td>
                        {(() => {
                          const policy = getStaffActionPolicy(member, me?.id, isSuperAdmin, can)
                          const hasAnyControl =
                            policy.canEdit ||
                            policy.canKick ||
                            policy.canResetTwoFactor ||
                            policy.canRemove
                          if (!hasAnyControl) {
                            return (
                              <div className="flex items-center justify-end">
                                <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[var(--muted)]">
                                  <Lock size={11} />
                                  <span>{member.id === me?.id ? 'Current Account' : 'Protected'}</span>
                                </span>
                              </div>
                            )
                          }
                          return (
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              {policy.canEdit && (
                                <button
                                  type="button"
                                  onClick={() => openEditStaffModal(member)}
                                  title="Edit role, permissions & profile"
                                  className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-[var(--border)] text-xs font-mono text-white inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Pencil size={12} />
                                  <span>Edit</span>
                                </button>
                              )}
                              {policy.canKick && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionReason('')
                                    setActionModal({ kind: 'kick', target: member })
                                  }}
                                  title="Instant kick — revoke active JWT & refresh tokens immediately"
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs font-mono text-amber-300 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <LogOut size={12} />
                                  <span>Kick</span>
                                </button>
                              )}
                              {policy.canResetTwoFactor && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionReason('')
                                    setActionModal({ kind: 'reset-2fa', target: member })
                                  }}
                                  title="Reset Telegram 2FA binding and force re-pairing on next login"
                                  className="px-2.5 py-1.5 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/30 text-xs font-mono text-sky-300 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <KeyRound size={12} />
                                  <span>Reset 2FA</span>
                                </button>
                              )}
                              {policy.canRemove && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActionReason('')
                                    setRemoveMode('demote')
                                    setActionModal({ kind: 'remove', target: member })
                                  }}
                                  title="Demote back to regular user or suspend"
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-mono text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Trash2 size={12} />
                                  <span>Remove</span>
                                </button>
                              )}
                            </div>
                          )
                        })()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          </div>

          {/* Ownership Transfer Danger Zone — Super Admin only */}
          {isSuperAdmin && (
            <Panel
              title="Super Admin Ownership Transfer"
              subtitle="Only one active Super Admin may exist at any time. Transfer requires your current password and a fresh Telegram 2FA OTP."
              right={
                <button
                  type="button"
                  disabled={eligibleSuccessors.length === 0}
                  onClick={() => {
                    setTransferTargetId(eligibleSuccessors[0]?.id ?? 0)
                    setTransferPassword('')
                    setTransferReason('')
                    setTransferChallenge(null)
                    setTransferCode('')
                    setTransferOpen(true)
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-mono inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ArrowRightLeft size={13} />
                  <span>Transfer Super Admin</span>
                </button>
              }
            >
              <p className="m-0 text-xs text-[var(--muted)] leading-relaxed">
                Transferring ownership atomically promotes the chosen active Admin to Super Admin and demotes your account to Operations Admin, ending both active sessions immediately.
                {eligibleSuccessors.length === 0 && (
                  <span className="text-amber-300">
                    {' '}
                    Create or promote at least one active Admin first to enable transfer.
                  </span>
                )}
              </p>
            </Panel>
          )}
        </div>
      ) : tab === 'sessions' ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] text-xs font-mono text-slate-200 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
              <span>
                Single-session lock is active across all Admin and Super Admin accounts. Signing in from a new browser/device automatically revokes the prior session. CLI and Desktop user sessions are unaffected.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                void loadAll()
                void refreshAccess()
              }}
              className="btn-ghost text-xs font-mono inline-flex items-center gap-1.5"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              <span>Sync Sessions</span>
            </button>
          </div>

          {activeSessions.length === 0 ? (
            <EmptyState>No active admin sessions found.</EmptyState>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] overflow-hidden">
              <TableScroll>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Admin Account</th>
                      <th>Role &amp; 2FA</th>
                      <th>Device, Browser &amp; OS</th>
                      <th>IP Address</th>
                      <th>Timeline</th>
                      <th className="text-right">Controls</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeSessions.map((session) => {
                      const currentIp = session.lastIp ?? session.ip ?? '—'
                      const ipChanged = Boolean(
                        session.ip && session.lastIp && session.ip !== session.lastIp,
                      )
                      const browserOs = [
                        session.browserName
                          ? `${session.browserName}${session.browserVersion ? ` ${session.browserVersion.split('.')[0]}` : ''}`
                          : null,
                        session.osName
                          ? `${session.osName}${session.osVersion ? ` ${session.osVersion}` : ''}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')
                      return (
                        <tr key={session.id}>
                          <td>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-white text-sm">
                                {session.displayName ||
                                  session.email?.split('@')[0] ||
                                  `User #${session.userId}`}
                              </span>
                              {session.isCurrentSession && (
                                <Badge tone="active">YOU · THIS DEVICE</Badge>
                              )}
                              {!session.isCurrentSession && session.userId === me?.id && (
                                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/10 text-slate-300">
                                  YOU
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-xs text-[var(--muted)]">
                              {session.email ?? `uid#${session.userId}`} · #{session.userId}
                            </div>
                          </td>
                          <td>
                            <div className="space-y-1">
                              <Badge tone={session.isSuperAdmin ? 'warn' : 'info'}>
                                {session.isSuperAdmin ? <Crown size={11} /> : <ShieldCheck size={11} />}
                                <span>{session.roleName ?? (session.isSuperAdmin ? 'Super Admin' : 'Admin')}</span>
                              </Badge>
                              <div className="text-[11px] font-mono text-[var(--muted)]">
                                {session.twoFactorLinked ? 'Telegram 2FA linked' : '2FA not linked'}
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-2 text-xs font-mono text-white">
                              <AdminDeviceIcon
                                deviceType={session.deviceType}
                                size={14}
                                className="text-emerald-400 shrink-0"
                              />
                              <span>{session.deviceLabel || browserOs || 'Unknown client'}</span>
                            </div>
                            <div className="text-[11px] font-mono text-[var(--muted)] mt-0.5 truncate max-w-[260px]" title={session.userAgent ?? undefined}>
                              {browserOs || session.deviceType}
                              {session.userAgent ? ` · ${session.userAgent}` : ''}
                            </div>
                          </td>
                          <td>
                            <div className="flex items-center gap-1.5 font-mono text-xs text-slate-100">
                              <Globe size={12} className="text-sky-400 shrink-0" />
                              <span>{currentIp}</span>
                            </div>
                            {ipChanged && (
                              <div className="text-[10px] font-mono text-amber-300 mt-0.5">
                                Login IP: {session.ip}
                              </div>
                            )}
                          </td>
                          <td>
                            <div className="font-mono text-xs text-slate-200 whitespace-nowrap">
                              Active: {fmtDateTime(session.lastActiveAt)}
                            </div>
                            <div className="font-mono text-[11px] text-[var(--muted)] whitespace-nowrap">
                              Signed in: {fmtDateTime(session.createdAt)}
                            </div>
                            <div className="font-mono text-[10px] text-[var(--muted)] whitespace-nowrap">
                              Expires: {fmtDateTime(session.expiresAt)}
                            </div>
                          </td>
                          <td>
                            {(() => {
                              const sessionMember = staff.find((s) => s.id === session.userId)
                              const canManageTarget =
                                isSuperAdmin ||
                                (!session.isSuperAdmin &&
                                  session.userId !== me?.id &&
                                  Boolean(
                                    sessionMember &&
                                      sessionMember.effectivePermissions.every((p) => can(p)),
                                  ))
                              const kickAllowed = canKickActiveSession(
                                session,
                                isSuperAdmin,
                                canManageTarget,
                              )
                              return (
                                <div className="flex items-center justify-end">
                                  {session.isCurrentSession ? (
                                    <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300">
                                      Current Device
                                    </span>
                                  ) : kickAllowed ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActionReason('')
                                        setActionModal({
                                          kind: 'kick-session',
                                          targetSession: session,
                                        })
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs font-mono text-amber-300 inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <LogOut size={12} />
                                      <span>Kick Session</span>
                                    </button>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[var(--muted)]">
                                      <Lock size={11} />
                                      <span>Protected</span>
                                    </span>
                                  )}
                                </div>
                              )
                            })()}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </TableScroll>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="m-0 text-xs text-[var(--muted)]">
              Create custom permission levels or tune built-in presets. Super Admin can assign any permission across all modules; delegated admins can manage roles within their own permissions.
            </p>
            <button
              type="button"
              onClick={openCreateRoleModal}
              className="btn-primary inline-flex items-center gap-1.5 text-xs shrink-0"
            >
              <Plus size={14} />
              <span>Create Role</span>
            </button>
          </div>

          {roles.length === 0 ? (
            <EmptyState>No roles found.</EmptyState>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {roles.map((role) => (
                <Panel
                  key={role.id}
                  title={role.name}
                  subtitle={role.description ?? undefined}
                  right={
                    <div className="flex items-center gap-1.5">
                      <Badge tone={role.isSystem ? 'purple' : 'info'}>
                        {role.isSystem ? 'System Preset' : 'Custom Role'}
                      </Badge>
                      <Badge tone="default">{role.memberCount} admin(s)</Badge>
                    </div>
                  }
                >
                  <div className="space-y-3">
                    <div className="text-[11px] font-mono text-[var(--muted)]">
                      slug: <span className="text-slate-200">{role.slug}</span> ·{' '}
                      {role.permissions.length} permission(s)
                    </div>
                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                      {role.permissions.length === 0 ? (
                        <span className="text-xs text-[var(--muted)]">No permissions assigned</span>
                      ) : (
                        role.permissions.map((perm) => (
                          <span
                            key={perm}
                            className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-[11px] font-mono text-slate-300"
                          >
                            {perm}
                          </span>
                        ))
                      )}
                    </div>
                    <div className="pt-2 border-t border-white/10 flex items-center justify-end gap-2">
                      {(() => {
                        const editable = canManageRole(role, isSuperAdmin, can)
                        return (
                          <>
                            <button
                              type="button"
                              disabled={!editable}
                              onClick={() => openEditRoleModal(role)}
                              title={
                                editable
                                  ? 'Edit role permissions'
                                  : 'Requires all permissions held by this role'
                              }
                              className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-[var(--border)] text-xs font-mono text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Pencil size={12} />
                              <span>Edit Permissions</span>
                            </button>
                            {!role.isSystem && (
                              <button
                                type="button"
                                disabled={!editable || role.memberCount > 0}
                                onClick={() => void handleDeleteRole(role)}
                                title={
                                  !editable
                                    ? 'Requires all permissions held by this role'
                                    : role.memberCount > 0
                                      ? 'Reassign admins using this role before deleting'
                                      : 'Delete custom role'
                                }
                                className="px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-mono text-rose-300 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <Trash2 size={12} />
                                <span>Delete</span>
                              </button>
                            )}
                          </>
                        )
                      })()}
                    </div>
                  </div>
                </Panel>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------------- Create New Admin Modal ---------------- */}
      {createOpen && (
        <ModalShell
          title="Create New Admin Account"
          subtitle="Provision a dedicated admin account with role + optional per-user overrides. Telegram 2FA is paired automatically on first sign-in (or pre-linked via Chat ID)."
          onClose={() => setCreateOpen(false)}
        >
          <form onSubmit={handleCreateStaff} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Admin Email *">
                <input
                  type="email"
                  required
                  className="admin-input w-full text-sm"
                  placeholder="ops@rayucode.com"
                  value={createEmail}
                  onChange={(e) => setCreateEmail(e.target.value)}
                />
              </Field>
              <Field label="Display Name *">
                <input
                  type="text"
                  required
                  className="admin-input w-full text-sm"
                  placeholder="Alice Ops"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                />
              </Field>
              <Field label="Temporary Password (min 10 chars) *">
                <input
                  type="password"
                  required
                  minLength={10}
                  className="admin-input w-full text-sm font-mono"
                  placeholder="Strong temporary password"
                  value={createPassword}
                  onChange={(e) => setCreatePassword(e.target.value)}
                />
              </Field>
              <Field label="Base Admin Role *">
                <select
                  className="admin-select w-full text-sm"
                  value={createRoleId}
                  onChange={(e) => {
                    setCreateRoleId(Number(e.target.value))
                    setCreateGrants([])
                    setCreateRevokes([])
                  }}
                >
                  {assignableRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.slug})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Pre-link Telegram Chat ID (optional)">
                <input
                  type="text"
                  className="admin-input w-full text-sm font-mono"
                  placeholder="Leave blank for First-Login Setup Wizard"
                  value={createChatId}
                  onChange={(e) => setCreateChatId(e.target.value)}
                />
              </Field>
              <Field label="Notes / Department (optional)">
                <input
                  type="text"
                  className="admin-input w-full text-sm"
                  placeholder="e.g. Support Lead"
                  value={createNotes}
                  onChange={(e) => setCreateNotes(e.target.value)}
                />
              </Field>
            </div>

            <Field label="Audit Reason (optional)">
              <input
                type="text"
                className="admin-input w-full text-sm"
                placeholder="Onboarding new operations admin"
                value={createReason}
                onChange={(e) => setCreateReason(e.target.value)}
              />
            </Field>

            <PermissionMatrix
              catalog={catalog}
              mode="override"
              canAssign={canAssignDef}
              roleBaseline={roleBaselineFor(createRoleId)}
              grants={createGrants}
              revokes={createRevokes}
              onChangeOverrides={({ grants, revokes }) => {
                setCreateGrants(grants)
                setCreateRevokes(revokes)
              }}
            />

            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !createRoleId}
                className="btn-primary"
              >
                {submitting ? 'Creating…' : 'Create Admin Account'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* ---------------- Promote Existing User Modal ---------------- */}
      {promoteOpen && (
        <ModalShell
          title="Promote Existing User to Admin"
          subtitle="Search an active customer account and elevate them to an admin role with mandatory Telegram 2FA."
          onClose={() => setPromoteOpen(false)}
        >
          <form onSubmit={handlePromoteUser} className="space-y-5">
            <Field label="Search Active Users by Email or Name">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                />
                <input
                  type="text"
                  className="admin-input w-full pl-9 text-sm"
                  placeholder="Type email or display name…"
                  value={candidateQuery}
                  onChange={(e) => setCandidateQuery(e.target.value)}
                />
              </div>
            </Field>

            <div className="max-h-44 overflow-y-auto rounded-xl border border-white/10 divide-y divide-white/5 bg-white/[0.015]">
              {candidates.length === 0 ? (
                <div className="p-4 text-xs text-[var(--muted)] text-center">
                  No active regular users matched.
                </div>
              ) : (
                candidates.map((c) => {
                  const isSel = selectedCandidate?.id === c.id
                  return (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => setSelectedCandidate(c)}
                      className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSel
                          ? 'bg-[rgba(137,94,246,0.12)] text-white'
                          : 'hover:bg-white/[0.04] text-slate-300'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">
                          {c.displayName || c.email || `User #${c.id}`}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--muted)]">
                          {c.email} · #{c.id}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {!c.hasPassword && (
                          <Badge tone="warn">OAuth-only · needs password</Badge>
                        )}
                        {isSel && <Check size={14} className="text-[var(--green)]" />}
                      </div>
                    </button>
                  )
                })
              )}
            </div>

            {selectedCandidate && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field label="Assign Admin Role *">
                    <select
                      className="admin-select w-full text-sm"
                      value={promoteRoleId}
                      onChange={(e) => {
                        setPromoteRoleId(Number(e.target.value))
                        setPromoteGrants([])
                        setPromoteRevokes([])
                      }}
                    >
                      {assignableRoles.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.slug})
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field
                    label={
                      selectedCandidate.hasPassword
                        ? 'Reset Password (optional)'
                        : 'Initial Admin Password (required for OAuth-only user) *'
                    }
                  >
                    <input
                      type="password"
                      required={!selectedCandidate.hasPassword}
                      minLength={10}
                      className="admin-input w-full text-sm font-mono"
                      placeholder="Min 10 characters"
                      value={promotePassword}
                      onChange={(e) => setPromotePassword(e.target.value)}
                    />
                  </Field>
                  <Field label="Pre-link Telegram Chat ID (optional)">
                    <input
                      type="text"
                      className="admin-input w-full text-sm font-mono"
                      placeholder="Leave blank for First-Login Setup Wizard"
                      value={promoteChatId}
                      onChange={(e) => setPromoteChatId(e.target.value)}
                    />
                  </Field>
                  <Field label="Audit Reason *">
                    <input
                      type="text"
                      required
                      minLength={3}
                      className="admin-input w-full text-sm"
                      placeholder="e.g. Promoted to Operations team"
                      value={promoteReason}
                      onChange={(e) => setPromoteReason(e.target.value)}
                    />
                  </Field>
                </div>

                <PermissionMatrix
                  catalog={catalog}
                  mode="override"
                  canAssign={canAssignDef}
                  roleBaseline={roleBaselineFor(promoteRoleId)}
                  grants={promoteGrants}
                  revokes={promoteRevokes}
                  onChangeOverrides={({ grants, revokes }) => {
                    setPromoteGrants(grants)
                    setPromoteRevokes(revokes)
                  }}
                />
              </>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setPromoteOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || !selectedCandidate || !promoteRoleId}
                className="btn-primary"
              >
                {submitting ? 'Promoting…' : 'Promote to Admin'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* ---------------- Edit Admin Staff Modal ---------------- */}
      {editingStaff && (
        <ModalShell
          title={`Edit Admin: ${editingStaff.email ?? `#${editingStaff.id}`}`}
          subtitle={
            editingStaff.isSuperAdmin
              ? 'Super Admin always holds all permissions. You can update display name, password, or Telegram Chat ID.'
              : 'Change assigned role, toggle per-user permission checkboxes, suspend/activate, or reset credentials.'
          }
          onClose={() => setEditingStaff(null)}
        >
          <form onSubmit={handleUpdateStaff} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Display Name">
                <input
                  type="text"
                  className="admin-input w-full text-sm"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </Field>
              {!editingStaff.isSuperAdmin && (
                <>
                  <Field label="Account Status">
                    <select
                      className="admin-select w-full text-sm"
                      value={editStatus}
                      onChange={(e) =>
                        setEditStatus(e.target.value as 'active' | 'suspended')
                      }
                    >
                      <option value="active">Active</option>
                      <option value="suspended">Suspended (kicks sessions)</option>
                    </select>
                  </Field>
                  <Field label="Assigned Base Role">
                    <select
                      className="admin-select w-full text-sm"
                      value={editRoleId}
                      onChange={(e) => {
                        setEditRoleId(Number(e.target.value))
                        setEditGrants([])
                        setEditRevokes([])
                      }}
                    >
                      {roles
                        .filter(
                          (r) =>
                            canManageRole(r, isSuperAdmin, can) ||
                            r.id === editingStaff.adminRole?.id,
                        )
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name} ({r.slug})
                          </option>
                        ))}
                    </select>
                  </Field>
                  <Field label="Notes">
                    <input
                      type="text"
                      className="admin-input w-full text-sm"
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                    />
                  </Field>
                </>
              )}
              <Field label="Set New Password (optional, revokes sessions)">
                <input
                  type="password"
                  minLength={10}
                  className="admin-input w-full text-sm font-mono"
                  placeholder="Leave blank to keep unchanged"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                />
              </Field>
              <Field label="Override Telegram Chat ID (optional)">
                <input
                  type="text"
                  className="admin-input w-full text-sm font-mono"
                  placeholder={editingStaff.twoFactor.hint ?? 'Not linked yet'}
                  value={editChatId}
                  onChange={(e) => setEditChatId(e.target.value)}
                />
              </Field>
            </div>

            <Field label="Audit Reason (optional)">
              <input
                type="text"
                className="admin-input w-full text-sm"
                placeholder="Describe why access is changing"
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
              />
            </Field>

            {!editingStaff.isSuperAdmin && (
              <PermissionMatrix
                catalog={catalog}
                mode="override"
                canAssign={canAssignDef}
                roleBaseline={roleBaselineFor(editRoleId)}
                grants={editGrants}
                revokes={editRevokes}
                onChangeOverrides={({ grants, revokes }) => {
                  setEditGrants(grants)
                  setEditRevokes(revokes)
                }}
              />
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setEditingStaff(null)}
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Saving…' : 'Save Access Changes'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* ---------------- Kick / Kick Session / Reset 2FA / Remove Staff Modal ---------------- */}
      {actionModal && (
        <ModalShell
          maxWidth="max-w-lg"
          title={
            actionModal.kind === 'kick-session'
              ? `Kick Active Session — ${actionModal.targetSession.email ?? `user#${actionModal.targetSession.userId}`}`
              : actionModal.kind === 'kick'
                ? `Kick Active Sessions — ${actionModal.target.email}`
                : actionModal.kind === 'reset-2fa'
                  ? `Reset Telegram 2FA — ${actionModal.target.email}`
                  : `Remove Admin — ${actionModal.target.email}`
          }
          subtitle={
            actionModal.kind === 'kick-session'
              ? `Immediately revokes session on ${actionModal.targetSession.deviceLabel ?? 'device'} (${actionModal.targetSession.lastIp ?? actionModal.targetSession.ip ?? 'unknown IP'}) and signs them out on their next request.`
              : actionModal.kind === 'kick'
                ? 'Immediately increments tokenVersion, invalidates gateway caches, and forces sign-out on their next request.'
                : actionModal.kind === 'reset-2fa'
                  ? 'Unlinks their Telegram chat and kicks all active sessions. They will be forced through the First-Login Telegram 2FA Setup Wizard next time.'
                  : 'Removes all admin permissions and Telegram 2FA bindings immediately.'
          }
          onClose={() => setActionModal(null)}
        >
          <form onSubmit={handleStaffAction} className="space-y-4">
            {actionModal.kind === 'remove' && (
              <Field label="Removal Mode">
                <select
                  className="admin-select w-full text-sm"
                  value={removeMode}
                  onChange={(e) =>
                    setRemoveMode(e.target.value as 'demote' | 'suspend')
                  }
                >
                  <option value="demote">
                    Demote back to regular active user (keep customer account)
                  </option>
                  <option value="suspend">
                    Demote AND suspend account completely
                  </option>
                </select>
              </Field>
            )}

            <Field label="Mandatory Security Reason *">
              <textarea
                required
                minLength={3}
                rows={3}
                className="admin-input w-full text-sm"
                placeholder="Recorded in both Audit Trail and Admin Login Logs…"
                value={actionReason}
                onChange={(e) => setActionReason(e.target.value)}
              />
            </Field>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setActionModal(null)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || actionReason.trim().length < 3}
                className="btn-primary"
                style={
                  actionModal.kind === 'remove'
                    ? { background: 'var(--red)', color: '#fff', boxShadow: 'none' }
                    : undefined
                }
              >
                {submitting
                  ? 'Executing…'
                  : actionModal.kind === 'kick-session'
                    ? 'Kick This Session'
                    : actionModal.kind === 'kick'
                      ? 'Kick Immediately'
                      : actionModal.kind === 'reset-2fa'
                        ? 'Reset 2FA & Kick'
                        : 'Remove Admin'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* ---------------- Transfer Super Admin Modal ---------------- */}
      {transferOpen && (
        <ModalShell
          maxWidth="max-w-lg"
          title="Transfer Super Admin Ownership"
          subtitle="High-security handover: requires your current password plus a fresh Telegram 2FA OTP."
          onClose={() => setTransferOpen(false)}
        >
          <form onSubmit={handleConfirmTransfer} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-start gap-2.5">
              <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-400" />
              <span>
                After confirmation, you will immediately be demoted to Operations Admin and signed out, while the selected successor becomes the sole active Super Admin.
              </span>
            </div>

            <Field label="Select Successor (Active Admin) *">
              <select
                className="admin-select w-full text-sm"
                value={transferTargetId}
                onChange={(e) => setTransferTargetId(Number(e.target.value))}
              >
                {eligibleSuccessors.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.displayName || s.email} ({s.email})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Your Current Super Admin Password *">
              <input
                type="password"
                required
                className="admin-input w-full text-sm font-mono"
                value={transferPassword}
                onChange={(e) => setTransferPassword(e.target.value)}
              />
            </Field>

            <Field label="Handover Reason *">
              <input
                type="text"
                required
                minLength={3}
                className="admin-input w-full text-sm"
                placeholder="e.g. Scheduled primary owner rotation"
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
              />
            </Field>

            {!transferChallenge ? (
              <button
                type="button"
                onClick={() => void handleStartTransferChallenge()}
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-mono font-semibold cursor-pointer"
              >
                {submitting ? 'Sending Telegram OTP…' : 'Step 1: Send Telegram 2FA Verification Code'}
              </button>
            ) : (
              transferChallenge.challengeId && (
                <Field label={`6-Digit Telegram OTP (${transferChallenge.hint}) *`}>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    className="admin-input w-full text-center font-mono tracking-[0.4em]"
                    placeholder="······"
                    value={transferCode}
                    onChange={(e) =>
                      setTransferCode(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                  />
                </Field>
              )
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setTransferOpen(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  submitting ||
                  !transferChallenge ||
                  (Boolean(transferChallenge.challengeId) && transferCode.length !== 6)
                }
                className="btn-primary"
                style={{ background: 'var(--warn)', color: 'var(--on-action)', boxShadow: 'none' }}
              >
                {submitting ? 'Transferring…' : 'Confirm Ownership Transfer'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* ---------------- Create / Edit Role Modal ---------------- */}
      {roleModal && (
        <ModalShell
          title={
            roleModal.mode === 'create'
              ? 'Create Custom Admin Role'
              : `Edit Role: ${roleModal.role?.name}`
          }
          subtitle="Select exactly which modules this role may View or Modify."
          onClose={() => setRoleModal(null)}
        >
          <form onSubmit={handleSaveRole} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {roleModal.mode === 'create' && (
                <Field label="Role Slug (lowercase, underscores) *">
                  <input
                    type="text"
                    required
                    pattern="^[a-z0-9][a-z0-9_-]{1,62}$"
                    className="admin-input w-full text-sm font-mono"
                    placeholder="e.g. support_lead"
                    value={roleSlug}
                    onChange={(e) => setRoleSlug(e.target.value)}
                  />
                </Field>
              )}
              <Field label="Role Display Name *">
                <input
                  type="text"
                  required
                  className="admin-input w-full text-sm"
                  placeholder="e.g. Support Lead"
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                />
              </Field>
            </div>

            <Field label="Description">
              <input
                type="text"
                className="admin-input w-full text-sm"
                placeholder="What this role is responsible for…"
                value={roleDescription}
                onChange={(e) => setRoleDescription(e.target.value)}
              />
            </Field>

            <PermissionMatrix
              catalog={catalog}
              mode="role"
              canAssign={canAssignDef}
              selected={rolePermissions}
              onChangeSelected={setRolePermissions}
            />

            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => setRoleModal(null)}
              >
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting
                  ? 'Saving…'
                  : roleModal.mode === 'create'
                    ? 'Create Role'
                    : 'Save Role Permissions'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  )
}
