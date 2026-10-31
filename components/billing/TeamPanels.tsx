'use client'

/**
 * Team billing and API key management panels.
 *
 * # Allocation history is shown, not hidden
 *
 * Allocations are versioned append-only rows rather than a mutable number, so the UI
 * can answer "what was this member allowed to spend last month?" — which is the
 * question that used to be unanswerable and made lowering a quota feel destructive.
 * Showing the history is what makes changing an allocation a safe action rather than a
 * scary one.
 */
import { useCallback, useEffect, useState } from 'react'
import { HBar } from '@/components/Charts'
import { apiUrl } from '@/lib/config'

const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })
const dt = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : '—')

export interface TeamMemberBilling {
  memberUserId: number
  mode: 'fixed' | 'shared'
  allocation: number | null
  consumed: number
  remaining: number | null
  allocationVersionId: number
}

export interface TeamOverview {
  pool: { allocated: number; used: number; remaining: number }
  payg: { balance: number; expiresAtPeriodEnd: boolean }
  totalAvailable: number
  periodEnd: string | null
  members: TeamMemberBilling[]
}

export interface AllocationVersion {
  id: number
  memberUserId: number
  mode: string
  allocationMicro: string | null
  effectiveFrom: string
  effectiveTo: string | null
  currentFlag: number | null
  reason: string | null
}

export function TeamCreditPanel({ overview }: { overview: TeamOverview }) {
  const pct =
    overview.pool.allocated > 0
      ? Math.min(100, (overview.pool.used / overview.pool.allocated) * 100)
      : 0

  return (
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5">
      <h3 className="text-sm font-semibold">Team credits</h3>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div>
          <p className="text-xs opacity-60">Monthly pool</p>
          <p className="text-2xl font-semibold">{fmt(overview.pool.remaining)}</p>
          <p className="text-xs opacity-60">of {fmt(overview.pool.allocated)} remaining</p>
          <div className="mt-2 h-1.5 w-full rounded bg-[var(--canvas-3)]">
            <div
              className="h-1.5 rounded"
              style={{ width: `${pct}%`, background: pct > 90 ? '#dc2626' : '#3b82f6' }}
            />
          </div>
          <p className="mt-2 text-xs opacity-50">
            The hard cap on total team usage. Resets each period.
          </p>
        </div>
        <div>
          <p className="text-xs opacity-60">Purchased team credits</p>
          <p className="text-2xl font-semibold">{fmt(overview.payg.balance)}</p>
          <p className="mt-2 text-xs opacity-50">
            {/* Stated because it is a change: these used to be wiped at every renewal. */}
            Never expire. Used automatically once the monthly pool runs out.
          </p>
        </div>
      </div>
      <p className="mt-4 border-t border-[var(--hairline)] pt-3 text-sm">
        <span className="opacity-60">Total available: </span>
        <strong>{fmt(overview.totalAvailable)}</strong>
        {overview.periodEnd && (
          <span className="ml-3 opacity-60">
            Pool resets {new Date(overview.periodEnd).toLocaleDateString()}
          </span>
        )}
      </p>
    </section>
  )
}

export function MemberAllocationsPanel({
  members,
  memberNames,
  busy,
  onSetAllocation,
  onShowHistory,
}: {
  members: TeamMemberBilling[]
  memberNames: Record<number, string>
  busy: boolean
  onSetAllocation: (memberUserId: number, mode: 'fixed' | 'shared', credits: number) => void
  onShowHistory: (memberUserId: number) => void
}) {
  const [drafts, setDrafts] = useState<Record<number, string>>({})

  const overCommitted =
    members.reduce((s, m) => s + (m.allocation ?? 0), 0)

  return (
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5">
      <h3 className="text-sm font-semibold">Member allocations</h3>
      <p className="mt-1 text-xs opacity-50">
        An allocation is a soft ceiling on what one member may spend. The pool is the
        hard limit, so allocations may deliberately add up to more than the pool —
        that means &ldquo;first come, first served&rdquo;.
      </p>

      <table className="mt-4 w-full text-left text-sm">
        <thead className="opacity-60">
          <tr>
            <th className="py-1 pr-3 font-normal">Member</th>
            <th className="py-1 pr-3 font-normal">Mode</th>
            <th className="py-1 pr-3 text-right font-normal">Used</th>
            <th className="py-1 pr-3 text-right font-normal">Remaining</th>
            <th className="py-1 pr-3 font-normal">Set allocation</th>
            <th className="py-1 font-normal" />
          </tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <tr key={m.memberUserId} className="border-t border-[var(--hairline)]">
              <td className="py-2 pr-3">{memberNames[m.memberUserId] ?? `User ${m.memberUserId}`}</td>
              <td className="py-2 pr-3">
                {m.mode === 'shared' ? (
                  <span className="opacity-60">Shared pool</span>
                ) : (
                  <span>{fmt(m.allocation ?? 0)} cap</span>
                )}
              </td>
              <td className="py-2 pr-3 text-right tabular-nums">{fmt(m.consumed)}</td>
              <td className="py-2 pr-3 text-right tabular-nums">
                {m.remaining == null ? <span className="opacity-50">—</span> : fmt(m.remaining)}
              </td>
              <td className="py-2 pr-3">
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    aria-label={`Allocation for member ${m.memberUserId}`}
                    value={drafts[m.memberUserId] ?? ''}
                    placeholder={m.allocation != null ? String(m.allocation) : 'credits'}
                    onChange={(e) =>
                      setDrafts((d) => ({ ...d, [m.memberUserId]: e.target.value }))
                    }
                    className="w-24 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] bg-transparent px-2 py-1 text-sm"
                  />
                  <button
                    type="button"
                    disabled={busy || !drafts[m.memberUserId]}
                    onClick={() =>
                      onSetAllocation(
                        m.memberUserId,
                        'fixed',
                        Number.parseInt(drafts[m.memberUserId] ?? '0', 10) || 0,
                      )
                    }
                    className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-2 py-1 text-xs disabled:opacity-40"
                  >
                    Set
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onSetAllocation(m.memberUserId, 'shared', 0)}
                    className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-2 py-1 text-xs disabled:opacity-40"
                    title="Remove the personal cap; this member draws on the pool"
                  >
                    Shared
                  </button>
                </div>
              </td>
              <td className="py-2">
                <button
                  type="button"
                  onClick={() => onShowHistory(m.memberUserId)}
                  className="text-xs underline opacity-60 hover:opacity-100"
                >
                  History
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {overCommitted > 0 && (
        <p className="mt-3 text-xs opacity-50">
          Allocations total {fmt(overCommitted)} credits. This is allowed — the pool
          remains the real limit.
        </p>
      )}
    </section>
  )
}

export function AllocationHistoryPanel({
  versions,
  memberName,
  onClose,
}: {
  versions: AllocationVersion[]
  memberName: string
  onClose: () => void
}) {
  return (
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold">Allocation history — {memberName}</h3>
        <button type="button" onClick={onClose} className="text-xs underline opacity-60">
          Close
        </button>
      </div>
      <p className="mt-1 text-xs opacity-50">
        Every past allocation is kept, so usage recorded under an older limit stays
        explainable.
      </p>
      <table className="mt-3 w-full text-left text-sm">
        <thead className="opacity-60">
          <tr>
            <th className="py-1 pr-3 font-normal">From</th>
            <th className="py-1 pr-3 font-normal">To</th>
            <th className="py-1 pr-3 font-normal">Allocation</th>
            <th className="py-1 font-normal">Reason</th>
          </tr>
        </thead>
        <tbody>
          {versions.map((v) => (
            <tr key={v.id} className="border-t border-[var(--hairline)]">
              <td className="py-1.5 pr-3 whitespace-nowrap opacity-70">{dt(v.effectiveFrom)}</td>
              <td className="py-1.5 pr-3 whitespace-nowrap opacity-70">
                {v.effectiveTo ? dt(v.effectiveTo) : <span style={{ color: '#16a34a' }}>current</span>}
              </td>
              <td className="py-1.5 pr-3">
                {v.mode === 'shared'
                  ? 'Shared pool'
                  : `${fmt(Number(v.allocationMicro ?? '0') / 1_000_000)} credits`}
              </td>
              <td className="py-1.5 opacity-60">{v.reason ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export function TeamMemberUsagePanel({
  rows,
  memberNames,
}: {
  rows: Array<{ memberUserId: number; requests: number; credits: number }>
  memberNames: Record<number, string>
}) {
  const data = rows.map((r) => ({
    label: memberNames[r.memberUserId] ?? `User ${r.memberUserId}`,
    value: r.credits,
  }))
  return (
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5">
      <h3 className="text-sm font-semibold">Credits by member</h3>
      <div className="mt-3">
        {data.length === 0 ? (
          <p className="text-sm opacity-40">No team usage yet.</p>
        ) : (
          <HBar data={data} valueFormat={fmt} />
        )}
      </div>
    </section>
  )
}

// ---------------------------------------------------------------------------
// API key rotation
// ---------------------------------------------------------------------------

export interface ApiKeyRow {
  id: number
  name: string
  maskedKey: string
  status: string
  creditLimit: number | null
  rateLimitRpm: number | null
  expiresAt: string | null
  lastUsedAt: string | null
  rotatedFromId?: number | null
  createdAt: string
}

/**
 * The rotate control.
 *
 * The grace window is offered prominently because rotating with no overlap breaks
 * every caller at once, which is why people avoid rotating at all. Defaulting to a
 * window makes the safe choice the easy one.
 */
export function RotateKeyDialog({
  keyRow,
  busy,
  onRotate,
  onCancel,
  newPlaintext,
}: {
  keyRow: ApiKeyRow
  busy: boolean
  onRotate: (graceMinutes: number) => void
  onCancel: () => void
  newPlaintext: string | null
}) {
  const [grace, setGrace] = useState(60)

  if (newPlaintext) {
    return (
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-5">
        <h4 className="text-sm font-semibold">New key for &ldquo;{keyRow.name}&rdquo;</h4>
        <p className="mt-1 text-xs opacity-70">
          Copy it now — this is the only time it is shown.
        </p>
        <code className="mt-3 block break-all rounded bg-black/40 p-3 font-mono text-xs">
          {newPlaintext}
        </code>
        <p className="mt-3 text-xs opacity-60">
          {grace > 0
            ? `The previous key keeps working for ${grace} more minute(s), then stops automatically.`
            : 'The previous key has been revoked immediately.'}
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="mt-3 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-1.5 text-sm"
        >
          Done
        </button>
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-5">
      <h4 className="text-sm font-semibold">Rotate &ldquo;{keyRow.name}&rdquo;</h4>
      <p className="mt-1 text-xs opacity-70">
        A new secret is issued with the same limits. Usage already recorded stays
        attributed to the old key.
      </p>
      <label className="mt-3 block text-xs">
        Keep the old key working for
        <select
          value={grace}
          onChange={(e) => setGrace(Number(e.target.value))}
          className="ml-2 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] bg-transparent px-2 py-1"
        >
          <option value={0}>no overlap (revoke now)</option>
          <option value={15}>15 minutes</option>
          <option value={60}>1 hour</option>
          <option value={1440}>24 hours</option>
          <option value={10080}>7 days</option>
        </select>
      </label>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => onRotate(grace)}
          className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-1.5 text-sm disabled:opacity-50"
        >
          Rotate
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded px-3 py-1.5 text-sm opacity-60"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}

/** Fetch helpers for the team + key surfaces. */
export function useTeamBilling(token: string | null, slug: string | null) {
  const [overview, setOverview] = useState<TeamOverview | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!token || !slug) return
    try {
      const res = await fetch(apiUrl(`/teams/${slug}/billing`), {
        headers: { authorization: `Bearer ${token}` },
        cache: 'no-store',
      })
      if (!res.ok) throw new Error(`billing failed with ${res.status}`)
      setOverview((await res.json()) as TeamOverview)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [token, slug])

  useEffect(() => {
    void load()
  }, [load])

  return { overview, error, reload: load }
}
