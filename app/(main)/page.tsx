import HomeRedirectGate from '@/components/app/HomeRedirectGate'
import JsonLd from '@/components/JsonLd'
import { apiUrl } from '@/lib/config'
import { faqEntries, type FaqEntry } from '@/lib/faq'
import { pageMetadata } from '@/lib/pageMetadata'
import { fetchPublicPlansCached, loadPublicFacts, type PublicFacts } from '@/lib/publicFacts'
import { fetchPublicModelCatalogCached } from '@/lib/publicModels'
import { getSoftwareApplicationSchema } from '@/lib/structured-data'
import { normalizeDiscountPercent } from '@/lib/modelDiscount'
import { fetchTestimonialsCached } from '@/lib/testimonials'
import {
  defaultAddonFeatures,
  fetchPublicPlanSettings,
  isAddonPlan,
  isContactSalesPlan,
  monthlyEquivalentCents,
  normalizePlan,
  planBenefits,
  resolvePlanBillingOption,
  sortLadder,
  type Plan,
} from '@/lib/plans'
import { getLatestChangelogVersion } from '@/lib/version'
import HomePage from './_home/HomePage'
import {
  DEFAULT_MODELS,
  DEFAULT_PLANS,
  defaultFeatures,
  homeFaqEntriesKm,
  selectHomeFaq,
  type HomeData,
  type HomeModel,
  type HomePlan,
  type HomeTestimonial,
} from './_home/data'

export const metadata = pageMetadata({
  title: 'RayuCode - AI Coding Agent for CLI, Desktop & VS Code',
  description:
    'RayuCode is an AI coding agent for your terminal, desktop app and VS Code. Choose an AI model for each job, run subagents and connect MCP servers, on one credit balance.',
  path: '/',
  fullTitle: true,
})

/** Same bound the model pages use: a stalled backend must not hold the render open. */
const FETCH_TIMEOUT_MS = 5_000

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timed out')), ms)),
  ])
}

async function loadModels(): Promise<HomeModel[] | null> {
  try {
    const { models } = await fetchPublicModelCatalogCached()
    const mapped = models.map((m) => ({
      id: m.id,
      name: m.name,
      inp: m.creditChargePer1M.input,
      out: m.creditChargePer1M.output,
      read: m.creditChargePer1M.cacheRead,
      discountPercent: normalizeDiscountPercent(m.discountPercent),
      ctx: m.contextWindow,
      image: m.capabilities.image,
      tools: m.capabilities.tools,
      reasoning: m.capabilities.reasoning,
    }))
    return mapped.length >= 2 ? mapped : null
  } catch {
    return null
  }
}

function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

async function loadPlans(): Promise<HomePlan[] | null> {
  try {
    const res = await withTimeout(fetch(apiUrl('/plans'), { next: { revalidate: 300 } }), FETCH_TIMEOUT_MS)
    if (!res.ok) return null
    const raw: unknown = await res.json()
    if (!Array.isArray(raw)) return null
    const data = raw
      .map((row) => normalizePlan(row))
      .filter((p): p is Plan => p != null)
    // Individual plans only (Base plans first, then published Add-on plans):
    // team tiers are bought for an organization, so mixing them into the
    // personal price strip would compare two audiences.
    const eligible = sortLadder(data).filter(
      (p) => p.availability === 'active' && !isContactSalesPlan(p) && !p.isTeamPlan,
    )
    const ordered = [
      ...eligible.filter((p) => !isAddonPlan(p)),
      ...eligible.filter((p) => isAddonPlan(p)),
    ]
    const plans = ordered.map((p) => {
      const addon = isAddonPlan(p)
      const credits = num(p.limits?.creditsPerPeriod)
      const benefits = planBenefits(p).filter((b) => b.included).map((b) => b.text).slice(0, 3)
      const fallback = addon
        ? defaultAddonFeatures(p).map((b) => b.text).slice(0, 3)
        : defaultFeatures(p.code, num(p.limits?.creditsPerWeek))
      const { option } = resolvePlanBillingOption(p, 'monthly')
      const effectivePriceCents =
        option.priceCents > 0 ? monthlyEquivalentCents(option) : p.priceCents
      return {
        code: p.code,
        name: p.name,
        description: p.description?.trim() || null,
        priceCents: effectivePriceCents,
        credits: credits && credits > 0 ? credits : null,
        features: benefits.length ? benefits : fallback,
        isFeatured: p.isFeatured === true,
        isAddon: addon,
        ctaLabel: p.ctaLabel ?? null,
      }
    })
    return plans.length ? plans : null
  } catch {
    return null
  }
}

/** Testimonials are optional: any failure shows the invite card, never the page. */
async function loadTestimonials(): Promise<HomeTestimonial[]> {
  try {
    return await fetchTestimonialsCached()
  } catch {
    return []
  }
}

/** FAQ answers share /faq's generator so prices and model counts stay live. */
async function loadHomeFaq(): Promise<{ en: FaqEntry[]; km: FaqEntry[] }> {
  let facts: PublicFacts
  try {
    facts = await loadPublicFacts()
  } catch {
    facts = { plans: null, payg: null, models: null }
  }
  return {
    en: selectHomeFaq(faqEntries(facts)),
    km: homeFaqEntriesKm(facts),
  }
}

export default async function Page() {
  const [models, plans, livePlans, publicSettings, testimonials, faq, version] = await Promise.all([
    loadModels(),
    loadPlans(),
    fetchPublicPlansCached(),
    withTimeout(fetchPublicPlanSettings({ revalidate: 300 }), FETCH_TIMEOUT_MS).catch(() => ({
      payg: null,
      addonDescription: null,
    })),
    loadTestimonials(),
    loadHomeFaq(),
    getLatestChangelogVersion(),
  ])
  const data: HomeData = {
    models: models ?? DEFAULT_MODELS,
    plans: plans ?? DEFAULT_PLANS,
    addonDescription: publicSettings.addonDescription,
    testimonials,
    faq: faq.en,
    faqKm: faq.km,
    version,
    usingDefaults: !models || !plans,
  }

  return (
    <>
      {/* Signed-in visitors are sent to /dashboard; see HomeRedirectGate. */}
      <HomeRedirectGate />
      <JsonLd schema={getSoftwareApplicationSchema(livePlans)} />
      <HomePage data={data} />
    </>
  )
}
