import { apiUrl } from './config'
import { DEV_MOCK_MODELS } from './devMockFixtures'
import { isDevMockSessionEnabled } from './devMockSession'
import { isModelAvailable, type ModelAvailabilityFields } from './modelAvailability'
import { isValidDiscountPercent } from './modelDiscount'

export interface PublicHostedModel extends ModelAvailabilityFields {
  id: string
  name: string
  description: string | null
  updatedAt: string
  creditChargePer1M: { input: number; output: number; cacheRead: number; cacheWrite: number }
  /** Additive discount percentage (integer 0..100). Missing/undefined means 0. Prices above are already effective. */
  discountPercent?: number
  pricingVersion: number
  contextWindow: number | null
  maxInputTokens?: number | null
  maxOutputTokens?: number | null
  /** From how many input tokens on the maker charges more. Missing if the backend is older. */
  priceStepTokens?: number | null
  capabilities: { reasoning: boolean; image: boolean; tools: boolean }
}

export interface PublicModelCatalog {
  models: PublicHostedModel[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function parseModel(value: unknown): PublicHostedModel | null {
  if (!isRecord(value)) return null
  const charges = value.creditChargePer1M
  const capabilities = value.capabilities
  if (
    typeof value.id !== 'string' ||
    typeof value.name !== 'string' ||
    !(value.description === null || typeof value.description === 'string') ||
    typeof value.updatedAt !== 'string' ||
    !isRecord(charges) ||
    !isFiniteNumber(charges.input) ||
    !isFiniteNumber(charges.output) ||
    !isFiniteNumber(charges.cacheRead) ||
    !isFiniteNumber(charges.cacheWrite) ||
    !(
      value.discountPercent === undefined ||
      value.discountPercent === null ||
      isValidDiscountPercent(value.discountPercent)
    ) ||
    !isFiniteNumber(value.pricingVersion) ||
    !(value.contextWindow === null || isFiniteNumber(value.contextWindow)) ||
    !(
      value.maxInputTokens === undefined ||
      value.maxInputTokens === null ||
      isFiniteNumber(value.maxInputTokens)
    ) ||
    !(
      value.maxOutputTokens === undefined ||
      value.maxOutputTokens === null ||
      isFiniteNumber(value.maxOutputTokens)
    ) ||
    !(
      value.priceStepTokens === undefined ||
      value.priceStepTokens === null ||
      isFiniteNumber(value.priceStepTokens)
    ) ||
    !isRecord(capabilities) ||
    typeof capabilities.reasoning !== 'boolean' ||
    typeof capabilities.image !== 'boolean' ||
    typeof capabilities.tools !== 'boolean'
  ) return null
  return value as unknown as PublicHostedModel
}

/**
 * The size at which Rayu compacts a long chat on this model by itself, or null if
 * that is not known. The rule is the one of the engine: 80% of the window, at most
 * 400K, and below the size from which on the maker charges more. See
 * docs/CONTEXT_COMPACTION.md in rayucode-v2.
 */
export function autoCompactTokens(
  model: Pick<PublicHostedModel, 'contextWindow' | 'maxInputTokens' | 'priceStepTokens'>,
): number | null {
  const window = model.maxInputTokens ?? model.contextWindow
  // Without the last number it could be too high, so rather say nothing.
  if (!window || model.priceStepTokens === undefined) return null
  const size = Math.min(window * 0.8, 400_000)
  const step = model.priceStepTokens
  return step && step < window ? Math.min(size, Math.round((step * 0.9) / 5_000) * 5_000) : size
}

/**
 * Validate the public boundary while preserving the backend's canonical order.
 *
 * Models the payload marks as disabled/unavailable are dropped HERE rather than
 * in each page: every consumer (the catalog table, the model detail pages, the
 * home grid, the sitemap) reads this one parse, so a disabled model cannot leak
 * onto any of them. A malformed entry still throws — only a well-formed model
 * that is explicitly off is filtered out.
 */
export function parsePublicModelCatalog(value: unknown): PublicModelCatalog {
  if (!isRecord(value) || !Array.isArray(value.models)) {
    throw new Error('Invalid model catalog response')
  }
  const models = value.models.map(parseModel)
  if (models.some((model) => model === null)) {
    throw new Error('Invalid model catalog entry')
  }
  return {
    models: (models as PublicHostedModel[]).filter((model) => isModelAvailable(model)),
  }
}

export async function fetchPublicModelCatalog(signal?: AbortSignal): Promise<PublicModelCatalog> {
  if (isDevMockSessionEnabled()) {
    return parsePublicModelCatalog({ models: DEV_MOCK_MODELS })
  }
  const response = await fetch(apiUrl('/models'), { cache: 'no-store', signal })
  if (!response.ok) throw new Error(`Model catalog request failed (${response.status})`)
  return parsePublicModelCatalog(await response.json())
}

/**
 * How long a server render will wait for the backend's catalog before giving up.
 *
 * `/models` and `/models/[modelCode]` are SERVER components: the fetch happens
 * during the render. An unreachable or stalled backend otherwise holds the
 * response open until the CDN in front of us gives up — Cloudflare answers that
 * with a 524 after ~100s, so one sick backend takes the page (and any crawler
 * hitting it) down with it. The call sites already `.catch()` and render an
 * empty catalog, so a timeout degrades to "no models listed" instead.
 */
const CATALOG_TIMEOUT_MS = 5_000

/**
 * Reject a promise that takes too long.
 *
 * Deliberately NOT an AbortSignal: the framework's fetch docs state that passing
 * a signal opts the request OUT of the data cache, which would silently drop the
 * `revalidate: 300` that keeps these indexable pages cheap. Racing the promise
 * bounds the RENDER without changing the caching behaviour.
 */
function withTimeout<T>(promise: Promise<T>, ms: number, what: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${what} timed out after ${ms}ms`)), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

/** Server-side catalog for indexable pages and sitemap; admin changes appear within 5 minutes. */
export async function fetchPublicModelCatalogCached(): Promise<PublicModelCatalog> {
  if (isDevMockSessionEnabled()) {
    return parsePublicModelCatalog({ models: DEV_MOCK_MODELS })
  }
  const response = await withTimeout(
    fetch(apiUrl('/models'), { next: { revalidate: 300 } }),
    CATALOG_TIMEOUT_MS,
    'Model catalog request',
  )
  if (!response.ok) throw new Error(`Model catalog request failed (${response.status})`)
  return parsePublicModelCatalog(await response.json())
}
