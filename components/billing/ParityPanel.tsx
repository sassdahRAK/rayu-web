'use client'

/**
 * The cutover control surface.
 *
 * # What this page is for
 *
 * Two billing engines are running at once. The legacy one is authoritative; the new one
 * shadow-writes every payment so its answers can be compared before anyone trusts them.
 * This panel is the evidence, and the button that acts on it.
 *
 * The design rule throughout: the cutover is a decision made on data, not on confidence.
 * So the report is shown FIRST and in full, differences are classified rather than
 * counted, and the button that promotes the new engine is disabled while anything is
 * unexplained. An operator who genuinely knows better can force it, but they have to
 * mean it.
 *
 * Rolling BACK is deliberately never gated. An emergency is not the time to argue about
 * parity.
 */
import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'

const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })

export type BillingAuthority = 'legacy' | 'shadow' | 'v2'

interface ParityRow {
  userId: number
  v1PaygCredits: number
  v2PaygCredits: number
  differenceCredits: number
  expected: boolean
  explanation: string | null
}

export interface ParityReport {
  authority: BillingAuthority
  usersChecked: number
  matching: number
  expectedDifferences: ParityRow[]
  unexplained: ParityRow[]
  missingV2Accounts: number[]
  subscriptionParity: {
    checked: number
    planMismatches: Array<{ userId: number; v1PlanCode: string; v2PlanCode: string }>
  }
  readyToCutOver: boolean
  blockers: string[]
}

const AUTHORITY_COPY: Record<BillingAuthority, { label: string; detail: string }> = {
  legacy: {
    label: 'Legacy engine',
    detail:
      'The old engine answers every balance question. The new one records alongside it and is ignored.',
  },
  shadow: {
    label: 'Shadow',
    detail:
      'Both engines write. The old one is still what customers see; the new one is being proven.',
  },
  v2: {
    label: 'New engine',
    detail:
      'MySQL is authoritative, the ledger is the audit trail, and Redis is only a cache.',
  },
}

export function ParityPanel({
  token,
  apiFetch,
  canSwitchAuthority = true,
}: {
  token: string | null
  apiFetch?: (path: string, init?: RequestInit) => Promise<Response>
  canSwitchAuthority?: boolean
}) {
  const [report, setReport] = useState<ParityReport | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [force, setForce] = useState(false)
  const [showExpected, setShowExpected] = useState(false)

  const call = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T> => {
      const res = apiFetch
        ? await apiFetch(path, {
            ...init,
            cache: 'no-store',
          })
        : await fetch(apiUrl(path), {
            ...init,
            headers: {
              authorization: `Bearer ${token}`,
              ...(init?.body ? { 'content-type': 'application/json' } : {}),
            },
            cache: 'no-store',
          })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { message?: string | string[] }
        const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message
        throw new Error(msg ?? `${path} failed with ${res.status}`)
      }
      return (await res.json()) as T
    },
    [apiFetch, token],
  )

  const load = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      setReport(await call<ParityReport>('/admin/billing/parity?limit=5000'))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [call, token])

  useEffect(() => {
    void load()
  }, [load])

  const setAuthority = async (authority: BillingAuthority) => {
    // Only the irreversible direction asks. Rolling back should be one click.
    if (authority === 'v2') {
      const ok = window.confirm(
        'Make the NEW engine authoritative?\n\n' +
          'Balances, entitlements and consumption will be answered from MySQL and the ' +
          'credit ledger from this moment on. Existing customers keep their balances — ' +
          'the parity report above is the evidence that the two engines agree.\n\n' +
          'This is reversible: switching back to the legacy engine is never blocked.',
      )
      if (!ok) return
    }
    setBusy(true)
    setError(null)
    setNote(null)
    try {
      const r = await call<{ authority: BillingAuthority }>('/admin/billing/authority', {
        method: 'POST',
        body: JSON.stringify({ authority, force: authority === 'v2' ? force : false }),
      })
      setNote(`Authority is now: ${AUTHORITY_COPY[r.authority].label}`)
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const current = report?.authority ?? 'legacy'
  const canPromote = report ? report.readyToCutOver || force : false

  return (
    <section className="mt-6 rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold">Engine parity &amp; cutover</h2>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="text-sm underline opacity-70 disabled:opacity-40"
        >
          {loading ? 'Comparing…' : 'Re-compare'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 rounded border border-red-500/40 bg-red-500/10 p-3 text-sm"
        >
          {error}
        </div>
      )}
      {note && (
        <div
          role="status"
          className="mt-3 rounded border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm"
        >
          {note}
        </div>
      )}

      {/* --- Current authority ---------------------------------------------- */}
      <div className="mt-4 rounded-md border border-[var(--hairline)] bg-[var(--canvas-3)] p-4">
        <p className="text-sm">
          <span className="opacity-60">Authoritative engine:</span>{' '}
          <span className="font-medium">{AUTHORITY_COPY[current].label}</span>
        </p>
        <p className="mt-1 text-sm opacity-60">{AUTHORITY_COPY[current].detail}</p>
      </div>

      {report && (
        <>
          {/* --- The verdict ------------------------------------------------- */}
          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <Stat label="Users compared" value={fmt(report.usersChecked)} />
            <Stat label="Balances agree" value={fmt(report.matching)} />
            <Stat
              label="Explained differences"
              value={fmt(report.expectedDifferences.length)}
              tone={report.expectedDifferences.length > 0 ? 'warn' : undefined}
            />
            <Stat
              label="Unexplained"
              value={fmt(report.unexplained.length)}
              tone={report.unexplained.length > 0 ? 'bad' : 'good'}
            />
          </div>

          <p className="mt-4 text-sm">
            <span
              className="font-medium"
              style={{ color: report.readyToCutOver ? '#16a34a' : '#dc2626' }}
            >
              {report.readyToCutOver
                ? 'The two engines agree. Safe to cut over.'
                : 'Not safe to cut over.'}
            </span>
            {!report.readyToCutOver && (
              <span className="ml-2 opacity-70">{report.blockers.join('; ')}</span>
            )}
          </p>

          {/* --- Unexplained: the blocking list ------------------------------ */}
          {report.unexplained.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-medium">Unexplained differences</h3>
              <p className="mt-1 text-sm opacity-60">
                Nothing in either engine&apos;s history accounts for these. Each one is a
                customer whose balance would change at cutover, so each needs a cause
                before the flag moves.
              </p>
              <ParityTable rows={report.unexplained} />
            </div>
          )}

          {/* --- Missing accounts ------------------------------------------- */}
          {report.missingV2Accounts.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-medium">Users with legacy credit but no new account</h3>
              <p className="mt-1 text-sm opacity-60">
                These would lose their balance at cutover. Run{' '}
                <code className="rounded bg-[var(--canvas-3)] px-1">
                  npx ts-node scripts/backfill-billing-v2.ts --apply
                </code>{' '}
                and re-compare.
              </p>
              <p className="mt-2 text-sm tabular-nums opacity-80">
                {report.missingV2Accounts.slice(0, 60).join(', ')}
                {report.missingV2Accounts.length > 60 &&
                  ` … and ${report.missingV2Accounts.length - 60} more`}
              </p>
            </div>
          )}

          {/* --- Plan mismatches -------------------------------------------- */}
          {report.subscriptionParity.planMismatches.length > 0 && (
            <div className="mt-4">
              <h3 className="text-sm font-medium">Plan mismatches</h3>
              <p className="mt-1 text-sm opacity-60">
                The two engines disagree about which plan the customer is on. Entitlement
                would change at cutover.
              </p>
              <table className="mt-2 w-full text-left text-sm">
                <thead className="opacity-60">
                  <tr>
                    <th className="py-1 pr-3 font-normal">User</th>
                    <th className="py-1 pr-3 font-normal">Legacy says</th>
                    <th className="py-1 font-normal">New engine says</th>
                  </tr>
                </thead>
                <tbody>
                  {report.subscriptionParity.planMismatches.map((m) => (
                    <tr key={m.userId} className="border-t border-[var(--hairline)]">
                      <td className="py-1.5 pr-3 tabular-nums">{m.userId}</td>
                      <td className="py-1.5 pr-3">{m.v1PlanCode}</td>
                      <td className="py-1.5">{m.v2PlanCode}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* --- Expected differences, collapsed ----------------------------- */}
          {report.expectedDifferences.length > 0 && (
            <div className="mt-4">
              <button
                type="button"
                onClick={() => setShowExpected((v) => !v)}
                aria-expanded={showExpected}
                className="text-sm underline opacity-70"
              >
                {showExpected ? 'Hide' : 'Show'} {report.expectedDifferences.length} explained
                difference(s)
              </button>
              <p className="mt-1 text-sm opacity-60">
                These are the two divergences the rebuild intends: unused plan credit that
                the old engine turned into a permanent top-up and the new one destroys, and
                refunds that the old engine clawed back past what was left.
              </p>
              {showExpected && <ParityTable rows={report.expectedDifferences} />}
            </div>
          )}

          {/* --- The controls (Super Admin / billing.authority.manage only) --- */}
          {canSwitchAuthority && (
            <div className="mt-6 border-t border-[var(--hairline)] pt-4">
              <h3 className="text-sm font-medium">Move the authority</h3>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void setAuthority('legacy')}
                  disabled={busy || current === 'legacy'}
                  className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-1.5 text-sm disabled:opacity-40"
                >
                  Legacy
                </button>
                <button
                  type="button"
                  onClick={() => void setAuthority('shadow')}
                  disabled={busy || current === 'shadow'}
                  className="rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-1.5 text-sm disabled:opacity-40"
                >
                  Shadow
                </button>
                <button
                  type="button"
                  onClick={() => void setAuthority('v2')}
                  disabled={busy || current === 'v2' || !canPromote}
                  title={
                    canPromote
                      ? 'Make the new engine authoritative'
                      : 'Blocked while differences are unexplained'
                  }
                  className="rounded-md bg-[var(--primary)] px-3 py-1.5 text-sm font-semibold text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)] disabled:opacity-40"
                >
                  {busy ? 'Working…' : 'Promote the new engine'}
                </button>
              </div>

              {!report.readyToCutOver && (
                <label className="mt-3 flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={force}
                    onChange={(e) => setForce(e.target.checked)}
                    className="mt-1"
                  />
                  <span className="opacity-80">
                    Override the blockers. Only do this when you know the cause of every
                    difference above and have decided it is acceptable — the report cannot
                    see what you know.
                  </span>
                </label>
              )}

              <p className="mt-3 text-sm opacity-60">
                Rolling back to the legacy engine is never blocked, so promoting is
                reversible. What is <em>not</em> reversible is consumption charged while the
                new engine was authoritative.
              </p>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone?: 'good' | 'warn' | 'bad'
}) {
  const color =
    tone === 'good' ? '#16a34a' : tone === 'warn' ? '#d97706' : tone === 'bad' ? '#dc2626' : undefined
  return (
    <div className="rounded-md border border-[var(--hairline)] p-3">
      <p className="text-xs opacity-60">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums" style={color ? { color } : undefined}>
        {value}
      </p>
    </div>
  )
}

function ParityTable({ rows }: { rows: ParityRow[] }) {
  return (
    <table className="mt-2 w-full text-left text-sm">
      <thead className="opacity-60">
        <tr>
          <th className="py-1 pr-3 font-normal">User</th>
          <th className="py-1 pr-3 text-right font-normal">Legacy</th>
          <th className="py-1 pr-3 text-right font-normal">New engine</th>
          <th className="py-1 pr-3 text-right font-normal">Difference</th>
          <th className="py-1 font-normal">Cause</th>
        </tr>
      </thead>
      <tbody>
        {rows.slice(0, 100).map((r) => (
          <tr key={r.userId} className="border-t border-[var(--hairline)]">
            <td className="py-1.5 pr-3 tabular-nums">{r.userId}</td>
            <td className="py-1.5 pr-3 text-right tabular-nums">{fmt(r.v1PaygCredits)}</td>
            <td className="py-1.5 pr-3 text-right tabular-nums">{fmt(r.v2PaygCredits)}</td>
            <td
              className="py-1.5 pr-3 text-right tabular-nums"
              style={{ color: r.expected ? undefined : '#dc2626' }}
            >
              {r.differenceCredits > 0 ? '+' : ''}
              {fmt(r.differenceCredits)}
            </td>
            <td className="py-1.5 opacity-80">{r.explanation ?? 'unknown'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
