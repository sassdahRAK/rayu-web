/**
 * Data shapes for the home page, plus the seeded defaults it falls back to when
 * the backend is unreachable. The defaults mirror public/docs/04-models.md and
 * 18-subscription-plans.md; live values always win when the fetch succeeds.
 */
import { CLI_INSTALL_OPTIONS } from '@/lib/cliInstallers'
import { DESKTOP_INSTALL_OPTIONS } from '@/lib/desktopInstallers'
import { dollars, list, modelFamilies, type FaqEntry } from '@/lib/faq'
import { PRODUCTS } from '@/lib/installProducts'
import {
  hasPaidBillingOption,
  isAddonPlan,
  isContactSalesPlan,
  resolvePlanBillingOption,
  type Plan,
} from '@/lib/plans'
import type { PublicFacts } from '@/lib/publicFacts'
import { LINKS } from '@/lib/site'

export interface HomeModel {
  id: string
  name: string
  /** Credits per 1M tokens (already effective from the catalog API). */
  inp: number
  out: number
  read: number
  /** Additive discount percentage (integer 0..100). Missing/0 hides badge. */
  discountPercent?: number
  ctx: number | null
  image: boolean
  /** Tool / function calling, from the catalog's `capabilities.tools`. */
  tools: boolean
  /** Emits hidden reasoning, from the catalog's `capabilities.reasoning`. */
  reasoning: boolean
}

export interface HomePlan {
  code: string
  name: string
  description?: string | null
  priceCents: number
  credits: number | null
  features: string[]
  isFeatured?: boolean
  isAddon?: boolean
  ctaLabel?: string | null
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
  /** Admin-editable Add-on plans section blurb; null falls back to built-in copy. */
  addonDescription?: string | null
  /** Admin-published testimonials; empty renders the honest invite card. */
  testimonials: HomeTestimonial[]
  /** Six live-generated FAQ answers, same text as /faq. */
  faq: FaqEntry[]
  /** The same six FAQ answers in Khmer, from the same live facts. */
  faqKm: FaqEntry[]
  version: string
  /** True when either list came from the seeded defaults instead of the API. */
  usingDefaults: boolean
}

/** The six FAQ entries shown on the homepage, in reading order. */
export const HOME_FAQ_IDS = [
  'what-is-rayucode',
  'price',
  'models',
  'install',
  'pay-from-cambodia',
  'open-source',
] as const

/** Pick the homepage FAQ entries out of the full /faq list, keeping its wording. */
export function selectHomeFaq(entries: FaqEntry[]): FaqEntry[] {
  return HOME_FAQ_IDS.map((id) => entries.find((entry) => entry.id === id)).filter(
    (entry): entry is FaqEntry => entry != null,
  )
}

const forOnePerson = (plan: Plan) =>
  !plan.isTeamPlan && !isAddonPlan(plan) && !isContactSalesPlan(plan)
const forTeams = (plan: Plan) => plan.isTeamPlan && !isContactSalesPlan(plan)
const pricesKm = (plans: Plan[]) =>
  list(
    plans.map((plan) => dollars(resolvePlanBillingOption(plan, 'monthly').option.priceCents)),
    'ឬ',
  )
const numberKm = (value: number) => value.toLocaleString('en-US')

function priceAnswerKm({ plans, payg }: PublicFacts): string[] {
  const more = '[កញ្ចប់តម្លៃ](/plans) បង្ហាញតម្លៃបច្ចុប្បន្ន រួមទាំងសម្រាប់ 3, 6 និង 12 ខែ។'
  if (!plans) {
    return [
      'មានកញ្ចប់ឥតគិតថ្លៃមួយ ហើយក៏មានកញ្ចប់បង់ប្រាក់សម្រាប់មនុស្សម្នាក់ និងសម្រាប់ក្រុមផងដែរ។',
      more,
    ]
  }
  const free = plans.find((plan) => forOnePerson(plan) && !hasPaidBillingOption(plan))
  const paid = plans.filter((plan) => forOnePerson(plan) && hasPaidBillingOption(plan))
  const teams = plans.filter((plan) => forTeams(plan) && hasPaidBillingOption(plan))
  const freeCredits = free?.limits?.creditsPerPeriod
  const freeLine = free
    ? `មានកញ្ចប់ឥតគិតថ្លៃមួយ${
        typeof freeCredits === 'number' && freeCredits > 0
          ? ` ជាមួយឥណទាន ${numberKm(freeCredits)} ក្នុងមួយខែ`
          : ''
      }។`
    : ''
  const first = [
    freeLine,
    paid.length > 0 ? `កញ្ចប់សម្រាប់មនុស្សម្នាក់មានតម្លៃ ${pricesKm(paid)} ក្នុងមួយខែ។` : '',
    teams.length > 0
      ? `កញ្ចប់ក្រុមមានតម្លៃ ${pricesKm(teams)} ក្នុងមួយខែ ហើយក្រុមទាំងមូលចែករំលែកឥណទានរួមគ្នា។`
      : '',
  ]
  const credits = [
    'ម៉ូដែលនីមួយៗប្រើឥណទានតាមអត្រារៀងៗខ្លួន សូមមើល [ម៉ូដែល](/models)។',
    payg
      ? `អ្នកក៏អាចទិញឥណទានដោយគ្មានកញ្ចប់បានដែរ ចាប់ពី ${dollars(payg.minTopupCents)}៖ មួយដុល្លារទទួលបាន ${numberKm(payg.creditsPerDollar)} ឥណទាន ហើយឥណទាននេះមិនផុតកំណត់ទេ។`
      : '',
  ]
  return [first.filter(Boolean).join(' '), credits.filter(Boolean).join(' '), more]
}

function modelsAnswerKm({ models }: PublicFacts): string[] {
  const choose =
    'អ្នកជ្រើសម៉ូដែលមួយសម្រាប់ការងារចម្បងដោយប្រើ `/model` និងម៉ូដែលផ្សេងទៀតសម្រាប់ subagent ដោយប្រើ `/agents`។ បញ្ជីនេះផ្លាស់ប្តូរញឹកញាប់ ហើយម៉ូដែលថ្មីដំណើរការបានដោយមិនចាំបាច់ធ្វើបច្ចុប្បន្នភាព រាយុកូដ។'
  if (!models) {
    return [
      'ម៉ូដែលពីក្រុមហ៊ុនផ្សេងៗគ្នាច្រើន លើសមតុល្យឥណទានតែមួយ។ [ម៉ូដែល](/models) បង្ហាញពួកវាជាមួយអត្រា។',
      choose,
    ]
  }
  const window = Math.max(...models.map((model) => model.maxInputTokens ?? model.contextWindow ?? 0))
  const size = window >= 1_000_000 ? `${numberKm(window / 1_000_000)} លាន` : numberKm(window)
  const largest = window > 0 ? ` ម៉ូដែលធំបំផុតអាចអាន ${size} token ក្នុងពេលតែមួយ។` : ''
  return [
    `ថ្ងៃនេះមានម៉ូដែល ${models.length} ក្នុងនោះមាន ${list(modelFamilies(models), 'និង')}។${largest} [ម៉ូដែល](/models) បង្ហាញពួកវាទាំងអស់ជាមួយអត្រា។`,
    choose,
  ]
}

/**
 * The six homepage FAQ entries in Khmer. Same live facts as the English list
 * from `faqEntries(facts)` so prices, model counts and links never drift.
 */
export function homeFaqEntriesKm(facts: PublicFacts): FaqEntry[] {
  const entries: FaqEntry[] = [
    {
      id: 'what-is-rayucode',
      question: 'តើ រាយុកូដ ជាអ្វី?',
      answer: [
        'RayuCode គឺជាភ្នាក់ងារសរសេរកូដ AI សម្រាប់ terminal កម្មវិធី desktop និង VS Code។ វាអានគម្រោងរបស់អ្នក កែសម្រួលឯកសារ និងដំណើរការពាក្យបញ្ជា ហើយអ្នកជ្រើសម៉ូដែល AI សម្រាប់ការងារនីមួយៗលើសមតុល្យឥណទានតែមួយ។',
        'មនុស្សមួយចំនួនក៏សរសេរថា Rayu Code ឬគ្រាន់តែ Rayu។ ពាក្យបញ្ជាក្នុង terminal គឺ `rayu`។ រាយុកូដ ត្រូវបានបង្កើតនៅកម្ពុជា។ ស្ថាបនិកគឺ Choeng Rayu។',
      ],
    },
    {
      id: 'price',
      question: 'តើ រាយុកូដ មានតម្លៃប៉ុន្មាន?',
      answer: priceAnswerKm(facts),
    },
    {
      id: 'models',
      question: 'តើខ្ញុំអាចប្រើម៉ូដែល AI ណាខ្លះ?',
      answer: modelsAnswerKm(facts),
    },
    {
      id: 'install',
      question: 'តើដំឡើង និងធ្វើបច្ចុប្បន្នភាព រាយុកូដ ដោយរបៀបណា?',
      answer: [
        'ដំណើរការមួយក្នុងចំណោមពាក្យបញ្ជាទាំងនេះ។ បន្ទាប់មកវាយ `rayu` ក្នុងថតគម្រោងរបស់អ្នក ហើយចូលគណនី។',
        '`rayu update` ទទួលបានកំណែថ្មីបំផុត។ រាយុកូដ ក៏ពិនិត្យរកបច្ចុប្បន្នភាពដោយខ្លួនឯងដែរ។ [ដំឡើង](/download) មានវិធីផ្សេងទៀត ហើយ [ឯកសារ](/docs/01-installation) មានព័ត៌មានលម្អិត។',
      ],
      commands: [
        { label: 'Terminal, macOS និង Linux', command: CLI_INSTALL_OPTIONS.v3.macos.cmd },
        { label: 'Terminal, Windows PowerShell', command: CLI_INSTALL_OPTIONS.v3.windows.cmd },
        { label: 'កម្មវិធី Desktop, macOS និង Linux', command: DESKTOP_INSTALL_OPTIONS.macos.cmd },
        { label: 'កម្មវិធី Desktop, Windows PowerShell', command: DESKTOP_INSTALL_OPTIONS.windows.cmd },
        { label: 'ផ្នែកបន្ថែម VS Code', command: PRODUCTS.vscode.installCommand },
      ],
    },
    {
      id: 'pay-from-cambodia',
      question: 'តើខ្ញុំអាចបង់ប្រាក់ដោយរបៀបណា រួមទាំងពីកម្ពុជា?',
      answer: [
        'ដោយ KHQR៖ ទំព័របង់ប្រាក់បង្ហាញកូដ QR ហើយអ្នកស្កេនវាដោយកម្មវិធីធនាគារ។ អ្នកក៏អាចបង់ប្រាក់ដោយ Visa ឬ Mastercard បានដែរ។',
        'កញ្ចប់ដែលអ្នកបង់ប្រាក់ដោយ KHQR មិនបន្តដោយស្វ័យប្រវត្តិទេ ដូច្នេះគ្មានការគិតប្រាក់បន្ថែមនៅពេលក្រោយ។ សូមមើល [លក្ខខណ្ឌបង់ប្រាក់](/terms)។',
      ],
    },
    {
      id: 'open-source',
      question: 'តើ រាយុកូដ ជាកម្មវិធីបើកចំហឬ?',
      answer: [
        `កម្មវិធីគឺជាកម្មវិធីបើកចំហ ក្រោមអាជ្ញាបណ្ណ MIT៖ [កម្មវិធី terminal និង engine របស់វា](${LINKS.engineSource}) និង [កម្មវិធី desktop និងផ្នែកបន្ថែម VS Code](${LINKS.appSource})។ engine ផ្អែកលើ Jcode របស់ Jeremy Huang។`,
        'គេហទំព័រ និងសេវាសម្រាប់គណនី និងម៉ូដែល មិនមែនជាកូដសាធារណៈទេ។',
      ],
    },
  ]
  return entries
}

export const DEFAULT_MODELS: HomeModel[] = [
  { id: 'deepseek-v4-flash', name: 'DeepSeek V4 Flash', inp: 330, out: 330, read: 33, ctx: 1_000_000, image: false, tools: true, reasoning: true },
  { id: 'deepseek-v4-pro', name: 'DeepSeek V4 Pro', inp: 1000, out: 1000, read: 100, ctx: 1_000_000, image: false, tools: true, reasoning: true },
  { id: 'longcat-2', name: 'LongCat 2.0', inp: 500, out: 2000, read: 10, ctx: 1_000_000, image: false, tools: true, reasoning: true },
  { id: 'glm-5.2', name: 'GLM-5.2', inp: 2500, out: 2500, read: 250, ctx: 1_000_000, image: false, tools: true, reasoning: true },
  { id: 'kimi-k2.7', name: 'Kimi K2.7 Code', inp: 2500, out: 2500, read: 250, ctx: 256_000, image: false, tools: true, reasoning: true },
  { id: 'minimax-m3', name: 'MiniMax M3', inp: 2500, out: 2500, read: 250, ctx: 128_000, image: false, tools: true, reasoning: true },
  { id: 'llama-4', name: 'Llama 4', inp: 1000, out: 1000, read: 100, ctx: 128_000, image: true, tools: true, reasoning: false },
  { id: 'gpt-oss-120b', name: 'GPT-OSS 120B', inp: 750, out: 750, read: 75, ctx: 128_000, image: false, tools: true, reasoning: true },
  { id: 'qwen3.5-397b', name: 'Qwen3.5 397B', inp: 750, out: 750, read: 75, ctx: 256_000, image: false, tools: true, reasoning: true },
  { id: 'qwen3.5-122b', name: 'Qwen3.5 122B', inp: 750, out: 750, read: 75, ctx: 256_000, image: false, tools: true, reasoning: true },
]

const FEATURES: Record<string, string[]> = {
  free: ['Your own keys for 30+ providers', 'Full agent: files, shell, MCP', 'CLI and VS Code'],
  basic: ['All hosted models', 'Swarm workers and per-role models', 'Image and video generation'],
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

/** Capabilities a visitor can filter the price race by. */
export type ModelFilter = 'tools' | 'vision' | 'reasoning'

/**
 * Sort orders for the price race.
 *
 * `catalog` is the DEFAULT and preserves the API's own order (`sortOrder ASC,
 * id ASC`), which is what an admin curates. The credit orders price a job at
 * the CURRENTLY SELECTED size, so "cheapest" always means cheapest for what the
 * visitor is about to run rather than for an abstract 1-token request.
 */
export type ModelSort = 'catalog' | 'credits-asc' | 'credits-desc' | 'context'

export const MODEL_SORT_LABELS: Record<ModelSort, string> = {
  catalog: 'Catalog order',
  'credits-asc': 'Credits: low to high',
  'credits-desc': 'Credits: high to low',
  context: 'Longest context',
}

export const MODEL_FILTER_LABELS: Record<ModelFilter, string> = {
  tools: 'Tools',
  vision: 'Vision',
  reasoning: 'Reasoning',
}

/** Whether a model satisfies a capability filter. */
function matches(model: HomeModel, filter: ModelFilter): boolean {
  switch (filter) {
    case 'tools':
      return model.tools
    case 'vision':
      return model.image
    case 'reasoning':
      return model.reasoning
  }
}

/**
 * Models matching EVERY active capability filter, in the input order.
 *
 * AND rather than OR, because the chips narrow a list: picking "Tools" and
 * "Vision" should leave models that have both, not the union of either.
 */
export function filterModels(models: HomeModel[], filters: readonly ModelFilter[]): HomeModel[] {
  if (!filters.length) return models
  return models.filter((model) => filters.every((filter) => matches(model, filter)))
}

/**
 * Sorts a filtered list. Never mutates the input, and ties fall back to name so
 * two models with the same price cannot swap places between renders.
 */
export function sortModels(models: HomeModel[], sort: ModelSort, job: { i: number; o: number }): HomeModel[] {
  if (sort === 'catalog') return models
  const byName = (a: HomeModel, b: HomeModel) => a.name.localeCompare(b.name)
  const copy = [...models]
  switch (sort) {
    case 'credits-asc':
      return copy.sort((a, b) => cost(a, job.i, job.o) - cost(b, job.i, job.o) || byName(a, b))
    case 'credits-desc':
      return copy.sort((a, b) => cost(b, job.i, job.o) - cost(a, job.i, job.o) || byName(a, b))
    case 'context':
      return copy.sort((a, b) => (b.ctx ?? 0) - (a.ctx ?? 0) || byName(a, b))
  }
}

/** Filter then sort, the order the price race renders in. */
export function arrangeModels(
  models: HomeModel[],
  filters: readonly ModelFilter[],
  sort: ModelSort,
  job: { i: number; o: number },
): HomeModel[] {
  return sortModels(filterModels(models, filters), sort, job)
}

export function ctxLabel(ctx: number | null, km = false): string | null {
  if (!ctx) return null
  if (ctx >= 1_000_000) {
    const size = `${Math.round(ctx / 1_000_000)}M`
    return km ? `បរិបទ ${size}` : `${size} context`
  }
  const size = `${Math.round(ctx / 1000)}K`
  return km ? `បរិបទ ${size}` : `${size} context`
}

export function priceLabel(cents: number): string {
  if (cents === 0) return '$0'
  const d = cents / 100
  return d % 1 === 0 ? `$${d}` : `$${d.toFixed(2)}`
}

/**
 * The two roles the site demonstrates: a strong model plans (the MAIN agent)
 * and a small, fast model does the bulk editing (the SUBAGENT).
 *
 * The ids are preferences, not requirements. The demo copy names them, so a
 * retired or renamed id must degrade to "the priciest / the cheapest model in
 * the catalog" rather than leave the hero referring to a model nobody can pick.
 * Order matters: the first id present in the live catalog wins.
 */
const PREFERRED_MAIN = [
  'claude-opus-5.5',
  'us.anthropic.claude-opus-4-6',
  'claude-opus-4.8',
  'claude-sonnet-5.5',
]

const PREFERRED_SUBAGENT = [
  'deepseek-v4.1-flash-1017-cloud',
  'deepseek-v4.1-flash-cloud',
  'qwen3.8-flash',
  'minimax-m3.1-flash-cloud',
]

export interface AgentRoles {
  /** The model that plans and reviews — `/model`. */
  main: HomeModel
  /** The model the spawned swarm workers run on — `/agents swarm`. */
  subagent: HomeModel
}

/**
 * Picks the main agent and the subagent.
 *
 * Deliberately NOT "most expensive plans, cheapest edits": the cheapest models
 * are free-tier models that a paying visitor may not have, and a demo that
 * assigns work to a model the viewer cannot select is misleading. The preferred
 * ids are the strong/cheap pairing the product actually recommends.
 */
export function pickAgentRoles(models: HomeModel[]): AgentRoles {
  const byId = new Map(models.map((m) => [m.id, m]))
  const expensiveFirst = [...models].sort((a, b) => cost(b, 1, 1) - cost(a, 1, 1))
  const cheapestFirst = [...expensiveFirst].reverse()

  const main =
    PREFERRED_MAIN.map((id) => byId.get(id)).find(Boolean) ?? expensiveFirst[0] ?? models[0]
  const subagent =
    PREFERRED_SUBAGENT.map((id) => byId.get(id)).find((m) => !!m && m.id !== main.id) ??
    cheapestFirst.find((m) => m.id !== main.id) ??
    main

  return { main, subagent }
}
