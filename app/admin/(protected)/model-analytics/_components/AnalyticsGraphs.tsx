'use client'

import { useMemo, useState } from 'react'
import { EmptyState, Panel } from '@/components/admin/ui'
import { fmtPct, fmtTokens, fmtUsd } from './format'
import type {
  ForecastPlanBreakdownRow,
  ModelAnalyticsRow,
  ModelsAnalyticsSummary,
  ProviderStockForecastRow,
  SimulatePricingResponse,
  StockPurchaseForecastResponse,
  UserBurnRow,
} from './types'

const DONUT_PALETTE = [
  '#3dbd84',
  '#60a5fa',
  '#a78bfa',
  '#f5b942',
  '#f46b7d',
  '#38bdf8',
  '#94a3b8',
]

/**
 * Paired horizontal bar chart comparing Implied Revenue vs. Provider Cost Paid
 * with an overall profit-equation strip at the top so net profit math is instant.
 */
export function ModelProfitChart({
  models,
}: {
  models: ModelAnalyticsRow[]
}) {
  const pricedRows = useMemo(
    () =>
      [...models]
        .filter((m) => m.costKnown && (m.afterCacheUsd > 0 || (m.impliedRevenueUsd ?? 0) > 0))
        .sort(
          (a, b) =>
            Math.max(b.impliedRevenueUsd ?? 0, b.afterCacheUsd) -
            Math.max(a.impliedRevenueUsd ?? 0, a.afterCacheUsd),
        )
        .slice(0, 7),
    [models],
  )

  const totals = useMemo(() => {
    let rev = 0
    let cost = 0
    for (const m of models) {
      if (!m.costKnown) continue
      rev += m.impliedRevenueUsd ?? 0
      cost += m.afterCacheUsd
    }
    return { rev, cost, net: rev - cost }
  }, [models])

  const maxVal = Math.max(
    0.01,
    ...pricedRows.map((m) => Math.max(m.impliedRevenueUsd ?? 0, m.afterCacheUsd)),
  )

  return (
    <Panel
      title="Revenue vs. Provider Cost"
      subtitle="See which priced models earn profit or lose money at a glance"
      className="hover:!transform-none"
    >
      {pricedRows.length === 0 ? (
        <EmptyState>Set $/1M provider costs in All Models to compare revenue vs. cost.</EmptyState>
      ) : (
        <div className="space-y-4">
          {/* Equation Banner */}
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg3)] px-3.5 py-2.5 flex items-center justify-between gap-3 flex-wrap text-xs font-sans">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[var(--muted)]">Priced total:</span>
              <span className="text-sky-300 font-semibold font-mono">{fmtUsd(totals.rev)}</span>
              <span className="text-[var(--muted)]">revenue −</span>
              <span className="text-amber-300 font-semibold font-mono">{fmtUsd(totals.cost)}</span>
              <span className="text-[var(--muted)]">cost =</span>
              <span
                className={`font-bold font-mono ${
                  totals.net >= 0 ? 'text-[#5fd19c]' : 'text-rose-300'
                }`}
              >
                {totals.net >= 0 ? `+${fmtUsd(totals.net)} profit` : `${fmtUsd(totals.net)} loss`}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#60a5fa]" /> Revenue
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#f5b942]" /> Cost (profit)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#f46b7d]" /> Cost (loss)
              </span>
            </div>
          </div>

          {/* Paired Model Bars */}
          <div className="space-y-3">
            {pricedRows.map((m) => {
              const rev = m.impliedRevenueUsd ?? 0
              const cost = m.afterCacheUsd
              const net = rev - cost
              const isLoss = net < 0
              const revPct = Math.min(100, (rev / maxVal) * 100)
              const costPct = Math.min(100, (cost / maxVal) * 100)
              return (
                <div key={m.modelCode} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs font-sans">
                    <span className="text-[var(--text)] font-medium truncate" title={m.modelCode}>
                      {m.modelLabel || m.modelCode}
                    </span>
                    <span
                      className={`font-mono font-semibold whitespace-nowrap ${
                        isLoss ? 'text-rose-300' : 'text-[#5fd19c]'
                      }`}
                    >
                      {net >= 0 ? `+${fmtUsd(net)}` : fmtUsd(net)}{' '}
                      {m.marginPct !== null ? `(${fmtPct(m.marginPct)})` : ''}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <div className="flex-1 h-2 rounded bg-white/5 overflow-hidden">
                        <div
                          className="h-full rounded bg-[#60a5fa]"
                          style={{ width: `${Math.max(rev > 0 ? 2 : 0, revPct)}%` }}
                        />
                      </div>
                      <span className="w-16 text-right text-sky-300">{fmtUsd(rev)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-mono">
                      <div className="flex-1 h-2 rounded bg-white/5 overflow-hidden">
                        <div
                          className={`h-full rounded ${isLoss ? 'bg-[#f46b7d]' : 'bg-[#f5b942]'}`}
                          style={{ width: `${Math.max(cost > 0 ? 2 : 0, costPct)}%` }}
                        />
                      </div>
                      <span
                        className={`w-16 text-right ${isLoss ? 'text-rose-300' : 'text-amber-300'}`}
                      >
                        {fmtUsd(cost)}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </Panel>
  )
}

/**
 * Donut breakdown of upstream USD paid per provider plus a Before-Cache vs.
 * After-Cache savings bar so the user sees both who gets paid and cache impact.
 */
export function ProviderSpendDonutAndCache({
  models,
  summary,
}: {
  models: ModelAnalyticsRow[]
  summary: ModelsAnalyticsSummary
}) {
  const providerSlices = useMemo(() => {
    const byProvider = new Map<string, number>()
    for (const m of models) {
      for (const r of m.routes) {
        if (r.afterCacheUsd > 0) {
          byProvider.set(r.providerCode, (byProvider.get(r.providerCode) ?? 0) + r.afterCacheUsd)
        }
      }
    }
    const sorted = [...byProvider.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([label, value], i) => ({
        label,
        value,
        color: DONUT_PALETTE[i % DONUT_PALETTE.length],
      }))
    if (sorted.length <= 6) return sorted
    const top = sorted.slice(0, 5)
    const rest = sorted.slice(5).reduce((s, d) => s + d.value, 0)
    return [...top, { label: 'Other', value: rest, color: '#64748b' }]
  }, [models])

  const totalProviderUsd = providerSlices.reduce((s, d) => s + d.value, 0)
  const size = 148
  const r = size / 2
  const inner = r * 0.62
  const cx = r
  const cy = r
  const arcs = useMemo(() => {
    if (totalProviderUsd <= 0) return []
    let angle = -Math.PI / 2
    return providerSlices.map((d) => {
      const frac = d.value / totalProviderUsd
      // Avoid degenerate full-circle arc when 1 provider has 100% spend
      const sweep = frac >= 0.9999 ? Math.PI * 1.9999 : frac * Math.PI * 2
      const a0 = angle
      const a1 = angle + sweep
      angle += frac * Math.PI * 2
      const large = sweep > Math.PI ? 1 : 0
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
        ...d,
        pct: frac * 100,
      }
    })
  }, [providerSlices, totalProviderUsd, cx, cy, r, inner])

  const beforeUsd = summary.beforeCacheUsd ?? 0
  const afterUsd = summary.afterCacheUsd
  const savedUsd = Math.max(0, summary.cacheSavedUsd ?? 0)
  const hasCacheBar = beforeUsd > 0 && savedUsd > 0
  const paidSharePct = beforeUsd > 0 ? Math.min(100, (afterUsd / beforeUsd) * 100) : 100

  return (
    <Panel
      title="Spend by Provider & Cache Savings"
      subtitle="Share of provider bill and how much prompt caching reduced cost"
      className="hover:!transform-none"
    >
      <div className="space-y-5">
        {totalProviderUsd <= 0 ? (
          <EmptyState>No upstream USD spend recorded in this window.</EmptyState>
        ) : (
          <div className="flex items-center gap-5 flex-wrap">
            <svg
              viewBox={`0 0 ${size} ${size}`}
              width={size}
              height={size}
              role="img"
              aria-label="Provider spend share donut"
              className="shrink-0"
            >
              {arcs.map((a) => (
                <path key={a.label} d={a.path} fill={a.color}>
                  <title>{`${a.label}: ${fmtUsd(a.value)} (${a.pct.toFixed(1)}%)`}</title>
                </path>
              ))}
              <text
                x={cx}
                y={cy - 2}
                textAnchor="middle"
                fill="#eceae3"
                fontSize={13}
                fontWeight={700}
              >
                {fmtUsd(totalProviderUsd)}
              </text>
              <text x={cx} y={cy + 13} textAnchor="middle" fill="#9b978c" fontSize={10}>
                paid total
              </text>
            </svg>

            <div className="flex-1 min-w-[200px] space-y-2">
              {arcs.map((a) => (
                <div
                  key={a.label}
                  className="flex items-center justify-between gap-2 text-xs font-sans"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ background: a.color }}
                    />
                    <span className="font-mono text-[var(--text)] truncate">{a.label}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono shrink-0">
                    <span className="text-[var(--muted)]">{a.pct.toFixed(1)}%</span>
                    <span className="text-white font-semibold w-16 text-right">
                      {fmtUsd(a.value)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Cache Impact Equation Bar */}
        {hasCacheBar && (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg3)] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-sans flex-wrap">
              <span className="text-[var(--muted)]">
                Without cache:{' '}
                <strong className="text-white font-mono">{fmtUsd(beforeUsd)}</strong>
              </span>
              <span className="text-[#5fd19c] font-semibold font-mono">
                Paid {fmtUsd(afterUsd)} · Saved {fmtUsd(savedUsd)} (
                {((savedUsd / beforeUsd) * 100).toFixed(1)}%)
              </span>
            </div>
            <div className="h-3 w-full rounded-full bg-white/5 overflow-hidden flex">
              <div
                className="h-full bg-[#60a5fa]"
                style={{ width: `${Math.max(2, paidSharePct)}%` }}
                title={`Actual paid: ${fmtUsd(afterUsd)}`}
              />
              <div
                className="h-full bg-[#3dbd84]"
                style={{ width: `${Math.max(0, 100 - paidSharePct)}%` }}
                title={`Saved by cache: ${fmtUsd(savedUsd)}`}
              />
            </div>
          </div>
        )}
      </div>
    </Panel>
  )
}

/**
 * Interactive chart in Users & Profit switching between:
 * 1. User Remaining vs. Total Credit (plus main provider tag)
 * 2. User Paid vs. Provider Cost Burn (spotting unprofitable users visually)
 */
export function UserCreditGraph({
  users,
  onSelectUser,
}: {
  users: UserBurnRow[]
  onSelectUser?: (user: UserBurnRow) => void
}) {
  const [mode, setMode] = useState<'credits' | 'cost'>('credits')

  const creditUsers = useMemo(
    () =>
      [...users].sort(
        (a, b) =>
          (b.remainingCredits ?? 0) - (a.remainingCredits ?? 0) ||
          (b.totalCredits ?? 0) - (a.totalCredits ?? 0) ||
          b.afterCacheCredits - a.afterCacheCredits,
      ),
    [users],
  )

  const costUsers = useMemo(
    () =>
      [...users].sort(
        (a, b) => b.afterCacheUsd - a.afterCacheUsd || b.planPriceUsd - a.planPriceUsd,
      ),
    [users],
  )

  const maxUsd = Math.max(
    1,
    ...costUsers.map((u) =>
      Math.max(u.afterCacheUsd, Math.max(u.planPriceUsd, u.collectedInWindowUsd)),
    ),
  )

  return (
    <Panel
      title={
        mode === 'credits'
          ? `User Credits: Remaining vs. Total (${creditUsers.length} on page)`
          : `User Revenue vs. Provider Cost Burn (${costUsers.length} on page)`
      }
      subtitle={
        mode === 'credits'
          ? 'Counts each user’s total credits vs. remaining credits (click any user for details)'
          : 'Compares what each user on this page paid against their actual upstream provider cost'
      }
      className="hover:!transform-none"
      right={
        <div className="seg" role="group" aria-label="User chart mode">
          <button
            type="button"
            aria-pressed={mode === 'credits'}
            className={mode === 'credits' ? 'active' : ''}
            onClick={() => setMode('credits')}
          >
            Total &amp; Remaining Credits
          </button>
          <button
            type="button"
            aria-pressed={mode === 'cost'}
            className={mode === 'cost' ? 'active' : ''}
            onClick={() => setMode('cost')}
          >
            Paid vs. Cost
          </button>
        </div>
      }
    >
      {mode === 'credits' ? (
        creditUsers.length === 0 ? (
          <EmptyState>No users found in this filtered view.</EmptyState>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5">
              {creditUsers.map((u) => {
                const total = Math.max(
                  u.totalCredits ?? u.periodAllocatedCredits ?? 0,
                  u.remainingCredits ?? u.paygBalanceCredits ?? 0,
                )
                const remaining = Math.max(0, u.remainingCredits ?? u.paygBalanceCredits ?? 0)
                const used = Math.max(0, total - remaining)
                const remShareOfBar =
                  total > 0 ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0
                const usedShareOfBar = 100 - remShareOfBar
                return (
                  <button
                    key={u.userId}
                    type="button"
                    onClick={() => onSelectUser?.(u)}
                    className={`w-full text-left space-y-1 rounded-lg p-1.5 -mx-1.5 transition-colors ${
                      onSelectUser ? 'hover:bg-white/[0.04] cursor-pointer' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-sans">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-white font-medium truncate">
                          {u.displayName || u.email || `User #${u.userId}`}
                        </span>
                        <span className="text-[11px] text-[var(--muted)] shrink-0">
                          {u.planName}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] flex items-center gap-1.5 shrink-0 whitespace-nowrap">
                        {total > 0 ? (
                          <>
                            <span className="text-[#5fd19c] font-semibold">
                              {fmtTokens(remaining)} cr left
                            </span>
                            <span className="text-[var(--muted)]">
                              / {fmtTokens(total)} cr
                            </span>
                          </>
                        ) : (
                          <span className="text-[var(--muted)]">No active quota</span>
                        )}
                      </div>
                    </div>
                    <div
                      className="h-2.5 w-full rounded bg-slate-800 overflow-hidden flex"
                      title={`Remaining: ${fmtTokens(remaining)} · Used: ${fmtTokens(used)}`}
                    >
                      {total > 0 && (
                        <>
                          {remShareOfBar > 0 && (
                            <div
                              className="h-full bg-[#3dbd84]"
                              style={{ width: `${remShareOfBar}%` }}
                            />
                          )}
                          {usedShareOfBar > 0 && (
                            <div
                              className="h-full bg-slate-600/75"
                              style={{ width: `${usedShareOfBar}%` }}
                            />
                          )}
                        </>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
            <div className="flex items-center gap-4 pt-1 text-[11px] font-sans text-[var(--muted)] border-t border-[var(--border)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#3dbd84]" /> Remaining credits
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-600/75" /> Used credits
              </span>
            </div>
          </div>
        )
      ) : costUsers.length === 0 ? (
        <EmptyState>No provider cost data in this filtered view.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5">
          {costUsers.map((u) => {
            const paid = Math.max(u.planPriceUsd, u.collectedInWindowUsd)
            const cost = u.afterCacheUsd
            const profit = paid - cost
            const isLoss = profit < 0
            return (
              <button
                key={u.userId}
                type="button"
                onClick={() => onSelectUser?.(u)}
                className={`w-full text-left space-y-1 rounded-lg p-1.5 -mx-1.5 transition-colors ${
                  onSelectUser ? 'hover:bg-white/[0.04] cursor-pointer' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-sans">
                  <span className="text-white font-medium truncate max-w-[220px]">
                    {u.displayName || u.email || `User #${u.userId}`}
                  </span>
                  <span
                    className={`font-mono font-semibold ${
                      isLoss ? 'text-rose-300' : 'text-[#5fd19c]'
                    }`}
                  >
                    Paid {fmtUsd(paid)} vs Cost {fmtUsd(cost)} ({isLoss ? fmtUsd(profit) : `+${fmtUsd(profit)}`})
                  </span>
                </div>
                <div className="space-y-1">
                  <div className="h-2 rounded bg-white/5 overflow-hidden">
                    <div
                      className="h-full rounded bg-[#60a5fa]"
                      style={{ width: `${Math.max(paid > 0 ? 2 : 0, (paid / maxUsd) * 100)}%` }}
                    />
                  </div>
                  <div className="h-2 rounded bg-white/5 overflow-hidden">
                    <div
                      className={`h-full rounded ${isLoss ? 'bg-[#f46b7d]' : 'bg-[#3dbd84]'}`}
                      style={{ width: `${Math.max(cost > 0 ? 2 : 0, (cost / maxUsd) * 100)}%` }}
                    />
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </Panel>
  )
}

/**
 * Horizontal comparison graph in Provider Stock showing Projected Demand Needed
 * vs. Your Current Configured Stock per upstream provider, sorted by buy need.
 */
export function ProviderForecastGraph({
  providers,
}: {
  providers: ProviderStockForecastRow[]
}) {
  const top = useMemo(() => providers.slice(0, 6), [providers])

  return (
    <Panel
      title="Which Provider Needs Stock Next Month"
      subtitle="All numbers in Credits (cr) · Remaining + Used = Total credits"
      className="hover:!transform-none"
    >
      {top.length === 0 ? (
        <EmptyState>No provider traffic or user credit demand found yet.</EmptyState>
      ) : (
        <div className="space-y-3">
          {top.map((p, idx) => {
            const remaining = Math.max(0, p.projectedCreditsNeeded)
            const used = Math.max(0, p.credits30d)
            const total = remaining + used
            const remPct = total > 0 ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0
            const usedPct = 100 - remPct
            const covered = p.action === 'covered'
            return (
              <div key={p.providerName} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs font-sans flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--muted)] font-mono">#{idx + 1}</span>
                    <span className="text-white font-semibold">{p.providerLabel}</span>
                    <span className="text-[11px] font-mono text-[var(--muted)]">
                      {p.trafficSharePct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="font-mono text-[11px] flex items-center gap-1.5 flex-wrap">
                    <span className="text-[#5fd19c] font-semibold">
                      {fmtTokens(remaining)} cr left
                    </span>
                    <span className="text-[var(--muted)]">· {fmtTokens(used)} cr used</span>
                    <span className="text-white/80">({fmtTokens(total)} cr total)</span>
                    {!covered && p.recommendedBuyUsd !== null && (
                      <span className="px-1.5 py-0.5 rounded bg-[rgba(61,189,132,0.12)] text-[#5fd19c] font-semibold">
                        Buy {fmtUsd(p.recommendedBuyUsd)}
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className="h-2.5 w-full rounded bg-slate-800 overflow-hidden flex"
                  title={`Remaining: ${fmtTokens(remaining)} cr · Used (30d): ${fmtTokens(used)} cr · Total: ${fmtTokens(total)} cr`}
                >
                  {total > 0 && (
                    <>
                      {remPct > 0 && (
                        <div className="h-full bg-[#3dbd84]" style={{ width: `${remPct}%` }} />
                      )}
                      {usedPct > 0 && (
                        <div
                          className="h-full bg-slate-600/75"
                          style={{ width: `${usedPct}%` }}
                        />
                      )}
                    </>
                  )}
                </div>
              </div>
            )
          })}

          <div className="flex items-center justify-between gap-3 flex-wrap pt-1 text-[11px] font-sans text-[var(--muted)] border-t border-[var(--border)]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#3dbd84]" /> Remaining credits
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-600/75" /> Used credits (30d)
              </span>
            </div>
            <span className="font-mono">Unit: Credits (cr)</span>
          </div>
        </div>
      )}
    </Panel>
  )
}

/**
 * Stacked profit comparison bar inside the Pricing Check turn simulator comparing
 * Primary Route vs. Worst Active Failover Route against customer revenue.
 */
export function TurnSimulatorWaterfall({ sim }: { sim: SimulatePricingResponse }) {
  const rev = sim.revenueUsd
  if (rev === null || rev <= 0) return null

  const activeKnown = sim.routes.filter(
    (r) => r.enabled && (r.costKnown.input || r.costKnown.output),
  )
  const worst =
    activeKnown.length > 0
      ? [...activeKnown].sort((a, b) => b.providerCostUsd - a.providerCostUsd)[0]
      : null

  const rows: Array<{ label: string; cost: number; known: boolean }> = [
    {
      label: `Primary (${sim.model.provider})`,
      cost: sim.providerCostUsd,
      known: sim.model.costKnown.input || sim.model.costKnown.output,
    },
  ]
  if (worst && worst.provider !== sim.model.provider) {
    rows.push({
      label: `Worst failover (${worst.provider ?? `Route #${worst.routeId}`})`,
      cost: worst.providerCostUsd,
      known: true,
    })
  }

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg3)] p-3.5 space-y-2.5">
      <div className="text-xs font-sans font-medium text-[var(--text)]">
        Visual Profit Split (Customer pays <span className="font-mono text-sky-300">{fmtUsd(rev)}</span>)
      </div>
      {rows.map((row) => {
        if (!row.known) {
          return (
            <div key={row.label} className="text-xs text-amber-300 font-sans">
              {row.label}: Set $/1M cost to visualize profit vs. cost
            </div>
          )
        }
        const profit = rev - row.cost
        const isLoss = profit < 0
        const maxRef = Math.max(rev, row.cost, 0.000001)
        const costWidth = (row.cost / maxRef) * 100
        const profitWidth = isLoss ? 0 : (profit / maxRef) * 100
        return (
          <div key={row.label} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs font-sans">
              <span className="text-[var(--muted)]">{row.label}</span>
              <span className={`font-mono font-semibold ${isLoss ? 'text-rose-300' : 'text-[#5fd19c]'}`}>
                Cost {fmtUsd(row.cost)} · {isLoss ? `Loss ${fmtUsd(profit)}` : `Profit +${fmtUsd(profit)}`}
              </span>
            </div>
            <div className="h-2.5 w-full rounded bg-white/5 overflow-hidden flex">
              <div
                className={`h-full ${isLoss ? 'bg-[#f46b7d]' : 'bg-[#f5b942]'}`}
                style={{ width: `${Math.max(2, costWidth)}%` }}
              />
              {profitWidth > 0 && (
                <div className="h-full bg-[#3dbd84]" style={{ width: `${profitWidth}%` }} />
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Manager-focused side-by-side comparison graphs for Provider Stock:
 * 1. Money & Stock Comparison: Money Collected from Selected Plans vs. Projected Provider Cost vs. Current Stock
 * 2. Plan Comparison: Credits Bought vs. Remaining across Paid Plans vs. Free Tier (click a plan to filter)
 */
export function MoneyAndPlanComparisonChart({
  forecast,
  currentTotalStockUsd,
  selectedPlanCode,
  onSelectPlanCode,
}: {
  forecast: StockPurchaseForecastResponse
  currentTotalStockUsd: number
  selectedPlanCode: string
  onSelectPlanCode: (planCode: string) => void
}) {
  const [view, setView] = useState<'money' | 'plans'>('money')
  const { summary, byPlan } = forecast
  const collected = summary.totalEstimatedValueUsd
  const projectedSpend = summary.totalProjectedUsdNeeded
  const needToBuy = summary.totalRecommendedBuyUsd
  const netCushion = collected - projectedSpend
  const maxMoney = Math.max(1, collected, projectedSpend, currentTotalStockUsd, needToBuy)

  return (
    <Panel
      title={
        view === 'money'
          ? 'Money Comparison: Payments vs. Spend'
          : 'Plan Comparison: Credits by Plan'
      }
      subtitle={
        view === 'money'
          ? 'Compares what selected users paid against what you need to spend'
          : 'Click any plan to filter the forecast to that plan'
      }
      className="hover:!transform-none"
      right={
        <div className="seg whitespace-nowrap shrink-0" role="group" aria-label="Comparison chart mode">
          <button
            type="button"
            aria-pressed={view === 'money'}
            className={`whitespace-nowrap ${view === 'money' ? 'active' : ''}`}
            onClick={() => setView('money')}
          >
            Money vs. Cost
          </button>
          <button
            type="button"
            aria-pressed={view === 'plans'}
            className={`whitespace-nowrap ${view === 'plans' ? 'active' : ''}`}
            onClick={() => setView('plans')}
          >
            By Plan ({byPlan.length})
          </button>
        </div>
      }
    >
      {view === 'money' ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg3)] px-3.5 py-2.5 flex items-center justify-between gap-3 flex-wrap text-xs font-sans">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sky-300 font-semibold font-mono">{fmtUsd(collected)}</span>
              <span className="text-[var(--muted)]">user payments −</span>
              <span className="text-amber-300 font-semibold font-mono">
                {fmtUsd(projectedSpend)}
              </span>
              <span className="text-[var(--muted)]">provider spend =</span>
              <span
                className={`font-bold font-mono ${
                  netCushion >= 0 ? 'text-[#5fd19c]' : 'text-rose-300'
                }`}
              >
                {netCushion >= 0
                  ? `+${fmtUsd(netCushion)} profit`
                  : `${fmtUsd(netCushion)} deficit`}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {[
              {
                label: 'Plan value from users',
                amount: collected,
                color: 'bg-[#60a5fa]',
                textClass: 'text-sky-300',
                hint: `${summary.totalUsersWithRemainingCredits.toLocaleString()} users · ${fmtTokens(summary.totalUserCredits)} total credits`,
              },
              {
                label: 'Projected provider spend (priced)',
                amount: projectedSpend,
                color: projectedSpend > collected ? 'bg-[#f46b7d]' : 'bg-[#f5b942]',
                textClass: projectedSpend > collected ? 'text-rose-300' : 'text-amber-300',
                hint: `To cover ${fmtTokens(summary.totalRemainingUserCredits)} remaining credits`,
              },
              {
                label: 'Current configured stock',
                amount: currentTotalStockUsd,
                color: 'bg-[#3dbd84]',
                textClass: 'text-[#5fd19c]',
                hint:
                  needToBuy > 0
                    ? `Shortfall to buy: ${fmtUsd(needToBuy)}`
                    : 'Configured USD pools cover priced demand',
              },
            ].map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs font-sans">
                  <span className="text-[var(--text)] font-medium">{bar.label}</span>
                  <span className={`font-mono font-semibold ${bar.textClass}`}>
                    {fmtUsd(bar.amount)}
                  </span>
                </div>
                <div className="h-3 w-full rounded bg-white/5 overflow-hidden">
                  <div
                    className={`h-full rounded ${bar.color}`}
                    style={{
                      width: `${Math.max(bar.amount > 0 ? 2 : 0, (bar.amount / maxMoney) * 100)}%`,
                    }}
                  />
                </div>
                <div className="text-[11px] text-[var(--muted)] font-sans">{bar.hint}</div>
              </div>
            ))}
          </div>
        </div>
      ) : byPlan.length === 0 ? (
        <EmptyState>No active subscription or PAYG credit balances found.</EmptyState>
      ) : (
        <div className="space-y-2">
          {byPlan.slice(0, 7).map((plan: ForecastPlanBreakdownRow) => {
            const selected = selectedPlanCode.toLowerCase() === plan.planCode.toLowerCase()
            const remFrac =
              plan.totalCredits > 0
                ? Math.max(0, Math.min(100, (plan.remainingCredits / plan.totalCredits) * 100))
                : 0
            const usedFrac = 100 - remFrac
            return (
              <button
                key={plan.planCode}
                type="button"
                onClick={() => onSelectPlanCode(selected ? '' : plan.planCode)}
                className={`w-full text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                  selected
                    ? 'border-[#3dbd84]/50 bg-[#3dbd84]/[0.08]'
                    : 'border-transparent hover:border-[var(--border)] hover:bg-white/[0.02]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs font-sans mb-1 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-white font-semibold truncate">{plan.planName}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        plan.isPaid
                          ? 'bg-[#3dbd84]/15 text-[#5fd19c]'
                          : 'bg-white/10 text-[var(--muted)]'
                      }`}
                    >
                      {plan.isPaid ? 'Paid' : 'Free'}
                    </span>
                    <span className="text-[11px] text-[var(--muted)]">
                      {plan.userCount.toLocaleString()} users
                      {plan.estimatedValueUsd > 0 ? ` · ${fmtUsd(plan.estimatedValueUsd)}` : ''}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-[#5fd19c] font-semibold whitespace-nowrap">
                    {fmtTokens(plan.remainingCredits)}{' '}
                    <span className="text-[var(--muted)] font-normal">
                      / {fmtTokens(plan.totalCredits)} cr
                    </span>
                  </span>
                </div>
                <div className="h-2 w-full rounded bg-slate-800 overflow-hidden flex">
                  {plan.totalCredits > 0 && (
                    <>
                      {remFrac > 0 && (
                        <div
                          className={`h-full ${plan.isPaid ? 'bg-[#3dbd84]' : 'bg-[#60a5fa]'}`}
                          style={{ width: `${remFrac}%` }}
                        />
                      )}
                      {usedFrac > 0 && (
                        <div
                          className="h-full bg-slate-600/75"
                          style={{ width: `${usedFrac}%` }}
                        />
                      )}
                    </>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </Panel>
  )
}
