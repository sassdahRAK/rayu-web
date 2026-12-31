import { apiUrl } from './config'
import { DEV_MOCK_PLANS } from './devMockFixtures'
import { isDevMockSessionEnabled } from './devMockSession'
import { fetchPublicPlanSettings, normalizePublicPlans, type Plan, type PublicPaygInfo } from './plans'
import { fetchPublicModelCatalogCached, type PublicHostedModel } from './publicModels'

/** What changes without a new version of the site. `null` means that it cannot be read right now. */
export interface PublicFacts {
  plans: Plan[] | null
  payg: PublicPaygInfo | null
  models: PublicHostedModel[] | null
}

const TIMEOUT_MS = 5_000

/** A slow or broken backend must not hold the page back, or take it down. */
async function orNull<T>(load: Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const tooLate = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), TIMEOUT_MS)
  })
  try {
    return await Promise.race([load, tooLate])
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/**
 * For pages that are made again every few minutes: when the backend is down, they
 * must not lose their prices. An error makes Next go on with the last good version
 * of the page. The build has no older version, so it goes on without the live
 * lists, and so does a local server.
 */
function orLastGoodPage<T>(facts: T | null, what: string): T | null {
  const canKeepPage = process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build'
  if (facts === null && canKeepPage) throw new Error(`The live ${what} cannot be read right now.`)
  return facts
}

async function readPlans(): Promise<Plan[] | null> {
  if (isDevMockSessionEnabled()) {
    const plans = normalizePublicPlans(DEV_MOCK_PLANS)
    return plans.length > 0 ? plans : null
  }
  const response = await fetch(apiUrl('/plans'), { next: { revalidate: 300 } })
  if (!response.ok) return null
  const rows: unknown = await response.json()
  if (!Array.isArray(rows)) return null
  const plans = normalizePublicPlans(rows)
  return plans.length > 0 ? plans : null
}

async function readModels(): Promise<PublicHostedModel[] | null> {
  const { models } = await fetchPublicModelCatalogCached()
  return models.length > 0 ? models : null
}

/**
 * The plans that everyone can see, for a page that also works without them. There
 * is no fallback to the default plans of the home page: an AI keeps what it reads,
 * and an old price is worse than none.
 */
export function fetchPublicPlansCached(): Promise<Plan[] | null> {
  return orNull(readPlans())
}

/** The same, for a page that is about the plans. */
export async function loadPublicPlans(): Promise<Plan[] | null> {
  return orLastGoodPage(await fetchPublicPlansCached(), 'plans')
}

export async function loadPublicFacts(): Promise<PublicFacts> {
  const [plans, settings, models] = await Promise.all([
    fetchPublicPlansCached(),
    orNull(fetchPublicPlanSettings({ revalidate: 300 })),
    orNull(readModels()),
  ])
  return {
    plans: orLastGoodPage(plans, 'plans'),
    payg: settings?.payg?.enabled ? settings.payg : null,
    models: orLastGoodPage(models, 'models'),
  }
}
