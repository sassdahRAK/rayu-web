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

/** One panel header: overline label plus an optional right-hand hint. */
const OVERLINE =
  'font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]'
const PANEL = 'rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5'
const PANEL_HEAD =
  'mb-3 flex items-center justify-between gap-2 border-b border-[var(--hairline)] pb-2'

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
    { label: 'Average latency', value: summary.avgLatencyMs != null ? `${int(summary.avgLatencyMs)} ms` : 'None' },
  ]

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((c) => (
        <div key={c.label} className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4">
          <p className={`m-0 ${OVERLINE}`}>{c.label}</p>
          <p
            className={`m-0 mt-2 font-mono text-[20px] font-semibold leading-6 tabular-nums ${
              c.accent ? 'text-[var(--primary-text)]' : 'text-[var(--ink-strong)]'
            }`}
          >
            {c.value}
          </p>
          {c.hint && (
            <p className="m-0 mt-1 text-[11.5px] leading-4 text-[var(--mute)]">{c.hint}</p>
          )}
        </div>
      ))}
    </div>
  )
}

/** Credits per day. The gap-filled series means no misleading joins across empty days. */
export function DailyCreditsChart({ series }: { series: DailyPointV2[] }) {
  const data = series.map((p) => ({ label: p.day.slice(5), value: p.credits }))
  return (
    <section className={PANEL}>
      <div className={PANEL_HEAD}>
        <h3 className={`m-0 ${OVERLINE}`}>Credits per day</h3>
        <span className="font-mono text-[11px] text-[var(--mute)]">Credits used</span>
      </div>
      <div>
        <BarChart data={data} valueFormat={fmt} color="var(--primary)" />
      </div>
    </section>
  )
}

/** Requests per day, as a trend rather than bars, because volume reads better as a line. */
export function DailyRequestsChart({ series }: { series: DailyPointV2[] }) {
  const data = series.map((p) => ({ label: p.day.slice(5), value: p.requests }))
  return (
    <section className={PANEL}>
      <div className={PANEL_HEAD}>
        <h3 className={`m-0 ${OVERLINE}`}>Requests per day</h3>
        <span className="font-mono text-[11px] text-[var(--mute)]">Requests</span>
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
    { label: 'Pay as you go', value: summary.paygCredits, color: 'var(--warn)' },
    ...(summary.teamPoolCredits > 0
      ? [{ label: 'Team pool', value: summary.teamPoolCredits, color: 'var(--primary-soft)' }]
      : []),
  ]
  const total = slices.reduce((s, d) => s + d.value, 0)

  return (
    <section className={PANEL}>
      <div className={PANEL_HEAD}>
        <h3 className={`m-0 ${OVERLINE}`}>Credits by source</h3>
        <span className="font-mono text-[11px] text-[var(--mute)]">Plan and top up</span>
      </div>
      {total === 0 ? (
        <p className="mt-3 text-[13px] leading-[1.5] text-[var(--mute)]">
          No usage recorded in this period yet.
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-6">
          <Donut data={slices} size={150} />
          <ul className="m-0 list-none space-y-1.5 p-0 text-[13px]">
            {slices.map((s) => (
              <li key={s.label} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ background: s.color }}
                />
                <span className="text-[var(--body)]">{s.label}:</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--ink-strong)]">
                  {fmt(s.value)} cr
                </span>
                <span className="font-mono text-[11px] text-[var(--mute)]">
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
    <section className={PANEL}>
      <div className={PANEL_HEAD}>
        <h3 className={`m-0 ${OVERLINE}`}>{title}</h3>
        <span className="font-mono text-[11px] text-[var(--mute)]">Most used</span>
      </div>
      <div className="mt-2">
        {data.length === 0 ? (
          <p className="text-[13px] leading-[1.5] text-[var(--mute)]">{emptyLabel}</p>
        ) : (
          <HBar data={data} valueFormat={fmt} color="var(--primary-text)" />
        )}
      </div>
    </section>
  )
}

const TH =
  'px-3 py-2.5 text-left font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]'

export function ApiKeyUsagePanel({ rows }: { rows: ApiKeyUsageRow[] }) {
  return (
    <section className={PANEL}>
      <div className={PANEL_HEAD}>
        <h3 className={`m-0 ${OVERLINE}`}>Usage by API key</h3>
        <span className="font-mono text-[11px] text-[var(--mute)]">Active keys</span>
      </div>
      {rows.length === 0 ? (
        <p className="mt-3 text-[13px] leading-[1.5] text-[var(--mute)]">
          No API key traffic yet. Keys you create appear here once invoked.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="mt-2 w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
                <th className={TH}>Key</th>
                <th className={`${TH} text-right`}>Requests</th>
                <th className={`${TH} text-right`}>Credits</th>
                <th className={TH}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {rows.map((r) => {
                const isActive = r.status === 'active'
                const isDeleted = r.status === 'deleted'
                return (
                  <tr key={r.apiKeyId} className="transition-colors hover:bg-[var(--canvas-3)]">
                    <td className="px-3 py-2.5 font-mono text-xs text-[var(--ink)]">{r.name}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums text-[var(--ink)]">
                      {int(r.requests)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-[var(--primary-text)]">
                      {fmt(r.credits)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium capitalize ${
                          isActive
                            ? 'border-[var(--primary-line)] bg-[var(--primary-tint)] text-[var(--primary-text)]'
                            : isDeleted
                              ? 'border-[var(--hairline)] bg-[var(--canvas-3)] text-[var(--mute)]'
                              : 'border-[var(--warn-line)] bg-[var(--warn-tint)] text-[var(--warn)]'
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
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
    <section className={PANEL}>
      <div className={PANEL_HEAD}>
        <h3 className={`m-0 ${OVERLINE}`}>Usage by product</h3>
        <span className="font-mono text-[11px] text-[var(--mute)]">
          {summary.mostUsedProduct
            ? `Most used: ${productLabel(summary.mostUsedProduct.product)}`
            : 'No gateway requests'}
        </span>
      </div>
      {requestData.length === 0 ? (
        <p className="text-[13px] leading-[1.5] text-[var(--mute)]">
          No product-attributed requests in this period.
        </p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <HBar data={requestData} valueFormat={int} color="var(--primary)" />
          <div className="space-y-2">
            {summary.combinations.map((row) => (
              <div
                key={`${row.product}:${row.authMethod}:${row.routeMode}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--hairline)] bg-[var(--canvas-3)] px-3 py-2"
              >
                <span className="text-xs font-mono text-[var(--body)]">
                  {productLabel(row.product)} · {authMethodLabel(row.authMethod)}
                  {row.routeMode === 'byo' ? ' · BYO' : ''}
                </span>
                <span className="text-xs font-mono font-semibold tabular-nums text-[var(--ink-strong)]">
                  {int(row.requests)}
                </span>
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
  if (rows.length === 0)
    return <p className="text-[13px] leading-[1.5] text-[var(--mute)]">No requests recorded yet.</p>
  // Ten columns do not fit a phone. When, Model, Credits and Status stay; the
  // rest reappear at sm. Both the header cell and the body cell carry the class.
  const OPT = 'hidden sm:table-cell'
  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)]">
      <table className="w-full border-collapse text-left text-[13px]">
        <thead>
          <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
            <th className={TH}>When</th>
            <th className={TH}>Model</th>
            <th className={`${TH} ${OPT}`}>Product</th>
            <th className={`${TH} ${OPT}`}>Auth</th>
            <th className={`${TH} ${OPT} text-right`}>In</th>
            <th className={`${TH} ${OPT} text-right`}>Out</th>
            <th className={`${TH} ${OPT} text-right`}>Cached</th>
            <th className={`${TH} text-right`}>Credits</th>
            <th className={`${TH} ${OPT} text-right`}>Latency</th>
            <th className={TH}>Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--hairline)]">
          {rows.map((r) => (
            <tr key={r.requestId} className="transition-colors hover:bg-[var(--canvas-3)]">
              <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-[var(--mute)]">
                {new Date(r.createdAt).toLocaleString()}
              </td>
              <td className="px-3 py-2.5">
                <span className="font-mono text-xs font-medium text-[var(--ink-strong)]">
                  {r.modelCode}
                </span>
                <span className="ml-1.5 rounded border border-[var(--hairline)] bg-[var(--canvas-3)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--mute)]">
                  {r.providerCode === 'byo' ? 'BYO' : 'Rayu'}
                </span>
              </td>
              <td className={`whitespace-nowrap px-3 py-2.5 font-mono text-xs text-[var(--body)] ${OPT}`}>
                {productLabel(r.product)}
              </td>
              <td className={`whitespace-nowrap px-3 py-2.5 font-mono text-xs text-[var(--mute)] ${OPT}`}>
                {authMethodLabel(r.authMethod)}
                {r.routeMode === 'byo' ? ' · BYO' : ''}
              </td>
              <td
                className={`px-3 py-2.5 text-right font-mono text-xs tabular-nums text-[var(--body)] ${OPT}`}
              >
                {compact(r.inputTokens)}
              </td>
              <td
                className={`px-3 py-2.5 text-right font-mono text-xs tabular-nums text-[var(--body)] ${OPT}`}
              >
                {compact(r.outputTokens)}
              </td>
              <td
                className={`px-3 py-2.5 text-right font-mono text-xs tabular-nums text-[var(--mute)] ${OPT}`}
              >
                {compact(r.cachedReadTokens)}
              </td>
              <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-[var(--primary-text)]">
                {fmt(r.credits)}
                {r.subscriptionCredits > 0 && r.paygCredits > 0 && (
                  <span className="ml-1 block text-[10px] font-normal text-[var(--mute)]">
                    ({fmt(r.subscriptionCredits)} plan + {fmt(r.paygCredits)} payg)
                  </span>
                )}
              </td>
              <td
                className={`px-3 py-2.5 text-right font-mono text-xs tabular-nums text-[var(--mute)] ${OPT}`}
              >
                {r.latencyMs != null ? `${int(r.latencyMs)}ms` : 'None'}
              </td>
              <td className="px-3 py-2.5">
                {r.success ? (
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--primary-text)]">
                    <CheckCircle2 size={12} aria-hidden="true" />
                    <span>ok</span>
                  </span>
                ) : (
                  <span
                    className="inline-flex items-center gap-1 font-mono text-xs text-[var(--danger)]"
                    title={r.errorCode ?? undefined}
                  >
                    <XCircle size={12} aria-hidden="true" />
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
