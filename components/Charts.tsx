'use client'

// Dependency-free SVG charts shared by the console and admin dashboards. Pure
// SVG so there are no extra packages; each chart scales to its container width
// via a viewBox. Colours resolve through the active scope's CSS variables,
// falling back to the legacy admin/root aliases.
//
// BarChart and LineChart accept an optional controlled scrub (activeIndex +
// onScrub): the usage page drives it from pointer, touch and keyboard so a
// readout in the panel header lists the exact day and value.

import React, { useRef } from 'react'

const ACCENT = 'var(--primary, var(--green, #6d4bd8))'
const ACCENT2 = 'var(--primary-text, var(--green-dim, #6339bb))'
const GRID = 'var(--hairline, var(--border, rgba(127, 127, 127, 0.25)))'
const MUTED = 'var(--mute, var(--text, #8f8b80))'
const MONO = 'var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace)'

function niceMax(max: number): number {
  if (max <= 0) return 1
  const pow = Math.pow(10, Math.floor(Math.log10(max)))
  const n = max / pow
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10
  return step * pow
}

export interface Point {
  label: string
  value: number
}

export interface ScrubProps {
  /** Index of the day the readout currently describes (controlled). */
  activeIndex?: number | null
  /** Called with the nearest data index on pointer movement. */
  onScrub?: (index: number) => void
  /** Base accessible name; the active point is appended when present. */
  ariaLabel?: string
}

function useScrub(
  svgRef: React.RefObject<SVGSVGElement | null>,
  onScrub: ((index: number) => void) | undefined,
  indexForX: (localX: number) => number,
) {
  return (clientX: number) => {
    if (!onScrub) return
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    if (rect.width === 0) return
    const localX = ((clientX - rect.left) / rect.width) * 600
    onScrub(indexForX(localX))
  }
}

export function BarChart({
  data,
  height = 180,
  color = ACCENT,
  valueFormat = (n: number) => String(n),
  activeIndex = null,
  onScrub,
  ariaLabel = 'Bar chart',
  activeColor,
}: {
  data: Point[]
  height?: number
  color?: string
  valueFormat?: (n: number) => string
  /** Fill for the scrubbed bar; base bars keep `color`. */
  activeColor?: string
} & ScrubProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const W = 600
  const H = height
  const padL = 44
  const padB = 24
  const padT = 12
  const innerW = W - padL - 8
  const innerH = H - padB - padT
  const max = niceMax(Math.max(1, ...data.map((d) => d.value)))
  const n = data.length || 1
  const slot = innerW / n
  const barW = Math.max(1, Math.min(28, slot * 0.62))
  const tickEvery = Math.max(1, Math.ceil(n / 8))
  const pick = useScrub(svgRef, onScrub, (localX) =>
    Math.max(0, Math.min(n - 1, Math.floor((localX - padL) / slot))),
  )

  if (data.length === 0) {
    return <p className="m-0 py-8 text-center text-[12.5px] text-[var(--mute)]">No data yet.</p>
  }

  const activePoint = activeIndex != null ? data[activeIndex] : null
  const label = activePoint
    ? `${ariaLabel}: ${activePoint.label}, ${valueFormat(activePoint.value)}`
    : ariaLabel

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      role="img"
      aria-label={label}
      style={{ display: 'block', touchAction: onScrub ? 'pan-y' : undefined }}
    >
      {[0, 0.5, 1].map((t) => {
        const y = padT + innerH * (1 - t)
        return (
          <g key={t}>
            <line x1={padL} y1={y} x2={W - 8} y2={y} stroke={GRID} strokeWidth={1} />
            <text x={padL - 6} y={y + 3} fill={MUTED} fontSize={9.5} textAnchor="end" fontFamily={MONO}>
              {valueFormat(Math.round(max * t))}
            </text>
          </g>
        )
      })}
      {data.map((d, i) => {
        const h = (d.value / max) * innerH
        const x = padL + i * slot + (slot - barW) / 2
        const y = padT + innerH - h
        const isActive = activeIndex === i
        const dimmed = activeIndex != null && !isActive
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={barW}
              height={Math.max(0, h)}
              rx={3}
              fill={isActive && activeColor ? activeColor : color}
              opacity={dimmed ? 0.28 : 1}
              style={{ transition: 'opacity 150ms cubic-bezier(.2,.7,.2,1)' }}
            >
              <title>{`${d.label}: ${valueFormat(d.value)}`}</title>
            </rect>
            {i % tickEvery === 0 && (
              <text
                x={x + barW / 2}
                y={H - 8}
                fill={MUTED}
                fontSize={9}
                textAnchor="middle"
                fontFamily={MONO}
                opacity={activeIndex != null && activeIndex !== i ? 0.55 : 0.85}
              >
                {d.label}
              </text>
            )}
          </g>
        )
      })}
      {onScrub && (
        <rect
          x={padL}
          y={padT}
          width={innerW}
          height={innerH}
          fill="transparent"
          style={{ cursor: 'crosshair' }}
          onPointerMove={(e) => pick(e.clientX)}
          onPointerDown={(e) => pick(e.clientX)}
        />
      )}
    </svg>
  )
}

export function LineChart({
  data,
  height = 180,
  color = ACCENT2,
  valueFormat = (n: number) => String(n),
  activeIndex = null,
  onScrub,
  ariaLabel = 'Line chart',
  activeColor,
}: {
  data: Point[]
  height?: number
  color?: string
  valueFormat?: (n: number) => string
  /** Marker colour for the scrubbed point and its guide line. */
  activeColor?: string
} & ScrubProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const W = 600
  const H = height
  const padL = 44
  const padB = 24
  const padT = 12
  const innerW = W - padL - 8
  const innerH = H - padB - padT
  const max = niceMax(Math.max(1, ...data.map((d) => d.value)))
  const n = data.length
  const x = (i: number) => padL + (n <= 1 ? 0 : (innerW * i) / (n - 1))
  const y = (v: number) => padT + innerH * (1 - v / max)
  const tickEvery = Math.max(1, Math.ceil(n / 7))
  const pick = useScrub(svgRef, onScrub, (localX) => {
    if (n <= 1) return 0
    return Math.max(0, Math.min(n - 1, Math.round(((localX - padL) / innerW) * (n - 1))))
  })

  if (data.length === 0) {
    return <p className="m-0 py-8 text-center text-[12.5px] text-[var(--mute)]">No data yet.</p>
  }

  const line = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(d.value)}`).join(' ')
  const area = `${line} L${x(n - 1)},${padT + innerH} L${x(0)},${padT + innerH} Z`
  const activePoint = activeIndex != null && activeIndex >= 0 && activeIndex < n ? data[activeIndex] : null
  const marker = activeColor ?? color
  const label = activePoint
    ? `${ariaLabel}: ${activePoint.label}, ${valueFormat(activePoint.value)}`
    : ariaLabel

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      role="img"
      aria-label={label}
      style={{ display: 'block', touchAction: onScrub ? 'pan-y' : undefined }}
    >
      {[0, 0.5, 1].map((t) => {
        const yy = padT + innerH * (1 - t)
        return (
          <g key={t}>
            <line x1={padL} y1={yy} x2={W - 8} y2={yy} stroke={GRID} strokeWidth={1} />
            <text x={padL - 6} y={yy + 3} fill={MUTED} fontSize={9.5} textAnchor="end" fontFamily={MONO}>
              {valueFormat(Math.round(max * t))}
            </text>
          </g>
        )
      })}
      <path d={area} fill={color} opacity={0.08} />
      <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {activePoint && activeIndex != null && (
        <>
          <line
            x1={x(activeIndex)}
            y1={padT}
            x2={x(activeIndex)}
            y2={padT + innerH}
            stroke={marker}
            strokeWidth={1}
            strokeDasharray="3 3"
            opacity={0.6}
          />
          <circle cx={x(activeIndex)} cy={y(activePoint.value)} r={4.5} fill={marker} stroke="var(--canvas-soft, #fff)" strokeWidth={1.5} />
        </>
      )}
      {data.map((d, i) => (
        <circle
          key={i}
          cx={x(i)}
          cy={y(d.value)}
          r={activeIndex === i ? 3.4 : 2.2}
          fill={color}
          opacity={activeIndex != null && activeIndex !== i ? 0.35 : 1}
          style={{ transition: 'opacity 150ms cubic-bezier(.2,.7,.2,1)' }}
        >
          <title>{`${d.label}: ${valueFormat(d.value)}`}</title>
        </circle>
      ))}
      {data.map((d, i) =>
        i % tickEvery === 0 ? (
          <text
            key={`t${i}`}
            x={x(i)}
            y={H - 8}
            fill={MUTED}
            fontSize={9}
            textAnchor="middle"
            fontFamily={MONO}
            opacity={activeIndex != null && activeIndex !== i ? 0.55 : 0.85}
          >
            {d.label}
          </text>
        ) : null,
      )}
      {onScrub && (
        <rect
          x={padL}
          y={padT}
          width={innerW}
          height={innerH}
          fill="transparent"
          style={{ cursor: 'crosshair' }}
          onPointerMove={(e) => pick(e.clientX)}
          onPointerDown={(e) => pick(e.clientX)}
        />
      )}
    </svg>
  )
}

export interface Slice {
  label: string
  value: number
  color: string
}

export function Donut({
  data,
  size = 170,
  legend = true,
}: {
  data: Slice[]
  size?: number
  /** Built-in list beside the ring. The console renders its own richer list. */
  legend?: boolean
}) {
  const total = data.reduce((s, d) => s + d.value, 0)
  const r = size / 2
  const inner = r * 0.64
  const cx = r
  const cy = r
  let angle = -Math.PI / 2
  const arcs = data
    .filter((d) => d.value > 0)
    .map((d) => {
      const frac = d.value / total
      const a0 = angle
      const a1 = angle + frac * Math.PI * 2
      angle = a1
      const large = a1 - a0 > Math.PI ? 1 : 0
      const x0 = cx + r * Math.cos(a0)
      const y0 = cy + r * Math.sin(a0)
      const x1 = cx + r * Math.cos(a1)
      const y1 = cy + r * Math.sin(a1)
      const xi1 = cx + inner * Math.cos(a1)
      const yi1 = cy + inner * Math.sin(a1)
      const xi0 = cx + inner * Math.cos(a0)
      const yi0 = cy + inner * Math.sin(a0)
      return {
        path: `M${x0},${y0} A${r},${r} 0 ${large} 1 ${x1},${y1} L${xi1},${yi1} A${inner},${inner} 0 ${large} 0 ${xi0},${yi0} Z`,
        label: d.label,
        value: d.value,
        color: d.color,
      }
    })

  const ring = (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      role="img"
      aria-label={`Donut chart of ${data.map((d) => `${d.label}: ${d.value}`).join(', ')}`}
    >
      {total === 0 ? (
        <circle cx={cx} cy={cy} r={(r + inner) / 2} fill="none" stroke={GRID} strokeWidth={r - inner} />
      ) : (
        arcs.map((a, i) => (
          <path key={i} d={a.path} fill={a.color}>
            <title>{`${a.label}: ${a.value}`}</title>
          </path>
        ))
      )}
      <text
        x={cx}
        y={cy + 5}
        textAnchor="middle"
        fill={MUTED}
        fontSize={15}
        fontWeight={600}
        fontFamily={MONO}
      >
        {total.toLocaleString(undefined, { maximumFractionDigits: 1 })}
      </text>
    </svg>
  )

  if (!legend) return ring

  return (
    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
      {ring}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
        {data.map((d) => (
          <div
            key={d.label}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}
          >
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: 3,
                background: d.color,
                display: 'inline-block',
                flex: 'none',
              }}
            />
            <span style={{ color: MUTED }}>{d.label}</span>
            <span
              style={{
                marginLeft: 'auto',
                fontFamily: MONO,
                color: 'var(--ink, ' + MUTED + ')',
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {d.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

export function HBar({
  data,
  color = ACCENT,
  valueFormat = (n: number) => String(n),
}: {
  data: Point[]
  color?: string
  valueFormat?: (n: number) => string
}) {
  const max = Math.max(1, ...data.map((d) => d.value))
  if (data.length === 0) {
    return <p style={{ margin: 0, opacity: 0.6, fontSize: '0.85rem' }}>No data yet.</p>
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      {data.map((d) => (
        <div
          key={d.label}
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 8.5rem) minmax(0, 1fr) auto',
            alignItems: 'center',
            gap: '0.65rem',
            fontSize: '0.82rem',
          }}
        >
          <span
            style={{
              color: MUTED,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={d.label}
          >
            {d.label}
          </span>
          <div style={{ background: 'var(--canvas-3, ' + GRID + ')', borderRadius: 999, height: 8, overflow: 'hidden' }}>
            <div style={{ width: `${(d.value / max) * 100}%`, background: color, height: '100%', borderRadius: 999 }} />
          </div>
          <span
            style={{
              color: 'var(--ink, ' + MUTED + ')',
              textAlign: 'right',
              fontFamily: MONO,
              fontVariantNumeric: 'tabular-nums',
              minWidth: '3.5rem',
            }}
          >
            {valueFormat(d.value)}
          </span>
        </div>
      ))}
    </div>
  )
}
