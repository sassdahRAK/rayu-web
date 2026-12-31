/**
 * Synthetic fixtures for the dev mock and mock-preview builds.
 *
 * Every value here is fixed demo data chosen to be internally consistent with
 * the mock customer in `lib/devMockSession.ts` (Alex Morgan (Demo) on Pro). Nothing is
 * read from the live backend, the gateway, or an AI provider. The same objects
 * feed `/api/dev-mock/*` and the server-side public loaders, so pages render
 * without fetching a relative URL or a live price.
 */
import type { PublicHostedModel } from './publicModels'

/** The demo customer's active plan; shared with `/api/dev-mock` entitlement math. */
export const DEV_MOCK_PLAN = {
  code: 'pro',
  name: 'Pro',
  priceCents: 1_000,
  tier: 2,
  creditsPerPeriod: 50_000,
  creditsPerWeek: 12_500,
  creditsPer5hPercent: 5,
  creditsPer5h: 625,
  tokensPerCredit: 1_000,
  creditsPerDollar: 5_000,
  minTopupCents: 100,
} as const

export const DEV_MOCK_PAYG = {
  enabled: true,
  creditsPerDollar: DEV_MOCK_PLAN.creditsPerDollar,
  minTopupCents: DEV_MOCK_PLAN.minTopupCents,
  description: 'Top up credits any time and pay only for what you use.',
  addonDescription: null as string | null,
}

interface MockModelSeed {
  id: string
  name: string
  description: string
  input: number
  output: number
  cacheRead: number
  contextWindow: number
  maxOutputTokens: number
  priceStepTokens: number | null
  capabilities: { reasoning: boolean; image: boolean; tools: boolean }
}

function mockModel(seed: MockModelSeed): PublicHostedModel {
  return {
    id: seed.id,
    name: seed.name,
    description: seed.description,
    updatedAt: '2026-11-20T00:00:00.000Z',
    creditChargePer1M: {
      input: seed.input,
      output: seed.output,
      cacheRead: seed.cacheRead,
      cacheWrite: Math.round(seed.input * 1.25 * 100) / 100,
    },
    pricingVersion: 1,
    contextWindow: seed.contextWindow,
    maxInputTokens: seed.contextWindow,
    maxOutputTokens: seed.maxOutputTokens,
    priceStepTokens: seed.priceStepTokens,
    capabilities: seed.capabilities,
  }
}

/** Rates mirror the homepage fallback catalog and the demo ledger below. */
export const DEV_MOCK_MODELS: PublicHostedModel[] = [
  mockModel({
    id: 'deepseek-v4-flash',
    name: 'DeepSeek V4 Flash',
    description: 'Fast, low-cost model for everyday edits, tests and quick questions.',
    input: 330,
    output: 330,
    cacheRead: 33,
    contextWindow: 1_000_000,
    maxOutputTokens: 32_000,
    priceStepTokens: 272_000,
    capabilities: { reasoning: true, image: false, tools: true },
  }),
  mockModel({
    id: 'deepseek-v4-pro',
    name: 'DeepSeek V4 Pro',
    description: 'Stronger reasoning and long-context coding for larger changes.',
    input: 1_000,
    output: 1_000,
    cacheRead: 100,
    contextWindow: 1_000_000,
    maxOutputTokens: 64_000,
    priceStepTokens: 272_000,
    capabilities: { reasoning: true, image: false, tools: true },
  }),
  mockModel({
    id: 'longcat-2',
    name: 'LongCat 2.0',
    description: 'Long-context model with inexpensive input for large codebases.',
    input: 500,
    output: 2_000,
    cacheRead: 10,
    contextWindow: 1_000_000,
    maxOutputTokens: 64_000,
    priceStepTokens: 272_000,
    capabilities: { reasoning: true, image: false, tools: true },
  }),
  mockModel({
    id: 'glm-5.2',
    name: 'GLM-5.2',
    description: 'Balanced reasoning model for multi-step coding tasks.',
    input: 2_500,
    output: 2_500,
    cacheRead: 250,
    contextWindow: 1_000_000,
    maxOutputTokens: 64_000,
    priceStepTokens: 272_000,
    capabilities: { reasoning: true, image: false, tools: true },
  }),
  mockModel({
    id: 'kimi-k2.7',
    name: 'Kimi K2.7 Code',
    description: 'Code-focused model for refactors and repository-wide questions.',
    input: 2_500,
    output: 2_500,
    cacheRead: 250,
    contextWindow: 256_000,
    maxOutputTokens: 32_000,
    priceStepTokens: null,
    capabilities: { reasoning: true, image: false, tools: true },
  }),
  mockModel({
    id: 'minimax-m3',
    name: 'MiniMax M3',
    description: 'Compact reasoning model for focused code generation.',
    input: 2_500,
    output: 2_500,
    cacheRead: 250,
    contextWindow: 128_000,
    maxOutputTokens: 32_000,
    priceStepTokens: null,
    capabilities: { reasoning: true, image: false, tools: true },
  }),
  mockModel({
    id: 'llama-4',
    name: 'Llama 4',
    description: 'Open-weight multimodal model with tool calling.',
    input: 1_000,
    output: 1_000,
    cacheRead: 100,
    contextWindow: 128_000,
    maxOutputTokens: 16_000,
    priceStepTokens: null,
    capabilities: { reasoning: false, image: true, tools: true },
  }),
  mockModel({
    id: 'gpt-oss-120b',
    name: 'GPT-OSS 120B',
    description: 'Open-weight reasoning model with efficient per-token pricing.',
    input: 750,
    output: 750,
    cacheRead: 75,
    contextWindow: 128_000,
    maxOutputTokens: 32_000,
    priceStepTokens: null,
    capabilities: { reasoning: true, image: false, tools: true },
  }),
  mockModel({
    id: 'qwen3.5-397b',
    name: 'Qwen3.5 397B',
    description: 'Large multilingual model for coding, reasoning and tool use.',
    input: 750,
    output: 750,
    cacheRead: 75,
    contextWindow: 256_000,
    maxOutputTokens: 32_000,
    priceStepTokens: null,
    capabilities: { reasoning: true, image: false, tools: true },
  }),
  mockModel({
    id: 'qwen3.5-122b',
    name: 'Qwen3.5 122B',
    description: 'Smaller multilingual model for fast coding and assistant tasks.',
    input: 750,
    output: 750,
    cacheRead: 75,
    contextWindow: 256_000,
    maxOutputTokens: 32_000,
    priceStepTokens: null,
    capabilities: { reasoning: true, image: false, tools: true },
  }),
]

/** Credits for one demo request, using the fixture model's published rates. */
export function devMockModelCredits(
  modelCode: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const model = DEV_MOCK_MODELS.find((entry) => entry.id === modelCode)
  if (!model) throw new Error(`Unknown mock model: ${modelCode}`)
  const rate = model.creditChargePer1M
  const credits = (inputTokens * rate.input + outputTokens * rate.output) / 1_000_000
  return Math.round(credits * 1_000) / 1_000
}

/** Recent ledger rows for the dashboard; credits are derived from model rates. */
export const DEV_MOCK_CREDIT_HISTORY = [
  { modelCode: 'kimi-k2.7', inTokens: 18_400, outTokens: 2_600, source: 'plan', minutesAgo: 6, realCostCents: 9 },
  { modelCode: 'deepseek-v4-pro', inTokens: 24_800, outTokens: 5_200, source: 'plan', minutesAgo: 23, realCostCents: 5 },
  { modelCode: 'qwen3.5-397b', inTokens: 42_000, outTokens: 8_000, source: 'plan', minutesAgo: 72, realCostCents: 7 },
  { modelCode: 'deepseek-v4-flash', inTokens: 96_000, outTokens: 24_000, source: 'plan', minutesAgo: 245, realCostCents: 4 },
  { modelCode: 'glm-5.2', inTokens: 16_000, outTokens: 4_000, source: 'plan', minutesAgo: 570, realCostCents: 8 },
  { modelCode: 'deepseek-v4-pro', inTokens: 60_000, outTokens: 14_000, source: 'plan', minutesAgo: 1_620, realCostCents: 12 },
  { modelCode: 'gpt-oss-120b', inTokens: 88_000, outTokens: 12_000, source: 'plan', minutesAgo: 2_520, realCostCents: 6 },
  { modelCode: 'kimi-k2.7', inTokens: 28_000, outTokens: 6_000, source: 'plan', minutesAgo: 3_360, realCostCents: 14 },
  { modelCode: 'deepseek-v4-flash', inTokens: 150_000, outTokens: 30_000, source: 'plan', minutesAgo: 4_440, realCostCents: 6 },
  { modelCode: 'deepseek-v4-pro', inTokens: 40_000, outTokens: 10_000, source: 'topup', minutesAgo: 23_040, realCostCents: 8 },
] as const

const FREE_FEATURES = {
  collaborator_swarm: { enabled: false },
  subagent_model: { enabled: false },
  image_generation: { enabled: false },
  video_generation: { enabled: false },
  telegram: { enabled: false },
  multi_api_keys: { enabled: false },
  api_access: { enabled: false },
  ocr_access: { enabled: false },
  audio_access: { enabled: false },
}

const BASIC_FEATURES = {
  ...FREE_FEATURES,
  collaborator_swarm: { enabled: true },
  subagent_model: { enabled: true },
  image_generation: { enabled: true },
  video_generation: { enabled: true },
  telegram: { enabled: true },
}

const FULL_FEATURES = {
  ...BASIC_FEATURES,
  multi_api_keys: { enabled: true },
  api_access: { enabled: true },
  ocr_access: { enabled: true },
  audio_access: { enabled: true },
}

function planLimits(
  creditsPerPeriod: number | null,
  creditsPerWeek: number | null,
  features: Record<string, { enabled: boolean }>,
  topUpEnabled: boolean,
) {
  return {
    creditsPerPeriod,
    creditsPerWeek,
    maxDailyTurns: null,
    topUpEnabled,
    bringYourOwnKey: true,
    features,
  }
}

function billingOptionsFor(monthlyCents: number) {
  return [
    { interval: 'monthly', intervalMonths: 1, priceCents: monthlyCents, enabled: true },
    { interval: 'quarterly', intervalMonths: 3, priceCents: Math.round(monthlyCents * 3 * 0.95), enabled: true },
    { interval: 'semiannual', intervalMonths: 6, priceCents: Math.round(monthlyCents * 6 * 0.9), enabled: true },
    { interval: 'yearly', intervalMonths: 12, priceCents: Math.round(monthlyCents * 12 * 0.8), enabled: true },
  ]
}

interface MockPlanSeed {
  code: string
  name: string
  tier: number
  isTeamPlan?: boolean
  priceCents: number
  description: string
  benefits: Array<{ text: string; included: boolean }>
  limits: ReturnType<typeof planLimits>
  isFeatured?: boolean
}

function mockPlan(seed: MockPlanSeed) {
  return {
    code: seed.code,
    name: seed.name,
    tier: seed.tier,
    isTeamPlan: seed.isTeamPlan ?? false,
    isSystem: seed.code === 'free',
    visibility: 'public',
    planKind: 'base',
    priceCents: seed.priceCents,
    availability: 'active',
    isFeatured: seed.isFeatured ?? false,
    displayDiscountPercent: 0,
    contactSales: false,
    cardTaxBps: 0,
    description: seed.description,
    benefits: seed.benefits,
    limits: seed.limits,
    ...(seed.priceCents > 0 ? { billingOptions: billingOptionsFor(seed.priceCents) } : {}),
  }
}

/** Public plan catalog rows (`GET /plans` shape) for personal, team and enterprise tiers. */
export const DEV_MOCK_PLANS = [
  mockPlan({
    code: 'free',
    name: 'Free',
    tier: 0,
    priceCents: 0,
    description: 'Bring your own keys. The full agent, at no cost.',
    benefits: [
      { text: 'Your own API keys for 30+ providers', included: true },
      { text: 'Full agent: files, shell, MCP, skills', included: true },
      { text: 'Rayu-hosted models', included: false },
      { text: 'Swarm workers and per-role models', included: false },
      { text: 'Image and video generation', included: false },
      { text: 'Telegram bot remote control', included: false },
    ],
    limits: planLimits(0, 0, FREE_FEATURES, false),
  }),
  mockPlan({
    code: 'basic',
    name: 'Basic',
    tier: 1,
    priceCents: 300,
    description: 'Hosted models at the lowest price, plus every BYOK feature.',
    benefits: [
      { text: '15,000 hosted credits a month', included: true },
      { text: 'No daily turn cap', included: true },
      { text: 'Your own API keys for 30+ providers', included: true },
      { text: 'Swarm workers and per-role models', included: true },
      { text: 'Image and video generation', included: true },
      { text: 'Telegram bot remote control', included: true },
      { text: 'API access', included: false },
    ],
    limits: planLimits(15_000, 3_750, BASIC_FEATURES, false),
  }),
  mockPlan({
    code: 'pro',
    name: 'Pro',
    tier: DEV_MOCK_PLAN.tier,
    priceCents: DEV_MOCK_PLAN.priceCents,
    isFeatured: true,
    description: 'Hosted models with no keys to manage, and API access.',
    benefits: [
      { text: '50,000 hosted credits a month', included: true },
      { text: 'No daily turn cap', included: true },
      { text: 'API access for hosted models', included: true },
      { text: 'Swarm workers and per-role models', included: true },
      { text: 'Image and video generation', included: true },
      { text: 'Telegram bot remote control', included: true },
    ],
    limits: planLimits(
      DEV_MOCK_PLAN.creditsPerPeriod,
      DEV_MOCK_PLAN.creditsPerWeek,
      FULL_FEATURES,
      true,
    ),
  }),
  mockPlan({
    code: 'pro_plus',
    name: 'Plus',
    tier: 3,
    priceCents: 2_000,
    description: 'More monthly credits for daily, heavier use.',
    benefits: [
      { text: '115,000 hosted credits a month', included: true },
      { text: 'No daily turn cap', included: true },
      { text: 'API access for hosted models', included: true },
      { text: 'Swarm workers and per-role models', included: true },
      { text: 'Image and video generation', included: true },
      { text: 'Telegram bot remote control', included: true },
    ],
    limits: planLimits(115_000, 28_750, FULL_FEATURES, true),
  }),
  mockPlan({
    code: 'max',
    name: 'Max',
    tier: 4,
    priceCents: 5_000,
    description: 'The largest allowance, for running agents all day.',
    benefits: [
      { text: '300,000 hosted credits a month', included: true },
      { text: 'No daily turn cap', included: true },
      { text: 'API access for hosted models', included: true },
      { text: 'Swarm workers and per-role models', included: true },
      { text: 'Image and video generation', included: true },
      { text: 'Telegram bot remote control', included: true },
    ],
    limits: planLimits(300_000, 75_000, FULL_FEATURES, true),
  }),
  mockPlan({
    code: 'team',
    name: 'Team',
    tier: 5,
    isTeamPlan: true,
    priceCents: 3_000,
    description: 'One shared credit pool for the whole team, with every Max feature.',
    benefits: [
      { text: 'Shared credit pool for every member', included: true },
      { text: 'Unlimited seats', included: true },
      { text: 'Every Max feature, inherited', included: true },
    ],
    limits: planLimits(150_000, 37_500, FULL_FEATURES, true),
  }),
  mockPlan({
    code: 'team_plus',
    name: 'Team Plus',
    tier: 6,
    isTeamPlan: true,
    priceCents: 6_000,
    description: 'More shared credits for larger teams.',
    benefits: [
      { text: 'A larger shared credit pool', included: true },
      { text: 'Unlimited seats', included: true },
      { text: 'Everything in Team, plus…', included: true },
    ],
    limits: planLimits(350_000, 87_500, FULL_FEATURES, true),
  }),
  mockPlan({
    code: 'team_max',
    name: 'Team Max',
    tier: 7,
    isTeamPlan: true,
    priceCents: 12_000,
    description: 'The largest team allowance, for company-wide use.',
    benefits: [
      { text: 'The largest shared credit pool', included: true },
      { text: 'Unlimited seats', included: true },
      { text: 'Everything in Team Plus, plus…', included: true },
    ],
    limits: planLimits(750_000, 187_500, FULL_FEATURES, true),
  }),
  {
    code: 'enterprise',
    name: 'Enterprise',
    tier: 100,
    isTeamPlan: true,
    isSystem: false,
    visibility: 'public',
    planKind: 'base',
    priceCents: 0,
    availability: 'active',
    isFeatured: false,
    displayDiscountPercent: 0,
    contactSales: true,
    cardTaxBps: 0,
    description: 'Negotiated credits and limits for teams.',
    benefits: [
      { text: 'Negotiated credit allowance', included: true },
      { text: 'Negotiated limits', included: true },
      { text: 'Every gated feature enabled', included: true },
    ],
    limits: planLimits(null, null, FULL_FEATURES, true),
  },
]

const MODEL_BY_ID = new Map(DEV_MOCK_MODELS.map((model) => [model.id, model]))
const ALL_MODEL_IDS = DEV_MOCK_MODELS.map((model) => model.id)
const BASIC_MODEL_IDS = [
  'deepseek-v4-flash',
  'deepseek-v4-pro',
  'gpt-oss-120b',
  'llama-4',
  'minimax-m3',
]

function planModelRows(ids: readonly string[]) {
  return ids.map((id) => {
    const model = MODEL_BY_ID.get(id)
    if (!model) throw new Error(`Unknown mock model: ${id}`)
    return { id: model.id, name: model.name, enabled: true }
  })
}

/** `GET /plans/models` shape: every plan's hosted-model list. */
export const DEV_MOCK_PLAN_MODELS: Record<
  string,
  Array<{ id: string; name: string; enabled: boolean }>
> = {
  free: [],
  basic: planModelRows(BASIC_MODEL_IDS),
  pro: planModelRows(ALL_MODEL_IDS),
  pro_plus: planModelRows(ALL_MODEL_IDS),
  max: planModelRows(ALL_MODEL_IDS),
  team: planModelRows(ALL_MODEL_IDS),
  team_plus: planModelRows(ALL_MODEL_IDS),
  team_max: planModelRows(ALL_MODEL_IDS),
  enterprise: planModelRows(ALL_MODEL_IDS),
}
