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
import { clearReadCache } from '@/lib/clientReadCache'
import { Calendar, Activity, ChevronDown, RefreshCw, AlertCircle } from 'lucide-react'

const WINDOWS = [7, 30, 90] as const

/**
 * Rollups over a fixed window tolerate a few seconds of staleness, so they are
 * read through the tab-local cache (lib/clientReadCache.ts) instead of
 * re-firing all six requests every time this tab is re-entered inside the
 * Router Cache window. The request log stays uncached: it is fetched on demand
 * and is the one view a user opens expecting live rows.
 */
const ROLLUP_TTL_MS = 20_000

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
    async (signal?: AbortSignal, { fresh = false }: { fresh?: boolean } = {}) => {
      if (!token) return
      // An explicit Refresh must actually go to the server, so it drops the
      // cached rollups first; the refetched values then repopulate them.
      if (fresh) clearReadCache()
      setLoading(true)
      try {
        const [s, d, m, p, k, products] = await Promise.all([
          usageApi.summary(token, days, signal, ROLLUP_TTL_MS),
          usageApi.daily(token, days, signal, ROLLUP_TTL_MS),
          usageApi.byModel(token, days, signal, ROLLUP_TTL_MS),
          usageApi.byProvider(token, days, signal, ROLLUP_TTL_MS),
          usageApi.byApiKey(token, days, signal, ROLLUP_TTL_MS),
          usageApi.byProduct(token, days, signal, ROLLUP_TTL_MS),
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
            <h2 className="m-0 font-sans text-base font-semibold text-[var(--ink-strong)] sm:text-lg">AI Inference Telemetry</h2>
            <span className="rounded-full border border-[var(--primary-line)] bg-[var(--primary-tint)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--primary-text)]">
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
                    ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                    : 'text-[var(--mute)] hover:text-[var(--ink)] hover:bg-[var(--canvas-3)]'
                }`}
              >
                {w}d
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void load(undefined, { fresh: true })}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin text-[var(--primary)]' : 'text-[var(--mute)]'} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 flex items-center justify-between gap-3 text-sm">
          <div className="flex items-center gap-2 text-[var(--danger)] font-mono text-xs">
            <AlertCircle size={15} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void load(undefined, { fresh: true })}
            className="font-mono text-xs text-[var(--ink)] underline hover:text-[var(--primary-text)]"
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
        <BreakdownPanel title="Usage by hosting" rows={byProvider} />
        <ApiKeyUsagePanel rows={byKey} />
      </div>

      {byProduct && <ProductUsagePanel summary={byProduct} />}

      {/* Collapsible Individual Requests Section */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-5 shadow-sm transition-all duration-200 hover:border-[var(--border-bright)]">
        <button
          type="button"
          onClick={() => setShowRecords((v) => !v)}
          className="flex w-full items-center justify-between border-0 bg-transparent p-0 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-strong)]"
          aria-expanded={showRecords}
        >
          <div className="flex items-center gap-2">
            <Activity size={15} className="text-[var(--primary)]" />
            <span>Individual Inference Requests Log</span>
            <span className="text-[11px] font-normal normal-case text-[var(--mute)]">
              ({showRecords ? 'Hide request stream' : 'Inspect recent 50 executions'})
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[var(--mute)]">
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
