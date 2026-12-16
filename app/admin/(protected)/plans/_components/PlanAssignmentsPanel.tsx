'use client'

import { useEffect, useState } from 'react'
import { Building2, Check, Search, Trash2, UserPlus, Users } from 'lucide-react'
import { errorText } from '@/components/admin/ui'
import type {
  PlanAdminView,
  PlanAssignedOrgSummary,
  PlanAssignedUserSummary,
} from '../../../types'

interface SearchUserRow {
  id: number
  email: string | null
  displayName: string | null
}

interface SearchOrgRow {
  id: number
  slug: string
  name: string
}

/**
 * Private/custom plan assignment manager (`PUT /admin/plans/:code/assignments`).
 *
 * Searches users via `GET /admin/users?search=` and organizations via
 * `GET /admin/organizations?search=`, letting admins grant or revoke access
 * to a private plan without making it visible in the public catalog.
 */
export default function PlanAssignmentsPanel({
  plan,
  canEdit,
  apiFetch,
  onUpdated,
}: {
  plan: PlanAdminView
  canEdit: boolean
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  onUpdated: () => Promise<void>
}) {
  const [users, setUsers] = useState<PlanAssignedUserSummary[]>(plan.assignedUsers)
  const [orgs, setOrgs] = useState<PlanAssignedOrgSummary[]>(plan.assignedOrganizations)
  const [note, setNote] = useState('')
  const [userQuery, setUserQuery] = useState('')
  const [orgQuery, setOrgQuery] = useState('')
  const [userResults, setUserResults] = useState<SearchUserRow[]>([])
  const [orgResults, setOrgResults] = useState<SearchOrgRow[]>([])
  const [searchingUsers, setSearchingUsers] = useState(false)
  const [searchingOrgs, setSearchingOrgs] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    setUsers(plan.assignedUsers)
    setOrgs(plan.assignedOrganizations)
  }, [plan.assignedUsers, plan.assignedOrganizations])

  async function searchUsers() {
    const q = userQuery.trim()
    if (!q) return
    setSearchingUsers(true)
    setFeedback('')
    try {
      const res = await apiFetch(
        `/admin/users?search=${encodeURIComponent(q)}&pageSize=8`,
      )
      if (!res.ok) {
        setFeedback(`Error searching users: ${await errorText(res)}`)
        return
      }
      const data = (await res.json()) as { items?: SearchUserRow[] }
      setUserResults(Array.isArray(data.items) ? data.items : [])
    } catch (e) {
      setFeedback(`Error searching users: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setSearchingUsers(false)
    }
  }

  async function searchOrgs() {
    const q = orgQuery.trim()
    if (!q) return
    setSearchingOrgs(true)
    setFeedback('')
    try {
      const res = await apiFetch(
        `/admin/organizations?search=${encodeURIComponent(q)}&pageSize=8`,
      )
      if (!res.ok) {
        setFeedback(`Error searching teams: ${await errorText(res)}`)
        return
      }
      const data = (await res.json()) as { items?: SearchOrgRow[] }
      setOrgResults(Array.isArray(data.items) ? data.items : [])
    } catch (e) {
      setFeedback(`Error searching teams: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setSearchingOrgs(false)
    }
  }

  function addUser(row: SearchUserRow) {
    if (users.some((u) => u.userId === row.id)) return
    setUsers((prev) => [
      ...prev,
      {
        userId: row.id,
        email: row.email,
        displayName: row.displayName,
        note: note.trim() || null,
        createdAt: new Date().toISOString(),
      },
    ])
  }

  function addOrg(row: SearchOrgRow) {
    if (orgs.some((o) => o.organizationId === row.id)) return
    setOrgs((prev) => [
      ...prev,
      {
        organizationId: row.id,
        slug: row.slug,
        name: row.name,
        note: note.trim() || null,
        createdAt: new Date().toISOString(),
      },
    ])
  }

  async function saveAssignments() {
    setSaving(true)
    setFeedback('')
    try {
      const res = await apiFetch(`/admin/plans/${plan.code}/assignments`, {
        method: 'PUT',
        body: JSON.stringify({
          userIds: users.map((u) => u.userId),
          organizationIds: orgs.map((o) => o.organizationId),
          note: note.trim() || undefined,
        }),
      })
      if (!res.ok) {
        setFeedback(`Error: ${await errorText(res)}`)
        return
      }
      const saved = (await res.json().catch(() => null)) as {
        assignedUsers?: PlanAssignedUserSummary[]
        assignedOrganizations?: PlanAssignedOrgSummary[]
      } | null
      if (Array.isArray(saved?.assignedUsers)) setUsers(saved.assignedUsers)
      if (Array.isArray(saved?.assignedOrganizations)) setOrgs(saved.assignedOrganizations)
      setFeedback('Assignments saved.')
      await onUpdated()
    } catch (e) {
      setFeedback(`Error: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.04] p-4 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-amber-300">
            <Users className="w-4 h-4" />
            <span>Private Custom Plan Assignments</span>
          </div>
          <p className="text-[11px] font-mono text-slate-400 mt-1 mb-0">
            Only the assigned {plan.isTeamPlan ? 'organizations or users' : 'users'} below can
            see and purchase this plan. Unassigned accounts receive 403 at checkout.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            disabled={saving}
            onClick={() => void saveAssignments()}
            className="btn-primary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving…' : 'Save Assignments'}</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`text-xs font-mono px-2.5 py-1 rounded-md border inline-block ${
            feedback.startsWith('Error')
              ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
              : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
          }`}
        >
          {feedback}
        </div>
      )}

      {canEdit && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* User search */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase text-slate-400">Add Users</div>
            <div className="flex gap-2">
              <input
                className="admin-input flex-1 text-xs"
                placeholder="Search user email or name…"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void searchUsers()
                  }
                }}
              />
              <button
                type="button"
                disabled={searchingUsers}
                onClick={() => void searchUsers()}
                className="px-3 py-1.5 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 inline-flex items-center gap-1"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{searchingUsers ? '…' : 'Find'}</span>
              </button>
            </div>
            {userResults.length > 0 && (
              <div className="rounded-lg border border-white/10 bg-black/50 divide-y divide-white/5 max-h-40 overflow-y-auto">
                {userResults.map((u) => {
                  const already = users.some((x) => x.userId === u.id)
                  return (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs"
                    >
                      <div className="truncate">
                        <span className="text-white font-medium">
                          {u.email ?? `User #${u.id}`}
                        </span>
                        {u.displayName && (
                          <span className="text-slate-400 ml-1.5">{u.displayName}</span>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={already}
                        onClick={() => addUser(u)}
                        className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 disabled:opacity-40 inline-flex items-center gap-1 shrink-0"
                      >
                        <UserPlus className="w-3 h-3" />
                        <span>{already ? 'Added' : 'Add'}</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Organization search */}
          <div className="space-y-2">
            <div className="text-[11px] font-mono uppercase text-slate-400">
              Add Organizations
            </div>
            <div className="flex gap-2">
              <input
                className="admin-input flex-1 text-xs"
                placeholder="Search organization name or slug…"
                value={orgQuery}
                onChange={(e) => setOrgQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void searchOrgs()
                  }
                }}
              />
              <button
                type="button"
                disabled={searchingOrgs}
                onClick={() => void searchOrgs()}
                className="px-3 py-1.5 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 inline-flex items-center gap-1"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{searchingOrgs ? '…' : 'Find'}</span>
              </button>
            </div>
            {orgResults.length > 0 && (
              <div className="rounded-lg border border-white/10 bg-black/50 divide-y divide-white/5 max-h-40 overflow-y-auto">
                {orgResults.map((o) => {
                  const already = orgs.some((x) => x.organizationId === o.id)
                  return (
                    <div
                      key={o.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs"
                    >
                      <div className="truncate">
                        <span className="text-white font-medium">{o.name}</span>
                        <span className="text-slate-400 font-mono ml-1.5">/{o.slug}</span>
                      </div>
                      <button
                        type="button"
                        disabled={already}
                        onClick={() => addOrg(o)}
                        className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 disabled:opacity-40 inline-flex items-center gap-1 shrink-0"
                      >
                        <Building2 className="w-3 h-3" />
                        <span>{already ? 'Added' : 'Add'}</span>
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {canEdit && (
        <div>
          <input
            className="admin-input w-full text-xs"
            placeholder="Assignment note (optional — e.g. Q4 custom enterprise deal)"
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      )}

      {/* Current assignments */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <div className="text-[11px] font-mono uppercase text-slate-400">
            Assigned Users ({users.length})
          </div>
          {users.length === 0 ? (
            <div className="text-[11px] font-mono text-slate-500">No users assigned yet.</div>
          ) : (
            <div className="space-y-1.5">
              {users.map((u) => (
                <div
                  key={u.userId}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs"
                >
                  <div className="min-w-0">
                    <div className="text-slate-200 truncate font-medium">
                      {u.email ?? `User #${u.userId}`}
                    </div>
                    {u.note && (
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {u.note}
                      </div>
                    )}
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        setUsers((prev) => prev.filter((x) => x.userId !== u.userId))
                      }
                      className="p-1 rounded text-rose-400 hover:bg-rose-500/15"
                      title="Remove user"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-mono uppercase text-slate-400">
            Assigned Organizations ({orgs.length})
          </div>
          {orgs.length === 0 ? (
            <div className="text-[11px] font-mono text-slate-500">
              No organizations assigned yet.
            </div>
          ) : (
            <div className="space-y-1.5">
              {orgs.map((o) => (
                <div
                  key={o.organizationId}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs"
                >
                  <div className="min-w-0">
                    <div className="text-slate-200 truncate font-medium">
                      {o.name} <span className="font-mono text-slate-400">/{o.slug}</span>
                    </div>
                    {o.note && (
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {o.note}
                      </div>
                    )}
                  </div>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        setOrgs((prev) =>
                          prev.filter((x) => x.organizationId !== o.organizationId),
                        )
                      }
                      className="p-1 rounded text-rose-400 hover:bg-rose-500/15"
                      title="Remove organization"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
