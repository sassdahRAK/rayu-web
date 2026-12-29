'use client'

/**
 * The usage dashboard, fed by the server-side usage reads.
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
 * Usage reads over a fixed window tolerate a few seconds of staleness, so they
 * are served through the tab-local cache (lib/clientReadCache.ts) instead of
 * re-firing all six requests every time this tab is re-entered inside the
 * Router Cache window. The request log stays uncached: it is fetched on demand
 * and is the one view a user opens expecting live rows.
 */
const USAGE_TTL_MS = 20_000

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
      // cached reads first; the refetched values then repopulate them.
      if (fresh) clearReadCache()
      setLoading(true)
      try {
        const [s, d, m, p, k, products] = await Promise.all([
          usageApi.summary(token, days, signal, USAGE_TTL_MS),
          usageApi.daily(token, days, signal, USAGE_TTL_MS),
          usageApi.byModel(token, days, signal, USAGE_TTL_MS),
          usageApi.byProvider(token, days, signal, USAGE_TTL_MS),
          usageApi.byApiKey(token, days, signal, USAGE_TTL_MS),
          usageApi.byProduct(token, days, signal, USAGE_TTL_MS),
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
      <section className="rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 text-center sm:p-5">
        <p className="m-0 text-[13px] leading-[1.5] text-[var(--mute)]">
          Sign in to see your usage.
        </p>
      </section>
    )
  }

  return (
    <div className="space-y-5">
      {/* Pinned logbook header with the time range switcher */}
      <div className="rc-toolbar flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="m-0 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
            Request usage
          </h2>
          <p className="m-0 mt-0.5 hidden text-[12.5px] leading-[1.5] text-[var(--mute)] sm:block">
            {days}-day window · Requests, model routing, and cache efficiency across your sessions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Time range"
            className="flex items-center gap-1 rounded-[12px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-1"
          >
            <Calendar size={13} className="ml-1.5 text-[var(--mute)]" aria-hidden="true" />
            {WINDOWS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setDays(w)}
                aria-pressed={days === w}
                className={`h-9 min-w-[48px] cursor-pointer rounded-[9px] px-3 font-mono text-[12px] font-medium transition-colors ${
                  days === w
                    ? 'bg-[var(--primary)] text-[var(--on-primary-button)]'
                    : 'text-[var(--mute)] hover:bg-[var(--canvas-3)] hover:text-[var(--ink)]'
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
            aria-label={loading ? 'Refreshing usage' : 'Refresh usage'}
            aria-busy={loading}
            className="inline-flex h-11 items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:bg-[var(--canvas-3)] disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={loading ? 'animate-spin text-[var(--primary-text)]' : 'text-[var(--mute)]'}
            />
            <span className="hidden sm:inline">{loading ? 'Refreshing…' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-[13px]"
        >
          <div className="flex items-center gap-2 text-[var(--danger)]">
            <AlertCircle size={15} aria-hidden="true" className="shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void load(undefined, { fresh: true })}
            className="h-10 shrink-0 rounded-lg px-2.5 font-medium text-[var(--ink)] underline decoration-dashed underline-offset-2 hover:text-[var(--primary-text)]"
          >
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
        <BreakdownPanel title="Usage by hosting" rows={byProvider} />
        <ApiKeyUsagePanel rows={byKey} />
      </div>

      {byProduct && <ProductUsagePanel summary={byProduct} />}

      {/* Collapsible individual requests section */}
      <section className="rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5">
        <button
          type="button"
          onClick={() => setShowRecords((v) => !v)}
          className="flex min-h-[44px] w-full items-center justify-between gap-2 border-0 bg-transparent p-0 text-left"
          aria-expanded={showRecords}
        >
          <div className="flex min-w-0 items-center gap-2">
            <Activity size={16} aria-hidden="true" className="shrink-0 text-[var(--primary-text)]" />
            <span className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
              Request log
            </span>
            <span className="hidden text-[12.5px] font-normal text-[var(--mute)] sm:inline">
              ({showRecords ? 'Hide recent requests' : 'Show the last 50 requests'})
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 text-[var(--mute)]">
            <span className="hidden text-[12.5px] sm:inline">
              {showRecords ? 'Collapse' : 'Expand'}
            </span>
            <ChevronDown
              size={14}
              aria-hidden="true"
              className={`transform transition-transform duration-200 ${showRecords ? 'rotate-180' : ''}`}
            />
          </div>
        </button>
        {showRecords && (
          <div className="mt-2 border-t border-[var(--hairline)] pt-4">
            <UsageRecordsTable rows={records} />
          </div>
        )}
      </section>
    </div>
  )
}
