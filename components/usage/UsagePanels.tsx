'use client'

/**
 * Usage dashboard panels, fed entirely by the server's pre-aggregated rollups.
 */
import { BarChart, Donut, HBar, LineChart, type Slice } from '@/components/Charts'
import type {
  ApiKeyUsageRow,
  BreakdownRowV2,
  DailyPointV2,
  UsageRecordRow,
  UsageSummaryV2,
  GatewayProductSummary,
} from '@/lib/billingApi'
import { authMethodLabel, productLabel } from '@/lib/gatewayAttribution'
import { CheckCircle2, XCircle } from 'lucide-react'

const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })
const int = (n: number) => n.toLocaleString()
/** Compact token counts: a dashboard showing "12,481,203" teaches nothing. */
const compact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}k` : String(n)

export function UsageTotals({ summary }: { summary: UsageSummaryV2 }) {
  const totalTokens = summary.inputTokens + summary.outputTokens
  const cacheRate =
    summary.inputTokens > 0
      ? (summary.cachedReadTokens / summary.inputTokens) * 100
      : 0

  const cards: Array<{ label: string; value: string; hint?: string; accent?: boolean }> = [
    { label: 'Requests', value: int(summary.requests), hint: summary.failures > 0 ? `${int(summary.failures)} failed` : undefined },
    { label: 'Credits used', value: fmt(summary.credits), accent: true },
    { label: 'Total tokens', value: compact(totalTokens), hint: `${compact(summary.inputTokens)} in · ${compact(summary.outputTokens)} out` },
    {
      label: 'Cache hits',
      value: `${cacheRate.toFixed(0)}%`,
      hint: `${compact(summary.cachedReadTokens)} cached tokens`,
    },
    { label: 'Avg latency', value: summary.avgLatencyMs != null ? `${int(summary.avgLatencyMs)} ms` : '—' },
  ]

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((c) => (
        <div
          key={c.label}
          className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 "
        >
          <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--mute)] m-0">{c.label}</p>
          <p className={`mt-1.5 text-2xl font-bold font-mono tabular-nums m-0 ${c.accent ? 'text-[var(--primary-text)]' : 'text-[var(--ink-strong)]'}`}>
            {c.value}
          </p>
          {c.hint && <p className="mt-1 text-xs text-[var(--mute)] font-sans m-0">{c.hint}</p>}
        </div>
      ))}
    </div>
  )
}

/** Credits per day. The gap-filled series means no misleading joins across empty days. */
export function DailyCreditsChart({ series }: { series: DailyPointV2[] }) {
  const data = series.map((p) => ({ label: p.day.slice(5), value: p.credits }))
  return (
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 ">
      <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-[var(--hairline)]">
        <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-[var(--ink-strong)] m-0">Credits per day</h3>
        <span className="text-[11px] font-mono text-[var(--mute)]">Compute consumed</span>
      </div>
      <div>
        <BarChart data={data} valueFormat={fmt} color="var(--primary)" />
      </div>
    </section>
  )
}

/** Requests per day, as a trend rather than bars — volume reads better as a line. */
export function DailyRequestsChart({ series }: { series: DailyPointV2[] }) {
  const data = series.map((p) => ({ label: p.day.slice(5), value: p.requests }))
  return (
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 ">
      <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-[var(--hairline)]">
        <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-[var(--ink-strong)] m-0">Requests per day</h3>
        <span className="text-[11px] font-mono text-[var(--mute)]">Inference volume</span>
      </div>
      <div>
        <LineChart data={data} color="var(--primary-text)" />
      </div>
    </section>
  )
}

/**
 * Subscription versus pay-as-you-go consumption.
 */
export function SubscriptionVsPaygChart({ summary }: { summary: UsageSummaryV2 }) {
  const slices: Slice[] = [
    { label: 'Plan credits', value: summary.subscriptionCredits, color: 'var(--primary)' },
    { label: 'Pay-as-you-go', value: summary.paygCredits, color: 'var(--warn)' },
    ...(summary.teamPoolCredits > 0
      ? [{ label: 'Team pool', value: summary.teamPoolCredits, color: '#9b8cff' }]
      : []),
  ]
  const total = slices.reduce((s, d) => s + d.value, 0)

  return (
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 ">
      <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-[var(--hairline)]">
        <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-[var(--ink-strong)] m-0">Credit Source Split</h3>
        <span className="text-[11px] font-mono text-[var(--mute)]">Plan vs Top-Up</span>
      </div>
      {total === 0 ? (
        <p className="mt-3 text-sm text-[var(--mute)] font-mono">No usage recorded in this period yet.</p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-6">
          <Donut data={slices} size={150} />
          <ul className="space-y-1.5 text-sm list-none p-0 m-0">
            {slices.map((s) => (
              <li key={s.label} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ background: s.color }}
                />
                <span className="text-[var(--body)] font-sans">{s.label}:</span>
                <span className="font-mono text-[var(--ink-strong)] font-semibold">{fmt(s.value)} cr</span>
                <span className="text-[var(--mute)] font-mono text-xs">
                  ({((s.value / total) * 100).toFixed(0)}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

export function BreakdownPanel({
  title,
  rows,
  emptyLabel = 'No usage yet.',
}: {
  title: string
  rows: BreakdownRowV2[]
  emptyLabel?: string
}) {
  const data = rows.slice(0, 10).map((r) => ({ label: r.key, value: r.credits }))
  return (
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 ">
      <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-[var(--hairline)]">
        <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-[var(--ink-strong)] m-0">{title}</h3>
        <span className="text-[11px] font-mono text-[var(--mute)]">Top consumption</span>
      </div>
      <div className="mt-2">
        {data.length === 0 ? (
          <p className="text-sm text-[var(--mute)] font-mono">{emptyLabel}</p>
        ) : (
          <HBar data={data} valueFormat={fmt} color="var(--primary-text)" />
        )}
      </div>
    </section>
  )
}

export function ApiKeyUsagePanel({ rows }: { rows: ApiKeyUsageRow[] }) {
  return (
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 ">
      <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-[var(--hairline)]">
        <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-[var(--ink-strong)] m-0">Usage by API Key</h3>
        <span className="text-[11px] font-mono text-[var(--mute)]">Active secrets</span>
      </div>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--mute)] font-mono">
          No API key traffic yet. Keys you create appear here once invoked.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="mt-2 w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
                <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider">Key</th>
                <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider text-right">Requests</th>
                <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider text-right">Credits</th>
                <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {rows.map((r) => {
                const isActive = r.status === 'active'
                const isDeleted = r.status === 'deleted'
                return (
                  <tr key={r.apiKeyId} className="hover:bg-[var(--canvas-3)] transition-colors">
                    <td className="py-2.5 px-3 font-mono text-xs text-[var(--ink)]">{r.name}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-[var(--ink)] tabular-nums text-xs">{int(r.requests)}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-[var(--primary-text)] tabular-nums text-xs font-semibold">{fmt(r.credits)}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-mono font-medium border ${
                          isActive
                            ? 'bg-[rgba(0,255,136,0.1)] text-[var(--primary-text)] border-[rgba(0,255,136,0.25)]'
                            : isDeleted
                            ? 'bg-[var(--canvas-3)] text-[var(--mute)] border-[var(--hairline)]'
                            : 'bg-[rgba(255,189,46,0.1)] text-[#ffbd2e] border-[rgba(255,189,46,0.25)]'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        {r.status}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export function ProductUsagePanel({ summary }: { summary: GatewayProductSummary }) {
  const requestData = summary.products.map((row) => ({
    label: productLabel(row.product),
    value: row.requests,
  }))
  return (
    <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 ">
      <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-[var(--hairline)]">
        <h3 className="text-xs font-mono uppercase tracking-wider font-semibold text-[var(--ink-strong)] m-0">Usage by Rayu Product</h3>
        <span className="text-[11px] font-mono text-[var(--mute)]">
          {summary.mostUsedProduct
            ? `Most used: ${productLabel(summary.mostUsedProduct.product)}`
            : 'No gateway requests'}
        </span>
      </div>
      {requestData.length === 0 ? (
        <p className="text-sm text-[var(--mute)] font-mono">No product-attributed requests in this period.</p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <HBar data={requestData} valueFormat={int} color="var(--primary)" />
          <div className="space-y-2">
            {summary.combinations.map((row) => (
              <div key={`${row.product}:${row.authMethod}:${row.routeMode}`} className="flex items-center justify-between gap-3 rounded-lg border border-[var(--hairline)] bg-[var(--canvas-3)] px-3 py-2">
                <span className="text-xs font-mono text-[var(--body)]">
                  {productLabel(row.product)} · {authMethodLabel(row.authMethod)}
                  {row.routeMode === 'byo' ? ' · BYO' : ''}
                </span>
                <span className="text-xs font-mono font-semibold text-[var(--ink-strong)] tabular-nums">{int(row.requests)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

/** The per-request detail table. */
export function UsageRecordsTable({ rows }: { rows: UsageRecordRow[] }) {
  if (rows.length === 0) return <p className="text-sm text-[var(--mute)] font-mono">No requests recorded yet.</p>
  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)]">
      <table className="w-full text-left text-sm border-collapse">
        <thead>
          <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
            <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider">When</th>
            <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider">Model</th>
            <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider">Product</th>
            <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider">Authentication</th>
            <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider text-right">In</th>
            <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider text-right">Out</th>
            <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider text-right">Cached</th>
            <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider text-right">Credits</th>
            <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider text-right">Latency</th>
            <th className="py-2.5 px-3 text-xs font-mono font-medium text-[var(--mute)] uppercase tracking-wider">Result</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--hairline)]">
          {rows.map((r) => (
            <tr key={r.requestId} className="hover:bg-[var(--canvas-3)] transition-colors">
              <td className="py-2.5 px-3 whitespace-nowrap text-xs font-mono text-[var(--mute)]">
                {new Date(r.createdAt).toLocaleString()}
              </td>
              <td className="py-2.5 px-3 text-xs">
                <span className="font-mono text-[var(--ink-strong)] font-medium">{r.modelCode}</span>
                <span className="ml-1.5 px-1.5 py-0.2 rounded text-[10px] font-mono bg-[var(--canvas-3)] text-[var(--mute)] border border-[var(--hairline)]">
                  {r.providerCode === 'byo' ? 'BYO' : 'Rayu'}
                </span>
              </td>
              <td className="py-2.5 px-3 text-xs font-mono text-[var(--body)] whitespace-nowrap">
                {productLabel(r.product)}
              </td>
              <td className="py-2.5 px-3 text-xs font-mono text-[var(--mute)] whitespace-nowrap">
                {authMethodLabel(r.authMethod)}{r.routeMode === 'byo' ? ' · BYO' : ''}
              </td>
              <td className="py-2.5 px-3 text-right font-mono text-xs text-[var(--body)] tabular-nums">{compact(r.inputTokens)}</td>
              <td className="py-2.5 px-3 text-right font-mono text-xs text-[var(--body)] tabular-nums">{compact(r.outputTokens)}</td>
              <td className="py-2.5 px-3 text-right font-mono text-xs text-[var(--mute)] tabular-nums">
                {compact(r.cachedReadTokens)}
              </td>
              <td className="py-2.5 px-3 text-right font-mono text-xs text-[var(--primary-text)] font-semibold tabular-nums">
                {fmt(r.credits)}
                {r.subscriptionCredits > 0 && r.paygCredits > 0 && (
                  <span className="ml-1 text-[10px] text-[var(--mute)] font-normal block">
                    ({fmt(r.subscriptionCredits)} plan + {fmt(r.paygCredits)} payg)
                  </span>
                )}
              </td>
              <td className="py-2.5 px-3 text-right font-mono text-xs text-[var(--mute)] tabular-nums">
                {r.latencyMs != null ? `${int(r.latencyMs)}ms` : '—'}
              </td>
              <td className="py-2.5 px-3">
                {r.success ? (
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-[var(--primary-text)]">
                    <CheckCircle2 size={12} />
                    <span>ok</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-[var(--danger)]" title={r.errorCode ?? undefined}>
                    <XCircle size={12} />
                    <span>{r.errorCode ?? 'failed'}</span>
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
