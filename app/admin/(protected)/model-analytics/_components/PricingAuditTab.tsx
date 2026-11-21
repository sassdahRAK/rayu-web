'use client'

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
} from 'lucide-react'
import {
  Badge,
  CardSkeleton,
  EmptyState,
  Field,
  Panel,
  TableScroll,
  errorText,
} from '@/components/admin/ui'
import { useAdmin } from '../../../AdminProvider'
import { fmtCredits, fmtPct, fmtTokens, fmtUsd, resolveWorstRouteMargin } from './format'
import type {
  BucketFigures,
  BucketKnownFlags,
  CreditRateModelRow,
  CreditRateRouteMargin,
  CreditRatesResponse,
  SimulatePricingResponse,
  TurnEconomics,
} from './types'

const MAX_SIM_TOKENS = 100_000_000

const SIM_PRESETS: Array<{
  label: string
  inputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
  outputTokens: number
}> = [
  {
    label: 'Ref Agentic (20K / 80K / 0 / 2K)',
    inputTokens: 20_000,
    cacheReadTokens: 80_000,
    cacheWriteTokens: 0,
    outputTokens: 2_000,
  },
  {
    label: 'Cold Prompt (50K / 0 / 10K / 4K)',
    inputTokens: 50_000,
    cacheReadTokens: 0,
    cacheWriteTokens: 10_000,
    outputTokens: 4_000,
  },
  {
    label: 'Cache-Write Heavy (5K / 10K / 60K / 2K)',
    inputTokens: 5_000,
    cacheReadTokens: 10_000,
    cacheWriteTokens: 60_000,
    outputTokens: 2_000,
  },
]

function hasAnyKnownCost(known: BucketKnownFlags): boolean {
  return known.input || known.output
}

function microCentsToUsd(microCents: number): number {
  return microCents / 1e8
}

function marginColorClass(pct: number): string {
  if (pct < 0) return 'text-rose-300 font-semibold'
  if (pct < 20) return 'text-amber-300 font-semibold'
  return 'text-emerald-300 font-semibold'
}

function ProviderCostBreakdown({
  costMicroCentsPer1M,
  costKnown,
}: {
  costMicroCentsPer1M: BucketFigures
  costKnown: BucketKnownFlags
}) {
  if (!hasAnyKnownCost(costKnown)) {
    return <Badge tone="warn">No cost</Badge>
  }

  const crText =
    costKnown.cacheRead || costKnown.input
      ? `${fmtUsd(microCentsToUsd(costMicroCentsPer1M.cacheRead))}${!costKnown.cacheRead ? '*' : ''}`
      : 'Unknown'
  const cwText =
    costKnown.cacheWrite || costKnown.input
      ? `${fmtUsd(microCentsToUsd(costMicroCentsPer1M.cacheWrite))}${!costKnown.cacheWrite ? '*' : ''}`
      : 'Unknown'

  return (
    <div className="whitespace-nowrap">
      <div className="text-slate-200">
        {costKnown.input ? fmtUsd(microCentsToUsd(costMicroCentsPer1M.input)) : '?'} /{' '}
        {costKnown.output ? fmtUsd(microCentsToUsd(costMicroCentsPer1M.output)) : '?'}
      </div>
      <div className="text-[11px] text-slate-400">
        CR {crText} · CW {cwText}
      </div>
    </div>
  )
}

function TurnMarginCell({
  costKnown,
  turn,
}: {
  costKnown: BucketKnownFlags
  turn: TurnEconomics
}) {
  // Backend TurnEconomics returns providerCostUsd=0 and marginPct=100 when cost is unset;
  // surface Cost unknown rather than misreporting unknown cost as 100% margin.
  if (!hasAnyKnownCost(costKnown)) {
    return <span className="text-slate-500">—</span>
  }
  if (turn.marginPct === null) {
    return (
      <div>
        <div className="text-[var(--muted)]">—</div>
        <div className="text-[11px] text-slate-500">
          {turn.revenueUsd === null ? 'Credits/$ unset' : 'No charge'}
        </div>
      </div>
    )
  }
  return (
    <div>
      <div className={marginColorClass(turn.marginPct)}>{fmtPct(turn.marginPct)}</div>
      <div className="text-[11px] text-slate-400">{fmtUsd(turn.marginUsd)}</div>
    </div>
  )
}

function WorstRouteMarginCell({
  routes,
  creditsPerDollar,
}: {
  routes: CreditRateRouteMargin[]
  creditsPerDollar: number
}) {
  const state = resolveWorstRouteMargin(routes, creditsPerDollar)
  switch (state.kind) {
    case 'none':
      return <span className="text-slate-500">No routes</span>
    case 'allDisabled':
      return <span className="text-slate-500">All disabled</span>
    case 'creditsUnset':
      return <span className="text-[var(--muted)]">—</span>
    case 'costUnknown':
      return <span className="text-slate-500">—</span>
    case 'noCharge':
      return (
        <div>
          <div className="text-[var(--muted)]">—</div>
          <div className="text-[11px] text-slate-500">
            No charge{state.unknownCount > 0 ? ` (+${state.unknownCount} unknown)` : ''}
          </div>
        </div>
      )
    case 'margin':
      return (
        <div>
          <div className={marginColorClass(state.marginPct)}>{fmtPct(state.marginPct)}</div>
          <div className="text-[11px] text-slate-400">
            {state.providerLabel}
            {state.unknownCount > 0 ? ` (+${state.unknownCount} unknown)` : ''}
          </div>
        </div>
      )
  }
}

function parseTokenField(raw: string, label: string): { ok: true; value: number } | { ok: false; error: string } {
  const trimmed = raw.trim()
  if (trimmed === '') return { ok: true, value: 0 }
  if (!/^\d+$/.test(trimmed)) {
    return { ok: false, error: `${label} must be a non-negative whole number.` }
  }
  const num = Number(trimmed)
  if (!Number.isSafeInteger(num) || num < 0 || num > MAX_SIM_TOKENS) {
    return {
      ok: false,
      error: `${label} must be between 0 and ${MAX_SIM_TOKENS.toLocaleString()}.`,
    }
  }
  return { ok: true, value: num }
}

/**
 * Tab 4 (Pricing Audit & Simulator): Audits effective model credit prices vs. upstream
 * provider costs from GET /admin/credit-rates, highlights inverted cache pricing and
 * legacy multipliers, and runs live server-side simulations via POST /admin/pricing/simulate.
 */
export function PricingAuditTab({ refreshTick = 0 }: { refreshTick?: number }) {
  const { apiFetch, token } = useAdmin()

  const [rates, setRates] = useState<CreditRatesResponse | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [warningsOnly, setWarningsOnly] = useState(false)
  const [showDisabled, setShowDisabled] = useState(true)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [showNoCostList, setShowNoCostList] = useState(false)
  const [showLegacyList, setShowLegacyList] = useState(false)

  // Simulator state
  const [simModelCode, setSimModelCode] = useState('')
  const [simInputTokens, setSimInputTokens] = useState('20000')
  const [simCacheReadTokens, setSimCacheReadTokens] = useState('80000')
  const [simCacheWriteTokens, setSimCacheWriteTokens] = useState('0')
  const [simOutputTokens, setSimOutputTokens] = useState('2000')
  const [simRunning, setSimRunning] = useState(false)
  const [simError, setSimError] = useState<string | null>(null)
  const [simResult, setSimResult] = useState<SimulatePricingResponse | null>(null)

  const reqSeqRef = useRef(0)
  const simSeqRef = useRef(0)
  const simulatorPanelRef = useRef<HTMLDivElement>(null)
  const initializedSimRef = useRef(false)

  const runSimulation = useCallback(
    async (payload: {
      modelCode: string
      inputTokens: number
      cacheReadTokens: number
      cacheWriteTokens: number
      outputTokens: number
    }) => {
      if (!payload.modelCode) return
      const seq = ++simSeqRef.current
      setSimRunning(true)
      setSimError(null)
      try {
        const res = await apiFetch('/admin/pricing/simulate', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        if (seq !== simSeqRef.current) return
        if (!res.ok) {
          setSimResult(null)
          setSimError(await errorText(res))
          return
        }
        const data = (await res.json()) as SimulatePricingResponse
        if (seq !== simSeqRef.current) return
        setSimResult(data)
      } catch (err) {
        if (seq !== simSeqRef.current) return
        setSimResult(null)
        setSimError(err instanceof Error ? err.message : 'Simulation failed')
      } finally {
        if (seq === simSeqRef.current) {
          setSimRunning(false)
        }
      }
    },
    [apiFetch],
  )

  const load = useCallback(async () => {
    const seq = ++reqSeqRef.current
    setError(null)
    try {
      const res = await apiFetch('/admin/credit-rates', { cache: 'no-store' })
      if (seq !== reqSeqRef.current) return
      if (!res.ok) {
        setError(await errorText(res))
        return
      }
      const payload = (await res.json()) as CreditRatesResponse
      if (seq !== reqSeqRef.current) return
      setRates(payload)

      if (!initializedSimRef.current && payload.models.length > 0) {
        initializedSimRef.current = true
        const defaultModel = payload.models.find((m) => m.enabled) ?? payload.models[0]
        const initIn = payload.referenceTurn.freshTokens
        const initRead = payload.referenceTurn.cacheHitTokens
        const initWrite = payload.referenceTurn.cacheWriteTokens
        const initOut = payload.referenceTurn.outputTokens
        setSimModelCode(defaultModel.code)
        setSimInputTokens(String(initIn))
        setSimCacheReadTokens(String(initRead))
        setSimCacheWriteTokens(String(initWrite))
        setSimOutputTokens(String(initOut))
        void runSimulation({
          modelCode: defaultModel.code,
          inputTokens: initIn,
          cacheReadTokens: initRead,
          cacheWriteTokens: initWrite,
          outputTokens: initOut,
        })
      }
    } catch (err) {
      if (seq !== reqSeqRef.current) return
      setError(err instanceof Error ? err.message : 'Failed to load effective credit rates')
    } finally {
      if (seq === reqSeqRef.current) {
        setLoaded(true)
      }
    }
  }, [apiFetch, runSimulation])

  useEffect(() => {
    if (token) void load()
  }, [token, refreshTick, load])

  const filteredModels = useMemo(() => {
    if (!rates) return []
    const q = search.trim().toLowerCase()
    const invertedSet = new Set(rates.warnings.modelsWithInvertedCachePricing)
    const noCostSet = new Set(rates.warnings.modelsWithNoKnownCost)
    const legacySet = new Set(rates.warnings.modelsOnLegacyPricing)

    return rates.models.filter((m) => {
      if (!showDisabled && !m.enabled) return false
      if (warningsOnly) {
        const hasWarn =
          invertedSet.has(m.code) ||
          noCostSet.has(m.code) ||
          legacySet.has(m.code) ||
          (hasAnyKnownCost(m.costKnown) &&
            m.referenceTurn.marginPct !== null &&
            m.referenceTurn.marginPct < 0)
        if (!hasWarn) return false
      }
      if (q) {
        return m.code.toLowerCase().includes(q) || m.provider.toLowerCase().includes(q)
      }
      return true
    })
  }, [rates, search, warningsOnly, showDisabled])

  function parseSimulatorTokens():
    | {
        ok: true
        tokens: {
          inputTokens: number
          cacheReadTokens: number
          cacheWriteTokens: number
          outputTokens: number
        }
      }
    | { ok: false; error: string } {
    const parsedIn = parseTokenField(simInputTokens, 'Input tokens')
    if (!parsedIn.ok) return parsedIn
    const parsedRead = parseTokenField(simCacheReadTokens, 'Cache read tokens')
    if (!parsedRead.ok) return parsedRead
    const parsedWrite = parseTokenField(simCacheWriteTokens, 'Cache write tokens')
    if (!parsedWrite.ok) return parsedWrite
    const parsedOut = parseTokenField(simOutputTokens, 'Output tokens')
    if (!parsedOut.ok) return parsedOut

    return {
      ok: true,
      tokens: {
        inputTokens: parsedIn.value,
        cacheReadTokens: parsedRead.value,
        cacheWriteTokens: parsedWrite.value,
        outputTokens: parsedOut.value,
      },
    }
  }

  function handleSimSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!simModelCode) {
      setSimResult(null)
      setSimError('Select a model to simulate.')
      return
    }
    const parsed = parseSimulatorTokens()
    if (!parsed.ok) {
      setSimResult(null)
      setSimError(parsed.error)
      return
    }
    void runSimulation({ modelCode: simModelCode, ...parsed.tokens })
  }

  function applyPreset(p: (typeof SIM_PRESETS)[number]) {
    setSimInputTokens(String(p.inputTokens))
    setSimCacheReadTokens(String(p.cacheReadTokens))
    setSimCacheWriteTokens(String(p.cacheWriteTokens))
    setSimOutputTokens(String(p.outputTokens))
    if (simModelCode) {
      void runSimulation({
        modelCode: simModelCode,
        inputTokens: p.inputTokens,
        cacheReadTokens: p.cacheReadTokens,
        cacheWriteTokens: p.cacheWriteTokens,
        outputTokens: p.outputTokens,
      })
    }
  }

  function simulateFromRow(modelCode: string) {
    setSimModelCode(modelCode)
    const parsed = parseSimulatorTokens()
    if (parsed.ok) {
      void runSimulation({ modelCode, ...parsed.tokens })
    } else {
      setSimResult(null)
      setSimError(parsed.error)
    }
    simulatorPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }

  function toggleExpand(code: string) {
    setExpanded((prev) => ({ ...prev, [code]: !prev[code] }))
  }

  if (!loaded && !rates) {
    return (
      <div className="space-y-6">
        <CardSkeleton rows={3} />
        <CardSkeleton rows={6} />
        <CardSkeleton rows={5} />
      </div>
    )
  }

  if (error && !rates) {
    return (
      <div className="card bg-[rgba(255,51,102,0.05)] border border-[rgba(255,51,102,0.3)] rounded-xl p-6">
        <div className="flex items-center gap-2 mb-2 text-[var(--red)]">
          <AlertTriangle size={18} />
          <h3 className="m-0 font-sans font-bold text-base">Failed to load pricing audit</h3>
        </div>
        <p className="text-sm opacity-80 mb-4 font-mono">{error}</p>
        <button
          type="button"
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-mono border border-white/10 transition-colors cursor-pointer"
          onClick={() => void load()}
        >
          <RefreshCw size={12} />
          <span>Retry</span>
        </button>
      </div>
    )
  }

  if (!rates) return null

  const { warnings, referenceTurn } = rates
  const hasAnyWarning =
    warnings.modelsWithInvertedCachePricing.length > 0 ||
    warnings.modelsWithNoKnownCost.length > 0 ||
    warnings.modelsOnLegacyPricing.length > 0 ||
    warnings.creditsPerDollarUnset

  return (
    <div className="space-y-6">
      {/* Settings & Reference-Turn Strip */}
      <div className="flex items-center justify-between gap-4 flex-wrap text-xs font-mono text-[var(--muted)]">
        <div className="flex items-center gap-3 flex-wrap">
          <span>
            Baseline:{' '}
            <strong className="text-white">
              {rates.baselineCreditsPer1M.toLocaleString()} cr/1M
            </strong>
          </span>
          <span>•</span>
          <span>
            Tokens / Credit:{' '}
            <strong className="text-white">{rates.tokensPerCredit.toLocaleString()}</strong>
          </span>
          <span>•</span>
          <span>
            Credits / $:{' '}
            <strong className={rates.creditsPerDollar > 0 ? 'text-white' : 'text-amber-300'}>
              {rates.creditsPerDollar > 0 ? rates.creditsPerDollar.toLocaleString() : 'Unset'}
            </strong>
          </span>
        </div>

        <div>
          Reference turn:{' '}
          <strong className="text-slate-200">
            {fmtTokens(referenceTurn.freshTokens)} fresh ·{' '}
            {fmtTokens(referenceTurn.cacheHitTokens)} cache read ·{' '}
            {fmtTokens(referenceTurn.cacheWriteTokens)} cache write ·{' '}
            {fmtTokens(referenceTurn.outputTokens)} out
          </strong>
        </div>
      </div>

      {/* Live Warning Banners */}
      {!hasAnyWarning ? (
        <div className="rounded-xl border border-[rgba(0,217,146,0.28)] bg-[rgba(0,217,146,0.06)] px-4 py-3 flex items-center gap-2.5 text-xs font-sans text-emerald-200">
          <CheckCircle2 size={16} className="text-[var(--green)] shrink-0" />
          <span>
            All pricing integrity checks passed: two-layer creditsPer1M active, cache read
            discounts valid, upstream costs populated, and credits-per-dollar configured.
          </span>
        </div>
      ) : (
        <div className="space-y-3">
          {warnings.modelsWithInvertedCachePricing.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-[rgba(255,51,102,0.45)] bg-[rgba(255,51,102,0.09)] p-4 flex items-start gap-3"
            >
              <ShieldAlert size={18} className="text-[var(--red)] shrink-0 mt-0.5" />
              <div className="space-y-1.5 min-w-0">
                <div className="text-sm font-bold text-rose-200 font-sans">
                  Critical: Inverted Cache Pricing ({warnings.modelsWithInvertedCachePricing.length}
                  )
                </div>
                <p className="m-0 text-xs text-rose-200/80 font-sans">
                  Cache read hits cost MORE credits than fresh input tokens (Cache Read % of Input
                  &gt; 100%). Fix these models immediately to prevent overcharging cached turns:
                </p>
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  {warnings.modelsWithInvertedCachePricing.map((code) => (
                    <Badge key={code} tone="danger">
                      {code}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}

          {warnings.creditsPerDollarUnset && (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/35 bg-amber-500/[0.07] p-4 flex items-start gap-3"
            >
              <AlertTriangle size={18} className="text-[#ffbd2e] shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-amber-200 font-sans">
                  Warning: Credits Per Dollar Unset
                </div>
                <p className="m-0 mt-0.5 text-xs text-amber-200/80 font-sans">
                  creditsPerDollar is currently 0 or unset. Implied USD revenue and margin %
                  cannot be evaluated until a dollar conversion rate is configured in Plans &amp;
                  Credits.
                </p>
              </div>
            </div>
          )}

          {warnings.modelsWithNoKnownCost.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/35 bg-amber-500/[0.07] px-4 py-3 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5 min-w-0">
                  <AlertTriangle size={17} className="text-[#ffbd2e] shrink-0" />
                  <div className="text-sm text-amber-200 font-sans">
                    <strong>{warnings.modelsWithNoKnownCost.length} models</strong> have no
                    wholesale provider $/1M cost configured yet.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNoCostList((v) => !v)}
                  className="text-xs font-sans font-semibold px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/30 cursor-pointer shrink-0"
                >
                  {showNoCostList
                    ? 'Hide list ▴'
                    : `Show ${warnings.modelsWithNoKnownCost.length} models ▾`}
                </button>
              </div>
              {showNoCostList && (
                <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-amber-500/20">
                  {warnings.modelsWithNoKnownCost.map((code) => (
                    <Badge key={code} tone="warn">
                      {code}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}

          {warnings.modelsOnLegacyPricing.length > 0 && (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/35 bg-amber-500/[0.07] px-4 py-3 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5 min-w-0">
                  <AlertTriangle size={17} className="text-[#ffbd2e] shrink-0" />
                  <div className="text-sm text-amber-200 font-sans">
                    <strong>{warnings.modelsOnLegacyPricing.length} models</strong> still use legacy{' '}
                    <code className="text-amber-100">creditMultiplier</code> pricing instead of{' '}
                    <code className="text-amber-100">creditsPer1M</code>.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLegacyList((v) => !v)}
                  className="text-xs font-sans font-semibold px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 border border-amber-500/30 cursor-pointer shrink-0"
                >
                  {showLegacyList
                    ? 'Hide list ▴'
                    : `Show ${warnings.modelsOnLegacyPricing.length} models ▾`}
                </button>
              </div>
              {showLegacyList && (
                <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-amber-500/20">
                  {warnings.modelsOnLegacyPricing.map((code) => (
                    <Badge key={code} tone="warn">
                      {code}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Effective Rate & Reference-Turn Margin Table */}
      <div className="space-y-3">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h3 className="m-0 text-sm uppercase tracking-wider font-sans font-semibold text-white">
              Effective Credit Rates &amp; Reference-Turn Margins ({filteredModels.length})
            </h3>
            <p className="m-0 mt-0.5 text-xs text-[var(--muted)] font-sans">
              * indicates an unconfigured cache cost bucket falling back conservatively to input cost
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)]"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter model or provider…"
                aria-label="Filter models by code or provider"
                className="admin-input !pl-8 py-1.5 text-xs font-sans w-48"
              />
            </div>

            <button
              type="button"
              onClick={() => setWarningsOnly((v) => !v)}
              aria-pressed={warningsOnly}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-sans border transition-colors cursor-pointer ${
                warningsOnly
                  ? 'bg-amber-500/15 text-amber-200 border-amber-500/40 font-semibold'
                  : 'bg-white/[0.03] text-slate-400 border-white/10 hover:text-white'
              }`}
            >
              Warnings only
            </button>

            <button
              type="button"
              onClick={() => setShowDisabled((v) => !v)}
              aria-pressed={!showDisabled}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-sans border transition-colors cursor-pointer ${
                !showDisabled
                  ? 'bg-[rgba(0,217,146,0.12)] text-[var(--green)] border-[rgba(0,217,146,0.35)] font-semibold'
                  : 'bg-white/[0.03] text-slate-400 border-white/10 hover:text-white'
              }`}
            >
              {showDisabled ? 'Enabled & Disabled' : 'Enabled only'}
            </button>
          </div>
        </div>

        {filteredModels.length === 0 ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)]">
            <EmptyState>No models match the active filters.</EmptyState>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] overflow-hidden">
            <TableScroll>
              <table className="w-full text-left text-sm font-sans tabular-nums m-0 border-0 bg-transparent">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-white/[0.02] text-xs font-semibold tracking-wider uppercase text-slate-300 whitespace-nowrap">
                    <th className="py-2.5 px-1.5 w-7" aria-label="Expand routes" />
                    <th className="py-2.5 px-2">Model</th>
                    <th className="py-2.5 px-2">Provider</th>
                    <th className="py-2.5 px-2 text-right">Credits / 1M</th>
                    <th className="py-2.5 px-2 text-right">Cache %</th>
                    <th className="py-2.5 px-2 text-right">Provider $/1M</th>
                    <th className="py-2.5 px-2 text-right">Ref Turn</th>
                    <th className="py-2.5 px-2 text-right">Primary</th>
                    <th className="py-2.5 px-2 text-right">Worst Route</th>
                    <th className="py-2.5 px-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {filteredModels.map((m: CreditRateModelRow) => {
                    const isExpanded = Boolean(expanded[m.code])
                    const inverted = m.cacheReadPctOfInput > 100
                    const costPresent = hasAnyKnownCost(m.costKnown)
                    return (
                      <Fragment key={m.code}>
                        <tr
                          className={`hover:bg-white/[0.025] transition-colors ${
                            !m.enabled ? 'opacity-65' : ''
                          }`}
                        >
                          <td className="py-2.5 px-1.5 text-center align-top">
                            {m.routes.length > 0 && (
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                aria-label={`${isExpanded ? 'Collapse' : 'Expand'} route margins for ${m.code}`}
                                onClick={() => toggleExpand(m.code)}
                                className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                              >
                                {isExpanded ? (
                                  <ChevronDown size={14} />
                                ) : (
                                  <ChevronRight size={14} />
                                )}
                              </button>
                            )}
                          </td>

                          <td className="py-2.5 px-2 align-top min-w-[140px] max-w-[180px]">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-white font-semibold font-mono text-xs break-all">
                                {m.code}
                              </span>
                              {!m.enabled && <Badge tone="default">Disabled</Badge>}
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap mt-1">
                              <span className="text-xs text-slate-400">v{m.pricingVersion}</span>
                              {m.priceSource === 'creditsPer1M' ? (
                                <Badge tone="active">creditsPer1M</Badge>
                              ) : (
                                <Badge tone="warn">legacy</Badge>
                              )}
                            </div>
                          </td>

                          <td className="py-2.5 px-2 align-top">
                            <Badge tone="info">{m.provider}</Badge>
                            <div className="text-[11px] text-slate-500 mt-1">
                              {m.routes.length} route{m.routes.length === 1 ? '' : 's'}
                            </div>
                          </td>

                          <td className="py-2.5 px-2 text-right align-top whitespace-nowrap">
                            <div className="text-white font-semibold">
                              {fmtCredits(m.creditPricePer1M.input)} /{' '}
                              {fmtCredits(m.creditPricePer1M.output)}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              CR {fmtCredits(m.creditPricePer1M.cacheRead)} · CW{' '}
                              {fmtCredits(m.creditPricePer1M.cacheWrite)}
                            </div>
                          </td>

                          <td className="py-2.5 px-2 text-right align-top whitespace-nowrap">
                            {inverted ? (
                              <div className="inline-flex flex-col items-end gap-1">
                                <span className="text-rose-300 font-bold">
                                  {fmtPct(m.cacheReadPctOfInput)}
                                </span>
                                <Badge tone="danger">Inverted</Badge>
                              </div>
                            ) : m.cacheReadPctOfInput === 0 ? (
                              <span className="text-sky-300 font-semibold">0.0% (free)</span>
                            ) : (
                              <span
                                className={
                                  m.cacheReadPctOfInput <= 25
                                    ? 'text-emerald-300 font-semibold'
                                    : 'text-slate-200'
                                }
                              >
                                {fmtPct(m.cacheReadPctOfInput)}
                              </span>
                            )}
                          </td>

                          <td className="py-2.5 px-2 text-right align-top">
                            <ProviderCostBreakdown
                              costMicroCentsPer1M={m.providerCostMicroCentsPer1M}
                              costKnown={m.costKnown}
                            />
                          </td>

                          <td className="py-2.5 px-2 text-right align-top whitespace-nowrap">
                            <div className="text-white font-semibold">
                              {fmtCredits(m.referenceTurn.credits)} cr
                            </div>
                            {costPresent && (
                              <div className="text-xs text-slate-400 mt-0.5">
                                {fmtUsd(m.referenceTurn.providerCostUsd)}
                              </div>
                            )}
                          </td>

                          <td className="py-2.5 px-2 text-right align-top whitespace-nowrap">
                            <TurnMarginCell costKnown={m.costKnown} turn={m.referenceTurn} />
                          </td>

                          <td className="py-2.5 px-2 text-right align-top whitespace-nowrap">
                            <WorstRouteMarginCell
                              routes={m.routes}
                              creditsPerDollar={rates.creditsPerDollar}
                            />
                          </td>

                          <td className="py-2.5 px-2 text-right align-top">
                            <button
                              type="button"
                              onClick={() => simulateFromRow(m.code)}
                              className="btn-ghost inline-flex items-center gap-1 text-[11px] py-1 px-2.5"
                            >
                              <Play size={11} />
                              <span>Simulate</span>
                            </button>
                          </td>
                        </tr>

                        {isExpanded && m.routes.length > 0 && (
                          <tr>
                            <td colSpan={10} className="p-0">
                              <div className="bg-[rgba(255,255,255,0.02)] border-l-2 border-emerald-500/40">
                                <div className="px-4 py-2 border-b border-[var(--border)] bg-white/[0.015] text-[11px] font-sans font-semibold uppercase tracking-wider text-slate-300">
                                  Configured Routes · <span className="font-mono text-white">{m.code}</span> ({m.routes.length})
                                </div>
                                <table className="w-full text-left text-[13px] font-sans tabular-nums m-0 border-0 bg-transparent">
                                  <thead>
                                    <tr className="border-b border-[var(--border)] text-[11px] font-semibold tracking-wider text-[var(--muted)] uppercase whitespace-nowrap">
                                      <th className="py-1.5 px-2.5">Priority</th>
                                      <th className="py-1.5 px-2.5">Provider</th>
                                      <th className="py-1.5 px-2.5">Status</th>
                                      <th className="py-1.5 px-2.5 text-right">Provider Cost / 1M</th>
                                      <th className="py-1.5 px-2.5 text-right">Ref-Turn USD</th>
                                      <th className="py-1.5 px-2.5 text-right">Ref-Turn Margin</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[var(--border)]">
                                    {m.routes.map((r) => (
                                      <tr key={r.routeId}>
                                        <td className="py-1.5 px-2.5 text-slate-300">
                                          #{r.priority}
                                        </td>
                                        <td className="py-1.5 px-2.5 text-white font-semibold">
                                          {r.provider ?? `Route ${r.routeId}`}
                                        </td>
                                        <td className="py-1.5 px-2.5">
                                          <Badge tone={r.enabled ? 'active' : 'default'}>
                                            {r.enabled ? 'Enabled' : 'Disabled'}
                                          </Badge>
                                        </td>
                                        <td className="py-1.5 px-2.5 text-right">
                                          <ProviderCostBreakdown
                                            costMicroCentsPer1M={r.providerCostMicroCentsPer1M}
                                            costKnown={r.costKnown}
                                          />
                                        </td>
                                        <td className="py-1.5 px-2.5 text-right">
                                          {hasAnyKnownCost(r.costKnown) ? (
                                            <span className="text-slate-200">
                                              {fmtUsd(r.referenceTurn.providerCostUsd)}
                                            </span>
                                          ) : (
                                            <span className="text-amber-300">Cost unknown</span>
                                          )}
                                        </td>
                                        <td className="py-1.5 px-2.5 text-right">
                                          <TurnMarginCell
                                            costKnown={r.costKnown}
                                            turn={r.referenceTurn}
                                          />
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </TableScroll>
          </div>
        )}
      </div>

      {/* Interactive Pricing Simulator */}
      <div ref={simulatorPanelRef}>
        <Panel
          title="Interactive Pricing Simulator"
          subtitle="Runs server-side POST /admin/pricing/simulate using the live gateway billing resolver"
          className="hover:!transform-none"
          right={
            <div className="flex items-center gap-1.5 flex-wrap">
              {SIM_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-2.5 py-1 rounded-md text-[11px] font-mono bg-white/[0.04] hover:bg-white/10 text-slate-300 border border-white/10 transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          }
        >
          <form onSubmit={handleSimSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
              <div className="sm:col-span-2">
                <Field label="Model">
                  <select
                    className="admin-select w-full text-sm font-mono"
                    value={simModelCode}
                    onChange={(e) => setSimModelCode(e.target.value)}
                  >
                    {rates.models.length === 0 && <option value="">No models available</option>}
                    {rates.models.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m.code} ({m.provider}
                        {!m.enabled ? ' · disabled' : ''})
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field label="Input Tokens (Fresh)">
                <input
                  type="number"
                  min={0}
                  max={MAX_SIM_TOKENS}
                  step={1}
                  className="admin-input w-full font-mono text-sm"
                  value={simInputTokens}
                  onChange={(e) => setSimInputTokens(e.target.value)}
                />
              </Field>

              <Field label="Cache Read Tokens">
                <input
                  type="number"
                  min={0}
                  max={MAX_SIM_TOKENS}
                  step={1}
                  className="admin-input w-full font-mono text-sm"
                  value={simCacheReadTokens}
                  onChange={(e) => setSimCacheReadTokens(e.target.value)}
                />
              </Field>

              <Field label="Cache Write Tokens">
                <input
                  type="number"
                  min={0}
                  max={MAX_SIM_TOKENS}
                  step={1}
                  className="admin-input w-full font-mono text-sm"
                  value={simCacheWriteTokens}
                  onChange={(e) => setSimCacheWriteTokens(e.target.value)}
                />
              </Field>

              <Field label="Output Tokens">
                <input
                  type="number"
                  min={0}
                  max={MAX_SIM_TOKENS}
                  step={1}
                  className="admin-input w-full font-mono text-sm"
                  value={simOutputTokens}
                  onChange={(e) => setSimOutputTokens(e.target.value)}
                />
              </Field>
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="text-xs font-sans text-[var(--muted)]">
                Token inputs are capped at {MAX_SIM_TOKENS.toLocaleString()} per bucket (server DTO
                limit).
              </span>
              <button
                type="submit"
                disabled={simRunning || !simModelCode}
                className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4 disabled:opacity-50"
              >
                <Calculator size={14} />
                <span>{simRunning ? 'Simulating…' : 'Simulate Turn'}</span>
              </button>
            </div>

            {simError && (
              <div
                role="alert"
                className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-xs font-mono"
              >
                {simError}
              </div>
            )}
          </form>

          {simResult && (
            <div className="mt-6 pt-5 border-t border-[var(--border)] space-y-5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-white font-mono">
                    {simResult.model.code}
                  </span>
                  <Badge tone="info">{simResult.model.provider}</Badge>
                  <Badge
                    tone={simResult.model.priceSource === 'creditsPer1M' ? 'active' : 'warn'}
                  >
                    {simResult.model.priceSource}
                  </Badge>
                  <span className="text-xs font-mono text-[var(--muted)]">
                    v{simResult.model.pricingVersion}
                  </span>
                </div>

                <div className="text-xs font-mono text-slate-400">
                  Simulating: {fmtTokens(simResult.tokens.input)} in ·{' '}
                  {fmtTokens(simResult.tokens.cacheRead)} cache read ·{' '}
                  {fmtTokens(simResult.tokens.cacheWrite)} cache write ·{' '}
                  {fmtTokens(simResult.tokens.output)} out
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                <div className="p-3.5 rounded-lg bg-[rgba(3,5,7,0.5)] border border-[var(--border)]">
                  <div className="text-[11px] font-mono uppercase text-[var(--muted)]">
                    Billable Tokens
                  </div>
                  <div className="text-base font-mono font-bold text-white mt-1">
                    {fmtTokens(simResult.billableTokens)}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                    {simResult.billableTokens.toLocaleString()} weighted
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[rgba(3,5,7,0.5)] border border-[var(--border)]">
                  <div className="text-[11px] font-mono uppercase text-[var(--muted)]">
                    Customer Credits
                  </div>
                  <div className="text-base font-mono font-bold text-sky-300 mt-1">
                    {fmtCredits(simResult.credits)}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                    @ {simResult.settings.tokensPerCredit.toLocaleString()} tok/cr
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[rgba(3,5,7,0.5)] border border-[var(--border)] font-sans tabular-nums">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Provider USD Cost
                  </div>
                  <div className="text-lg font-bold mt-1">
                    {hasAnyKnownCost(simResult.model.costKnown) ? (
                      <span className="text-white">{fmtUsd(simResult.providerCostUsd)}</span>
                    ) : (
                      <span className="text-amber-300">Cost unknown</span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {hasAnyKnownCost(simResult.model.costKnown)
                      ? `${simResult.providerCostMicroCents.toLocaleString()} µ¢`
                      : 'Configure upstream rates'}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[rgba(3,5,7,0.5)] border border-[var(--border)] font-sans tabular-nums">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Implied Revenue
                  </div>
                  <div className="text-lg font-bold text-white mt-1">
                    {simResult.revenueUsd !== null ? (
                      fmtUsd(simResult.revenueUsd)
                    ) : (
                      <span className="text-amber-300">Credits/$ unset</span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {simResult.settings.creditsPerDollar > 0
                      ? `${simResult.settings.creditsPerDollar.toLocaleString()} cr/$`
                      : 'Set creditsPerDollar'}
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[rgba(3,5,7,0.5)] border border-[var(--border)] font-sans tabular-nums">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Primary Margin %
                  </div>
                  <div className="text-lg font-bold mt-1">
                    {!hasAnyKnownCost(simResult.model.costKnown) ? (
                      <span className="text-amber-300">Cost unknown</span>
                    ) : simResult.marginPct === null ? (
                      <span className="text-[var(--muted)]">—</span>
                    ) : (
                      <span className={marginColorClass(simResult.marginPct)}>
                        {fmtPct(simResult.marginPct)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {hasAnyKnownCost(simResult.model.costKnown) && simResult.marginUsd !== null
                      ? fmtUsd(simResult.marginUsd)
                      : 'Profitability'}
                  </div>
                </div>
              </div>

              {/* Per-Route Failover Breakdown */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--muted)]">
                    Per-Route Failover Simulation ({simResult.routes.length} route
                    {simResult.routes.length === 1 ? '' : 's'})
                  </span>
                  {(() => {
                    const knownEnabled = simResult.routes.filter(
                      (r) => r.enabled && hasAnyKnownCost(r.costKnown) && r.marginPct !== null,
                    )
                    if (knownEnabled.length === 0) return null
                    const worst = Math.min(...knownEnabled.map((r) => r.marginPct as number))
                    return (
                      <span className="text-xs font-mono text-slate-300">
                        Worst active route margin:{' '}
                        <span className={marginColorClass(worst)}>{fmtPct(worst)}</span>
                      </span>
                    )
                  })()}
                </div>

                {simResult.routes.length === 0 ? (
                  <div className="text-xs font-mono text-[var(--muted)] py-3 px-3 rounded-lg border border-[var(--border)] bg-[rgba(3,5,7,0.4)]">
                    No failover routes configured on this model.
                  </div>
                ) : (
                  <TableScroll>
                    <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[rgba(3,5,7,0.5)]">
                      <table className="w-full text-left text-[13px] font-sans tabular-nums m-0 border-0 bg-transparent">
                        <thead>
                          <tr className="border-b border-[var(--border)] bg-white/[0.02] text-[11px] font-semibold tracking-wider uppercase text-[var(--muted)] whitespace-nowrap">
                            <th className="py-2 px-3">Priority</th>
                            <th className="py-2 px-3">Provider</th>
                            <th className="py-2 px-3">Status</th>
                            <th className="py-2 px-3 text-right">Provider Cost / 1M</th>
                            <th className="py-2 px-3 text-right">Route Provider USD</th>
                            <th className="py-2 px-3 text-right">Route Margin USD</th>
                            <th className="py-2 px-3 text-right">Route Margin %</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border)]">
                          {simResult.routes.map((r) => {
                            const routeKnown = hasAnyKnownCost(r.costKnown)
                            return (
                              <tr key={r.routeId} className="hover:bg-white/[0.02]">
                                <td className="py-2 px-3 text-slate-300">#{r.priority}</td>
                                <td className="py-2 px-3 text-white font-semibold">
                                  {r.provider ?? `Route ${r.routeId}`}
                                </td>
                                <td className="py-2 px-3">
                                  <Badge tone={r.enabled ? 'active' : 'default'}>
                                    {r.enabled ? 'Enabled' : 'Disabled'}
                                  </Badge>
                                </td>
                                <td className="py-2 px-3 text-right">
                                  <ProviderCostBreakdown
                                    costMicroCentsPer1M={r.providerCostMicroCentsPer1M}
                                    costKnown={r.costKnown}
                                  />
                                </td>
                                <td className="py-2 px-3 text-right">
                                  {routeKnown ? (
                                    <span className="text-slate-200">
                                      {fmtUsd(r.providerCostUsd)}
                                    </span>
                                  ) : (
                                    <span className="text-amber-300 font-semibold">
                                      Cost unknown
                                    </span>
                                  )}
                                </td>
                                <td className="py-2 px-3 text-right">
                                  {!routeKnown ? (
                                    <span className="text-amber-300">—</span>
                                  ) : r.marginUsd !== null ? (
                                    <span
                                      className={
                                        r.marginUsd < 0 ? 'text-rose-300' : 'text-emerald-300'
                                      }
                                    >
                                      {fmtUsd(r.marginUsd)}
                                    </span>
                                  ) : (
                                    <span className="text-slate-500">—</span>
                                  )}
                                </td>
                                <td className="py-2 px-3 text-right">
                                  {!routeKnown ? (
                                    <span className="text-amber-300 font-semibold">
                                      Cost unknown
                                    </span>
                                  ) : r.marginPct !== null ? (
                                    <span className={marginColorClass(r.marginPct)}>
                                      {fmtPct(r.marginPct)}
                                    </span>
                                  ) : (
                                    <span className="text-slate-500">—</span>
                                  )}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  </TableScroll>
                )}
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  )
}
