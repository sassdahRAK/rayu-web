'use client'

import { Calendar, Sparkles } from 'lucide-react'
import {
  BILLING_INTERVALS,
  BILLING_INTERVAL_META,
  intervalSavingsPercent,
  monthlyEquivalentCents,
  type BillingInterval,
  type PlanBillingOption,
} from '@/lib/plans'
import { usd } from '@/components/admin/ui'

const AUTO_DISCOUNTS: Readonly<Record<Exclude<BillingInterval, 'monthly'>, number>> = {
  quarterly: 5,
  semiannual: 10,
  yearly: 20,
}

/**
 * 4-row billing cycle matrix (`Monthly`, `3 Months`, `6 Months`, `Yearly`).
 *
 * `monthly` mirrors the plan's canonical `priceCents` so the admin never has to
 * keep two monthly price inputs in sync. Multi-month cycles compute effective
 * `$/mo` and `% saved` live, and offer a one-click auto-fill (5% / 10% / 20%).
 */
export default function BillingOptionsEditor({
  monthlyPriceCents,
  options,
  disabled,
  onChangeMonthlyCents,
  onChangeOptions,
}: {
  monthlyPriceCents: number
  options: PlanBillingOption[]
  disabled?: boolean
  onChangeMonthlyCents: (cents: number) => void
  onChangeOptions: (next: PlanBillingOption[]) => void
}) {
  const byInterval = new Map<BillingInterval, PlanBillingOption>()
  for (const opt of options) byInterval.set(opt.interval, opt)

  const rows: PlanBillingOption[] = BILLING_INTERVALS.map((interval) => {
    const existing = byInterval.get(interval)
    if (interval === 'monthly') {
      return {
        interval: 'monthly',
        intervalMonths: 1,
        priceCents: monthlyPriceCents,
        enabled: monthlyPriceCents > 0 ? (existing?.enabled ?? true) : false,
      }
    }
    const months = BILLING_INTERVAL_META[interval].months
    return (
      existing ?? {
        interval,
        intervalMonths: months,
        priceCents: Math.round(
          monthlyPriceCents * months * (1 - AUTO_DISCOUNTS[interval] / 100),
        ),
        enabled: false,
      }
    )
  })

  function updateRow(interval: BillingInterval, patch: Partial<PlanBillingOption>) {
    if (interval === 'monthly' && patch.priceCents !== undefined) {
      onChangeMonthlyCents(patch.priceCents)
    }
    const normalizedPatch: Partial<PlanBillingOption> =
      interval === 'monthly' && patch.priceCents !== undefined && patch.priceCents <= 0
        ? { ...patch, enabled: false }
        : patch
    const next = rows.map((row) =>
      row.interval === interval ? { ...row, ...normalizedPatch } : row,
    )
    onChangeOptions(next)
  }

  function autoFillDiscounts() {
    if (monthlyPriceCents <= 0) return
    const next = rows.map((row) => {
      if (row.interval === 'monthly') {
        return { ...row, priceCents: monthlyPriceCents, enabled: true }
      }
      const pct = AUTO_DISCOUNTS[row.interval]
      const total = Math.round(
        (monthlyPriceCents * row.intervalMonths * (100 - pct)) / 100,
      )
      return { ...row, priceCents: total, enabled: true }
    })
    onChangeOptions(next)
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
          <Calendar className="w-4 h-4 text-emerald-400" />
          <span>Billing Cycles (1m / 3m / 6m / 12m)</span>
        </div>
        {!disabled && monthlyPriceCents > 0 && (
          <button
            type="button"
            onClick={autoFillDiscounts}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 transition-colors"
          >
            <Sparkles className="w-3 h-3" />
            <span>Auto-fill 5% / 10% / 20% off</span>
          </button>
        )}
      </div>

      <p className="text-[11px] font-mono text-slate-400 leading-snug mb-3">
        Multi-month plans extend the subscription term (90d / 180d / 365d) while refreshing
        the credit allowance every 30 days automatically.
      </p>

      <div className="au-stage au-table-wrap border border-white/10 rounded-xl overflow-hidden bg-black/30">
        <div className="table-scroll">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
                <th className="py-2.5 px-3">Cycle</th>
                <th className="py-2.5 px-3">Enabled</th>
                <th className="py-2.5 px-3">Total Price ($)</th>
                <th className="py-2.5 px-3">Effective / Mo</th>
                <th className="py-2.5 px-3 text-right">Savings vs Monthly</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {rows.map((row) => {
                const meta = BILLING_INTERVAL_META[row.interval]
                const perMonth = monthlyEquivalentCents(row)
                const savedPct = intervalSavingsPercent(
                  { priceCents: monthlyPriceCents },
                  row,
                )
                return (
                  <tr key={row.interval} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-white font-sans">{meta.label}</div>
                      <div className="text-[10px] text-slate-500">{meta.termDays} days term</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={disabled || (row.interval === 'monthly' && monthlyPriceCents <= 0)}
                          className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                          checked={row.enabled}
                          onChange={(e) =>
                            updateRow(row.interval, { enabled: e.target.checked })
                          }
                        />
                        <span className="text-[11px] text-slate-300">
                          {row.enabled ? 'Offered' : 'Off'}
                        </span>
                      </label>
                    </td>
                    <td className="py-2.5 px-3 w-40">
                      <input
                        type="number"
                        min={0}
                        step={0.01}
                        disabled={disabled}
                        className="admin-input w-full font-mono text-xs py-1.5"
                        value={(row.priceCents / 100).toString()}
                        onChange={(e) => {
                          const cents = Math.max(
                            0,
                            Math.round((Number(e.target.value) || 0) * 100),
                          )
                          updateRow(row.interval, { priceCents: cents })
                        }}
                      />
                    </td>
                    <td className="py-2.5 px-3 text-slate-300">
                      {row.priceCents > 0 ? `${usd(perMonth)}/mo` : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      {row.interval === 'monthly' ? (
                        <span className="text-slate-500">Baseline</span>
                      ) : savedPct > 0 ? (
                        <span className="px-2 py-0.5 rounded-full text-[11px] bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          Save {savedPct}%
                        </span>
                      ) : (
                        <span className="text-slate-500">0%</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
