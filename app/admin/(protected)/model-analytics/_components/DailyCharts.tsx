'use client'

import { useMemo, useState } from 'react'
import { EmptyState } from '@/components/admin/ui'
import { fmtCredits, fmtTokens, fmtUsd } from './format'
import type { DailyBucketRow, ForecastTrajectoryPoint } from './types'

const SERIES_PALETTE = [
  '#895ef6',
  '#36c5ff',
  '#a78bfa',
  '#ffbd2e',
  '#f46b7d',
  '#38bdf8',
  '#94a3b8',
]

export type DailyMetric = 'cost' | 'tokens' | 'credits'
export type DailyGroupBy = 'model' | 'provider'

function niceMax(max: number): number {
  if (max <= 0 || !Number.isFinite(max)) return 1
  const pow = Math.pow(10, Math.floor(Math.log10(max)))
  const n = max / pow
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10
  return step * pow
}

function fmtMetric(metric: DailyMetric, val: number): string {
  if (metric === 'cost') return fmtUsd(val)
  if (metric === 'credits') return `${fmtCredits(val)} cr`
  return fmtTokens(val)
}

/**
 * Interactive stacked SVG bar chart for daily compute cost, tokens, or credits
 * grouped by top models or top providers. Clicking any day bar selects that day.
 */
export function DailyStackedComputeChart({
  days,
  metric,
  groupBy,
  selectedDay,
  onSelectDay,
  height = 240,
}: {
  days: DailyBucketRow[]
  metric: DailyMetric
  groupBy: DailyGroupBy
  selectedDay?: string | null
  onSelectDay?: (day: string) => void
  height?: number
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  const { seriesKeys, seriesLabels, seriesColors, bars, maxTotal } = useMemo(() => {
    const totalsByKey = new Map<string, { label: string; value: number }>()
    const extractValue = (item: {
      effectiveCostUsd: number
      totalTokens: number
      creditsDeducted: number
    }) =>
      metric === 'cost'
        ? item.effectiveCostUsd
        : metric === 'credits'
          ? item.creditsDeducted
          : item.totalTokens

    for (const d of days) {
      const list =
        groupBy === 'model'
          ? d.models.map((m) => ({
              key: m.modelCode,
              label: m.modelLabel || m.modelCode,
              value: extractValue(m),
            }))
          : d.providers.map((p) => ({
              key: p.providerCode,
              label: p.providerLabel || p.providerCode,
              value: extractValue(p),
            }))
      for (const row of list) {
        if (row.value <= 0) continue
        const cur = totalsByKey.get(row.key) ?? { label: row.label, value: 0 }
        cur.value += row.value
        totalsByKey.set(row.key, cur)
      }
    }

    const sortedKeys = [...totalsByKey.entries()].sort((a, b) => b[1].value - a[1].value)
    const topEntries = sortedKeys.slice(0, 6)
    const hasOther = sortedKeys.length > 6
    const keys = topEntries.map(([k]) => k)
    if (hasOther) keys.push('__other__')

    const labels = new Map<string, string>(topEntries.map(([k, v]) => [k, v.label]))
    if (hasOther) labels.set('__other__', 'Other')

    const colors = new Map<string, string>()
    keys.forEach((k, idx) => {
      colors.set(k, k === '__other__' ? '#64748b' : SERIES_PALETTE[idx % (SERIES_PALETTE.length - 1)])
    })
    const topKeySet = new Set(topEntries.map(([k]) => k))

    const computedBars = days.map((d) => {
      const bucketVals = new Map<string, number>()
      const rawItems =
        groupBy === 'model'
          ? d.models.map((m) => ({ key: m.modelCode, value: extractValue(m) }))
          : d.providers.map((p) => ({ key: p.providerCode, value: extractValue(p) }))
      for (const item of rawItems) {
        if (item.value <= 0) continue
        const target = topKeySet.has(item.key) ? item.key : '__other__'
        bucketVals.set(target, (bucketVals.get(target) ?? 0) + item.value)
      }
      const segments = keys
        .map((k) => ({ key: k, label: labels.get(k) ?? k, value: bucketVals.get(k) ?? 0, color: colors.get(k) ?? '#94a3b8' }))
        .filter((s) => s.value > 0)
      const total = segments.reduce((s, seg) => s + seg.value, 0)
      return {
        day: d.day,
        total,
        requests: d.requests,
        activeUsers: d.activeUsers,
        hasEstimatedCost: d.hasEstimatedCost,
        segments,
      }
    })

    const peak = Math.max(0, ...computedBars.map((b) => b.total))
    return {
      seriesKeys: keys,
      seriesLabels: labels,
      seriesColors: colors,
      bars: computedBars,
      maxTotal: peak > 0 ? niceMax(peak) : 1,
    }
  }, [days, metric, groupBy])

  if (days.length === 0) {
    return <EmptyState>No daily compute data recorded in this window.</EmptyState>
  }

  const allZero = bars.every((b) => b.total === 0)
  const W = 760
  const H = height
  const padL = 62
  const padR = 12
  const padT = 14
  const padB = 26
  const innerW = W - padL - padR
  const innerH = H - padT - padB
  const n = Math.max(1, bars.length)
  const slot = innerW / n
  const barW = Math.min(36, Math.max(4, slot * 0.66))
  const tickEvery = Math.max(1, Math.ceil(n / 10))
  const activeBar = hoveredIdx !== null ? bars[hoveredIdx] : null

  return (
    <div className="space-y-3">
      {allZero ? (
        <EmptyState>
          {metric === 'cost'
            ? 'No provider cost values recorded in this window (set $/1M wholesale costs in All Models to calculate USD).'
            : 'No usage recorded in this window.'}
        </EmptyState>
      ) : (
        <>
          <div className="relative">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              width="100%"
              role="img"
              aria-label={`Daily ${metric} stacked by ${groupBy}`}
              style={{ display: 'block' }}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {[0, 0.5, 1].map((t) => {
                const y = padT + innerH * (1 - t)
                return (
                  <g key={t}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={W - padR}
                      y2={y}
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth={1}
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      fill="#94a3b8"
                      fontSize={10}
                      fontFamily="var(--font-mono, monospace)"
                    >
                      {fmtMetric(metric, maxTotal * t)}
                    </text>
                  </g>
                )
              })}

              {bars.map((bar, i) => {
                const cx = padL + i * slot + slot / 2
                const x = cx - barW / 2
                const isSelected = selectedDay === bar.day
                const isHovered = hoveredIdx === i
                let yCursor = padT + innerH

                return (
                  <g
                    key={bar.day}
                    className={onSelectDay ? 'cursor-pointer' : undefined}
                    onMouseEnter={() => setHoveredIdx(i)}
                    onClick={() => onSelectDay?.(bar.day)}
                  >
                    {/* Invisible hover hit column */}
                    <rect
                      x={padL + i * slot}
                      y={padT}
                      width={slot}
                      height={innerH}
                      fill={
                        isSelected
                          ? 'rgba(137,94,246,0.09)'
                          : isHovered
                            ? 'rgba(255,255,255,0.04)'
                            : 'transparent'
                      }
                    />

                    {(() => {
                      const rawHeights = bar.segments.map((seg) =>
                        Math.max(1.5, (seg.value / maxTotal) * innerH),
                      )
                      const rawSum = rawHeights.reduce((a, b) => a + b, 0)
                      const scale = rawSum > innerH ? innerH / rawSum : 1
                      return bar.segments.map((seg, segIdx) => {
                        const segH = rawHeights[segIdx] * scale
                        const topY = Math.max(padT, yCursor - segH)
                        const drawH = Math.max(0, yCursor - topY)
                        yCursor = topY
                        return (
                          <rect
                            key={seg.key}
                            x={x}
                            y={topY}
                            width={barW}
                            height={drawH}
                            rx={1.5}
                            fill={seg.color}
                            opacity={hoveredIdx !== null && !isHovered ? 0.55 : 0.95}
                          />
                        )
                      })
                    })()}

                    {(i % tickEvery === 0 || i === bars.length - 1) && (
                      <text
                        x={cx}
                        y={H - 8}
                        textAnchor="middle"
                        fill={isSelected || isHovered ? '#ffffff' : '#94a3b8'}
                        fontWeight={isSelected ? 700 : 400}
                        fontSize={9.5}
                        fontFamily="var(--font-mono, monospace)"
                      >
                        {bar.day.slice(5)}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>

            {/* Hover readout strip */}
            {activeBar && (
              <div className="mt-2 rounded-lg border border-white/10 bg-[var(--bg3)] px-3.5 py-2.5 text-xs font-sans flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-mono font-bold text-white">{activeBar.day}</span>
                  <span className="font-mono font-semibold text-[var(--green)]">
                    {fmtMetric(metric, activeBar.total)}
                  </span>
                  {metric === 'cost' && activeBar.hasEstimatedCost && (
                    <span className="text-[11px] text-amber-300">(incl. catalog est.)</span>
                  )}
                  <span className="text-[var(--muted)]">
                    · {activeBar.requests.toLocaleString()} req · {activeBar.activeUsers.toLocaleString()} users
                  </span>
                </div>
                <div className="flex items-center gap-3 flex-wrap font-mono text-[11px]">
                  {activeBar.segments.slice(0, 4).map((seg) => (
                    <span key={seg.key} className="inline-flex items-center gap-1.5 text-slate-200">
                      <span
                        className="w-2 h-2 rounded-sm shrink-0"
                        style={{ background: seg.color }}
                      />
                      <span className="truncate max-w-[110px]">{seg.label}:</span>
                      <strong className="text-white">{fmtMetric(metric, seg.value)}</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-between gap-3 flex-wrap pt-1 border-t border-[var(--border)]">
            <div className="flex items-center gap-3.5 flex-wrap text-xs font-sans text-slate-300">
              {seriesKeys.map((k) => (
                <span key={k} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ background: seriesColors.get(k) }}
                  />
                  <span className="truncate max-w-[160px]">{seriesLabels.get(k)}</span>
                </span>
              ))}
            </div>
            {onSelectDay && (
              <span className="text-[11px] text-[var(--muted)] font-sans">
                Click any day bar to inspect models &amp; top users
              </span>
            )}
          </div>
        </>
      )}
    </div>
  )
}

/**
 * 30d historical burn + next-month projected daily trajectory with low/high band.
 */
export function ForecastTrajectoryChart({
  trajectory,
  metric,
  height = 220,
}: {
  trajectory: ForecastTrajectoryPoint[]
  metric: 'cost' | 'tokens'
  height?: number
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  const { points, maxVal, splitIdx } = useMemo(() => {
    const mapped = trajectory.map((p) => ({
      day: p.day,
      kind: p.kind,
      val: metric === 'cost' ? p.costUsd : p.tokens,
      low: metric === 'cost' ? (p.lowCostUsd ?? p.costUsd) : (p.lowTokens ?? p.tokens),
      high: metric === 'cost' ? (p.highCostUsd ?? p.costUsd) : (p.highTokens ?? p.tokens),
    }))
    const peak = Math.max(0, ...mapped.map((m) => Math.max(m.val, m.high)))
    const firstForecast = mapped.findIndex((m) => m.kind === 'forecast')
    return {
      points: mapped,
      maxVal: peak > 0 ? niceMax(peak) : 1,
      splitIdx: firstForecast,
    }
  }, [trajectory, metric])

  if (points.length === 0) {
    return <EmptyState>Not enough history to draw forecast trajectory.</EmptyState>
  }

  if (points.every((p) => p.val === 0 && p.high === 0)) {
    return (
      <EmptyState>
        {metric === 'cost'
          ? 'No provider cost values recorded yet — switch to Daily Tokens or configure $/1M wholesale costs in All Models.'
          : 'No token usage recorded in the last 30 days for this filter.'}
      </EmptyState>
    )
  }

  const W = 760
  const H = height
  const padL = 62
  const padR = 14
  const padT = 14
  const padB = 26
  const innerW = W - padL - padR
  const innerH = H - padT - padB
  const n = points.length
  const xAt = (i: number) => padL + (n <= 1 ? 0 : (innerW * i) / (n - 1))
  const yAt = (v: number) => padT + innerH * (1 - Math.min(1, Math.max(0, v / maxVal)))

  const actualPts = points
    .map((p, i) => ({ ...p, i }))
    .filter((p) => p.kind === 'actual')
  const forecastPts = points
    .map((p, i) => ({ ...p, i }))
    .filter((p) => p.kind === 'forecast')

  const actualLine = actualPts
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${xAt(p.i)},${yAt(p.val)}`)
    .join(' ')
  const actualArea =
    actualPts.length > 0
      ? `${actualLine} L${xAt(actualPts[actualPts.length - 1].i)},${padT + innerH} L${xAt(actualPts[0].i)},${padT + innerH} Z`
      : ''

  const forecastLine =
    forecastPts.length > 0
      ? [
          ...(actualPts.length > 0 ? [actualPts[actualPts.length - 1]] : []),
          ...forecastPts,
        ]
          .map((p, idx) => `${idx === 0 ? 'M' : 'L'}${xAt(p.i)},${yAt(p.val)}`)
          .join(' ')
      : ''

  const bandPolygon =
    forecastPts.length > 1
      ? [
          ...forecastPts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${xAt(p.i)},${yAt(p.high)}`),
          ...[...forecastPts].reverse().map((p) => `L${xAt(p.i)},${yAt(p.low)}`),
          'Z',
        ].join(' ')
      : ''

  const tickEvery = Math.max(1, Math.ceil(n / 8))
  const active = hoveredIdx !== null ? points[hoveredIdx] : null
  const fmtVal = (v: number) => (metric === 'cost' ? fmtUsd(v) : fmtTokens(v))

  return (
    <div className="space-y-2.5">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label={`Actual and forecasted daily ${metric}`}
        style={{ display: 'block' }}
        onMouseLeave={() => setHoveredIdx(null)}
      >
        {[0, 0.5, 1].map((t) => {
          const y = padT + innerH * (1 - t)
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="rgba(255,255,255,0.08)" />
              <text
                x={padL - 8}
                y={y + 3}
                textAnchor="end"
                fill="#94a3b8"
                fontSize={10}
                fontFamily="var(--font-mono, monospace)"
              >
                {fmtVal(maxVal * t)}
              </text>
            </g>
          )
        })}

        {splitIdx > 0 && (
          <g>
            <line
              x1={xAt(splitIdx)}
              y1={padT}
              x2={xAt(splitIdx)}
              y2={padT + innerH}
              stroke="rgba(255,189,46,0.45)"
              strokeDasharray="4 4"
            />
            <text
              x={xAt(splitIdx) + 5}
              y={padT + 10}
              fill="#ffbd2e"
              fontSize={9}
              fontFamily="var(--font-mono, monospace)"
            >
              Forecast →
            </text>
          </g>
        )}

        {actualArea && <path d={actualArea} fill="#36c5ff" opacity={0.12} />}
        {actualLine && <path d={actualLine} fill="none" stroke="#36c5ff" strokeWidth={2} />}

        {bandPolygon && <path d={bandPolygon} fill="#895ef6" opacity={0.12} />}
        {forecastLine && (
          <path
            d={forecastLine}
            fill="none"
            stroke="#895ef6"
            strokeWidth={2}
            strokeDasharray="5 4"
          />
        )}

        {points.map((p, i) => {
          const cx = xAt(i)
          const slotW = innerW / Math.max(1, n)
          return (
            <g key={p.day} onMouseEnter={() => setHoveredIdx(i)}>
              <rect
                x={cx - slotW / 2}
                y={padT}
                width={slotW}
                height={innerH}
                fill="transparent"
              />
              {hoveredIdx === i && (
                <>
                  <line
                    x1={cx}
                    y1={padT}
                    x2={cx}
                    y2={padT + innerH}
                    stroke="rgba(255,255,255,0.25)"
                  />
                  <circle
                    cx={cx}
                    cy={yAt(p.val)}
                    r={4}
                    fill={p.kind === 'actual' ? '#36c5ff' : '#895ef6'}
                  />
                </>
              )}
              {(i % tickEvery === 0 || i === n - 1) && (
                <text
                  x={cx}
                  y={H - 8}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize={9.5}
                  fontFamily="var(--font-mono, monospace)"
                >
                  {p.day.slice(5)}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      <div className="flex items-center justify-between gap-3 flex-wrap text-xs font-sans">
        <div className="flex items-center gap-4 text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-[#36c5ff]" /> Actual daily
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 border-t-2 border-dashed border-[#895ef6]" /> Expected forecast
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-2.5 rounded-sm bg-[#895ef6]/20" /> Conservative–Ceiling band
          </span>
        </div>

        {active && (
          <div className="font-mono text-xs text-slate-200 flex items-center gap-2">
            <span className="text-white font-semibold">{active.day}</span>
            <span className="text-[var(--muted)] uppercase text-[10px]">{active.kind}</span>
            <span className={active.kind === 'actual' ? 'text-sky-300' : 'text-[var(--green)]'}>
              {fmtVal(active.val)}/day
            </span>
            {active.kind === 'forecast' && (
              <span className="text-[var(--muted)]">
                (range {fmtVal(active.low)} – {fmtVal(active.high)})
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
