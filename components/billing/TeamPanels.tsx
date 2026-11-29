'use client'

/**
 * Team billing and API key management panels.
 *
 * # Allocation history is shown, not hidden
 *
 * Allocations are versioned append-only rows rather than a mutable number, so the UI
 * can answer "what was this member allowed to spend last month?", which is the
 * question that used to be unanswerable and made lowering a quota feel destructive.
 * Showing the history is what makes changing an allocation a safe action rather than a
 * scary one.
 */
import { useCallback, useEffect, useState } from 'react'
import { HBar } from '@/components/Charts'
import { apiUrl } from '@/lib/config'

const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })
const dt = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : 'None')

/* Shared presentation. Kept in this file so both the console team pages and the
   admin pages read the same: no console-only tokens, no console-only links. */
const CARD = 'rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5'
const TITLE = 'text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]'
const OVERLINE =
  'font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]'
const TH = `${OVERLINE} px-3.5 py-2.5 text-left`
const TD = 'px-3.5 py-2.5 text-[13px]'
const NOTE = 'text-[12px] leading-[1.5] text-[var(--mute)]'
const BUTTON =
  'inline-flex h-9 items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)] disabled:cursor-not-allowed disabled:opacity-50'
const TEXT_BUTTON =
  'text-[12px] underline decoration-[var(--hairline-soft)] underline-offset-2 text-[var(--mute)] transition-colors hover:text-[var(--ink)]'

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
    <section className={CARD}>
      <h3 className={TITLE}>Team credits</h3>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div>
          <p className={OVERLINE}>Monthly pool</p>
          <p className="mt-1.5 font-mono text-[20px] font-semibold leading-6 tabular-nums text-[var(--ink-strong)]">
            {fmt(overview.pool.remaining)}
          </p>
          <p className="mt-0.5 text-[13px] leading-[1.5] text-[var(--mute)]">
            of {fmt(overview.pool.allocated)} remaining
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--canvas-3)]">
            <div
              className="h-1.5 rounded-full"
              style={{
                width: `${pct}%`,
                background: pct > 90 ? 'var(--danger)' : 'var(--primary)',
              }}
            />
          </div>
          <p className={`mt-2 ${NOTE}`}>
            The hard cap on total team usage. Resets each period.
          </p>
        </div>
        <div>
          <p className={OVERLINE}>Purchased team credits</p>
          <p className="mt-1.5 font-mono text-[20px] font-semibold leading-6 tabular-nums text-[var(--ink-strong)]">
            {fmt(overview.payg.balance)}
          </p>
          <p className={`mt-2 ${NOTE}`}>
            {/* Stated because it is a change: these used to be wiped at every renewal. */}
            Never expire. Used automatically once the monthly pool runs out.
          </p>
        </div>
      </div>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-[var(--hairline)] pt-3 text-[13px]">
        <span className="text-[var(--mute)]">Total available: </span>
        <strong className="font-mono tabular-nums text-[var(--ink-strong)]">
          {fmt(overview.totalAvailable)}
        </strong>
        {overview.periodEnd && (
          <span className="text-[var(--mute)]">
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
    <section className={CARD}>
      <h3 className={TITLE}>Member allocations</h3>
      <p className="mt-1.5 text-[13px] leading-[1.5] text-[var(--body)]">
        An allocation is a soft ceiling on what one member may spend. The pool is the
        hard limit, so allocations may deliberately add up to more than the pool. That
        means &ldquo;first come, first served&rdquo;.
      </p>

      <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--hairline)]">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
              <th className={TH}>Member</th>
              <th className={`${TH} hidden sm:table-cell`}>Mode</th>
              <th className={`${TH} text-right`}>Used</th>
              <th className={`${TH} text-right`}>Remaining</th>
              <th className={TH}>Set allocation</th>
              <th className={TH} />
            </tr>
          </thead>
          <tbody className="[&_tr]:border-b [&_tr]:border-[var(--hairline)] [&_tr:last-child]:border-b-0">
            {members.map((m) => (
              <tr key={m.memberUserId}>
                <td className={`${TD} text-[var(--ink)]`}>
                  {memberNames[m.memberUserId] ?? `User ${m.memberUserId}`}
                </td>
                <td className={`${TD} hidden sm:table-cell`}>
                  {m.mode === 'shared' ? (
                    <span className="text-[var(--mute)]">Shared pool</span>
                  ) : (
                    <span className="text-[var(--body)]">{fmt(m.allocation ?? 0)} cap</span>
                  )}
                </td>
                <td className={`${TD} text-right font-mono tabular-nums text-[var(--body)]`}>
                  {fmt(m.consumed)}
                </td>
                <td className={`${TD} text-right font-mono tabular-nums text-[var(--body)]`}>
                  {m.remaining == null ? <span className="text-[var(--mute)]">None</span> : fmt(m.remaining)}
                </td>
                <td className={TD}>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      aria-label={`Allocation for member ${m.memberUserId}`}
                      value={drafts[m.memberUserId] ?? ''}
                      placeholder={m.allocation != null ? String(m.allocation) : 'credits'}
                      onChange={(e) =>
                        setDrafts((d) => ({ ...d, [m.memberUserId]: e.target.value }))
                      }
                      className="h-9 w-24 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-2.5 text-[13px] text-[var(--ink)] outline-none focus:border-[var(--hairline-soft)]"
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
                      className={BUTTON}
                    >
                      Set
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onSetAllocation(m.memberUserId, 'shared', 0)}
                      className={BUTTON}
                      title="Remove the personal cap; this member draws on the pool"
                    >
                      Shared
                    </button>
                  </div>
                </td>
                <td className={TD}>
                  <button
                    type="button"
                    onClick={() => onShowHistory(m.memberUserId)}
                    className={TEXT_BUTTON}
                  >
                    History
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {overCommitted > 0 && (
        <p className={`mt-3 ${NOTE}`}>
          Allocations total {fmt(overCommitted)} credits. That is allowed, because the
          pool remains the real limit.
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
    <section className={CARD}>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className={TITLE}>Allocation history: {memberName}</h3>
        <button type="button" onClick={onClose} className={TEXT_BUTTON}>
          Close
        </button>
      </div>
      <p className={`mt-1.5 ${NOTE}`}>
        Every past allocation is kept, so usage recorded under an older limit stays
        explainable.
      </p>
      <div className="mt-3 overflow-x-auto rounded-lg border border-[var(--hairline)]">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
              <th className={TH}>From</th>
              <th className={TH}>To</th>
              <th className={TH}>Allocation</th>
              <th className={`${TH} hidden sm:table-cell`}>Reason</th>
            </tr>
          </thead>
          <tbody className="[&_tr]:border-b [&_tr]:border-[var(--hairline)] [&_tr:last-child]:border-b-0">
            {versions.map((v) => (
              <tr key={v.id}>
                <td className={`${TD} whitespace-nowrap font-mono text-[12px] text-[var(--mute)]`}>
                  {dt(v.effectiveFrom)}
                </td>
                <td className={`${TD} whitespace-nowrap font-mono text-[12px] text-[var(--mute)]`}>
                  {v.effectiveTo ? (
                    dt(v.effectiveTo)
                  ) : (
                    <span className="font-medium text-[var(--primary)]">current</span>
                  )}
                </td>
                <td className={`${TD} text-[var(--body)]`}>
                  {v.mode === 'shared'
                    ? 'Shared pool'
                    : `${fmt(Number(v.allocationMicro ?? '0') / 1_000_000)} credits`}
                </td>
                <td className={`${TD} hidden text-[var(--mute)] sm:table-cell`}>
                  {v.reason ?? 'None'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
    <section className={CARD}>
      <h3 className={TITLE}>Credits by member</h3>
      <div className="mt-3">
        {data.length === 0 ? (
          <p className="text-[13px] leading-[1.5] text-[var(--mute)]">No team usage yet.</p>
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
      <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 sm:p-5">
        <h4 className={TITLE}>New key for &ldquo;{keyRow.name}&rdquo;</h4>
        <p className="mt-1.5 text-[13px] leading-[1.5] text-[var(--body)]">
          Copy it now. This is the only time it is shown.
        </p>
        <code className="mt-3 block break-all rounded-lg border border-[var(--hairline)] bg-[var(--canvas-3)] p-3 font-mono text-[12px] text-[var(--ink)]">
          {newPlaintext}
        </code>
        <p className={`mt-3 ${NOTE}`}>
          {grace > 0
            ? `The previous key keeps working for ${grace} more minute(s), then stops automatically.`
            : 'The previous key has been revoked immediately.'}
        </p>
        <button type="button" onClick={onCancel} className={`mt-3 ${BUTTON}`}>
          Done
        </button>
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 sm:p-5">
      <h4 className={TITLE}>Rotate &ldquo;{keyRow.name}&rdquo;</h4>
      <p className="mt-1.5 text-[13px] leading-[1.5] text-[var(--body)]">
        A new secret is issued with the same limits. Usage already recorded stays
        attributed to the old key.
      </p>
      <label className="mt-3 block text-[13px] text-[var(--body)]">
        Keep the old key working for
        <select
          value={grace}
          onChange={(e) => setGrace(Number(e.target.value))}
          className="ml-2 h-9 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-2.5 text-[13px] text-[var(--ink)] outline-none focus:border-[var(--hairline-soft)]"
        >
          <option value={0}>no overlap (revoke now)</option>
          <option value={15}>15 minutes</option>
          <option value={60}>1 hour</option>
          <option value={1440}>24 hours</option>
          <option value={10080}>7 days</option>
        </select>
      </label>
      <div className="mt-4 flex gap-2">
        <button type="button" disabled={busy} onClick={() => onRotate(grace)} className={BUTTON}>
          Rotate
        </button>
        <button type="button" onClick={onCancel} className={TEXT_BUTTON}>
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
