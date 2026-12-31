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
import styles from './UsageDashboardSection.module.css'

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
    <div className={styles.section}>
      {/* Pinned logbook header with the time range switcher */}
      <div className={`rc-toolbar ${styles.toolbar}`}>
        <div className={styles.titleBlock}>
          <h2 className={styles.title}>Request usage</h2>
          <p className={`${styles.lead} hidden sm:block`}>
            {days}-day window · requests, model routing, cache efficiency
          </p>
        </div>

        <div className={styles.controls}>
          <div role="group" aria-label="Time range" className={styles.seg}>
            <Calendar size={13} className={styles.segIcon} aria-hidden="true" />
            {WINDOWS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setDays(w)}
                aria-pressed={days === w}
                className={styles.segBtn}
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
            className={styles.refresh}
          >
            <RefreshCw
              size={14}
              aria-hidden="true"
              className={loading ? styles.refreshSpin : styles.refreshIdle}
            />
            <span className="hidden sm:inline">{loading ? 'Refreshing…' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className={styles.alert}>
          <div className={styles.alertText}>
            <AlertCircle size={15} aria-hidden="true" className="shrink-0" />
            <span className="min-w-0 break-words">{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void load(undefined, { fresh: true })}
            className={styles.alertAction}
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
      <section className={styles.records}>
        <button
          type="button"
          onClick={() => setShowRecords((v) => !v)}
          className={styles.recordsBtn}
          aria-expanded={showRecords}
        >
          <div className={styles.recordsMain}>
            <Activity size={16} aria-hidden="true" className={styles.recordsIcon} />
            <span className={styles.recordsTitle}>Request log</span>
            <span className={`${styles.recordsMeta} hidden sm:inline`}>
              ({showRecords ? 'Hide recent requests' : 'Show the last 50 requests'})
            </span>
          </div>
          <div className={styles.recordsChevron} data-open={showRecords}>
            <span className={`${styles.recordsMeta} hidden sm:inline`}>
              {showRecords ? 'Collapse' : 'Expand'}
            </span>
            <ChevronDown size={14} aria-hidden="true" />
          </div>
        </button>
        {showRecords && (
          <div className={styles.recordsBody}>
            <UsageRecordsTable rows={records} />
          </div>
        )}
      </section>
    </div>
  )
}
