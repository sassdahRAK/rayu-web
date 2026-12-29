'use client'

import { Fragment, useState } from 'react'
import { ChevronDown, ChevronRight, Pencil, Play, Trash2, Users } from 'lucide-react'
import type { HostedModel, HostedModelRoute, Provider, ProviderTestResult } from '../../../types'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'
import { applyDiscountPreview, normalizeDiscountPercent } from '@/lib/modelDiscount'
import { formatContextWindow } from '../../../contextWindow'
import {
  computeRouteEconomics,
  modelCreditPriceForRoutes,
  modelRoutes,
  primaryProviderId,
  resolveModelCreditPrice,
} from '../../../modelRoutes'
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

function fmtUsdRate(usd: number | null): string {
  if (usd == null) return '—'
  if (usd === 0) return '$0.00'
  if (usd < 0.01) return `$${usd.toFixed(4)}`
  return `$${usd.toFixed(2)}`
}

/**
 * The scannable model table shared by a provider's detail pane and the
 * cross-provider /admin/models page.
 *
 * Clicking a row's expand toggle reveals an OpenRouter-style Multi-Provider
 * Pricing & Margin Matrix listing every associated provider route (#1 Primary,
 * #2 Fallback, etc.), its upstream model ID, 4-bucket USD buy price, effective
 * customer credits/1M, reference-turn cost, and profit margin %.
 */
export function ModelTable({
  models,
  providers,
  showProviderColumn = false,
  creditsPerDollar = 0,
  baselineCreditsPer1M = 1000,
  busy,
  tests,
  subagentTiers,
  onEdit,
  onManageUsers,
  onTest,
  onTestRoute,
  onDelete,
}: {
  models: HostedModel[]
  providers: Provider[]
  /** Show which providers each model is served by (always on the global page). */
  showProviderColumn?: boolean
  creditsPerDollar?: number
  baselineCreditsPer1M?: number
  busy: Record<string, boolean>
  /**
   * Probe results keyed `model:<code>` or `route:<id>`.
   */
  tests?: Record<string, ProviderTestResult>
  /** Which model each subagent tier resolves to, for the tier pill on each row. */
  subagentTiers?: SubagentTierCodes
  onEdit?: (m: HostedModel) => void
  onManageUsers?: (m: HostedModel) => void
  onTest?: (m: HostedModel) => void
  onTestRoute?: (m: HostedModel, r: HostedModelRoute) => void
  onDelete?: (m: HostedModel) => void
}) {
  const providerName = new Map(providers.map((p) => [p.id, p.label || p.name]))
  const providerById = new Map(providers.map((p) => [p.id, p]))
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  function toggleExpand(code: string, e: React.MouseEvent) {
    e.stopPropagation()
    setExpanded((prev) => ({ ...prev, [code]: !prev[code] }))
  }

  const colCount = showProviderColumn ? 7 : 6

  return (
    <div className="table-scroll au-stage au-table-wrap border border-white/10 rounded-xl">
      <table className="w-full text-left border-collapse text-xs">
        <thead className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
          <tr>
            <th className="py-2.5 px-3">Model</th>
            <th className="py-2.5 px-3">
              Providers &amp; Routes
              <span className="block text-[9px] normal-case text-slate-500 font-normal">
                tried in failover order
              </span>
            </th>
            <th className="py-2.5 px-3 text-right">
              Credits / 1M
              <span className="block text-[9px] normal-case text-slate-500 font-normal">
                in · out · cache R/W
              </span>
            </th>
            <th className="py-2.5 px-3 text-right">
              Provider Cost &amp; Margin
              <span className="block text-[9px] normal-case text-slate-500 font-normal">
                primary vs worst failover
              </span>
            </th>
            <th className="py-2.5 px-3 text-right">
              Limits
              <span className="block text-[9px] normal-case text-slate-500 font-normal">
                ctx / out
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
            const fallbacks = Math.max(0, routes.filter((r) => r.enabled).length - 1)
            const enabledModelFallbacks = (m.fallbacks ?? []).filter(
              (f) => f.enabled && f.fallbackModelEnabled !== false,
            )
            const b = busy[`model:${m.code}`]
            const test = tests?.[`model:${m.code}`]
            const isOpen = !!expanded[m.code]
            const modelCredits = resolveModelCreditPrice(m, baselineCreditsPer1M)
            const routeModelCredits = modelCreditPriceForRoutes(m, baselineCreditsPer1M)
            const discount = normalizeDiscountPercent(m.discountPercent)
            const routeEcons = routes.map((r) => ({
              route: r,
              econ: computeRouteEconomics(
                r,
                routeModelCredits,
                creditsPerDollar,
                baselineCreditsPer1M,
                discount,
              ),
            }))
            const enabledPriced = routeEcons.filter(
              (x) => x.route.enabled && x.econ.costKnown && x.econ.refTurnMarginPct !== null,
            )
            const primaryEcon = routeEcons.find((x) => x.route.enabled)?.econ ?? routeEcons[0]?.econ
            const worstMarginPct =
              enabledPriced.length > 0
                ? Math.min(...enabledPriced.map((x) => x.econ.refTurnMarginPct!))
                : null
            const anyUnpricedEnabled = routeEcons.some((x) => x.route.enabled && !x.econ.costKnown)

            return (
              <Fragment key={m.code}>
                <tr
                  className={`hover:bg-white/[0.03] transition-colors ${onEdit ? 'cursor-pointer' : ''}`}
                  onClick={onEdit ? () => onEdit(m) : undefined}
                >
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={(e) => toggleExpand(m.code, e)}
                        className="p-0.5 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                        aria-label={`${isOpen ? 'Collapse' : 'Expand'} provider pricing for ${m.code}`}
                        aria-expanded={isOpen}
                        title="Show per-provider pricing & failover breakdown"
                      >
                        {isOpen ? (
                          <ChevronDown className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </button>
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
                      {m.accessMode === 'restricted' && (
                        <span
                          className="text-[10px] font-mono px-1.5 py-0.5 rounded-full border bg-amber-500/15 text-amber-300 border-amber-500/35"
                          title={
                            m.requestable
                              ? 'Restricted & requestable — users see it locked and can submit an access request'
                              : 'Assigned users only — hidden from public catalogs and unassigned users'
                          }
                        >
                          {m.requestable ? 'requestable' : 'assigned only'}
                        </span>
                      )}
                      {m.policy?.isActive && (
                        <span
                          className="text-[10px] font-mono px-1.5 py-0.5 rounded-full border bg-violet-500/15 text-violet-300 border-violet-500/35"
                          title={`Policy: ${m.policy.title} (v${m.policy.version})`}
                        >
                          policy v{m.policy.version}
                        </span>
                      )}
                      {(m.activeGrantCount ?? 0) > 0 && (
                        <span
                          className="text-[10px] font-mono px-1.5 py-0.5 rounded-full border bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          title={`${m.activeGrantCount} active user grant override(s)`}
                        >
                          +{m.activeGrantCount} user{m.activeGrantCount === 1 ? '' : 's'}
                        </span>
                      )}
                      {(m.activeDenyCount ?? 0) > 0 && (
                        <span
                          className="text-[10px] font-mono px-1.5 py-0.5 rounded-full border bg-rose-500/15 text-rose-300 border-rose-500/30"
                          title={`${m.activeDenyCount} active user deny override(s)`}
                        >
                          -{m.activeDenyCount} denied
                        </span>
                      )}
                      <SubagentTierBadges code={m.code} tiers={subagentTiers} />
                      <ModelDiscountBadge discountPercent={discount} />
                    </div>
                    {m.description && (
                      <div className="text-[11px] text-slate-500 truncate max-w-[280px] pl-5">
                        {m.description}
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-3">
                    <RouteChain routes={routes} providers={providers} />
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-slate-500 font-mono">
                        {routes.length} {routes.length === 1 ? 'provider' : 'providers'} ·{' '}
                        {fallbacks > 0 ? `${fallbacks} fallback${fallbacks > 1 ? 's' : ''}` : 'no fallback'}
                      </span>
                      {enabledModelFallbacks.length > 0 && (
                        <span
                          className="text-[10px] font-mono px-1.5 py-0.2 rounded-full border bg-violet-500/15 text-violet-300 border-violet-500/30"
                          title={`Model fallbacks: ${enabledModelFallbacks.map((f) => f.fallbackModelCode).join(' → ')}`}
                        >
                          +{enabledModelFallbacks.length} model{enabledModelFallbacks.length === 1 ? '' : 's'}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => toggleExpand(m.code, e)}
                        className="text-[10px] font-mono text-emerald-400 hover:underline"
                      >
                        {isOpen ? 'Hide prices' : 'Compare prices'}
                      </button>
                    </div>
                  </td>

                  <td className="py-2.5 px-3 text-right font-mono text-slate-200 whitespace-nowrap">
                    <div>
                      {modelCredits.inputCreditsPer1M.toLocaleString()} ·{' '}
                      {modelCredits.outputCreditsPer1M.toLocaleString()}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      cache {modelCredits.cacheReadCreditsPer1M.toLocaleString()}
                    </div>
                    {discount > 0 && (
                      <div className="text-[10px] text-emerald-400 mt-0.5">
                        {discount === 100
                          ? 'eff free (0 cr)'
                          : `eff ${applyDiscountPreview(modelCredits.inputCreditsPer1M, discount).toLocaleString(undefined, { maximumFractionDigits: 2 })} · ${applyDiscountPreview(modelCredits.outputCreditsPer1M, discount).toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-3 text-right font-mono whitespace-nowrap">
                    {primaryEcon?.costKnown ? (
                      <div>
                        <span className="text-slate-300">
                          {fmtUsdRate(primaryEcon.inputUsdPer1M)} / {fmtUsdRate(primaryEcon.outputUsdPer1M)}
                        </span>
                        <div className="text-[10px] mt-0.5">
                          {worstMarginPct !== null ? (
                            <span
                              className={
                                worstMarginPct < 0
                                  ? 'text-rose-400 font-bold'
                                  : worstMarginPct < 20
                                    ? 'text-amber-300'
                                    : 'text-emerald-400'
                              }
                            >
                              {routes.length > 1 ? 'Worst route ' : 'Margin '}
                              {worstMarginPct >= 0 ? '+' : ''}
                              {worstMarginPct.toFixed(1)}%
                            </span>
                          ) : discount === 100 && primaryEcon.refTurnCostUsd !== null ? (
                            <span className="text-rose-400 font-bold">
                              Free (−${primaryEcon.refTurnCostUsd.toFixed(4)}/turn)
                            </span>
                          ) : null}
                          {anyUnpricedEnabled && (
                            <span className="text-amber-300 ml-1">(+unpriced route)</span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <span className="text-[11px] text-amber-300/90">Cost unknown</span>
                    )}
                  </td>

                  <td className="py-2.5 px-3 text-right font-mono text-slate-400 whitespace-nowrap">
                    <div>{m.contextWindow ? formatContextWindow(m.contextWindow) : '—'}</div>
                    {m.priceStepTokens != null &&
                      m.priceStepTokens < (m.maxInputTokens ?? m.contextWindow ?? Infinity) && (
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          costs more above {formatContextWindow(m.priceStepTokens)}
                        </div>
                      )}
                    {(m.maxOutputTokens != null ||
                      (m.maxInputTokens != null && m.maxInputTokens !== m.contextWindow)) && (
                      <div className="text-[10px] text-slate-500 mt-0.5">
                        {m.maxInputTokens != null && m.maxInputTokens !== m.contextWindow
                          ? `${formatContextWindow(m.maxInputTokens)} in`
                          : null}
                        {m.maxInputTokens != null &&
                        m.maxInputTokens !== m.contextWindow &&
                        m.maxOutputTokens != null
                          ? ' · '
                          : null}
                        {m.maxOutputTokens != null
                          ? `${formatContextWindow(m.maxOutputTokens)} out`
                          : null}
                      </div>
                    )}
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
                      {onManageUsers && (
                        <button
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                          onClick={() => onManageUsers(m)}
                          aria-label={`Manage assigned users for ${m.code}`}
                          title="Assign or restrict specific users for this model"
                        >
                          <Users className="w-3 h-3 text-emerald-400" />
                          Users
                        </button>
                      )}
                      {onEdit && (
                        <button
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                          onClick={() => onEdit(m)}
                          aria-label={`Edit model ${m.code}`}
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                      )}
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

                {isOpen && (
                  <tr>
                    <td colSpan={colCount} className="p-0 bg-black/35 border-l-2 border-emerald-500/40">
                      <div className="px-3 py-2 bg-white/[0.03] border-b border-white/10 flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-sans font-semibold uppercase tracking-wider text-slate-300">
                          Multi-Provider Pricing &amp; Failover Matrix · <code className="font-mono text-white">{m.code}</code>
                        </span>
                        <span className="text-xs font-sans text-slate-500">
                          Ref turn: 20K fresh in + 80K cache hit + 2K out
                        </span>
                      </div>
                      <table className="w-full text-left border-collapse text-xs font-sans tabular-nums">
                          <thead className="bg-black/40 text-slate-400 border-b border-white/10">
                            <tr>
                              <th className="py-1.5 px-3">Order</th>
                              <th className="py-1.5 px-3">Provider</th>
                              <th className="py-1.5 px-3">Upstream Model ID</th>
                              <th className="py-1.5 px-3 text-right">In $/1M</th>
                              <th className="py-1.5 px-3 text-right">Out $/1M</th>
                              <th className="py-1.5 px-3 text-right">Cache R / W $/1M</th>
                              <th className="py-1.5 px-3 text-right">Customer Credits / 1M</th>
                              <th className="py-1.5 px-3 text-right">Ref Turn Cost</th>
                              <th className="py-1.5 px-3 text-right">Margin</th>
                              {onTestRoute && <th className="py-1.5 px-3 text-right">Probe</th>}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {routeEcons.map(({ route: r, econ }, idx) => {
                              const prov = providerById.get(r.providerId)
                              const pLabel =
                                prov?.label ||
                                prov?.name ||
                                r.providerLabel ||
                                r.providerName ||
                                `Provider #${r.providerId}`
                              const rTest = r.id > 0 ? tests?.[`route:${r.id}`] : undefined
                              const rBusy = r.id > 0 ? busy[`route:${r.id}`] : false
                              return (
                                <tr
                                  key={`${r.id}-${idx}`}
                                  className={!r.enabled ? 'opacity-50' : ''}
                                >
                                  <td className="py-2 px-3">
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] border ${
                                        !r.enabled
                                          ? 'bg-white/5 text-slate-500 border-white/10'
                                          : idx === 0
                                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                            : 'bg-sky-500/10 text-sky-300 border-sky-500/25'
                                      }`}
                                    >
                                      {idx === 0 ? '#1 Primary' : `#${idx + 1} Fallback`}
                                    </span>
                                  </td>
                                  <td className="py-2 px-3 text-slate-200">
                                    {pLabel}
                                    {prov?.format && (
                                      <span className="text-[10px] text-slate-500 ml-1.5">
                                        ({prov.format})
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2 px-3 text-slate-300">
                                    <code>{r.upstreamModelId}</code>
                                  </td>
                                  <td className="py-2 px-3 text-right text-slate-300">
                                    {fmtUsdRate(econ.inputUsdPer1M)}
                                  </td>
                                  <td className="py-2 px-3 text-right text-slate-300">
                                    {fmtUsdRate(econ.outputUsdPer1M)}
                                  </td>
                                  <td className="py-2 px-3 text-right text-slate-400">
                                    {fmtUsdRate(econ.cacheReadUsdPer1M)} /{' '}
                                    {fmtUsdRate(econ.cacheWriteUsdPer1M)}
                                  </td>
                                  <td className="py-2 px-3 text-right text-slate-200">
                                    {econ.effectiveCredits.inputCreditsPer1M.toLocaleString()} /{' '}
                                    {econ.effectiveCredits.outputCreditsPer1M.toLocaleString()}
                                    {econ.hasCreditOverride && (
                                      <span className="ml-1.5 px-1 py-0.5 rounded text-[9px] bg-purple-500/15 text-purple-300 border border-purple-500/30">
                                        override
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2 px-3 text-right text-slate-300">
                                    {econ.costKnown && econ.refTurnCostUsd !== null
                                      ? `$${econ.refTurnCostUsd.toFixed(4)}`
                                      : 'Cost unknown'}
                                  </td>
                                  <td className="py-2 px-3 text-right">
                                    {!econ.costKnown ? (
                                      <span className="text-amber-300/90">Cost unknown</span>
                                    ) : econ.refTurnMarginPct === null ? (
                                      econ.refTurnRevenueUsd === 0 && (econ.refTurnCostUsd ?? 0) > 0 ? (
                                        <span className="text-rose-400 font-bold">
                                          Free (−${(econ.refTurnCostUsd ?? 0).toFixed(4)})
                                        </span>
                                      ) : (
                                        <span className="text-slate-500">—</span>
                                      )
                                    ) : (
                                      <span
                                        className={
                                          econ.refTurnMarginPct < 0
                                            ? 'text-rose-400 font-bold'
                                            : econ.refTurnMarginPct < 20
                                              ? 'text-amber-300'
                                              : 'text-emerald-400'
                                        }
                                      >
                                        {econ.refTurnMarginPct >= 0 ? '+' : ''}
                                        {econ.refTurnMarginPct.toFixed(1)}%
                                      </span>
                                    )}
                                  </td>
                                  {onTestRoute && (
                                    <td className="py-2 px-3 text-right">
                                      <button
                                        type="button"
                                        disabled={r.id <= 0 || !r.enabled || rBusy}
                                        onClick={() => onTestRoute(m, r)}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 disabled:opacity-40"
                                      >
                                        <Play className="w-2.5 h-2.5 text-emerald-400" />
                                        {rBusy ? '…' : rTest ? (rTest.ok ? 'OK' : 'Fail') : 'Test'}
                                      </button>
                                    </td>
                                  )}
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                    </td>
                  </tr>
                )}

                {test && (
                  <tr className="bg-black/20">
                    <td colSpan={colCount} className="px-3 pb-3 pt-0">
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
