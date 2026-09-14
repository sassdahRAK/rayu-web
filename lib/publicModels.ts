import { apiUrl } from './config'

export interface PublicHostedModel {
  id: string
  name: string
  description: string | null
  updatedAt: string
  creditChargePer1M: { input: number; output: number; cacheRead: number; cacheWrite: number }
  pricingVersion: number
  contextWindow: number | null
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
    !isFiniteNumber(value.pricingVersion) ||
    !(value.contextWindow === null || isFiniteNumber(value.contextWindow)) ||
    !isRecord(capabilities) ||
    typeof capabilities.reasoning !== 'boolean' ||
    typeof capabilities.image !== 'boolean' ||
    typeof capabilities.tools !== 'boolean'
  ) return null
  return value as unknown as PublicHostedModel
}

/** Validate the public boundary while preserving the backend's canonical order. */
export function parsePublicModelCatalog(value: unknown): PublicModelCatalog {
  if (!isRecord(value) || !Array.isArray(value.models)) {
    throw new Error('Invalid model catalog response')
  }
  const models = value.models.map(parseModel)
  if (models.some((model) => model === null)) {
    throw new Error('Invalid model catalog entry')
  }
  return { models: models as PublicHostedModel[] }
}

export async function fetchPublicModelCatalog(signal?: AbortSignal): Promise<PublicModelCatalog> {
  const response = await fetch(apiUrl('/models'), { cache: 'no-store', signal })
  if (!response.ok) throw new Error(`Model catalog request failed (${response.status})`)
  return parsePublicModelCatalog(await response.json())
}

/** Server-side catalog for indexable pages and sitemap; admin changes appear within 5 minutes. */
export async function fetchPublicModelCatalogCached(): Promise<PublicModelCatalog> {
  const response = await fetch(apiUrl('/models'), { next: { revalidate: 300 } })
  if (!response.ok) throw new Error(`Model catalog request failed (${response.status})`)
  return parsePublicModelCatalog(await response.json())
}
