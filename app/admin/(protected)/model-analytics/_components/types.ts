export type BudgetType = 'usd_budget' | 'token_quota'
export type ResetCycle = 'none' | 'daily' | 'monthly'
export type UsageModality = 'llm' | 'ocr' | 'image' | 'video' | 'audio'
export type AnalyticsPreset =
  | 'today'
  | '24h'
  | 'yesterday'
  | '7d'
  | 'mtd'
  | '30d'
  | 'last_month'
  | '90d'
  | 'all'
  | 'custom'
export type PriceSource = 'creditsPer1M' | 'legacyMultiplier'

export interface AnalyticsWindowInfo {
  preset: AnalyticsPreset
  from: string | null
  to: string
  windowDays: number | null
  tz?: string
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
  creditsDeducted: number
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
  creditsDeducted: number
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
  creditsDeducted: number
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

export interface BalancePlanBreakdownRow {
  planCode: string
  planName: string
  isPaid: boolean
  planPriceUsd: number
  walletCount: number
  walletsWithCredits: number
  allocatedCredits: number
  usedCredits: number
  remainingCredits: number
  planRemainingCredits: number
  paygRemainingCredits: number
  utilizationPct: number
  mrrUsd: number
}

export interface CurrentBalancesResponse {
  asOf: string
  registeredUsers: number
  matchingUsers: number
  paidUsers: number
  walletsWithCredits: number
  teamWalletsWithCredits: number
  personalPlanCredits: number
  personalPaygCredits: number
  teamCredits: number
  teamPlanCredits?: number
  teamPaygCredits?: number
  expiringWithin7dCredits?: number
  expiringWithin30dCredits?: number
  nonExpiringCredits?: number
  totalCredits: number
  byPlan?: BalancePlanBreakdownRow[]
}

export interface ProviderStockRow {
  providerName: string
  providerLabel: string
  budgetId: number | null
  budgetLabel: string | null
  modelCode: string | null
  unit: 'usd' | 'tokens'
  stock: number | null
  dailyBurn: number | null
  activityDays: number
  daysLeft: number | null
  expectedDemand: number | null
  balanceCoverage: number | null
  recommendedBuy: number | null
  status: 'stock_unknown' | 'insufficient_history' | 'overlapping_budgets' | 'ready'
  resetAt: string | null
  expiresAt: string | null
  budgetUpdatedAt: string | null
}

export interface ProviderStockResponse {
  asOf: string
  lookbackDays: number
  horizonDays: 7 | 30
  providers: ProviderStockRow[]
}

export interface UserBurnRow extends BeforeAfterMetrics {
  userId: number
  creditsDeducted: number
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

export interface UsersAnalyticsTotals {
  requests: number
  totalTokens: number
  creditsDeducted: number
  afterCacheCredits: number
  afterCacheUsd: number
  remainingCredits: number
  totalCredits: number
}

export interface UsersAnalyticsResponse {
  window: AnalyticsWindowInfo
  total: number
  page: number
  pageSize: number
  lossMakingCount: number
  totals?: UsersAnalyticsTotals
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
  effectiveCostUsd?: number
  hasEstimatedCost?: boolean
}

export interface UserDetailDailyModelRow {
  day: string
  modelCode: string
  modelLabel: string
  providerCode: string
  requests: number
  inputTokens: number
  outputTokens: number
  cachedReadTokens: number
  totalTokens: number
  credits: number
  realCostUsd: number
  effectiveCostUsd: number
  hasEstimatedCost: boolean
  costKnown?: boolean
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
  dailyByModel?: UserDetailDailyModelRow[]
}

// ---- Daily Compute Breakdown & Next-Month Stock Forecast ----

export interface DailyRouteSlice {
  providerCode: string
  providerLabel: string
  modality: UsageModality
  requests: number
  failures: number
  inputTokens: number
  outputTokens: number
  cachedReadTokens: number
  cacheWriteTokens: number
  totalTokens: number
  creditsBilled: number
  creditsDeducted: number
  recordedCostUsd: number
  effectiveCostUsd: number
  hasEstimatedCost: boolean
  costKnown: boolean
}

export interface DailyModelBreakdownRow {
  modelCode: string
  modelLabel: string
  modality: UsageModality
  requests: number
  failures: number
  freshInputTokens: number
  cachedReadTokens: number
  cacheWriteTokens: number
  inputTokens: number
  outputTokens: number
  totalTokens: number
  cacheHitRatePct: number
  creditsBilled: number
  creditsDeducted: number
  recordedCostUsd: number
  effectiveCostUsd: number
  hasEstimatedCost: boolean
  costKnown: boolean
  routes: DailyRouteSlice[]
}

export interface DailyProviderBreakdownRow {
  providerCode: string
  providerLabel: string
  modelCount: number
  requests: number
  failures: number
  inputTokens: number
  outputTokens: number
  cachedReadTokens: number
  cacheWriteTokens: number
  totalTokens: number
  cacheHitRatePct: number
  creditsBilled: number
  creditsDeducted: number
  recordedCostUsd: number
  effectiveCostUsd: number
  hasEstimatedCost: boolean
  costKnown: boolean
}

export interface DailyBucketRow {
  day: string
  activeUsers: number
  requests: number
  failures: number
  freshInputTokens: number
  cachedReadTokens: number
  cacheWriteTokens: number
  inputTokens: number
  outputTokens: number
  totalTokens: number
  cacheHitRatePct: number
  creditsBilled: number
  creditsDeducted: number
  recordedCostUsd: number
  effectiveCostUsd: number
  hasEstimatedCost: boolean
  models: DailyModelBreakdownRow[]
  providers: DailyProviderBreakdownRow[]
}

export interface DailyAnalyticsResponse {
  window: AnalyticsWindowInfo
  totals: {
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
    creditsBilled: number
    creditsDeducted: number
    recordedCostUsd: number
    effectiveCostUsd: number
    hasEstimatedCost: boolean
    daysCount: number
    activeDaysCount: number
    avgDailyCostUsd: number
    avgDailyTokens: number
    avgDailyCredits: number
  }
  comparison: {
    latestDay: string
    previousDay: string
    costDeltaPct: number | null
    tokensDeltaPct: number | null
    creditsDeltaPct: number | null
  } | null
  days: DailyBucketRow[]
  modelTotals: DailyModelBreakdownRow[]
  providerTotals: DailyProviderBreakdownRow[]
}

export interface ModelCreditStockRow {
  modelCode: string
  modelLabel: string
  primaryProviderCode: string
  primaryProviderLabel: string
  mixSharePct: number
  allocatedCredits: number
  observedTokensPerCredit: number
  observedUsdPerCredit: number | null
  rateSource: 'observed' | 'catalog_fallback'
  costSource: 'recorded' | 'estimated' | 'catalog' | 'unknown'
  estimatedMixTokens: number
  estimatedInputTokens: number
  estimatedCachedReadTokens: number
  estimatedOutputTokens: number
  estimatedMixUsd: number | null
  singleModelCeilingTokens: number
  singleModelCeilingUsd: number | null
  lookbackTokens: number
  lookbackCredits: number
  lookbackEffectiveUsd: number
  routes: Array<{
    providerCode: string
    providerLabel: string
    sharePct: number
    estimatedTokens: number
    estimatedUsd: number | null
  }>
}

export interface ProviderCreditStockRow {
  providerName: string
  providerLabel: string
  mixSharePct: number
  allocatedCredits: number
  estimatedTokensNeeded: number
  estimatedUsdNeeded: number | null
  currentBudgetUsd: number | null
  currentBudgetTokens: number | null
  hasActiveBudget: boolean
  recommendedTopUpUsd: number | null
  recommendedTopUpTokens: number | null
  action: 'covered' | 'buy_usd' | 'buy_tokens' | 'set_cost'
  modelCount: number
}

export interface CreditStockPlanData {
  usableCreditsTotal: number
  effectiveCreditsPlanned: number
  utilizationPct: number
  lookbackDays: number
  assumedInputRatio: number
  summary: {
    totalEstimatedTokensNeeded: number
    totalEstimatedUsdNeeded: number | null
    modelsWithUsage: number
    modelsMissingCost: number
    providersNeedingTopUp: number
    totalRecommendedTopUpUsd: number
    blendedTokensPerCredit: number
    blendedUsdPerCredit: number | null
  }
  models: ModelCreditStockRow[]
  providers: ProviderCreditStockRow[]
}

export interface CreditStockPlanResponse {
  asOf: string
  filter: {
    scope: string
    cohort: string
    billingPlan: string | null
    excludeFreePlan: boolean
    lookbackDays: number
  }
  balances: CurrentBalancesResponse
  plan: CreditStockPlanData
}

export interface ForecastScenario {
  label: string
  description: string
  tokens: number
  credits: number
  costUsd: number | null
  grossMarginUsd: number | null
  grossMarginPct: number | null
}

export interface NextMonthModelPrediction {
  modelCode: string
  modelLabel: string
  primaryProviderCode: string
  primaryProviderLabel: string
  last30dTokens: number
  last30dCostUsd: number | null
  dailyAvgTokens: number
  dailyAvgCostUsd: number | null
  trendPct: number | null
  predictedNextMonthTokens: number
  predictedNextMonthCostUsd: number | null
  ceilingTokens: number
  ceilingCostUsd: number | null
  costConfidence: 'recorded' | 'estimated' | 'missing'
}

export interface NextMonthProviderPrep {
  providerName: string
  providerLabel: string
  hasActiveBudget: boolean
  currentStockUsd: number | null
  currentStockTokens: number | null
  dailyBurnUsd: number | null
  dailyBurnTokens: number
  runwayDays: number | null
  predictedNextMonthUsd: number | null
  predictedNextMonthTokens: number
  liabilityCoverageUsd: number | null
  liabilityCoverageTokens: number
  recommendedTopUpUsd: number | null
  recommendedTopUpTokens: number | null
  alertLevel: 'critical' | 'warning' | 'healthy' | 'unconfigured'
}

export interface ForecastTrajectoryPoint {
  day: string
  kind: 'actual' | 'forecast'
  costUsd: number
  tokens: number
  lowCostUsd?: number
  highCostUsd?: number
  lowTokens?: number
  highTokens?: number
}

export interface NextMonthForecastResponse {
  filter: CreditStockPlanResponse['filter']
  balances: CurrentBalancesResponse
  creditStockPlan: CreditStockPlanData
  forecast: {
    asOf: string
    horizonDays: number
    lookbackDays: number
    activeDaysInLookback: number
    confidence: 'high' | 'medium' | 'low'
    momentumFactor: number
    trendPct: number
    renewals: {
      activePaidSubscriptions: number
      activeTeamSubscriptions: number
      projectedRenewalCredits: number
      activePaidMrrUsd: number
      recent30dPaygRevenueUsd: number
      observedPlanUtilizationPct: number | null
    }
    unitEconomics: {
      projectedRevenueUsd: number
      projectedAiCostUsd: number | null
      projectedGrossProfitUsd: number | null
      projectedGrossMarginPct: number | null
      activePaidMrrUsd: number
      recent30dPaygRevenueUsd: number
    }
    scenarios: {
      conservative: ForecastScenario
      expected: ForecastScenario
      ceiling: ForecastScenario
    }
    models: NextMonthModelPrediction[]
    providers: NextMonthProviderPrep[]
    trajectory: ForecastTrajectoryPoint[]
    warnings: string[]
  }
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
