'use client'

import { ArrowDown, ArrowUp, Play, Plus, Sparkles, Trash2 } from 'lucide-react'
import type { HostedModelRoute, Provider, ProviderTestResult } from '../../../types'
import {
  MAX_MODEL_ROUTES,
  blankRoute,
  calculateSafeCreditsFromRoutes,
  computeRouteEconomics,
  routeHasCreditOverride,
  type ModelCreditPrice,
} from '../../../modelRoutes'
import { CostMicroInput, CreditOverrideInput, TestLine } from './fields'

/**
 * Ordered, declarative route list: array order is priority (1 = primary).
 *
 * Each route names its OWN upstream model id, and that is not a detail: the same
 * Claude model is `claude-opus-5.5` on Kiro and `anthropic/claude-opus-4.6` on
 * OpenRouter. The label, the hint and the provider format shown per card exist to
 * make that impossible to miss, and the Test button proves one route in isolation
 * without disturbing the primary.
 */
export function RouteListEditor({
  routes,
  providers,
  modelCredits,
  discountPercent = 0,
  creditsPerDollar = 0,
  baselineCreditsPer1M = 1000,
  targetMarginPct = 50,
  onChange,
  onTestRoute,
  routeBusy,
  routeTests,
  testDisabledReason,
}: {
  routes: HostedModelRoute[]
  providers: Provider[]
  /** Model-level customer credit prices, used to compute live per-route margin & placeholders. */
  modelCredits?: ModelCreditPrice
  /** Model-level discount % (0..100 integer), applied once after route overrides in preview. */
  discountPercent?: number
  /** Credits per $1 USD (from AppSettings), used for live route margin preview. */
  creditsPerDollar?: number
  baselineCreditsPer1M?: number
  targetMarginPct?: number
  onChange: (routes: HostedModelRoute[]) => void
  /** Probes ONE route with that provider's own upstream model id. */
  onTestRoute?: (route: HostedModelRoute, priority: number) => void
  routeBusy?: Record<string, boolean>
  routeTests?: Record<string, ProviderTestResult>
  /** Shown instead of the Test button's tooltip when route testing is unavailable. */
  testDisabledReason?: string
}) {
  function emit(next: HostedModelRoute[]) {
    onChange(next.map((r, index) => ({ ...r, priority: index + 1 })))
  }

  function patchAt(index: number, patch: Partial<HostedModelRoute>) {
    emit(routes.map((r, i) => (i === index ? { ...r, ...patch } : r)))
  }

  function move(index: number, offset: -1 | 1) {
    const target = index + offset
    if (target < 0 || target >= routes.length) return
    const next = [...routes]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved!)
    emit(next)
  }

  function removeAt(index: number) {
    if (routes.length <= 1) return
    emit(routes.filter((_, i) => i !== index))
  }

  function addFallback() {
    if (routes.length >= MAX_MODEL_ROUTES) return
    const last = routes[routes.length - 1]
    emit([...routes, blankRoute(last?.providerId ?? providers[0]?.id ?? 0)])
  }

  function autoPriceRoute(index: number, r: HostedModelRoute) {
    if (creditsPerDollar <= 0) return
    const calc = calculateSafeCreditsFromRoutes([r], {
      creditsPerDollar,
      targetMarginPct,
      basis: 'primary',
    })
    if (!calc) return
    patchAt(index, {
      inputCreditsPer1M: calc.inputCreditsPer1M,
      outputCreditsPer1M: calc.outputCreditsPer1M,
      cacheReadCreditsPer1M: calc.cacheReadCreditsPer1M,
      cacheWriteCreditsPer1M: null,
    })
  }

  return (
    <div className="space-y-3">
      {routes.map((r, i) => {
        const known = providers.some((p) => p.id === r.providerId)
        const provider = providers.find((p) => p.id === r.providerId)
        const busyKey = `route:${r.id}`
        const test = r.id > 0 ? routeTests?.[busyKey] : undefined
        const testing = routeBusy?.[busyKey]
        const canTest = !!onTestRoute && r.id > 0 && r.enabled && r.providerId > 0
        const econ = modelCredits
          ? computeRouteEconomics(
              r,
              modelCredits,
              creditsPerDollar,
              baselineCreditsPer1M,
              discountPercent,
            )
          : null
        const hasOverride = routeHasCreditOverride(r)
        return (
          <div
            key={`${r.id > 0 ? `route-${r.id}` : 'new'}-${i}`}
            className="rounded-xl border border-white/10 bg-white/[0.02] p-3 space-y-3"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider border flex-shrink-0 ${
                  i === 0
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-sky-500/10 text-sky-300 border-sky-500/25'
                }`}
              >
                {i === 0 ? 'Primary' : `Fallback ${i}`}
              </span>

              {econ && (
                <span
                  className={`px-2 py-0.5 rounded-md text-[10px] font-mono border ${
                    !econ.costKnown
                      ? 'bg-white/5 text-slate-400 border-white/10'
                      : econ.refTurnMarginPct === null
                        ? econ.refTurnRevenueUsd === 0 && (econ.refTurnCostUsd ?? 0) > 0
                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/30 font-bold'
                          : 'bg-white/5 text-slate-400 border-white/10'
                        : econ.refTurnMarginPct < 0
                          ? 'bg-rose-500/15 text-rose-300 border-rose-500/30 font-bold'
                          : econ.refTurnMarginPct < 20
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                  }`}
                  title={
                    !econ.costKnown
                      ? 'Enter provider USD costs below to preview route margin'
                      : econ.refTurnCostUsd !== null && econ.refTurnRevenueUsd !== null
                        ? `Ref turn (20K fresh + 80K cached + 2K out): Rayu pays $${econ.refTurnCostUsd.toFixed(4)} vs charges $${econ.refTurnRevenueUsd.toFixed(4)} (${econ.refTurnCredits.toFixed(2)} cr${econ.discountPercent > 0 ? `, after ${econ.discountPercent}% off` : ''})`
                        : `Ref turn: ${econ.refTurnCredits.toFixed(2)} cr`
                  }
                >
                  {!econ.costKnown
                    ? 'Cost unknown'
                    : econ.refTurnMarginPct === null
                      ? econ.refTurnRevenueUsd === 0 && (econ.refTurnCostUsd ?? 0) > 0
                        ? `Free (−$${(econ.refTurnCostUsd ?? 0).toFixed(4)}/turn)`
                        : `Ref cost $${(econ.refTurnCostUsd ?? 0).toFixed(4)}`
                      : `${econ.refTurnMarginPct >= 0 ? '+' : ''}${econ.refTurnMarginPct.toFixed(1)}% margin ($${(econ.refTurnCostUsd ?? 0).toFixed(4)}/turn)`}
                </span>
              )}

              {hasOverride && (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-purple-500/15 text-purple-300 border border-purple-500/30">
                  Route credit override
                </span>
              )}

              <div className="flex items-center gap-0.5 ml-auto">
                {onTestRoute && (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                    disabled={!canTest || !!testing}
                    onClick={() => onTestRoute(r, i + 1)}
                    title={
                      canTest
                        ? `Send a 1-token request to ${provider?.label || provider?.name || 'this provider'} using "${r.upstreamModelId || 'no id yet'}"`
                        : (testDisabledReason ?? 'Save the model first, then this route can be tested')
                    }
                    aria-label={`Test route ${i + 1}`}
                  >
                    <Play className="w-3 h-3 text-emerald-400" />
                    {testing ? 'Testing…' : 'Test'}
                  </button>
                )}
                <button
                  type="button"
                  className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:pointer-events-none"
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                  title="Move route up"
                  aria-label={`Move route ${i + 1} up`}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:pointer-events-none"
                  disabled={i === routes.length - 1}
                  onClick={() => move(i, 1)}
                  title="Move route down"
                  aria-label={`Move route ${i + 1} down`}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  className="p-1 rounded text-rose-400 hover:bg-rose-500/20 transition-colors disabled:opacity-30 disabled:pointer-events-none"
                  disabled={routes.length <= 1}
                  onClick={() => removeAt(i)}
                  title="Remove route"
                  aria-label={`Remove route ${i + 1}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-2">
              <label className="block">
                <span className="admin-field-label block mb-1">Provider</span>
                <select
                  className="admin-select w-full font-mono text-xs"
                  value={r.providerId}
                  onChange={(e) => {
                    const providerId = Number(e.target.value)
                    // The upstream id is provider-specific, so changing the provider must
                    // not silently keep the previous provider's id.
                    const changed = providerId !== r.providerId
                    patchAt(i, changed ? { providerId, upstreamModelId: '' } : { providerId })
                  }}
                  aria-label={`Provider for route ${i + 1}`}
                >
                  <option value={0}>Select provider…</option>
                  {!known && r.providerId > 0 && (
                    <option value={r.providerId}>
                      {r.providerLabel || r.providerName || `Provider ${r.providerId}`}
                    </option>
                  )}
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label || p.name}
                    </option>
                  ))}
                </select>
                {provider && (
                  <span className="block mt-1 text-[10px] font-mono text-slate-500 truncate">
                    {provider.format}
                  </span>
                )}
              </label>

              <label className="block">
                <span className="admin-field-label block mb-1">
                  Upstream model id for this provider
                </span>
                <input
                  className="admin-input w-full font-mono text-xs"
                  placeholder={i === 0 ? 'claude-opus-5.5' : 'anthropic/claude-opus-4.6'}
                  value={r.upstreamModelId}
                  onChange={(e) => patchAt(i, { upstreamModelId: e.target.value })}
                  aria-label={`Upstream model id for route ${i + 1}`}
                />
                <span className="block mt-1 text-[10px] text-slate-500">
                  Each provider names the model differently — this is{' '}
                  {provider?.label || provider?.name || 'this provider'}&apos;s own id, not the
                  primary route&apos;s.
                </span>
              </label>
            </div>

            <div className="space-y-2">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                Upstream Provider Cost (what Rayu pays · USD / 1M tokens)
              </div>
              <div className="flex items-end justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <CostMicroInput
                    label="In $/1M"
                    value={r.inputCostMicroCentsPer1M}
                    onChange={(v) => patchAt(i, { inputCostMicroCentsPer1M: v })}
                  />
                  <CostMicroInput
                    label="Out $/1M"
                    value={r.outputCostMicroCentsPer1M}
                    onChange={(v) => patchAt(i, { outputCostMicroCentsPer1M: v })}
                  />
                  <CostMicroInput
                    label="Cache read $/1M"
                    value={r.cacheReadCostMicroCentsPer1M}
                    onChange={(v) => patchAt(i, { cacheReadCostMicroCentsPer1M: v })}
                  />
                  <CostMicroInput
                    label="Cache write $/1M"
                    value={r.cacheWriteCostMicroCentsPer1M}
                    onChange={(v) => patchAt(i, { cacheWriteCostMicroCentsPer1M: v })}
                  />
                </div>

                <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                    checked={r.enabled}
                    onChange={(e) => patchAt(i, { enabled: e.target.checked })}
                  />
                  enabled
                </label>
              </div>
            </div>

            {modelCredits && (
              <div className="pt-2 border-t border-white/5 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                    Customer Credit Rate on Failover (Credits / 1M · blank = inherit model price)
                  </span>
                  <div className="flex items-center gap-1.5">
                    {creditsPerDollar > 0 && econ?.costKnown && (
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/25 transition-colors"
                        onClick={() => autoPriceRoute(i, r)}
                        title={`Set this route's customer credit price to achieve ${targetMarginPct}% margin on this provider's USD cost`}
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        Auto-price route ({targetMarginPct}% margin)
                      </button>
                    )}
                    {hasOverride && (
                      <button
                        type="button"
                        className="px-2 py-0.5 rounded text-[10px] font-mono bg-white/5 hover:bg-white/10 text-slate-400 border border-white/10"
                        onClick={() =>
                          patchAt(i, {
                            inputCreditsPer1M: null,
                            outputCreditsPer1M: null,
                            cacheReadCreditsPer1M: null,
                            cacheWriteCreditsPer1M: null,
                          })
                        }
                      >
                        Reset to model price
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <CreditOverrideInput
                    label="Input cr/1M"
                    placeholder={String(modelCredits.inputCreditsPer1M)}
                    value={r.inputCreditsPer1M}
                    onChange={(v) => patchAt(i, { inputCreditsPer1M: v })}
                  />
                  <CreditOverrideInput
                    label="Output cr/1M"
                    placeholder={String(modelCredits.outputCreditsPer1M)}
                    value={r.outputCreditsPer1M}
                    onChange={(v) => patchAt(i, { outputCreditsPer1M: v })}
                  />
                  <CreditOverrideInput
                    label="Cache cr/1M"
                    placeholder={String(modelCredits.cacheReadCreditsPer1M)}
                    value={r.cacheReadCreditsPer1M}
                    onChange={(v) => patchAt(i, { cacheReadCreditsPer1M: v })}
                  />
                </div>
              </div>
            )}

            <TestLine result={test} />
          </div>
        )
      })}

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          className="btn-ghost inline-flex items-center gap-1.5 text-[11px] font-mono"
          disabled={routes.length >= MAX_MODEL_ROUTES}
          onClick={addFallback}
        >
          <Plus className="w-3 h-3" />
          Add fallback route
        </button>
        <span className="text-[10px] text-slate-500">
          {routes.length}/{MAX_MODEL_ROUTES} routes · route 1 is tried first · prices are what RAYU
          pays the provider, in USD per 1M tokens
        </span>
      </div>
    </div>
  )
}
