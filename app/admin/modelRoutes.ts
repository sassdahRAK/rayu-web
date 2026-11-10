import type { HostedModel, HostedModelRoute, Provider } from './types'

/**
 * Pure model/route helpers shared by the providers page, the cross-provider
 * models page and the add-provider wizard. They were inline in
 * providers/page.tsx; they encode real rules (micro-cent conversion, the route
 * cap, and "unknown cost" being null rather than 0) so they live here where they
 * can be unit-tested and imported without dragging in a page component.
 */

/** A model may have at most this many routes (mirrors the backend limit). */
export const MAX_MODEL_ROUTES = 8

export interface ModelDraft {
  routes: HostedModelRoute[]
  errorMessage: string
  code: string
  codeOverridden: boolean
  label: string
  description: string
  contextWindow: number | null
  creditMultiplier: number
  outputCreditMultiplier: number
  cacheReadCreditMultiplier: number
  cacheWriteCreditMultiplier: number
  supportsReasoning: boolean
  supportsImage: boolean
  supportsTools: boolean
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
    priority: 1,
    enabled: true,
  }
}

export function blankModel(p?: Provider): ModelDraft {
  return {
    routes: p ? [blankRoute(p.id)] : [],
    errorMessage: '',
    code: '',
    codeOverridden: false,
    label: '',
    description: '',
    contextWindow: null,
    creditMultiplier: 1,
    outputCreditMultiplier: 1,
    cacheReadCreditMultiplier: 0.1,
    cacheWriteCreditMultiplier: 1,
    supportsReasoning: p?.supportsReasoning ?? false,
    supportsImage: p?.supportsImage ?? false,
    supportsTools: true,
    subagentTiers: [],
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
    inputCostMicroCentsPer1M: toCost(r.inputCostMicroCentsPer1M),
    outputCostMicroCentsPer1M: toCost(r.outputCostMicroCentsPer1M),
    cacheReadCostMicroCentsPer1M: toCost(r.cacheReadCostMicroCentsPer1M),
    cacheWriteCostMicroCentsPer1M: toCost(r.cacheWriteCostMicroCentsPer1M),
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
      // Same rule as the migration backfill: legacy cents 0 means "never entered".
      inputCostMicroCentsPer1M:
        m.inputPricePer1MCents > 0 ? m.inputPricePer1MCents * 1_000_000 : null,
      outputCostMicroCentsPer1M:
        m.outputPricePer1MCents > 0 ? m.outputPricePer1MCents * 1_000_000 : null,
      cacheReadCostMicroCentsPer1M: null,
      cacheWriteCostMicroCentsPer1M: null,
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
  }
  if (modelEnabled && !routes.some((r) => r.enabled)) {
    return 'An enabled model needs at least one enabled route.'
  }
  return null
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
