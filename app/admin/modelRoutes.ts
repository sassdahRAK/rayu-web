import type { HostedModel, HostedModelFallback, HostedModelRoute, Provider } from './types'
import { applyDiscountPreview, normalizeDiscountPercent } from '@/lib/modelDiscount'

/**
 * Pure model/route helpers shared by the providers page, the cross-provider
 * models page and the add-provider wizard. They were inline in
 * providers/page.tsx; they encode real rules (micro-cent conversion, the route
 * cap, and "unknown cost" being null rather than 0) so they live here where they
 * can be unit-tested and imported without dragging in a page component.
 */

/** A model may have at most this many routes (mirrors the backend limit). */
export const MAX_MODEL_ROUTES = 8

/** A model may have at most this many Tier 3 fallback models (mirrors the backend limit). */
export const MAX_MODEL_FALLBACKS = 5

/** The reference agentic turn used by the backend/gateway pricing reconciliation surface. */
export const REF_FRESH_TOKENS = 20_000
export const REF_CACHE_HIT_TOKENS = 80_000
export const REF_OUTPUT_TOKENS = 2_000
export const SEED_BASELINE_CREDITS_PER_1M = 1_000
export const DEFAULT_CACHE_READ_RATIO = 0.1

export interface ModelCreditPrice {
  inputCreditsPer1M: number
  outputCreditsPer1M: number
  cacheReadCreditsPer1M: number
  cacheWriteCreditsPer1M: number
}

export interface ModelDraft extends ModelCreditPrice {
  discountPercent: number
  routes: HostedModelRoute[]
  fallbacks: HostedModelFallback[]
  errorMessage: string
  code: string
  codeOverridden: boolean
  label: string
  description: string
  contextWindow: number | null
  maxInputTokens: number | null
  maxOutputTokens: number | null
  /**
   * Undefined if the backend did not send it, because it is older. Then it is not
   * sent back either: such a backend refuses a model with a field it does not know.
   */
  priceStepTokens?: number | null
  supportsReasoning: boolean
  supportsImage: boolean
  supportsTools: boolean
  /** When true, new sessions rotate across all eligible keys in provider priority order. Undefined leaves unchanged on PATCH. */
  providerFusion?: boolean
  accessMode: 'public' | 'restricted'
  modelType: 'general' | 'assignment'
  identityVerificationMode: 'none' | 'optional' | 'required'
  requestable: boolean
  policyId: number | null
  subagentTiers: string[]
}

export function blankRoute(providerId: number): HostedModelRoute {
  return {
    id: 0,
    providerId,
    upstreamModelId: '',
    inputCostMicroCentsPer1M: null,
    outputCostMicroCentsPer1M: null,
    cacheReadCostMicroCentsPer1M: null,
    cacheWriteCostMicroCentsPer1M: null,
    inputCreditsPer1M: null,
    outputCreditsPer1M: null,
    cacheReadCreditsPer1M: null,
    cacheWriteCreditsPer1M: null,
    priority: 1,
    enabled: true,
  }
}

export function blankModel(p?: Provider): ModelDraft {
  return {
    routes: p ? [blankRoute(p.id)] : [],
    fallbacks: [],
    errorMessage: '',
    code: '',
    codeOverridden: false,
    label: '',
    description: '',
    contextWindow: null,
    maxInputTokens: null,
    maxOutputTokens: null,
    inputCreditsPer1M: 1000,
    outputCreditsPer1M: 1000,
    cacheReadCreditsPer1M: 100,
    cacheWriteCreditsPer1M: 1000,
    discountPercent: 0,
    supportsReasoning: p?.supportsReasoning ?? false,
    supportsImage: p?.supportsImage ?? false,
    supportsTools: true,
    providerFusion: false,
    accessMode: 'public',
    modelType: 'general',
    identityVerificationMode: 'none',
    requestable: false,
    policyId: null,
    subagentTiers: [],
  }
}

/**
 * Resolves a model's authoritative 4-bucket customer credit price (credits per 1M),
 * preferring the two-layer `*CreditsPer1M` columns and falling back to legacy
 * `*CreditMultiplier * baseline` only when the two-layer columns are absent.
 */
export function resolveModelCreditPrice(
  m: Pick<
    HostedModel,
    | 'inputCreditsPer1M'
    | 'outputCreditsPer1M'
    | 'cacheReadCreditsPer1M'
    | 'cacheWriteCreditsPer1M'
    | 'creditMultiplier'
    | 'outputCreditMultiplier'
    | 'cacheReadCreditMultiplier'
    | 'cacheWriteCreditMultiplier'
  >,
  baselineCreditsPer1M = SEED_BASELINE_CREDITS_PER_1M,
): ModelCreditPrice {
  const b = baselineCreditsPer1M > 0 ? baselineCreditsPer1M : SEED_BASELINE_CREDITS_PER_1M
  const hasTwoLayer =
    typeof m.inputCreditsPer1M === 'number' &&
    Number.isFinite(m.inputCreditsPer1M) &&
    m.inputCreditsPer1M > 0
  if (hasTwoLayer) {
    const input = m.inputCreditsPer1M!
    const output =
      typeof m.outputCreditsPer1M === 'number' && m.outputCreditsPer1M > 0
        ? m.outputCreditsPer1M
        : input
    const cacheRead =
      typeof m.cacheReadCreditsPer1M === 'number' && m.cacheReadCreditsPer1M >= 0
        ? m.cacheReadCreditsPer1M
        : input * DEFAULT_CACHE_READ_RATIO
    const cacheWrite = input
    return {
      inputCreditsPer1M: input,
      outputCreditsPer1M: output,
      cacheReadCreditsPer1M: cacheRead,
      cacheWriteCreditsPer1M: cacheWrite,
    }
  }
  const input = Math.max(0, (m.creditMultiplier ?? 1) * b)
  const output =
    (m.outputCreditMultiplier ?? 0) > 0 ? (m.outputCreditMultiplier ?? 1) * b : input
  const cacheRead =
    m.cacheReadCreditMultiplier != null && m.cacheReadCreditMultiplier >= 0
      ? m.cacheReadCreditMultiplier * b
      : input * DEFAULT_CACHE_READ_RATIO
  const cacheWrite = input
  return {
    inputCreditsPer1M: input,
    outputCreditsPer1M: output,
    cacheReadCreditsPer1M: cacheRead,
    cacheWriteCreditsPer1M: cacheWrite,
  }
}

/**
 * Resolves a model's parent credit price for route previews while preserving
 * modern two-layer sentinel markers (`outputCreditsPer1M <= 0`,
 * `cacheReadCreditsPer1M < 0`) so `resolveRouteCreditPrice` applies them
 * against an overridden route input. Legacy multiplier-only rows match
 * `resolveModelCreditPrice` unchanged.
 */
export function modelCreditPriceForRoutes(
  m: Pick<
    HostedModel,
    | 'inputCreditsPer1M'
    | 'outputCreditsPer1M'
    | 'cacheReadCreditsPer1M'
    | 'cacheWriteCreditsPer1M'
    | 'creditMultiplier'
    | 'outputCreditMultiplier'
    | 'cacheReadCreditMultiplier'
    | 'cacheWriteCreditMultiplier'
  >,
  baselineCreditsPer1M = SEED_BASELINE_CREDITS_PER_1M,
): ModelCreditPrice {
  const resolved = resolveModelCreditPrice(m, baselineCreditsPer1M)
  const hasTwoLayer =
    typeof m.inputCreditsPer1M === 'number' &&
    Number.isFinite(m.inputCreditsPer1M) &&
    m.inputCreditsPer1M > 0
  if (!hasTwoLayer) return resolved
  return {
    ...resolved,
    outputCreditsPer1M:
      typeof m.outputCreditsPer1M === 'number' &&
      Number.isFinite(m.outputCreditsPer1M) &&
      m.outputCreditsPer1M <= 0
        ? m.outputCreditsPer1M
        : resolved.outputCreditsPer1M,
    cacheReadCreditsPer1M:
      typeof m.cacheReadCreditsPer1M === 'number' &&
      Number.isFinite(m.cacheReadCreditsPer1M) &&
      m.cacheReadCreditsPer1M < 0
        ? m.cacheReadCreditsPer1M
        : resolved.cacheReadCreditsPer1M,
  }
}

export function draftCode(d: ModelDraft): string {
  return (d.codeOverridden ? d.code : codeFromModelId(primaryUpstreamId(d.routes))).trim()
}

/** Routes ordered by priority (the API already orders them; sort defensively). */
export function orderedRoutes(routes: HostedModelRoute[]): HostedModelRoute[] {
  return [...routes].sort((a, b) => a.priority - b.priority)
}

/**
 * The backend serializes BigInt cost columns as strings (bigint-json.ts), so parse
 * them explicitly on read; micro-cent costs stay far below 2^53.
 */
export function toCost(v: unknown): number | null {
  if (v == null || v === '') return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

export function normalizeRoute(r: HostedModelRoute): HostedModelRoute {
  return {
    ...r,
    providerName: r.providerName ?? r.provider?.name,
    providerLabel: r.providerLabel ?? r.provider?.label,
    inputCostMicroCentsPer1M: toCost(r.inputCostMicroCentsPer1M),
    outputCostMicroCentsPer1M: toCost(r.outputCostMicroCentsPer1M),
    cacheReadCostMicroCentsPer1M: toCost(r.cacheReadCostMicroCentsPer1M),
    cacheWriteCostMicroCentsPer1M: toCost(r.cacheWriteCostMicroCentsPer1M),
    inputCreditsPer1M: toCost(r.inputCreditsPer1M),
    outputCreditsPer1M: toCost(r.outputCreditsPer1M),
    cacheReadCreditsPer1M: toCost(r.cacheReadCreditsPer1M),
    cacheWriteCreditsPer1M: toCost(r.cacheWriteCreditsPer1M),
  }
}

/** The primary route's upstream id, used for the derived Rayu code. */
export function primaryUpstreamId(routes: HostedModelRoute[]): string {
  return orderedRoutes(routes)[0]?.upstreamModelId ?? ''
}

/**
 * The editor view of a model's routes. Older backends return no `routes`; in that
 * case synthesize the single route the legacy provider/upstream/cost columns
 * describe, exactly as the gateway does. The legacy provider cost is cents per
 * 1M, so ×1e6 converts it to micro-cents.
 */
export function modelRoutes(m: HostedModel): HostedModelRoute[] {
  if (m.routes && m.routes.length > 0) return orderedRoutes(m.routes.map(normalizeRoute))
  return [
    {
      id: 0,
      providerId: m.providerId,
      providerName: m.provider?.name,
      providerLabel: m.provider?.label,
      upstreamModelId: m.upstreamModelId,
      // Prefer micro-cents columns when present; otherwise legacy cents 0 means "never entered".
      inputCostMicroCentsPer1M:
        toCost(m.inputCostMicroCentsPer1M) ??
        (m.inputPricePer1MCents > 0 ? m.inputPricePer1MCents * 1_000_000 : null),
      outputCostMicroCentsPer1M:
        toCost(m.outputCostMicroCentsPer1M) ??
        (m.outputPricePer1MCents > 0 ? m.outputPricePer1MCents * 1_000_000 : null),
      cacheReadCostMicroCentsPer1M: toCost(m.cacheReadCostMicroCentsPer1M),
      cacheWriteCostMicroCentsPer1M: toCost(m.cacheWriteCostMicroCentsPer1M),
      inputCreditsPer1M: null,
      outputCreditsPer1M: null,
      cacheReadCreditsPer1M: null,
      cacheWriteCreditsPer1M: null,
      priority: 1,
      enabled: true,
    },
  ]
}

/** The provider a model is grouped under: its lowest-priority route's provider. */
export function primaryProviderId(m: HostedModel): number {
  if (!m.routes || m.routes.length === 0) return m.providerId
  return m.routes.reduce((best, r) => (r.priority < best.priority ? r : best)).providerId
}

/**
 * Declarative route body. Array order is priority, so `priority` is not sent.
 * Costs are whole micro-cents; a null cache bucket means "unknown", which the
 * backend preserves rather than treating as free.
 */
export function routesPayload(routes: HostedModelRoute[]) {
  return orderedRoutes(routes).map((r) => ({
    ...(r.id > 0 ? { id: r.id } : {}),
    providerId: r.providerId,
    upstreamModelId: r.upstreamModelId.trim(),
    inputCostMicroCentsPer1M:
      r.inputCostMicroCentsPer1M == null ? null : Math.round(r.inputCostMicroCentsPer1M),
    outputCostMicroCentsPer1M:
      r.outputCostMicroCentsPer1M == null ? null : Math.round(r.outputCostMicroCentsPer1M),
    cacheReadCostMicroCentsPer1M:
      r.cacheReadCostMicroCentsPer1M == null ? null : Math.round(r.cacheReadCostMicroCentsPer1M),
    cacheWriteCostMicroCentsPer1M:
      r.cacheWriteCostMicroCentsPer1M == null ? null : Math.round(r.cacheWriteCostMicroCentsPer1M),
    inputCreditsPer1M: r.inputCreditsPer1M == null ? null : r.inputCreditsPer1M,
    outputCreditsPer1M: r.outputCreditsPer1M == null ? null : r.outputCreditsPer1M,
    cacheReadCreditsPer1M: r.cacheReadCreditsPer1M == null ? null : r.cacheReadCreditsPer1M,
    cacheWriteCreditsPer1M: null,
    enabled: r.enabled,
  }))
}

/** Mirrors the backend's route rules so the page fails fast, before the request. */
export function validateRoutes(
  routes: HostedModelRoute[],
  modelEnabled: boolean,
): string | null {
  if (routes.length === 0) return 'Add at least one route.'
  if (routes.length > MAX_MODEL_ROUTES)
    return `A model supports at most ${MAX_MODEL_ROUTES} routes.`
  const seen = new Set<string>()
  for (const r of routes) {
    if (!r.providerId) return 'Choose a provider for every route.'
    const upstream = r.upstreamModelId.trim()
    if (!upstream) return 'Enter an upstream model id for every route.'
    const key = `${r.providerId}::${upstream}`
    if (seen.has(key)) return 'Each provider and upstream model id pair can appear only once.'
    seen.add(key)
    if (
      r.cacheReadCreditsPer1M != null &&
      r.inputCreditsPer1M != null &&
      r.cacheReadCreditsPer1M > r.inputCreditsPer1M
    ) {
      return `Route ${r.priority || 1}: cache-read credits (${r.cacheReadCreditsPer1M}) cannot exceed input credits (${r.inputCreditsPer1M}).`
    }
  }
  if (modelEnabled && !routes.some((r) => r.enabled)) {
    return 'An enabled model needs at least one enabled route.'
  }
  return null
}

/** Fallback models ordered by priority ascending (tie-broken by id). */
export function orderedFallbacks(fallbacks: HostedModelFallback[]): HostedModelFallback[] {
  return [...fallbacks].sort((a, b) => a.priority - b.priority || a.id - b.id)
}

/** Editor view of a model's Tier 3 fallbacks. */
export function modelFallbacks(m: HostedModel): HostedModelFallback[] {
  if (!m.fallbacks || m.fallbacks.length === 0) return []
  return orderedFallbacks(m.fallbacks)
}

/** Declarative fallback list sent on POST/PATCH /admin/models (array order is priority). */
export function fallbacksPayload(fallbacks: HostedModelFallback[]) {
  return orderedFallbacks(fallbacks)
    .map((f) => ({
      fallbackModelCode: f.fallbackModelCode.trim(),
      enabled: f.enabled !== false,
    }))
    .filter((f) => f.fallbackModelCode.length > 0)
}

/** Whether `m` is eligible as a Tier 3 fallback target (public, no mandatory policy). */
export function isEligibleFallbackModel(m: HostedModel): boolean {
  if (m.modelType === 'assignment' || m.accessMode === 'restricted') return false
  if (m.policy?.isActive && m.policy?.requiresPolicyAcceptance) return false
  return true
}

/** Eligible fallback targets for `sourceCode`, excluding self and already-selected targets. */
export function eligibleFallbackTargets(
  sourceCode: string,
  allModels: HostedModel[],
  excludeCodes: Set<string>,
): HostedModel[] {
  const self = sourceCode.trim().toLowerCase()
  const excluded = new Set(Array.from(excludeCodes, (c) => c.trim().toLowerCase()))
  return allModels.filter((m) => {
    const code = m.code.trim().toLowerCase()
    return code !== self && !excluded.has(code) && isEligibleFallbackModel(m)
  })
}

/** Capability parity and enablement hints shown inline next to a configured fallback. */
export function fallbackParityWarnings(
  primary: Pick<ModelDraft, 'supportsImage' | 'supportsReasoning' | 'supportsTools'>,
  target:
    | Pick<HostedModel, 'enabled' | 'supportsImage' | 'supportsReasoning' | 'supportsTools'>
    | undefined,
): string[] {
  if (!target) return []
  const warnings: string[] = []
  if (!target.enabled) {
    warnings.push('Target model is currently disabled — skipped until enabled.')
  }
  const missing: string[] = []
  if (primary.supportsImage && !target.supportsImage) missing.push('image input')
  if (primary.supportsTools && !target.supportsTools) missing.push('tools')
  if (primary.supportsReasoning && !target.supportsReasoning) missing.push('thinking')
  if (missing.length > 0) {
    warnings.push(
      `Lacks ${missing.join(', ')} — requests using ${missing.length === 1 ? 'that capability' : 'those capabilities'} will skip this fallback.`,
    )
  }
  return warnings
}

/** Mirrors backend fallback validation so the editor fails fast before saving. */
export function validateFallbacks(
  sourceCode: string,
  fallbacks: HostedModelFallback[],
): string | null {
  if (fallbacks.length > MAX_MODEL_FALLBACKS) {
    return `A model supports at most ${MAX_MODEL_FALLBACKS} fallback models.`
  }
  const self = sourceCode.trim().toLowerCase()
  const seen = new Set<string>()
  for (const f of fallbacks) {
    const raw = f.fallbackModelCode.trim()
    if (!raw) return 'Choose a target model for every fallback row.'
    const norm = raw.toLowerCase()
    if (self && norm === self) return 'A model cannot fall back to itself.'
    if (seen.has(norm)) return `Fallback model "${raw}" is listed more than once.`
    seen.add(norm)
  }
  return null
}

export interface TokenLimitValidation {
  contextError: string | null
  maxInputError: string | null
  maxOutputError: string | null
  priceStepError: string | null
  error: string | null
}

/**
 * Mirrors backend token-limit bounds and cross-field rules so the editor gives
 * immediate feedback before calling POST/PATCH /admin/models.
 */
export function validateTokenLimits(limits: {
  contextWindow: number | null
  maxInputTokens: number | null
  maxOutputTokens: number | null
  priceStepTokens?: number | null
}): TokenLimitValidation {
  const { contextWindow, maxInputTokens, maxOutputTokens, priceStepTokens } = limits
  let contextError: string | null = null
  let maxInputError: string | null = null
  let maxOutputError: string | null = null
  let priceStepError: string | null = null

  if (contextWindow != null && (contextWindow < 1000 || contextWindow > 20_000_000)) {
    contextError = 'Must be between 1K and 20M tokens.'
  }
  if (maxInputTokens != null) {
    if (maxInputTokens < 1000 || maxInputTokens > 20_000_000) {
      maxInputError = 'Must be between 1K and 20M tokens.'
    } else if (contextWindow != null && maxInputTokens > contextWindow) {
      maxInputError = 'Cannot exceed context window.'
    }
  }
  if (maxOutputTokens != null) {
    if (maxOutputTokens < 256 || maxOutputTokens > 2_000_000) {
      maxOutputError = 'Must be between 256 and 2M tokens.'
    } else if (contextWindow != null && maxOutputTokens > contextWindow) {
      maxOutputError = 'Cannot exceed context window.'
    }
  }
  // It may be larger than the window. That says the model never costs more here.
  if (priceStepTokens != null && (priceStepTokens < 1000 || priceStepTokens > 20_000_000)) {
    priceStepError = 'Must be between 1K and 20M tokens.'
  }

  return {
    contextError,
    maxInputError,
    maxOutputError,
    priceStepError,
    error: contextError ?? maxInputError ?? maxOutputError ?? priceStepError,
  }
}

/** What models.dev lists for a model. Null where it says nothing. */
export interface ModelFacts {
  name: string
  /** `provider/model` of the maker, or null if only other providers list the model. */
  maker: string | null
  contextWindow: number | null
  maxInputTokens: number | null
  maxOutputTokens: number | null
  priceStepTokens: number | null
}

/** One line to read before taking the numbers over. */
export function modelFactsText(facts: ModelFacts, size: (tokens: number) => string): string {
  const parts = [
    facts.contextWindow && `window ${size(facts.contextWindow)}`,
    facts.maxInputTokens && `max input ${size(facts.maxInputTokens)}`,
    facts.maxOutputTokens && `max output ${size(facts.maxOutputTokens)}`,
    facts.priceStepTokens ? `costs more above ${size(facts.priceStepTokens)}` : 'one price for every size',
  ].filter(Boolean)
  return `${facts.name}: ${parts.join(', ')}${facts.maker ? '' : ' (from resellers)'}`
}

/** Takes the numbers over. What the list does not say stays as it is. */
export function withModelFacts(draft: ModelDraft, facts: ModelFacts): ModelDraft {
  return {
    ...draft,
    contextWindow: facts.contextWindow ?? draft.contextWindow,
    maxInputTokens: facts.maxInputTokens ?? draft.maxInputTokens,
    maxOutputTokens: facts.maxOutputTokens ?? draft.maxOutputTokens,
    priceStepTokens: facts.priceStepTokens ?? draft.priceStepTokens,
  }
}

/** Whether a route defines its own per-route customer credit price override. */
export function routeHasCreditOverride(r: HostedModelRoute): boolean {
  return (
    r.inputCreditsPer1M != null ||
    r.outputCreditsPer1M != null ||
    r.cacheReadCreditsPer1M != null
  )
}

/**
 * Effective 3-rate customer credit price for a route, matching the gateway's
 * `resolve_route_price_and_rates` + `resolve_rates`:
 * - Omitted or negative route fields inherit the parent model's raw value.
 * - Explicit parent `cacheReadCreditsPer1M` (including 0) is inherited even
 *   when the route overrides `inputCreditsPer1M`.
 * - A negative `cacheReadCreditsPer1M` sentinel after inheritance falls back to
 *   10% of the effective route input.
 * - `cacheWriteCreditsPer1M` always mirrors effective input.
 */
export function resolveRouteCreditPrice(
  r: HostedModelRoute,
  modelPrice: ModelCreditPrice,
): ModelCreditPrice & { hasOverride: boolean } {
  const hasOverride = routeHasCreditOverride(r)
  const rawInput =
    r.inputCreditsPer1M != null && r.inputCreditsPer1M >= 0
      ? r.inputCreditsPer1M
      : modelPrice.inputCreditsPer1M
  const input = rawInput < 0 ? 0 : rawInput

  const rawOutput =
    r.outputCreditsPer1M != null && r.outputCreditsPer1M >= 0
      ? r.outputCreditsPer1M
      : modelPrice.outputCreditsPer1M
  const output = rawOutput <= 0 ? input : rawOutput

  const rawCacheRead =
    r.cacheReadCreditsPer1M != null && r.cacheReadCreditsPer1M >= 0
      ? r.cacheReadCreditsPer1M
      : modelPrice.cacheReadCreditsPer1M
  const cacheRead =
    rawCacheRead < 0 ? input * DEFAULT_CACHE_READ_RATIO : rawCacheRead

  const cacheWrite = input
  return {
    inputCreditsPer1M: input,
    outputCreditsPer1M: output,
    cacheReadCreditsPer1M: cacheRead,
    cacheWriteCreditsPer1M: cacheWrite,
    hasOverride,
  }
}

export interface RouteEconomicsPreview {
  costKnown: boolean
  hasCreditOverride: boolean
  discountPercent: number
  baseCredits: ModelCreditPrice
  effectiveCredits: ModelCreditPrice
  inputUsdPer1M: number | null
  outputUsdPer1M: number | null
  cacheReadUsdPer1M: number | null
  cacheWriteUsdPer1M: number | null
  refTurnCredits: number
  refTurnRevenueUsd: number | null
  refTurnCostUsd: number | null
  refTurnMarginUsd: number | null
  refTurnMarginPct: number | null
}

/**
 * Computes exact reference-turn (20K fresh + 80K cached + 2K output) economics
 * for ONE route, mirroring the backend's `referenceTurnEconomics` in `admin.service.ts`.
 *
 * When `discountPercent` is > 0, it is applied ONCE after route credit overrides
 * and BEFORE rounding; upstream provider costs remain unchanged.
 *
 * Unknown cache-read / cache-write costs fall back pessimistically to the input cost
 * (the exact gateway `ProviderCost::cache_read_or_input` rule).
 */
export function computeRouteEconomics(
  route: HostedModelRoute,
  modelPrice: ModelCreditPrice,
  creditsPerDollar: number,
  baselineCreditsPer1M = SEED_BASELINE_CREDITS_PER_1M,
  discountPercent = 0,
): RouteEconomicsPreview {
  const { hasOverride, ...baseCredits } = resolveRouteCreditPrice(route, modelPrice)
  const discount = normalizeDiscountPercent(discountPercent)
  const eff: ModelCreditPrice = {
    inputCreditsPer1M: applyDiscountPreview(baseCredits.inputCreditsPer1M, discount),
    outputCreditsPer1M: applyDiscountPreview(baseCredits.outputCreditsPer1M, discount),
    cacheReadCreditsPer1M: applyDiscountPreview(baseCredits.cacheReadCreditsPer1M, discount),
    cacheWriteCreditsPer1M: applyDiscountPreview(baseCredits.cacheWriteCreditsPer1M, discount),
  }
  const b = baselineCreditsPer1M > 0 ? baselineCreditsPer1M : SEED_BASELINE_CREDITS_PER_1M
  const tpc = b > 0 ? Math.round(1_000_000 / b) : 1_000
  const billableTokens = Math.round(
    REF_FRESH_TOKENS * (eff.inputCreditsPer1M / b) +
      REF_CACHE_HIT_TOKENS * (eff.cacheReadCreditsPer1M / b) +
      REF_OUTPUT_TOKENS * (eff.outputCreditsPer1M / b),
  )
  const refTurnCredits = tpc > 0 ? billableTokens / tpc : billableTokens
  const refTurnRevenueUsd = creditsPerDollar > 0 ? refTurnCredits / creditsPerDollar : null

  const inMicro = route.inputCostMicroCentsPer1M
  const outMicro = route.outputCostMicroCentsPer1M
  const crMicro = route.cacheReadCostMicroCentsPer1M
  const cwMicro = route.cacheWriteCostMicroCentsPer1M
  const costKnown = inMicro != null || outMicro != null

  if (!costKnown) {
    return {
      costKnown: false,
      hasCreditOverride: hasOverride,
      discountPercent: discount,
      baseCredits,
      effectiveCredits: eff,
      inputUsdPer1M: null,
      outputUsdPer1M: null,
      cacheReadUsdPer1M: null,
      cacheWriteUsdPer1M: null,
      refTurnCredits,
      refTurnRevenueUsd,
      refTurnCostUsd: null,
      refTurnMarginUsd: null,
      refTurnMarginPct: null,
    }
  }

  const effInMicro = inMicro ?? 0
  const effOutMicro = outMicro ?? 0
  const effCrMicro = crMicro ?? effInMicro
  const effCwMicro = cwMicro ?? effInMicro

  const costMicroCents =
    (REF_FRESH_TOKENS / 1e6) * effInMicro +
    (REF_CACHE_HIT_TOKENS / 1e6) * effCrMicro +
    (REF_OUTPUT_TOKENS / 1e6) * effOutMicro
  const refTurnCostUsd = costMicroCents / MICRO_CENTS_PER_USD
  const refTurnMarginUsd =
    refTurnRevenueUsd !== null ? refTurnRevenueUsd - refTurnCostUsd : null
  const refTurnMarginPct =
    refTurnRevenueUsd !== null && refTurnRevenueUsd > 0
      ? ((refTurnRevenueUsd - refTurnCostUsd) / refTurnRevenueUsd) * 100
      : null

  return {
    costKnown: true,
    hasCreditOverride: hasOverride,
    discountPercent: discount,
    baseCredits,
    effectiveCredits: eff,
    inputUsdPer1M: inMicro != null ? inMicro / MICRO_CENTS_PER_USD : null,
    outputUsdPer1M: outMicro != null ? outMicro / MICRO_CENTS_PER_USD : null,
    cacheReadUsdPer1M: crMicro != null ? crMicro / MICRO_CENTS_PER_USD : null,
    cacheWriteUsdPer1M: cwMicro != null ? cwMicro / MICRO_CENTS_PER_USD : null,
    refTurnCredits,
    refTurnRevenueUsd,
    refTurnCostUsd,
    refTurnMarginUsd,
    refTurnMarginPct,
  }
}

/**
 * Calculates the 4-bucket customer credit price (credits per 1M tokens) needed to
 * achieve `targetMarginPct` (e.g. 50% margin -> revenue = cost / (1 - 0.50)) against
 * either the worst enabled route (most expensive bucket-by-bucket) or the primary route.
 */
export function calculateSafeCreditsFromRoutes(
  routes: HostedModelRoute[],
  opts: {
    creditsPerDollar: number
    targetMarginPct: number
    basis: 'worst' | 'primary'
  },
): ModelCreditPrice | null {
  const { creditsPerDollar, targetMarginPct, basis } = opts
  if (creditsPerDollar <= 0) return null
  const clampedMargin = Math.min(95, Math.max(0, targetMarginPct))
  const marginDivisor = 1 - clampedMargin / 100

  const candidates =
    basis === 'primary'
      ? [orderedRoutes(routes).find((r) => r.enabled) ?? orderedRoutes(routes)[0]].filter(
          (r): r is HostedModelRoute => Boolean(r),
        )
      : routes.filter((r) => r.enabled)

  const priced = candidates.filter(
    (r) => r.inputCostMicroCentsPer1M != null || r.outputCostMicroCentsPer1M != null,
  )
  if (priced.length === 0) return null

  let maxInMicro = 0
  let maxOutMicro = 0
  let maxCrMicro: number | null = null
  let maxCwMicro: number | null = null

  for (const r of priced) {
    const inM = r.inputCostMicroCentsPer1M ?? 0
    const outM = r.outputCostMicroCentsPer1M ?? inM
    if (inM > maxInMicro) maxInMicro = inM
    if (outM > maxOutMicro) maxOutMicro = outM
    if (r.cacheReadCostMicroCentsPer1M != null) {
      maxCrMicro =
        maxCrMicro == null
          ? r.cacheReadCostMicroCentsPer1M
          : Math.max(maxCrMicro, r.cacheReadCostMicroCentsPer1M)
    }
    if (r.cacheWriteCostMicroCentsPer1M != null) {
      maxCwMicro =
        maxCwMicro == null
          ? r.cacheWriteCostMicroCentsPer1M
          : Math.max(maxCwMicro, r.cacheWriteCostMicroCentsPer1M)
    }
  }

  const microToCredits = (micro: number) => {
    const usd = micro / MICRO_CENTS_PER_USD
    const targetRevenueUsd = usd / marginDivisor
    return Math.ceil(targetRevenueUsd * creditsPerDollar)
  }

  const inputCreditsPer1M = Math.max(1, microToCredits(maxInMicro))
  const outputCreditsPer1M = Math.max(1, microToCredits(maxOutMicro))
  const rawCacheRead =
    maxCrMicro != null
      ? microToCredits(maxCrMicro)
      : Math.round(inputCreditsPer1M * DEFAULT_CACHE_READ_RATIO)
  const cacheReadCreditsPer1M = Math.min(inputCreditsPer1M, Math.max(0, rawCacheRead))
  const cacheWriteCreditsPer1M =
    maxCwMicro != null ? Math.max(1, microToCredits(maxCwMicro)) : inputCreditsPer1M

  return {
    inputCreditsPer1M,
    outputCreditsPer1M,
    cacheReadCreditsPer1M,
    cacheWriteCreditsPer1M,
  }
}

export function codeFromModelId(modelId: string): string {
  return modelId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
}

// Provider buy prices are stored as MICRO-cents per 1M tokens (1 µ¢ = 1e-6
// cent = 1e-8 USD). Same conversion as the media catalogs, so an operator types
// dollars, never millions of micro-cents.
export const MICRO_CENTS_PER_USD = 1e8

/** Dollars text → whole micro-cents. Null when blank (bucket not set). */
export function usdTextToMicroCents(text: string): number | null {
  const trimmed = text.trim()
  if (trimmed === '') return null
  const usd = Number(trimmed)
  if (!Number.isFinite(usd)) return null
  return Math.round(usd * MICRO_CENTS_PER_USD)
}

/** Micro-cents → plain dollars text for a form field (0 → '0'). */
export function microCentsToUsdText(microCents: number): string {
  if (!microCents) return '0'
  return String(microCents / MICRO_CENTS_PER_USD)
}

/**
 * How many of a provider's routes the catalog uses. The providers page hides
 * Delete when this is non-zero so the backend's 409 becomes unreachable from the
 * UI. It counts ROUTES, not models: with multi-route a provider can serve only as
 * a fallback and still own zero models while being impossible to delete.
 */
export function routesUsingProvider(models: HostedModel[], providerId: number): number {
  let count = 0
  for (const m of models) {
    for (const r of modelRoutes(m)) {
      if (r.providerId === providerId) count += 1
    }
  }
  return count
}

/**
 * Models a provider participates in at all — as primary or as any fallback —
 * ordered so the provider's own primary models come first. A fallback-only
 * provider therefore shows the traffic it actually serves instead of "0 models".
 */
export function modelsServedBy(models: HostedModel[], providerId: number): HostedModel[] {
  const mine: HostedModel[] = []
  const fallback: HostedModel[] = []
  for (const m of models) {
    if (primaryProviderId(m) === providerId) mine.push(m)
    else if (modelRoutes(m).some((r) => r.providerId === providerId)) fallback.push(m)
  }
  return [...mine, ...fallback]
}

/**
 * Routes that claim the SAME upstream model id across providers of DIFFERENT wire
 * formats. Usually a copy-paste: the admin pasted Kiro's `claude-opus-5.5` onto an
 * OpenRouter route, where the model is named `anthropic/claude-opus-4.6`.
 *
 * Deliberately narrow — two providers that speak the same format legitimately share
 * an upstream id all the time (two OpenAI-compatible hosts both serving
 * `deepseek-v4-pro`), so that case never warns. Advisory only: the post-save probe is
 * what actually proves a route, and this never blocks a save.
 */
export function duplicateUpstreamIds(
  routes: HostedModelRoute[],
  providers: Provider[],
): Array<{ upstreamModelId: string; routeLabels: string[] }> {
  const formatOf = new Map(providers.map((p) => [p.id, p.format]))
  const byId = new Map<string, HostedModelRoute[]>()
  routes.forEach((r) => {
    const id = r.upstreamModelId.trim()
    if (!id || !r.enabled) return
    byId.set(id, [...(byId.get(id) ?? []), r])
  })

  const out: Array<{ upstreamModelId: string; routeLabels: string[] }> = []
  for (const [upstreamModelId, group] of byId) {
    if (group.length < 2) continue
    const formats = new Set(group.map((r) => formatOf.get(r.providerId) ?? ''))
    if (formats.size < 2) continue
    out.push({
      upstreamModelId,
      routeLabels: group
        .sort((a, b) => a.priority - b.priority)
        .map((r, i) => `route ${r.priority || i + 1}`),
    })
  }
  return out
}
