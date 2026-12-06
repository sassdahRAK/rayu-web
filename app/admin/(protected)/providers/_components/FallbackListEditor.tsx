'use client'

import { AlertTriangle, ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import type { HostedModel, HostedModelFallback } from '../../../types'
import {
  MAX_MODEL_FALLBACKS,
  eligibleFallbackTargets,
  fallbackParityWarnings,
  resolveModelCreditPrice,
  type ModelCreditPrice,
  type ModelDraft,
} from '../../../modelRoutes'

function formatPriceDelta(primaryInput: number, targetInput: number): string | null {
  if (!Number.isFinite(primaryInput) || primaryInput <= 0 || !Number.isFinite(targetInput)) {
    return null
  }
  const pct = Math.round(((targetInput - primaryInput) / primaryInput) * 100)
  if (Math.abs(pct) < 2) return 'same rate'
  return pct > 0 ? `+${pct}% cr/1M` : `${pct}% cr/1M`
}

/**
 * Ordered, declarative Tier 3 cross-model fallback list: array order is priority
 * (1 = first backup model tried after all Tier 2 provider routes of the primary fail).
 *
 * Only public models without mandatory policy acceptance can be selected. Mutual
 * backups (A -> B and B -> A) are valid because runtime failover is strictly 1-hop.
 */
export function FallbackListEditor({
  sourceCode,
  primary,
  modelCredits,
  fallbacks,
  allModels,
  baselineCreditsPer1M = 1000,
  onChange,
}: {
  sourceCode: string
  primary: Pick<ModelDraft, 'supportsImage' | 'supportsReasoning' | 'supportsTools'>
  modelCredits: ModelCreditPrice
  fallbacks: HostedModelFallback[]
  allModels: HostedModel[]
  baselineCreditsPer1M?: number
  onChange: (next: HostedModelFallback[]) => void
}) {
  const byCode = new Map(allModels.map((m) => [m.code, m]))
  const selectedCodes = new Set(fallbacks.map((f) => f.fallbackModelCode).filter(Boolean))
  const addable = eligibleFallbackTargets(sourceCode, allModels, selectedCodes)

  function emit(next: HostedModelFallback[]) {
    onChange(next.map((f, index) => ({ ...f, priority: index + 1 })))
  }

  function patchAt(index: number, patch: Partial<HostedModelFallback>) {
    emit(fallbacks.map((f, i) => (i === index ? { ...f, ...patch } : f)))
  }

  function move(index: number, offset: -1 | 1) {
    const target = index + offset
    if (target < 0 || target >= fallbacks.length) return
    const next = [...fallbacks]
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved!)
    emit(next)
  }

  function removeAt(index: number) {
    emit(fallbacks.filter((_, i) => i !== index))
  }

  function addFallback() {
    if (fallbacks.length >= MAX_MODEL_FALLBACKS) return
    const first = addable[0]
    emit([
      ...fallbacks,
      {
        id: 0,
        fallbackModelId: first?.id,
        fallbackModelCode: first?.code ?? '',
        fallbackModelLabel: first?.label,
        fallbackModelEnabled: first?.enabled,
        priority: fallbacks.length + 1,
        enabled: true,
      },
    ])
  }

  return (
    <div className="space-y-2.5">
      {fallbacks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.015] px-3.5 py-3 text-[11px] text-slate-400">
          No fallback models configured. When every provider route fails, the request returns a
          temporary unavailability error instead of switching models.
        </div>
      ) : (
        fallbacks.map((f, i) => {
          const target = byCode.get(f.fallbackModelCode)
          const targetCaps = target
            ? target
            : f.fallbackModelCapabilities
              ? {
                  enabled: f.fallbackModelEnabled ?? true,
                  supportsImage: f.fallbackModelCapabilities.supportsImage,
                  supportsReasoning: f.fallbackModelCapabilities.supportsReasoning,
                  supportsTools: f.fallbackModelCapabilities.supportsTools,
                }
              : undefined
          const otherSelected = new Set(
            fallbacks
              .filter((_, idx) => idx !== i)
              .map((x) => x.fallbackModelCode)
              .filter(Boolean),
          )
          const options = eligibleFallbackTargets(sourceCode, allModels, otherSelected)
          const currentInOptions = options.some((m) => m.code === f.fallbackModelCode)
          const targetPrice = target
            ? resolveModelCreditPrice(target, baselineCreditsPer1M)
            : f.fallbackModelCredits
              ? {
                  inputCreditsPer1M: f.fallbackModelCredits.inputCreditsPer1M,
                  outputCreditsPer1M: f.fallbackModelCredits.outputCreditsPer1M,
                  cacheReadCreditsPer1M: f.fallbackModelCredits.cacheReadCreditsPer1M,
                  cacheWriteCreditsPer1M: f.fallbackModelCredits.inputCreditsPer1M,
                }
              : null
          const delta = targetPrice
            ? formatPriceDelta(modelCredits.inputCreditsPer1M, targetPrice.inputCreditsPer1M)
            : null
          const warnings = fallbackParityWarnings(primary, targetCaps)

          return (
            <div
              key={`${f.id > 0 ? `fb-${f.id}` : 'new'}-${i}`}
              className="rounded-xl border border-white/10 bg-white/[0.02] p-3 space-y-2.5"
            >
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider border bg-violet-500/15 text-violet-300 border-violet-500/30 flex-shrink-0">
                  Fallback {i + 1}
                </span>

                {delta && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                      delta.startsWith('+')
                        ? 'bg-amber-500/10 text-amber-300 border-amber-500/25'
                        : 'bg-white/5 text-slate-300 border-white/10'
                    }`}
                    title={
                      targetPrice
                        ? `Billed at fallback rate: ${targetPrice.inputCreditsPer1M} in / ${targetPrice.outputCreditsPer1M} out cr/1M`
                        : undefined
                    }
                  >
                    {delta}
                  </span>
                )}

                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                    checked={f.enabled}
                    onChange={(e) => patchAt(i, { enabled: e.target.checked })}
                  />
                  <span>Active</span>
                </label>

                <div className="flex items-center gap-0.5 ml-auto">
                  <button
                    type="button"
                    className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:pointer-events-none"
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                    title="Move fallback up"
                    aria-label={`Move fallback ${i + 1} up`}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:pointer-events-none"
                    disabled={i === fallbacks.length - 1}
                    onClick={() => move(i, 1)}
                    title="Move fallback down"
                    aria-label={`Move fallback ${i + 1} down`}
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    className="p-1 rounded text-rose-400 hover:bg-rose-500/20 transition-colors"
                    onClick={() => removeAt(i)}
                    title="Remove fallback model"
                    aria-label={`Remove fallback ${i + 1}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <label className="block">
                <span className="admin-field-label block mb-1">Target hosted model</span>
                <select
                  className="admin-select w-full font-mono text-xs"
                  value={f.fallbackModelCode}
                  onChange={(e) => {
                    const code = e.target.value
                    const m = byCode.get(code)
                    patchAt(i, {
                      fallbackModelCode: code,
                      fallbackModelId: m?.id,
                      fallbackModelLabel: m?.label,
                      fallbackModelEnabled: m?.enabled,
                    })
                  }}
                  aria-label={`Fallback model ${i + 1}`}
                >
                  <option value="">Select fallback model…</option>
                  {f.fallbackModelCode && !currentInOptions && (
                    <option value={f.fallbackModelCode}>
                      {f.fallbackModelCode}
                      {f.fallbackModelLabel ? ` — ${f.fallbackModelLabel}` : ''}
                    </option>
                  )}
                  {options.map((m) => (
                    <option key={m.code} value={m.code}>
                      {m.code}
                      {m.label && m.label !== m.code ? ` — ${m.label}` : ''}
                      {!m.enabled ? ' (disabled)' : ''}
                    </option>
                  ))}
                </select>
              </label>

              {warnings.length > 0 && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-200">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    {warnings.map((w) => (
                      <div key={w}>{w}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        })
      )}

      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors disabled:opacity-40 disabled:pointer-events-none"
          disabled={fallbacks.length >= MAX_MODEL_FALLBACKS || addable.length === 0}
          onClick={addFallback}
        >
          <Plus className="w-3.5 h-3.5 text-emerald-400" />
          Add fallback model ({fallbacks.length}/{MAX_MODEL_FALLBACKS})
        </button>
        <span className="text-[10px] font-mono text-slate-500">
          1-hop only · users are notified automatically &amp; billed at served rate
        </span>
      </div>
    </div>
  )
}
