'use client'

/**
 * Usage dashboard panels, fed entirely by the server's pre-aggregated rollups.
 *
 * The two daily panels are a scrubbable logbook: pointer, touch and keyboard
 * (arrow keys, Home/End) select one day, the readout names that day and its
 * value, and the selected bar/point takes the action colour while the rest
 * stay graphite. A "View as table" toggle exposes the same series as a table;
 * the latest day is the default selection. All numbers come from the payload.
 */
import { useState } from 'react'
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

const PANEL = 'rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5'
const PANEL_HEAD = 'mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-2'
const TITLE = 'm-0 text-[14px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]'
const CAPTION = 'm-0 mt-1 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[var(--mute)]'
const TH =
  'px-3.5 py-2.5 text-left font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-[var(--mute)]'
const EMPTY_COPY = 'Nothing recorded in this window yet.'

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
        <div key={c.label} className="rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4">
          <p className="m-0 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
            {c.label}
          </p>
          <p
            className={`m-0 mt-2 font-mono text-[22px] font-semibold leading-7 tracking-[-0.02em] tabular-nums ${
              c.accent ? 'text-[var(--primary-text)]' : 'text-[var(--ink-strong)]'
            }`}
          >
            {c.value}
          </p>
          {c.hint && (
            <p className="m-0 mt-1 text-[12px] leading-[1.45] text-[var(--mute)]">{c.hint}</p>
          )}
        </div>
      ))}
    </div>
  )
}

/* --------------------------------------------------------------------------
   Daily charts: scrub one day at a time, or flip to the same series as a table
-------------------------------------------------------------------------- */

function DailyPanel({
  title,
  hint,
  series,
  metric,
}: {
  title: string
  hint: string
  series: DailyPointV2[]
  metric: 'credits' | 'requests'
}) {
  const [rawIndex, setRawIndex] = useState<number | null>(null)
  const [view, setView] = useState<'chart' | 'table'>('chart')

  const n = series.length
  const values = series.map((p) => (metric === 'credits' ? p.credits : p.requests))
  const points = series.map((p) => ({ label: p.day.slice(5), value: metric === 'credits' ? p.credits : p.requests }))
  const totalValue = values.reduce((a, b) => a + b, 0)
  const empty = n === 0 || values.every((v) => v === 0)
  const active = n === 0 ? -1 : Math.min(Math.max(rawIndex ?? n - 1, 0), n - 1)
  const activeDay = active >= 0 ? series[active] : null
  const valueFormat = metric === 'credits' ? fmt : int
  const unit = metric === 'credits' ? 'credits' : 'requests'
  const sliderLabel = `${title} by day`

  const move = (next: number) => setRawIndex(Math.max(0, Math.min(n - 1, next)))

  return (
    <section className={PANEL}>
      <div className={PANEL_HEAD}>
        <div className="min-w-0">
          <h3 className={TITLE}>{title}</h3>
          <p className={CAPTION}>{hint}</p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {activeDay && !empty && (
            <span
              aria-hidden="true"
              className="rounded-full border border-[var(--hairline)] bg-[var(--canvas)] px-2.5 py-1 font-mono text-[11px] tabular-nums text-[var(--ink)]"
            >
              {activeDay.day.slice(5)} · {valueFormat(values[active])} {unit}
            </span>
          )}
          <button
            type="button"
            aria-pressed={view === 'table'}
            onClick={() => setView((v) => (v === 'table' ? 'chart' : 'table'))}
            className="h-9 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3 text-[12px] font-medium text-[var(--body)] transition-colors hover:border-[var(--hairline-strong)] hover:text-[var(--ink)]"
          >
            {view === 'table' ? 'View as chart' : 'View as table'}
          </button>
        </div>
      </div>

      {empty ? (
        <p className="m-0 rounded-[12px] border border-dashed border-[var(--hairline-strong)] bg-[var(--canvas)] px-4 py-10 text-center text-[13px] text-[var(--mute)]">
          {EMPTY_COPY}
        </p>
      ) : view === 'table' ? (
        <div className="max-h-[220px] overflow-auto rounded-[12px] border border-[var(--hairline)]">
          <table className="w-full border-collapse text-left text-[12.5px]">
            <caption className="sr-only">{sliderLabel}</caption>
            <thead className="sticky top-0 bg-[var(--canvas-3)]">
              <tr className="border-b border-[var(--hairline)]">
                <th className={TH}>Day</th>
                <th className={`${TH} text-right`}>{metric === 'credits' ? 'Credits' : 'Requests'}</th>
              </tr>
            </thead>
            <tbody>
              {series.map((p, i) => (
                <tr
                  key={p.day}
                  className={`border-b border-[var(--hairline)] last:border-b-0 ${
                    i === active ? 'bg-[var(--primary-tint)]' : ''
                  }`}
                >
                  <td className="px-3.5 py-2 font-mono text-[12px] text-[var(--body)]">{p.day}</td>
                  <td
                    className={`px-3.5 py-2 text-right font-mono text-[12px] tabular-nums ${
                      i === active
                        ? 'font-semibold text-[var(--primary-text)]'
                        : 'text-[var(--ink)]'
                    }`}
                  >
                    {valueFormat(values[i])}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          role="slider"
          tabIndex={0}
          aria-label={`${sliderLabel}. Use the left and right arrow keys to read each day.`}
          aria-valuemin={0}
          aria-valuemax={Math.max(0, n - 1)}
          aria-valuenow={active}
          aria-valuetext={`${activeDay?.day ?? ''}: ${valueFormat(values[active] ?? 0)} ${unit}`}
          aria-orientation="horizontal"
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') {
              e.preventDefault()
              move(active - 1)
            } else if (e.key === 'ArrowRight') {
              e.preventDefault()
              move(active + 1)
            } else if (e.key === 'Home') {
              e.preventDefault()
              move(0)
            } else if (e.key === 'End') {
              e.preventDefault()
              move(n - 1)
            } else if (e.key === 'Escape') {
              setRawIndex(null)
            }
          }}
          className="rounded-[10px]"
        >
          {metric === 'credits' ? (
            <BarChart
              data={points}
              valueFormat={fmt}
              color="var(--ink)"
              activeColor="var(--primary)"
              activeIndex={active}
              onScrub={move}
              ariaLabel={sliderLabel}
            />
          ) : (
            <LineChart
              data={points}
              valueFormat={int}
              color="var(--ink)"
              activeColor="var(--primary)"
              activeIndex={active}
              onScrub={move}
              ariaLabel={sliderLabel}
            />
          )}
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 font-mono text-[11px] text-[var(--mute)]">
        <span className="hidden sm:inline">Drag, tap, or use ← → to read a day</span>
        <span className="tabular-nums">
          Total {valueFormat(totalValue)} {unit}
        </span>
      </div>
    </section>
  )
}

/** Credits per day. The gap-filled series means no misleading joins across empty days. */
export function DailyCreditsChart({ series }: { series: DailyPointV2[] }) {
  return <DailyPanel title="Credits per day" hint="Credits used" series={series} metric="credits" />
}

/** Requests per day, as a trend rather than bars, because volume reads better as a line. */
export function DailyRequestsChart({ series }: { series: DailyPointV2[] }) {
  return <DailyPanel title="Requests per day" hint="Requests" series={series} metric="requests" />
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
        <div>
          <h3 className={TITLE}>Credits by source</h3>
          <p className={CAPTION}>Plan and top up</p>
        </div>
      </div>
      {total === 0 ? (
        <p className="m-0 rounded-[12px] border border-dashed border-[var(--hairline-strong)] bg-[var(--canvas)] px-4 py-10 text-center text-[13px] text-[var(--mute)]">
          {EMPTY_COPY}
        </p>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-6">
          <Donut data={slices} size={148} legend={false} />
          <ul className="m-0 min-w-[180px] flex-1 list-none space-y-2 p-0 text-[13px]">
            {slices.map((s) => (
              <li key={s.label} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 flex-none rounded-[3px]"
                  style={{ background: s.color }}
                />
                <span className="text-[var(--body)]">{s.label}</span>
                <span className="ml-auto font-mono font-semibold tabular-nums text-[var(--ink-strong)]">
                  {fmt(s.value)} cr
                </span>
                <span className="w-9 text-right font-mono text-[11px] tabular-nums text-[var(--mute)]">
                  {((s.value / total) * 100).toFixed(0)}%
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
  emptyLabel = EMPTY_COPY,
}: {
  title: string
  rows: BreakdownRowV2[]
  emptyLabel?: string
}) {
  const data = rows.slice(0, 10).map((r) => ({ label: r.key, value: r.credits }))
  return (
    <section className={PANEL}>
      <div className={PANEL_HEAD}>
        <div>
          <h3 className={TITLE}>{title}</h3>
          <p className={CAPTION}>Most used</p>
        </div>
      </div>
      <div className="mt-2">
        {data.length === 0 ? (
          <p className="m-0 rounded-[12px] border border-dashed border-[var(--hairline-strong)] bg-[var(--canvas)] px-4 py-8 text-center text-[13px] text-[var(--mute)]">
            {emptyLabel}
          </p>
        ) : (
          <HBar data={data} valueFormat={fmt} color="var(--ink)" />
        )}
      </div>
    </section>
  )
}

export function ApiKeyUsagePanel({ rows }: { rows: ApiKeyUsageRow[] }) {
  return (
    <section className={PANEL}>
      <div className={PANEL_HEAD}>
        <div>
          <h3 className={TITLE}>Usage by API key</h3>
          <p className={CAPTION}>Active keys</p>
        </div>
      </div>
      {rows.length === 0 ? (
        <p className="m-0 rounded-[12px] border border-dashed border-[var(--hairline-strong)] bg-[var(--canvas)] px-4 py-8 text-center text-[13px] text-[var(--mute)]">
          No API key traffic yet. Keys you create appear here once invoked.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-[12px] border border-[var(--hairline)]">
          <table className="w-full border-collapse text-left text-[13px]">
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
                  <tr key={r.apiKeyId} className="transition-colors hover:bg-[var(--canvas)]">
                    <td className="px-3.5 py-2.5 font-mono text-xs text-[var(--ink)]">{r.name}</td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-xs tabular-nums text-[var(--ink)]">
                      {int(r.requests)}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-[var(--ink-strong)]">
                      {fmt(r.credits)}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium capitalize ${
                          isActive
                            ? 'border-[var(--success-line)] bg-[var(--success-tint)] text-[var(--success)]'
                            : isDeleted
                              ? 'border-[var(--hairline)] bg-[var(--canvas-3)] text-[var(--mute)]'
                              : 'border-[var(--warn-line)] bg-[var(--warn-tint)] text-[var(--warn)]'
                        }`}
                      >
                        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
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
        <div>
          <h3 className={TITLE}>Usage by product</h3>
          <p className={CAPTION}>
            {summary.mostUsedProduct
              ? `Most used: ${productLabel(summary.mostUsedProduct.product)}`
              : 'No gateway requests'}
          </p>
        </div>
      </div>
      {requestData.length === 0 ? (
        <p className="m-0 rounded-[12px] border border-dashed border-[var(--hairline-strong)] bg-[var(--canvas)] px-4 py-8 text-center text-[13px] text-[var(--mute)]">
          No product-attributed requests in this period.
        </p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <HBar data={requestData} valueFormat={int} color="var(--ink)" />
          <div className="space-y-2">
            {summary.combinations.map((row) => (
              <div
                key={`${row.product}:${row.authMethod}:${row.routeMode}`}
                className="flex items-center justify-between gap-3 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2"
              >
                <span className="font-mono text-xs text-[var(--body)]">
                  {productLabel(row.product)} · {authMethodLabel(row.authMethod)}
                  {row.routeMode === 'byo' ? ' · BYO' : ''}
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ink-strong)]">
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
    return <p className="m-0 text-[13px] leading-[1.5] text-[var(--mute)]">No requests recorded yet.</p>
  // Ten columns do not fit a phone. When, Model, Credits and Status stay; the
  // rest reappear at sm. Both the header cell and the body cell carry the class.
  const OPT = 'hidden sm:table-cell'
  return (
    <div className="overflow-x-auto rounded-[12px] border border-[var(--hairline)] bg-[var(--canvas-soft)]">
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
            <tr key={r.requestId} className="transition-colors hover:bg-[var(--canvas)]">
              <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs text-[var(--mute)]">
                {new Date(r.createdAt).toLocaleString()}
              </td>
              <td className="px-3.5 py-2.5">
                <span className="font-mono text-xs font-medium text-[var(--ink-strong)]">
                  {r.modelCode}
                </span>
                <span className="ml-1.5 rounded border border-[var(--hairline)] bg-[var(--canvas-3)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--mute)]">
                  {r.providerCode === 'byo' ? 'BYO' : 'Rayu'}
                </span>
              </td>
              <td className={`whitespace-nowrap px-3.5 py-2.5 font-mono text-xs text-[var(--body)] ${OPT}`}>
                {productLabel(r.product)}
              </td>
              <td className={`whitespace-nowrap px-3.5 py-2.5 font-mono text-xs text-[var(--mute)] ${OPT}`}>
                {authMethodLabel(r.authMethod)}
                {r.routeMode === 'byo' ? ' · BYO' : ''}
              </td>
              <td className={`px-3.5 py-2.5 text-right font-mono text-xs tabular-nums text-[var(--body)] ${OPT}`}>
                {compact(r.inputTokens)}
              </td>
              <td className={`px-3.5 py-2.5 text-right font-mono text-xs tabular-nums text-[var(--body)] ${OPT}`}>
                {compact(r.outputTokens)}
              </td>
              <td className={`px-3.5 py-2.5 text-right font-mono text-xs tabular-nums text-[var(--mute)] ${OPT}`}>
                {compact(r.cachedReadTokens)}
              </td>
              <td className="px-3.5 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-[var(--ink-strong)]">
                {fmt(r.credits)}
                {r.subscriptionCredits > 0 && r.paygCredits > 0 && (
                  <span className="ml-1 block text-[10px] font-normal text-[var(--mute)]">
                    ({fmt(r.subscriptionCredits)} plan + {fmt(r.paygCredits)} payg)
                  </span>
                )}
              </td>
              <td className={`px-3.5 py-2.5 text-right font-mono text-xs tabular-nums text-[var(--mute)] ${OPT}`}>
                {r.latencyMs != null ? `${int(r.latencyMs)}ms` : 'None'}
              </td>
              <td className="px-3.5 py-2.5">
                {r.success ? (
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--success)]">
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
