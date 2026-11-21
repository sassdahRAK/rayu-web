export type BudgetType = 'usd_budget' | 'token_quota'
export type ResetCycle = 'none' | 'daily' | 'monthly'
export type UsageModality = 'llm' | 'ocr' | 'image' | 'video' | 'audio'
export type AnalyticsPreset = '24h' | '7d' | '30d' | '90d' | 'all' | 'custom'
export type PriceSource = 'creditsPer1M' | 'legacyMultiplier'

export interface AnalyticsWindowInfo {
  preset: AnalyticsPreset
  from: string | null
  to: string
  windowDays: number | null
}

export interface BudgetModelCapacityView {
  code: string
  label: string
  blendedCostUsdPer1M: number | null
  blendedCreditsPer1M: number
  usedTokensInWindow: number
  availableTokens: number | null
  availableCredits: number | null
}

export interface ProviderBudgetItem {
  id: number
  providerId: number
  modelCode: string | null
  label: string
  budgetType: BudgetType
  budgetCents: number
  tokenQuota: string
  planCostCents: number
  resetCycle: ResetCycle
  periodStart: string
  periodEnd: string | null
  notes: string | null
  active: boolean
  createdAt: string
  updatedAt: string
  providerName: string
  providerLabel: string
  effectiveWindowStart: string
  effectiveWindowEnd: string
  usedTokens: number
  usedCredits: number
  usedRealCostUsd: number
  remainingUsd: number | null
  remainingTokens: number | null
  usedPct: number
  effectiveCostPer1MUsd: number | null
  estimatedRemainingTokens: number | null
  estimatedRemainingCredits: number | null
  models: BudgetModelCapacityView[]
}

export interface UnbudgetedProviderItem {
  providerId: number
  providerName: string
  providerLabel: string
  tokens30d: number
  realCostUsd30d: number
}

export interface CapacityOverview {
  assumedInputRatio: number
  totals: {
    activeBudgets: number
    remainingUsd: number
    estimatedRemainingTokens: number
    estimatedRemainingCredits: number
    activeUserCreditLiability: {
      subscriptionRemainingCredits: number
      paygBalanceCredits: number
      totalCredits: number
    }
  }
  budgets: ProviderBudgetItem[]
  unbudgetedProviders: UnbudgetedProviderItem[]
}

export interface BeforeAfterMetrics {
  freshInputTokens: number
  cachedReadTokens: number
  cacheWriteTokens: number
  inputTokens: number
  outputTokens: number
  totalTokens: number
  cacheHitRatePct: number
  beforeCacheCredits: number
  afterCacheCredits: number
  cacheSavedCredits: number
  beforeCacheUsd: number | null
  afterCacheUsd: number
  cacheSavedUsd: number | null
  subscriptionCredits: number
  paygCredits: number
  teamPoolCredits: number
  shortfallCredits: number
}

export interface RouteAnalyticsRow extends BeforeAfterMetrics {
  userId?: number
  modelCode: string
  modelLabel: string
  providerCode: string
  modality: UsageModality
  requests: number
  failures: number
  distinctUsers: number
  costKnown: boolean
  usedFallbackRates: boolean
  impliedRevenueUsd: number | null
  marginUsd: number | null
  marginPct: number | null
}

export interface ModelAnalyticsWarnings {
  missingProviderCost: boolean
  lowCacheHitRate: boolean
  negativeMargin: boolean
  hasShortfall: boolean
}

export interface ModelAnalyticsRow extends BeforeAfterMetrics {
  modelCode: string
  modelLabel: string
  modality: UsageModality
  requests: number
  failures: number
  errorRatePct: number
  impliedRevenueUsd: number | null
  marginUsd: number | null
  marginPct: number | null
  costKnown: boolean
  usedFallbackRates: boolean
  warnings: ModelAnalyticsWarnings
  routes: RouteAnalyticsRow[]
}

export interface ModelsAnalyticsSummary {
  requests: number
  failures: number
  activeUsers: number
  freshInputTokens: number
  cachedReadTokens: number
  cacheWriteTokens: number
  inputTokens: number
  outputTokens: number
  totalTokens: number
  cacheHitRatePct: number
  beforeCacheCredits: number
  afterCacheCredits: number
  cacheSavedCredits: number
  beforeCacheUsd: number | null
  afterCacheUsd: number
  cacheSavedUsd: number | null
  shortfallCredits: number
  modelsWithMissingCost: number
}

export interface ModelsAnalyticsResponse {
  window: AnalyticsWindowInfo
  summary: ModelsAnalyticsSummary
  models: ModelAnalyticsRow[]
}

export interface UserBurnRow extends BeforeAfterMetrics {
  userId: number
  email: string | null
  displayName: string | null
  status: string
  planCode: string
  planName: string
  planPriceUsd: number
  collectedInWindowUsd: number
  periodAllocatedCredits: number | null
  periodUsedCredits: number | null
  subRemainingCredits?: number
  paygBalanceCredits: number
  totalCredits?: number
  remainingCredits?: number
  topProviderCode?: string | null
  providers?: Array<{
    providerCode: string
    credits: number
    usd: number
    tokens: number
    sharePct: number
  }>
  topModelCode: string | null
  topModelSharePct: number
  distinctModels: number
  requests: number
  failures: number
  modelsWithMissingCost?: number
  netMarginVsPlanUsd: number
  netMarginVsCollectedUsd: number
  isLossMaking: boolean
}

export type ProviderStockAction = 'buy_usd' | 'buy_tokens' | 'covered'

export interface ProviderStockForecastRow {
  providerId: number | null
  providerName: string
  providerLabel: string
  enabled: boolean
  costKnown: boolean
  trafficSharePct: number
  credits30d: number
  tokens30d: number
  realCostUsd30d: number
  projectedCreditsNeeded: number
  projectedTokensNeeded: number
  projectedUsdNeeded: number | null
  currentStockCredits: number
  currentStockTokens: number
  currentStockUsd: number
  recommendedBuyCredits: number
  recommendedBuyTokens: number
  recommendedBuyUsd: number | null
  action: ProviderStockAction
}

export interface ForecastPlanBreakdownRow {
  planCode: string
  planName: string
  isPaid: boolean
  planPriceUsd: number
  userCount: number
  totalCredits: number
  remainingCredits: number
  usedCredits: number
  estimatedValueUsd: number
}

export interface ForecastCreditHolderRow {
  userId: number
  email: string | null
  displayName: string | null
  planCode: string
  planName: string
  planPriceUsd: number
  isPaid: boolean
  totalCredits: number
  remainingCredits: number
  subRemainingCredits: number
  paygRemainingCredits: number
  primaryProvider: string | null
  primaryProviderSharePct: number
  providers: Array<{ providerCode: string; sharePct: number }>
}

export interface StockPurchaseForecastResponse {
  appliedFilter: {
    planScope: 'all' | 'paid' | 'free'
    planCode: string | null
  }
  summary: {
    totalUsersWithRemainingCredits: number
    totalUserCredits: number
    totalRemainingUserCredits: number
    totalEstimatedValueUsd: number
    totalProjectedUsdNeeded: number
    totalRecommendedBuyUsd: number
    providersNeedingCostCount: number
    topRecommendedProviders: Array<{
      providerName: string
      providerLabel: string
      trafficSharePct: number
      recommendedBuyTokens: number
      recommendedBuyUsd: number | null
      costKnown: boolean
    }>
  }
  byPlan: ForecastPlanBreakdownRow[]
  providers: ProviderStockForecastRow[]
  creditHolders: ForecastCreditHolderRow[]
}

export interface UsersAnalyticsResponse {
  window: AnalyticsWindowInfo
  total: number
  page: number
  pageSize: number
  lossMakingCount: number
  items: UserBurnRow[]
}

export interface UserDetailModelRow extends BeforeAfterMetrics {
  modelCode: string
  modelLabel: string
  modality: UsageModality
  requests: number
  failures: number
  routes: RouteAnalyticsRow[]
}

export interface UserDetailDailyPoint {
  day: string
  requests: number
  tokens: number
  credits: number
  realCostUsd: number
}

export interface UserModelDetailResponse {
  window: AnalyticsWindowInfo
  user: {
    id: number
    email: string | null
    displayName: string | null
    status: string
    planCode: string
    planName: string
    planPriceUsd: number
    collectedInWindowUsd: number
    periodAllocatedCredits: number | null
    periodUsedCredits: number | null
    periodEnd: string | null
    paygBalanceCredits: number
  }
  summary: BeforeAfterMetrics & {
    requests: number
    failures: number
    modelsWithMissingCost?: number
    netMarginVsPlanUsd: number
    netMarginVsCollectedUsd: number
    isLossMaking: boolean
  }
  models: UserDetailModelRow[]
  daily: UserDetailDailyPoint[]
}

export interface BucketFigures {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
}

export interface BucketKnownFlags {
  input: boolean
  output: boolean
  cacheRead: boolean
  cacheWrite: boolean
}

export interface TurnEconomics {
  billableTokens: number
  credits: number
  providerCostMicroCents: number
  providerCostUsd: number
  revenueUsd: number | null
  marginUsd: number | null
  marginPct: number | null
}

export interface CreditRateRouteMargin {
  routeId: number
  provider: string | null
  priority: number
  enabled: boolean
  providerCostMicroCentsPer1M: BucketFigures
  costKnown: BucketKnownFlags
  referenceTurn: TurnEconomics
}

export interface CreditRateModelRow {
  code: string
  provider: string
  enabled: boolean
  priceSource: PriceSource
  pricingVersion: number
  creditPricePer1M: BucketFigures
  providerCostMicroCentsPer1M: BucketFigures
  costKnown: BucketKnownFlags
  effectiveRates: BucketFigures
  cacheReadPctOfInput: number
  referenceTurn: TurnEconomics
  routes: CreditRateRouteMargin[]
  worstRouteMarginPct: number | null
}

export interface CreditRatesResponse {
  baselineCreditsPer1M: number
  tokensPerCredit: number
  creditsPerDollar: number
  referenceTurn: {
    freshTokens: number
    cacheHitTokens: number
    cacheWriteTokens: number
    outputTokens: number
  }
  models: CreditRateModelRow[]
  warnings: {
    modelsOnLegacyPricing: string[]
    modelsWithInvertedCachePricing: string[]
    modelsWithNoKnownCost: string[]
    creditsPerDollarUnset: boolean
  }
}

export interface SimulatePricingRouteMargin extends TurnEconomics {
  routeId: number
  provider: string | null
  priority: number
  enabled: boolean
  providerCostMicroCentsPer1M: BucketFigures
  costKnown: BucketKnownFlags
}

export interface SimulatePricingResponse extends TurnEconomics {
  model: {
    code: string
    provider: string
    enabled: boolean
    priceSource: PriceSource
    pricingVersion: number
    creditPricePer1M: BucketFigures
    providerCostMicroCentsPer1M: BucketFigures
    costKnown: BucketKnownFlags
  }
  tokens: BucketFigures
  settings: {
    baselineCreditsPer1M: number
    tokensPerCredit: number
    creditsPerDollar: number
  }
  routes: SimulatePricingRouteMargin[]
  worstRouteMarginPct: number | null
}
