'use client'

/**
 * The v2 usage dashboard, fed by server-side rollups.
 *
 * Replaces the browser-side aggregation the old dashboard did over raw ledger rows.
 * The window selector re-queries rather than re-slicing a cached set, which is the
 * point: the client never holds enough data to slice.
 */
import { useCallback, useEffect, useState } from 'react'
import {
  ApiKeyUsagePanel,
  BreakdownPanel,
  DailyCreditsChart,
  DailyRequestsChart,
  SubscriptionVsPaygChart,
  UsageRecordsTable,
  UsageTotals,
} from '@/components/usage/UsagePanels'
import {
  usageApi,
  type ApiKeyUsageRow,
  type BreakdownRowV2,
  type DailyPointV2,
  type UsageRecordRow,
  type UsageSummaryV2,
} from '@/lib/billingApi'

const WINDOWS = [7, 30, 90] as const

export default function UsageDashboardSection({ token }: { token: string | null }) {
  const [days, setDays] = useState<number>(30)
  const [summary, setSummary] = useState<UsageSummaryV2 | null>(null)
  const [daily, setDaily] = useState<DailyPointV2[]>([])
  const [byModel, setByModel] = useState<BreakdownRowV2[]>([])
  const [byProvider, setByProvider] = useState<BreakdownRowV2[]>([])
  const [byKey, setByKey] = useState<ApiKeyUsageRow[]>([])
  const [records, setRecords] = useState<UsageRecordRow[]>([])
  const [showRecords, setShowRecords] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!token) return
      setLoading(true)
      try {
        const [s, d, m, p, k] = await Promise.all([
          usageApi.summary(token, days, signal),
          usageApi.daily(token, days, signal),
          usageApi.byModel(token, days, signal),
          usageApi.byProvider(token, days, signal),
          usageApi.byApiKey(token, days, signal),
        ])
        setSummary(s)
        setDaily(d)
        setByModel(m)
        setByProvider(p)
        setByKey(k)
        setError(null)
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    },
    [token, days],
  )

  useEffect(() => {
    const ac = new AbortController()
    void load(ac.signal)
    return () => ac.abort()
  }, [load])

  // The per-request table is fetched only when opened. It is the one unbounded list on
  // the page, so loading it eagerly would undo the point of the rollups.
  useEffect(() => {
    if (!showRecords || !token) return
    const ac = new AbortController()
    usageApi
      .records(token, 50, 0, ac.signal)
      .then((r) => setRecords(r.rows))
      .catch((e) => {
        if ((e as Error).name !== 'AbortError') setError((e as Error).message)
      })
    return () => ac.abort()
  }, [showRecords, token])

  if (!token) return <p className="text-sm opacity-60">Sign in to see your usage.</p>

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">AI usage</h2>
        <div className="flex gap-1 text-sm">
          {WINDOWS.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setDays(w)}
              aria-pressed={days === w}
              className={`rounded px-3 py-1 ${
                days === w ? 'bg-white/10 font-medium' : 'opacity-60 hover:opacity-100'
              }`}
            >
              {w}d
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded border border-red-500/40 bg-red-500/10 p-3 text-sm">
          {error}
          <button type="button" onClick={() => void load()} className="ml-2 underline">
            Retry
          </button>
        </div>
      )}

      {summary && <UsageTotals summary={summary} />}

      <div className="grid gap-5 lg:grid-cols-2">
        <DailyCreditsChart series={daily} />
        <DailyRequestsChart series={daily} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {summary && <SubscriptionVsPaygChart summary={summary} />}
        <BreakdownPanel title="Credits by model" rows={byModel} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <BreakdownPanel title="Credits by provider" rows={byProvider} />
        <ApiKeyUsagePanel rows={byKey} />
      </div>

      <section className="rounded-lg border border-white/10 p-5">
        <button
          type="button"
          onClick={() => setShowRecords((v) => !v)}
          className="text-sm font-semibold"
          aria-expanded={showRecords}
        >
          {showRecords ? '▾' : '▸'} Individual requests
        </button>
        {showRecords && (
          <div className="mt-4">
            <UsageRecordsTable rows={records} />
          </div>
        )}
      </section>

      {loading && <p className="text-xs opacity-40">Refreshing…</p>}
    </div>
  )
}
