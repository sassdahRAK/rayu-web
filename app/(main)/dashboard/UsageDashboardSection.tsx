'use client'

/**
 * The v2 usage dashboard, fed by server-side rollups.
 */
import { useCallback, useEffect, useState } from 'react'
import {
  ApiKeyUsagePanel,
  BreakdownPanel,
  DailyCreditsChart,
  DailyRequestsChart,
  SubscriptionVsPaygChart,
  ProductUsagePanel,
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
  type GatewayProductSummary,
} from '@/lib/billingApi'
import { Calendar, Activity, ChevronDown, RefreshCw, AlertCircle } from 'lucide-react'

const WINDOWS = [7, 30, 90] as const

export default function UsageDashboardSection({ token }: { token: string | null }) {
  const [days, setDays] = useState<number>(30)
  const [summary, setSummary] = useState<UsageSummaryV2 | null>(null)
  const [daily, setDaily] = useState<DailyPointV2[]>([])
  const [byModel, setByModel] = useState<BreakdownRowV2[]>([])
  const [byProvider, setByProvider] = useState<BreakdownRowV2[]>([])
  const [byKey, setByKey] = useState<ApiKeyUsageRow[]>([])
  const [byProduct, setByProduct] = useState<GatewayProductSummary | null>(null)
  const [records, setRecords] = useState<UsageRecordRow[]>([])
  const [showRecords, setShowRecords] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!token) return
      setLoading(true)
      try {
        const [s, d, m, p, k, products] = await Promise.all([
          usageApi.summary(token, days, signal),
          usageApi.daily(token, days, signal),
          usageApi.byModel(token, days, signal),
          usageApi.byProvider(token, days, signal),
          usageApi.byApiKey(token, days, signal),
          usageApi.byProduct(token, days, signal),
        ])
        setSummary(s)
        setDaily(d)
        setByModel(m)
        setByProvider(p)
        setByKey(k)
        setByProduct(products)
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

  if (!token) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-6 text-center">
        <p className="text-sm font-mono text-[var(--muted)] m-0">Sign in to inspect your telemetry.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header with Time Window Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base sm:text-lg font-bold font-sans text-white m-0">AI Inference Telemetry</h2>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[rgba(0,255,136,0.1)] text-[var(--green)] border border-[rgba(0,255,136,0.25)]">
              ROLLUP V2
            </span>
          </div>
          <p className="text-xs text-[var(--muted)] font-sans m-0 mt-0.5">
            Server-aggregated token execution, model routing, and cache efficiency
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg3)] border border-[var(--border)]">
            <Calendar size={13} className="text-[var(--muted)] ml-1.5" />
            {WINDOWS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setDays(w)}
                aria-pressed={days === w}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-all cursor-pointer ${
                  days === w
                    ? 'bg-[var(--green)] text-[#030507] shadow-sm font-bold'
                    : 'text-[var(--muted)] hover:text-white hover:bg-white/5'
                }`}
              >
                {w}d
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium text-[var(--text)] bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin text-[var(--green)]' : 'text-[var(--muted)]'} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[rgba(255,51,102,0.3)] bg-[rgba(255,51,102,0.08)] p-4 flex items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2 text-[var(--red)] font-mono text-xs">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="text-xs font-mono text-white underline hover:text-[var(--green)] cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {summary && <UsageTotals summary={summary} />}

      <div className="grid gap-6 lg:grid-cols-2">
        <DailyCreditsChart series={daily} />
        <DailyRequestsChart series={daily} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {summary && <SubscriptionVsPaygChart summary={summary} />}
        <BreakdownPanel title="Credits by model" rows={byModel} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <BreakdownPanel title="Credits by provider" rows={byProvider} />
        <ApiKeyUsagePanel rows={byKey} />
      </div>

      {byProduct && <ProductUsagePanel summary={byProduct} />}

      {/* Collapsible Individual Requests Section */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-5 shadow-sm transition-all duration-200 hover:border-[var(--border-bright)]">
        <button
          type="button"
          onClick={() => setShowRecords((v) => !v)}
          className="w-full flex items-center justify-between text-xs font-mono font-semibold text-white uppercase tracking-wider cursor-pointer bg-transparent border-0 p-0"
          aria-expanded={showRecords}
        >
          <div className="flex items-center gap-2">
            <Activity size={15} className="text-[var(--green)]" />
            <span>Individual Inference Requests Log</span>
            <span className="text-[11px] font-normal normal-case text-[var(--muted)]">
              ({showRecords ? 'Hide request stream' : 'Inspect recent 50 executions'})
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-300">
            <span className="text-xs">{showRecords ? 'Collapse' : 'Expand'}</span>
            <ChevronDown size={14} className={`transform transition-transform duration-200 ${showRecords ? 'rotate-180' : ''}`} />
          </div>
        </button>
        {showRecords && (
          <div className="mt-4 pt-4 border-t border-[var(--border)]">
            <UsageRecordsTable rows={records} />
          </div>
        )}
      </section>
    </div>
  )
}
