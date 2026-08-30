'use client'

/**
 * Admin billing: reconciliation health, the stuck-event queue, and manual adjustments.
 *
 * # Why reconciliation is the first thing on the page
 *
 * Two of the engine's guarantees are enforced by convention rather than by the database
 * — ledger immutability (the triggers need privileges an app user should not have) and
 * Redis being only a cache. This report is the detective control behind both, so it is
 * the first thing an operator should see, not something buried behind a tab.
 */
import { useCallback, useEffect, useState } from 'react'
import { ParityPanel } from '@/components/billing/ParityPanel'
import { apiUrl } from '@/lib/config'
import { useRayuToken } from '@/lib/useRayuToken'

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
  const { token } = useRayuToken()
  const [limits, setLimits] = useState<Limits | null>(null)
  const [report, setReport] = useState<ReconciliationReport | null>(null)
  const [stuck, setStuck] = useState<StuckEvent[]>([])
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // Adjustment form.
  const [ownerType, setOwnerType] = useState<'user' | 'org'>('user')
  const [ownerId, setOwnerId] = useState('')
  const [credits, setCredits] = useState('')
  const [reason, setReason] = useState('')
  const [adjustResult, setAdjustResult] = useState<string | null>(null)
  const [adjusting, setAdjusting] = useState(false)

  const api = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T> => {
      const res = await fetch(apiUrl(path), {
        ...init,
        headers: {
          authorization: `Bearer ${token}`,
          ...(init?.body ? { 'content-type': 'application/json' } : {}),
          ...(init?.headers ?? {}),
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
    [token],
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
    <main className="mx-auto max-w-[1100px] px-6 py-10">
      <h1 className="text-xl font-semibold">Billing operations</h1>

      {error && (
        <div className="mt-4 rounded border border-red-500/40 bg-red-500/10 p-3 text-sm">
          {error}
        </div>
      )}

      {/*
        Parity sits ABOVE integrity for as long as two engines are running. Integrity
        answers "is the new engine self-consistent"; parity answers "does it agree with
        the one customers are actually being billed by", and only the second one gates a
        decision anyone is about to make.
      */}
      <ParityPanel token={token} />

      {/* --- Reconciliation ------------------------------------------------- */}
      <section className="mt-6 rounded-lg border border-white/10 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold">Integrity</h2>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="text-sm underline opacity-70 disabled:opacity-40"
          >
            {loading ? 'Checking…' : 'Re-check'}
          </button>
        </div>

        {report && (
          <>
            <p className="mt-2 text-sm">
              <span
                style={{ color: report.healthy ? '#16a34a' : '#dc2626' }}
                className="font-medium"
              >
                {report.healthy ? 'All balances agree with the ledger' : 'Discrepancies found'}
              </span>
              <span className="ml-2 opacity-60">
                {report.accountsChecked} account(s), {report.periodsChecked} period(s) checked
              </span>
            </p>

            {report.balanceDrifts.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-medium">Balance drift</h3>
                <table className="mt-2 w-full text-left text-sm">
                  <thead className="opacity-60">
                    <tr>
                      <th className="py-1 pr-3 font-normal">Owner</th>
                      <th className="py-1 pr-3 text-right font-normal">Stored</th>
                      <th className="py-1 pr-3 text-right font-normal">Ledger sum</th>
                      <th className="py-1 pr-3 text-right font-normal">Difference</th>
                      <th className="py-1 font-normal">Likely cause</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.balanceDrifts.map((d) => (
                      <tr key={`${d.ownerType}-${d.ownerId}`} className="border-t border-white/5">
                        <td className="py-1.5 pr-3">
                          {d.ownerType}:{d.ownerId}
                        </td>
                        <td className="py-1.5 pr-3 text-right tabular-nums">
                          {fmt(d.storedBalance)}
                        </td>
                        <td className="py-1.5 pr-3 text-right tabular-nums">
                          {fmt(d.summedBalance)}
                        </td>
                        <td
                          className="py-1.5 pr-3 text-right tabular-nums"
                          style={{ color: '#dc2626' }}
                        >
                          {d.difference > 0 ? '+' : ''}
                          {fmt(d.difference)}
                        </td>
                        <td className="py-1.5 opacity-70">{d.likelyCause}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-2 text-xs opacity-50">
                  Not repaired automatically — an auto-repair would erase the evidence of
                  the cause. Investigate, then correct with an adjustment below.
                </p>
              </div>
            )}

            {report.periodDrifts.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-medium">Period drift</h3>
                <ul className="mt-2 space-y-1 text-sm">
                  {report.periodDrifts.map((p) => (
                    <li key={p.periodId} className="opacity-80">
                      Period {p.periodId} (subscription {p.subscriptionId}):{' '}
                      {fmt(p.storedUsed)} recorded vs {fmt(p.summedUsed)} in usage rows —{' '}
                      <span className="opacity-70">{p.likelyCause}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {report.orphanedUsageRecords > 0 && (
              <p className="mt-4 text-sm" style={{ color: '#dc2626' }}>
                {report.orphanedUsageRecords} usage record(s) charged credit with no ledger
                entry. The settle transaction writes both atomically, so this indicates a
                partial commit or a direct write.
              </p>
            )}
          </>
        )}
      </section>

      {/* --- Stuck payment events ------------------------------------------ */}
      <section className="mt-5 rounded-lg border border-white/10 p-5">
        <h2 className="text-base font-semibold">Stuck payment events</h2>
        {stuck.length === 0 ? (
          <p className="mt-2 text-sm opacity-60">
            None. Every recorded provider event completed.
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm" style={{ color: '#dc2626' }}>
              {stuck.length} event(s) were recorded but never completed. A customer may
              have paid without being credited.
            </p>
            <table className="mt-3 w-full text-left text-sm">
              <thead className="opacity-60">
                <tr>
                  <th className="py-1 pr-3 font-normal">Provider</th>
                  <th className="py-1 pr-3 font-normal">Event</th>
                  <th className="py-1 pr-3 font-normal">Type</th>
                  <th className="py-1 pr-3 text-right font-normal">Attempts</th>
                  <th className="py-1 font-normal">Received</th>
                </tr>
              </thead>
              <tbody>
                {stuck.map((e) => (
                  <tr key={e.id} className="border-t border-white/5">
                    <td className="py-1.5 pr-3">{e.provider}</td>
                    <td className="py-1.5 pr-3 font-mono text-xs">{e.externalEventId}</td>
                    <td className="py-1.5 pr-3">{e.type}</td>
                    <td className="py-1.5 pr-3 text-right tabular-nums">{e.attempts}</td>
                    <td className="py-1.5 opacity-70">
                      {new Date(e.receivedAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      {/* --- Manual adjustment --------------------------------------------- */}
      <section className="mt-5 rounded-lg border border-white/10 p-5">
        <h2 className="text-base font-semibold">Credit adjustment</h2>
        {limits && !limits.adjustmentEnabled ? (
          <p className="mt-2 text-sm opacity-70">
            Disabled. Set <code>maxAdminCreditGrant</code> above zero in settings to
            enable manual credit movement.
          </p>
        ) : (
          <>
            <p className="mt-1 text-xs opacity-60">
              The only way to create spendable credit with no payment behind it. Capped at{' '}
              {limits ? fmt(limits.maxAdjustmentCredits) : '—'} credits per action, and
              recorded against your account with the reason you give.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-4">
              <label className="text-sm">
                <span className="opacity-60">Owner</span>
                <select
                  value={ownerType}
                  onChange={(e) => setOwnerType(e.target.value as 'user' | 'org')}
                  className="mt-1 w-full rounded border border-white/20 bg-transparent px-2 py-1"
                >
                  <option value="user">User</option>
                  <option value="org">Team</option>
                </select>
              </label>
              <label className="text-sm">
                <span className="opacity-60">ID</span>
                <input
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                  inputMode="numeric"
                  className="mt-1 w-full rounded border border-white/20 bg-transparent px-2 py-1"
                />
              </label>
              <label className="text-sm">
                <span className="opacity-60">Credits (± )</span>
                <input
                  value={credits}
                  onChange={(e) => setCredits(e.target.value)}
                  placeholder="-500"
                  className="mt-1 w-full rounded border border-white/20 bg-transparent px-2 py-1"
                />
              </label>
              <label className="text-sm sm:col-span-4">
                <span className="opacity-60">Reason (required)</span>
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. goodwill after the 2026-08-27 outage"
                  className="mt-1 w-full rounded border border-white/20 bg-transparent px-2 py-1"
                />
              </label>
            </div>
            <button
              type="button"
              disabled={adjusting || !ownerId || !credits || !reason.trim()}
              onClick={() => void submitAdjustment()}
              className="mt-3 rounded border border-white/20 px-3 py-1.5 text-sm disabled:opacity-40"
            >
              {adjusting ? 'Applying…' : 'Apply adjustment'}
            </button>
            {adjustResult && (
              <p className="mt-3 rounded border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
                {adjustResult}
              </p>
            )}
          </>
        )}
      </section>

      {/* --- Config ------------------------------------------------------- */}
      {limits && (
        <section className="mt-5 rounded-lg border border-white/10 p-5 text-sm">
          <h2 className="text-base font-semibold">Lifecycle settings</h2>
          <dl className="mt-3 grid grid-cols-2 gap-y-1 sm:grid-cols-4">
            <dt className="opacity-60">Grace period</dt>
            <dd>{limits.gracePeriodDays} days</dd>
            <dt className="opacity-60">Dunning retries</dt>
            <dd>day {limits.dunningRetryDays.join(', ')}</dd>
            <dt className="opacity-60">Renewal reminders</dt>
            <dd>{limits.renewalReminderDays.join(', ')} days before</dd>
            <dt className="opacity-60">Engine authority</dt>
            <dd>
              {limits.billingEngineAuthority}
              {limits.billingEngineAuthority !== 'v2' && (
                <span className="ml-1 opacity-60">(migration in progress)</span>
              )}
            </dd>
          </dl>
        </section>
      )}
    </main>
  )
}
