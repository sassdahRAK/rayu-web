'use client'

/**
 * Usage dashboard panels, fed entirely by the server's pre-aggregated rollups.
 *
 * # Why nothing here aggregates
 *
 * The previous dashboard fetched raw ledger rows and reduced them in the browser. That
 * meant the page transferred one row per AI request and got slower the more a customer
 * spent. Every number below arrives already summed; these components only format and
 * draw.
 *
 * The pure helpers in `lib/dashboard.ts` that are still useful (period progress,
 * projection, percentages) are reused rather than duplicated — they were never the
 * problem, the O(requests) transfer was.
 */
import { BarChart, Donut, HBar, LineChart, type Slice } from '@/components/Charts'
import type {
  ApiKeyUsageRow,
  BreakdownRowV2,
  DailyPointV2,
  UsageRecordRow,
  UsageSummaryV2,
} from '@/lib/billingApi'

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

  const cards: Array<{ label: string; value: string; hint?: string }> = [
    { label: 'Requests', value: int(summary.requests), hint: summary.failures > 0 ? `${int(summary.failures)} failed` : undefined },
    { label: 'Credits used', value: fmt(summary.credits) },
    { label: 'Total tokens', value: compact(totalTokens), hint: `${compact(summary.inputTokens)} in · ${compact(summary.outputTokens)} out` },
    {
      label: 'Cache hits',
      value: `${cacheRate.toFixed(0)}%`,
      // Worth surfacing: cached prompt tokens bill at a fraction of the normal rate,
      // so a high rate is the single biggest lever on a user's credit burn.
      hint: `${compact(summary.cachedReadTokens)} tokens billed at the cache rate`,
    },
    { label: 'Avg latency', value: summary.avgLatencyMs != null ? `${int(summary.avgLatencyMs)} ms` : '—' },
  ]

  return (
    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((c) => (
        <div key={c.label} className="rounded-lg border border-white/10 p-4">
          <p className="text-xs opacity-60">{c.label}</p>
          <p className="mt-1 text-xl font-semibold tabular-nums">{c.value}</p>
          {c.hint && <p className="mt-0.5 text-xs opacity-50">{c.hint}</p>}
        </div>
      ))}
    </div>
  )
}

/** Credits per day. The gap-filled series means no misleading joins across empty days. */
export function DailyCreditsChart({ series }: { series: DailyPointV2[] }) {
  const data = series.map((p) => ({ label: p.day.slice(5), value: p.credits }))
  return (
    <section className="rounded-lg border border-white/10 p-5">
      <h3 className="text-sm font-semibold">Credits per day</h3>
      <div className="mt-3">
        <BarChart data={data} valueFormat={fmt} />
      </div>
    </section>
  )
}

/** Requests per day, as a trend rather than bars — volume reads better as a line. */
export function DailyRequestsChart({ series }: { series: DailyPointV2[] }) {
  const data = series.map((p) => ({ label: p.day.slice(5), value: p.requests }))
  return (
    <section className="rounded-lg border border-white/10 p-5">
      <h3 className="text-sm font-semibold">Requests per day</h3>
      <div className="mt-3">
        <LineChart data={data} />
      </div>
    </section>
  )
}

/**
 * Subscription versus pay-as-you-go consumption.
 *
 * Requirement §9 asks for this chart specifically, and it answers a question users
 * actually have: "am I burning through my plan, or paying extra on top?" A single
 * "credits used" figure cannot.
 */
export function SubscriptionVsPaygChart({ summary }: { summary: UsageSummaryV2 }) {
  const slices: Slice[] = [
    { label: 'Plan credits', value: summary.subscriptionCredits, color: '#3b82f6' },
    { label: 'Pay-as-you-go', value: summary.paygCredits, color: '#f59e0b' },
    ...(summary.teamPoolCredits > 0
      ? [{ label: 'Team pool', value: summary.teamPoolCredits, color: '#10b981' }]
      : []),
  ]
  const total = slices.reduce((s, d) => s + d.value, 0)

  return (
    <section className="rounded-lg border border-white/10 p-5">
      <h3 className="text-sm font-semibold">Where your credits came from</h3>
      {total === 0 ? (
        <p className="mt-3 text-sm opacity-40">No usage in this period yet.</p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-6">
          <Donut data={slices} />
          <ul className="space-y-1 text-sm">
            {slices.map((s) => (
              <li key={s.label} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ background: s.color }}
                />
                <span className="opacity-70">{s.label}</span>
                <span className="tabular-nums">{fmt(s.value)}</span>
                <span className="opacity-50">({((s.value / total) * 100).toFixed(0)}%)</span>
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
    <section className="rounded-lg border border-white/10 p-5">
      <h3 className="text-sm font-semibold">{title}</h3>
      <div className="mt-3">
        {data.length === 0 ? (
          <p className="text-sm opacity-40">{emptyLabel}</p>
        ) : (
          <HBar data={data} valueFormat={fmt} />
        )}
      </div>
    </section>
  )
}

export function ApiKeyUsagePanel({ rows }: { rows: ApiKeyUsageRow[] }) {
  return (
    <section className="rounded-lg border border-white/10 p-5">
      <h3 className="text-sm font-semibold">Usage by API key</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm opacity-40">
          No API key traffic yet. Keys you create appear here once used.
        </p>
      ) : (
        <table className="mt-3 w-full text-left text-sm">
          <thead className="opacity-60">
            <tr>
              <th className="py-1 pr-4 font-normal">Key</th>
              <th className="py-1 pr-4 text-right font-normal">Requests</th>
              <th className="py-1 pr-4 text-right font-normal">Credits</th>
              <th className="py-1 font-normal">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.apiKeyId} className="border-t border-white/5">
                <td className="py-1.5 pr-4">{r.name}</td>
                <td className="py-1.5 pr-4 text-right tabular-nums">{int(r.requests)}</td>
                <td className="py-1.5 pr-4 text-right tabular-nums">{fmt(r.credits)}</td>
                <td className="py-1.5">
                  {/*
                    A revoked or expired key still shows its usage. Hiding it would make
                    the per-key figures stop adding up to the total, which is worse than
                    showing a key that no longer works.
                  */}
                  <span
                    style={{
                      color:
                        r.status === 'active'
                          ? '#16a34a'
                          : r.status === 'deleted'
                            ? '#6b7280'
                            : '#d97706',
                    }}
                  >
                    {r.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

/** The per-request detail table. */
export function UsageRecordsTable({ rows }: { rows: UsageRecordRow[] }) {
  if (rows.length === 0) return <p className="text-sm opacity-40">No requests recorded yet.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="opacity-60">
          <tr>
            <th className="py-2 pr-4 font-normal">When</th>
            <th className="py-2 pr-4 font-normal">Model</th>
            <th className="py-2 pr-4 text-right font-normal">In</th>
            <th className="py-2 pr-4 text-right font-normal">Out</th>
            <th className="py-2 pr-4 text-right font-normal">Cached</th>
            <th className="py-2 pr-4 text-right font-normal">Credits</th>
            <th className="py-2 pr-4 text-right font-normal">Latency</th>
            <th className="py-2 font-normal">Result</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.requestId} className="border-t border-white/5">
              <td className="py-2 pr-4 whitespace-nowrap opacity-70">
                {new Date(r.createdAt).toLocaleString()}
              </td>
              <td className="py-2 pr-4">
                {r.modelCode}
                <span className="ml-1 text-xs opacity-50">{r.providerCode}</span>
              </td>
              <td className="py-2 pr-4 text-right tabular-nums">{compact(r.inputTokens)}</td>
              <td className="py-2 pr-4 text-right tabular-nums">{compact(r.outputTokens)}</td>
              <td className="py-2 pr-4 text-right tabular-nums opacity-60">
                {compact(r.cachedReadTokens)}
              </td>
              <td className="py-2 pr-4 text-right tabular-nums">
                {fmt(r.credits)}
                {/* The split is shown per row, because "which balance paid for this?"
                    is unanswerable from a single total once both can fund one request. */}
                {r.subscriptionCredits > 0 && r.paygCredits > 0 && (
                  <span className="ml-1 text-xs opacity-50">
                    ({fmt(r.subscriptionCredits)} plan + {fmt(r.paygCredits)} PAYG)
                  </span>
                )}
              </td>
              <td className="py-2 pr-4 text-right tabular-nums opacity-60">
                {r.latencyMs != null ? `${int(r.latencyMs)}ms` : '—'}
              </td>
              <td className="py-2">
                {r.success ? (
                  <span style={{ color: '#16a34a' }}>ok</span>
                ) : (
                  <span style={{ color: '#dc2626' }} title={r.errorCode ?? undefined}>
                    {r.errorCode ?? 'failed'}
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
