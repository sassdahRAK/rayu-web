'use client'

import { Fragment } from 'react'
import { Pencil, Play, Trash2 } from 'lucide-react'
import type { HostedModel, Provider, ProviderTestResult } from '../../../types'
import { formatContextWindow } from '../../../contextWindow'
import { modelRoutes, primaryProviderId } from '../../../modelRoutes'
import { RouteChain, TestLine } from './fields'

/** The three subagent tier words the CLI's main agent may spawn on. */
export type SubagentTier = 'fast' | 'balanced' | 'capable'

/** Which hosted model each tier resolves to. A missing key means the tier is unset. */
export type SubagentTierCodes = Partial<Record<SubagentTier, string>>

export const TIER_BADGE_CLASS: Record<SubagentTier, string> = {
  fast: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  balanced: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  capable: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
}

/**
 * The tier pills for one model, so the plans matrix and model-order page read the
 * same as the model table. Renders nothing when the model backs no tier.
 */
export function SubagentTierBadges({
  code,
  tiers,
  className = '',
}: {
  code: string
  tiers?: SubagentTierCodes
  className?: string
}) {
  if (!tiers) return null
  const matched = (['fast', 'balanced', 'capable'] as const).filter(
    (tier) => tiers[tier] === code,
  )
  if (matched.length === 0) return null
  return (
    <>
      {matched.map((tier) => (
        <span
          key={tier}
          className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full border ${TIER_BADGE_CLASS[tier]} ${className}`}
          title={`Subagent tier: ${tier}`}
        >
          ({tier})
        </span>
      ))}
    </>
  )
}

/**
 * The scannable model table shared by a provider's detail pane and the
 * cross-provider /admin/models page. Everything that used to be a live input
 * inside a row (routes, costs, error message, description, capabilities) now
 * opens in the ModelEditor drawer, so a row is one line high and reads at a
 * glance.
 */
export function ModelTable({
  models,
  providers,
  showProviderColumn = false,
  busy,
  tests,
  subagentTiers,
  onEdit,
  onTest,
  onDelete,
}: {
  models: HostedModel[]
  providers: Provider[]
  /** Show which providers each model is served by (always on the global page). */
  showProviderColumn?: boolean
  busy: Record<string, boolean>
  /**
   * Probe results keyed `model:<code>`. The Test button runs a REAL request, so the
   * outcome has to be rendered somewhere — without this the click looked like it did
   * nothing at all.
   */
  tests?: Record<string, ProviderTestResult>
  /** Which model each subagent tier resolves to, for the tier pill on each row. */
  subagentTiers?: SubagentTierCodes
  onEdit: (m: HostedModel) => void
  onTest?: (m: HostedModel) => void
  onDelete?: (m: HostedModel) => void
}) {
  const providerName = new Map(providers.map((p) => [p.id, p.label || p.name]))

  return (
    <div className="table-scroll border border-white/10 rounded-xl">
      <table className="w-full text-left border-collapse text-xs">
        <thead className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
          <tr>
            <th className="py-2.5 px-3">Model</th>
            <th className="py-2.5 px-3">
              Routes
              <span className="block text-[9px] normal-case text-slate-500 font-normal">
                tried in order
              </span>
            </th>
            <th className="py-2.5 px-3 text-right">
              Credits / 1M
              <span className="block text-[9px] normal-case text-slate-500 font-normal">
                in · out
              </span>
            </th>
            <th className="py-2.5 px-3 text-right">
              Context
              <span className="block text-[9px] normal-case text-slate-500 font-normal">
                tokens
              </span>
            </th>
            {showProviderColumn && (
              <th className="py-2.5 px-3">
                Primary
                <span className="block text-[9px] normal-case text-slate-500 font-normal">
                  provider
                </span>
              </th>
            )}
            <th className="py-2.5 px-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5 font-sans">
          {models.map((m) => {
            const routes = modelRoutes(m)
            const fallbacks = routes.filter((r) => r.enabled).length - 1
            const b = busy[`model:${m.code}`]
            const test = tests?.[`model:${m.code}`]
            return (
              <Fragment key={m.code}>
              <tr
                className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                onClick={() => onEdit(m)}
              >
                <td className="py-2.5 px-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                        m.enabled ? 'bg-emerald-400' : 'bg-slate-600'
                      }`}
                      title={m.enabled ? 'Enabled — users can select it' : 'Disabled — hidden from users'}
                    />
                    <code className="font-mono text-slate-200">{m.code}</code>
                    {m.label && m.label !== m.code && (
                      <span className="text-slate-500">{m.label}</span>
                    )}
                    <SubagentTierBadges code={m.code} tiers={subagentTiers} />
                  </div>
                  {m.description && (
                    <div className="text-[11px] text-slate-500 truncate max-w-[280px]">
                      {m.description}
                    </div>
                  )}
                </td>

                <td className="py-2.5 px-3">
                  <RouteChain routes={routes} providers={providers} />
                  <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                    {fallbacks > 0 ? `${fallbacks} fallback${fallbacks > 1 ? 's' : ''}` : 'no fallback'}
                  </div>
                </td>

                <td className="py-2.5 px-3 text-right font-mono text-slate-300 whitespace-nowrap">
                  {m.creditMultiplier} · {m.outputCreditMultiplier}
                </td>

                <td className="py-2.5 px-3 text-right font-mono text-slate-400">
                  {m.contextWindow ? formatContextWindow(m.contextWindow) : '—'}
                </td>

                {showProviderColumn && (
                  <td className="py-2.5 px-3 font-mono text-slate-400">
                    {providerName.get(primaryProviderId(m)) ?? '—'}
                  </td>
                )}

                <td className="py-2.5 px-3">
                  <div
                    className="flex items-center justify-end gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                      onClick={() => onEdit(m)}
                      aria-label={`Edit model ${m.code}`}
                    >
                      <Pencil className="w-3 h-3" />
                      Edit
                    </button>
                    {onTest && (
                      <button
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors disabled:opacity-40"
                        disabled={b}
                        onClick={() => onTest(m)}
                        aria-label={`Test model ${m.code}`}
                        title="Run the gateway's 1-token diagnostic"
                      >
                        <Play className="w-3 h-3 text-emerald-400" />
                        {b ? 'Testing…' : 'Test'}
                      </button>
                    )}
                    {onDelete && (
                      <button
                        className="inline-flex items-center p-1 rounded-md text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-colors"
                        onClick={() => onDelete(m)}
                        aria-label={`Delete model ${m.code}`}
                        title="Delete model"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
              {test && (
                <tr className="bg-black/20">
                  <td colSpan={showProviderColumn ? 6 : 5} className="px-3 pb-3 pt-0">
                    <TestLine result={test} />
                  </td>
                </tr>
              )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
