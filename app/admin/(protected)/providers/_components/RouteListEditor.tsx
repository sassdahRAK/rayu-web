'use client'

import { ArrowDown, ArrowUp, Play, Plus, Trash2 } from 'lucide-react'
import type { HostedModelRoute, Provider, ProviderTestResult } from '../../../types'
import { MAX_MODEL_ROUTES, blankRoute } from '../../../modelRoutes'
import { CostMicroInput, TestLine } from './fields'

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
  onChange,
  onTestRoute,
  routeBusy,
  routeTests,
  testDisabledReason,
}: {
  routes: HostedModelRoute[]
  providers: Provider[]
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

  return (
    <div className="space-y-3">
      {routes.map((r, i) => {
        const known = providers.some((p) => p.id === r.providerId)
        const provider = providers.find((p) => p.id === r.providerId)
        const busyKey = `route:${r.id}`
        const test = r.id > 0 ? routeTests?.[busyKey] : undefined
        const testing = routeBusy?.[busyKey]
        const canTest = !!onTestRoute && r.id > 0 && r.enabled && r.providerId > 0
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
                  className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                  checked={r.enabled}
                  onChange={(e) => patchAt(i, { enabled: e.target.checked })}
                />
                enabled
              </label>
            </div>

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
