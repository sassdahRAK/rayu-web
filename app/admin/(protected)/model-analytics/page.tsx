'use client'

import { useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { SectionHeader, Tabs } from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import { readPlanList } from '../../types'
import { CapacityTab } from './_components/CapacityTab'
import type { WindowTabFilterProps } from './_components/FilterBar'
import { ModelsCacheTab } from './_components/ModelsCacheTab'
import { OverviewTab } from './_components/OverviewTab'
import { PricingAuditTab } from './_components/PricingAuditTab'
import { UsersBurnTab } from './_components/UsersBurnTab'
import {
  type AnalyticsFilterState,
  type CohortKey,
  type PresetKey,
  type ScopeKey,
  isCustomDateRangeValid,
} from './_components/format'

const ANALYTICS_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'capacity', label: 'Provider Budgets' },
  { id: 'users', label: 'Users & Credits' },
  { id: 'models', label: 'Spend & Cache' },
  { id: 'pricing', label: 'Pricing Check' },
] as const

const TAB_GUIDES: Record<(typeof ANALYTICS_TABS)[number]['id'], string> = {
  overview: 'Track model usage, current credit balances, and provider capacity.',
  capacity:
    'Manage the provider wallets and token quotas used in the stock outlook.',
  users:
    'Inspect individual usage, provider costs, and personal credit balances.',
  models:
    'Compare revenue vs. upstream provider cost per model, and see how much prompt caching saves.',
  pricing:
    'Verify that customer credit prices cover provider costs, spot inverted cache rates, and simulate any token mix.',
}

type AnalyticsTabId = (typeof ANALYTICS_TABS)[number]['id']

function utcDateDaysAgo(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000)
  return d.toISOString().slice(0, 10)
}

export default function ModelAnalyticsPage() {
  const { apiFetch, token } = useAdmin()
  const [activeTab, setActiveTab] = useState<AnalyticsTabId>('overview')

  const [preset, setPreset] = useState<PresetKey>('24h')
  const [customFrom, setCustomFrom] = useState<string>(() => utcDateDaysAgo(30))
  const [customTo, setCustomTo] = useState<string>(() => utcDateDaysAgo(0))
  const [committedRange, setCommittedRange] = useState<{ from: string; to: string }>(() => ({
    from: utcDateDaysAgo(30),
    to: utcDateDaysAgo(0),
  }))

  const [scope, setScope] = useState<ScopeKey>('all')
  const [cohort, setCohort] = useState<CohortKey>('all')
  const [billingPlan, setBillingPlan] = useState('')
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
        // The cohort filters and the reports can still be used while plans are unavailable.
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
      scope,
      includeMedia,
      cohort,
      billingPlan,
    }),
    [preset, committedRange, scope, includeMedia, cohort, billingPlan],
  )

  const filterBarProps: WindowTabFilterProps = {
    filters: effectiveFilters,
    preset,
    onPresetChange: setPreset,
    customFrom,
    customTo,
    onCustomFromChange: handleCustomFromChange,
    onCustomToChange: handleCustomToChange,
    scope,
    onScopeChange: setScope,
    includeMedia,
    onIncludeMediaChange: setIncludeMedia,
    cohort,
    onCohortChange: setCohort,
    billingPlan,
    onBillingPlanChange: setBillingPlan,
    plans,
  }

  return (
    <div className="ma-page space-y-5">
      <SectionHeader
        title="Model & Cost Analytics"
        subtitle="Check provider costs, find unprofitable users, monitor remaining token stock, and verify model pricing."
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
          onChange={(id) => setActiveTab(id as AnalyticsTabId)}
        />
        <p className="m-0 text-sm text-[var(--muted)] font-sans">
          {TAB_GUIDES[activeTab]}
        </p>
      </div>

      {activeTab === 'overview' && (
        <OverviewTab filterBar={filterBarProps} refreshTick={refreshTick}
          openBudgets={() => setActiveTab('capacity')} />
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
