'use client'

import { useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { SectionHeader, Tabs } from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import { readPlanList } from '../../types'
import { CapacityTab } from './_components/CapacityTab'
import { DailyBreakdownTab } from './_components/DailyBreakdownTab'
import type { WindowTabFilterProps } from './_components/FilterBar'
import { ForecastTab } from './_components/ForecastTab'
import { ModelsCacheTab } from './_components/ModelsCacheTab'
import { OverviewTab } from './_components/OverviewTab'
import { PricingAuditTab } from './_components/PricingAuditTab'
import { UsersBurnTab } from './_components/UsersBurnTab'
import {
  type AnalyticsFilterState,
  type CohortKey,
  type PresetKey,
  type ScopeKey,
  detectBrowserTimezone,
  isCustomDateRangeValid,
} from './_components/format'

const ANALYTICS_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'daily', label: 'Daily Cost' },
  { id: 'forecast', label: 'Forecast & Stock' },
  { id: 'users', label: 'Users & Credits' },
  { id: 'models', label: 'Spend & Cache' },
  { id: 'capacity', label: 'Provider Budgets' },
  { id: 'pricing', label: 'Pricing Check' },
] as const

const TAB_GUIDES: Record<(typeof ANALYTICS_TABS)[number]['id'], string> = {
  overview:
    'Live pulse of model & provider compute, top users, current usable credits, and daily burn trends.',
  daily:
    'Day-by-day compute cost, tokens, and credits broken down by model, provider, and top active users.',
  forecast:
    'Combine total usable remaining credits (with Paid / Exclude Free filtering), estimate tokens needed per model, and predict next-month upstream costs.',
  users:
    'Inspect individual user compute, provider costs, daily model usage, and credit balances.',
  models:
    'Compare implied revenue vs. upstream provider cost per model, and measure prompt-cache savings.',
  capacity:
    'Manage upstream provider USD wallets and flat-rate token quotas used in runway & stock alerts.',
  pricing:
    'Verify customer credit prices cover provider costs, spot inverted cache rates, and simulate any token mix.',
}

type AnalyticsTabId = (typeof ANALYTICS_TABS)[number]['id']

function utcDateDaysAgo(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000)
  return d.toISOString().slice(0, 10)
}

export default function ModelAnalyticsPage() {
  const { apiFetch, token } = useAdmin()
  const [activeTab, setActiveTab] = useState<AnalyticsTabId>('overview')
  const [focusedDailyDay, setFocusedDailyDay] = useState<string | null>(null)

  // Default to Today (24h) so opening the dashboard immediately answers today's compute & top users.
  const [preset, setPreset] = useState<PresetKey>('today')
  const [customFrom, setCustomFrom] = useState<string>(() => utcDateDaysAgo(30))
  const [customTo, setCustomTo] = useState<string>(() => utcDateDaysAgo(0))
  const [committedRange, setCommittedRange] = useState<{ from: string; to: string }>(() => ({
    from: utcDateDaysAgo(30),
    to: utcDateDaysAgo(0),
  }))

  // Hydration-safe browser timezone detection: start at UTC on server, adopt local zone on client.
  const [localTz, setLocalTz] = useState<string>('UTC')
  const [tz, setTz] = useState<string>('UTC')
  useEffect(() => {
    const detected = detectBrowserTimezone()
    setLocalTz(detected)
    setTz(detected)
  }, [])

  const [scope, setScope] = useState<ScopeKey>('all')
  const [cohort, setCohort] = useState<CohortKey>('all')
  const [billingPlan, setBillingPlan] = useState('')
  const [excludeFreePlan, setExcludeFreePlan] = useState(false)
  const [plans, setPlans] = useState<Array<{ code: string; name: string }>>([])
  const [includeMedia, setIncludeMedia] = useState(false)
  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    void (async () => {
      try {
        const res = await apiFetch('/admin/plans', { cache: 'no-store', signal: controller.signal })
        if (!res.ok) return
        const list = readPlanList(await res.json())
        if (!controller.signal.aborted) setPlans(list)
      } catch {
        // Cohort filters and reports remain usable even if plans fail to load.
      }
    })()
    return () => controller.abort()
  }, [apiFetch, token, refreshTick])

  function handleCustomFromChange(nextFrom: string) {
    setCustomFrom(nextFrom)
    if (isCustomDateRangeValid(nextFrom, customTo)) {
      setCommittedRange({ from: nextFrom, to: customTo })
    }
  }

  function handleCustomToChange(nextTo: string) {
    setCustomTo(nextTo)
    if (isCustomDateRangeValid(customFrom, nextTo)) {
      setCommittedRange({ from: customFrom, to: nextTo })
    }
  }

  const effectiveFilters = useMemo<AnalyticsFilterState>(
    () => ({
      preset,
      ...(preset === 'custom' ? committedRange : {}),
      tz,
      scope,
      includeMedia,
      cohort,
      billingPlan,
      excludeFreePlan,
    }),
    [preset, committedRange, tz, scope, includeMedia, cohort, billingPlan, excludeFreePlan],
  )

  const filterBarProps: WindowTabFilterProps = {
    filters: effectiveFilters,
    preset,
    onPresetChange: setPreset,
    customFrom,
    customTo,
    onCustomFromChange: handleCustomFromChange,
    onCustomToChange: handleCustomToChange,
    tz,
    localTz,
    onTzChange: setTz,
    scope,
    onScopeChange: setScope,
    includeMedia,
    onIncludeMediaChange: setIncludeMedia,
    cohort,
    onCohortChange: setCohort,
    billingPlan,
    onBillingPlanChange: setBillingPlan,
    excludeFreePlan,
    onExcludeFreePlanChange: setExcludeFreePlan,
    plans,
  }

  return (
    <div className="ma-page space-y-5">
      <SectionHeader
        title="Model & Cost Analytics"
        subtitle="Track daily model & provider compute, inspect top users, estimate per-model token stock from remaining credits, and predict next-month costs."
        actions={
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-sans font-medium text-[var(--text)] bg-[var(--bg3)] hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer"
          >
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
        }
      />

      <div className="space-y-2">
        <Tabs
          tabs={ANALYTICS_TABS.map((t) => ({ ...t }))}
          active={activeTab}
          onChange={(id) => {
            setFocusedDailyDay(null)
            setActiveTab(id as AnalyticsTabId)
          }}
        />
        <p className="m-0 text-sm text-[var(--muted)] font-sans">{TAB_GUIDES[activeTab]}</p>
      </div>

      {activeTab === 'overview' && (
        <OverviewTab
          filterBar={filterBarProps}
          refreshTick={refreshTick}
          openBudgets={() => setActiveTab('capacity')}
          openForecast={() => setActiveTab('forecast')}
          openUsers={() => setActiveTab('users')}
          openDaily={(day) => {
            setFocusedDailyDay(day ?? null)
            if (preset === 'today' || preset === '24h' || preset === 'yesterday') {
              setPreset('30d')
            }
            setActiveTab('daily')
          }}
        />
      )}
      {activeTab === 'daily' && (
        <DailyBreakdownTab
          filterBar={filterBarProps}
          refreshTick={refreshTick}
          initialSelectedDay={focusedDailyDay}
        />
      )}
      {activeTab === 'forecast' && (
        <ForecastTab
          plans={plans}
          tz={tz}
          refreshTick={refreshTick}
          openBudgets={() => setActiveTab('capacity')}
        />
      )}
      {activeTab === 'models' && (
        <ModelsCacheTab filterBar={filterBarProps} refreshTick={refreshTick} />
      )}
      {activeTab === 'users' && (
        <UsersBurnTab filterBar={filterBarProps} refreshTick={refreshTick} />
      )}
      {activeTab === 'capacity' && <CapacityTab refreshTick={refreshTick} />}
      {activeTab === 'pricing' && <PricingAuditTab refreshTick={refreshTick} />}
    </div>
  )
}
