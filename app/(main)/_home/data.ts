/**
 * Data shapes for the home page, plus the seeded defaults it falls back to when
 * the backend is unreachable. The defaults mirror public/docs/04-models.md and
 * 18-subscription-plans.md; live values always win when the fetch succeeds.
 */

export interface HomeModel {
  id: string
  name: string
  /** Credits per 1M tokens. */
  inp: number
  out: number
  read: number
  ctx: number | null
  image: boolean
}

export interface HomePlan {
  code: string
  name: string
  priceCents: number
  credits: number | null
  features: string[]
}

export interface HomeTestimonial {
  id: number
  quote: string
  authorName: string
  authorRole: string | null
  rating: number | null
}

export interface HomeData {
  models: HomeModel[]
  plans: HomePlan[]
  /** Admin-published testimonials; empty hides the section entirely. */
  testimonials: HomeTestimonial[]
  version: string
  /** True when either list came from the seeded defaults instead of the API. */
  usingDefaults: boolean
}

export const DEFAULT_MODELS: HomeModel[] = [
  { id: 'deepseek-v4-flash', name: 'DeepSeek V4 Flash', inp: 330, out: 330, read: 33, ctx: 1_000_000, image: false },
  { id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro', inp: 1000, out: 1000, read: 100, ctx: 1_000_000, image: false },
  { id: 'longcat-2', name: 'LongCat 2.0', inp: 500, out: 2000, read: 10, ctx: 1_000_000, image: false },
  { id: 'glm-5.2', name: 'GLM-5.2', inp: 2500, out: 2500, read: 250, ctx: 1_000_000, image: false },
  { id: 'kimi-k2.7', name: 'Kimi K2.7 Code', inp: 2500, out: 2500, read: 250, ctx: 256_000, image: false },
  { id: 'minimax-m3', name: 'MiniMax M3', inp: 2500, out: 2500, read: 250, ctx: 128_000, image: false },
  { id: 'llama-4', name: 'Llama 4', inp: 1000, out: 1000, read: 100, ctx: 128_000, image: true },
  { id: 'gpt-oss-120b', name: 'GPT-OSS 120B', inp: 750, out: 750, read: 75, ctx: 128_000, image: false },
  { id: 'qwen3.5-397b', name: 'Qwen3.5 397B', inp: 750, out: 750, read: 75, ctx: 256_000, image: false },
  { id: 'qwen3.5-122b', name: 'Qwen3.5 122B', inp: 750, out: 750, read: 75, ctx: 256_000, image: false },
]

const FEATURES: Record<string, string[]> = {
  free: ['Your own keys for 30+ providers', 'Full agent: files, shell, MCP', 'CLI and VS Code'],
  basic: ['All hosted models', 'Orchestrator and subagent models', 'Image and video generation'],
  pro: ['Everything in Basic', 'API access', 'Top up any time'],
  pro_plus: ['Everything in Pro', 'Higher weekly limit'],
  max: ['Everything in Pro', 'Highest weekly limit'],
}

export const DEFAULT_PLANS: HomePlan[] = [
  { code: 'free', name: 'Free', priceCents: 0, credits: null, features: FEATURES.free },
  { code: 'basic', name: 'Basic', priceCents: 300, credits: 15_000, features: FEATURES.basic },
  { code: 'pro', name: 'Pro', priceCents: 1000, credits: 50_000, features: FEATURES.pro },
  { code: 'pro_plus', name: 'Plus', priceCents: 2000, credits: 115_000, features: FEATURES.pro_plus },
  { code: 'max', name: 'Max', priceCents: 5000, credits: 300_000, features: FEATURES.max },
]

export function defaultFeatures(code: string, creditsPerWeek: number | null): string[] {
  const base = FEATURES[code] ?? []
  if ((code === 'pro_plus' || code === 'max') && creditsPerWeek) {
    return [base[0], `${fmt(creditsPerWeek)} credits a week`]
  }
  return base
}

export const fmt = (n: number) => Math.round(n).toLocaleString('en-US')

/** Credits for a job of `i` input and `o` output tokens, before cache discounts. */
export const cost = (m: HomeModel, i: number, o: number) => (m.inp * i + m.out * o) / 1e6

export function ctxLabel(ctx: number | null): string | null {
  if (!ctx) return null
  if (ctx >= 1_000_000) return `${Math.round(ctx / 1_000_000)}M context`
  return `${Math.round(ctx / 1000)}K context`
}

export function priceLabel(cents: number): string {
  if (cents === 0) return '$0'
  const d = cents / 100
  return d % 1 === 0 ? `$${d}` : `$${d.toFixed(2)}`
}

/** The most expensive model plans; the cheapest does the edits. */
export function pickRoles(models: HomeModel[]) {
  const byCost = [...models].sort((a, b) => cost(b, 1, 1) - cost(a, 1, 1))
  return { planner: byCost[0], cheapest: byCost[byCost.length - 1] }
}

/** Up to `n` models spread from most to least expensive, for the price race. */
export function spread(models: HomeModel[], n: number): HomeModel[] {
  const byCost = [...models].sort((a, b) => cost(b, 1, 1) - cost(a, 1, 1))
  // Drop exact price duplicates so every lane shows a different bar.
  const unique = byCost.filter((m, i) => i === 0 || cost(m, 1, 1) !== cost(byCost[i - 1], 1, 1) || m.out !== byCost[i - 1].out)
  if (unique.length <= n) return unique
  return Array.from({ length: n }, (_, k) => unique[Math.round((k * (unique.length - 1)) / (n - 1))])
}
