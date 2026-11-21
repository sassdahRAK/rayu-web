'use client'

import { useMemo, useState } from 'react'
import { Calendar, RefreshCw } from 'lucide-react'
import { SectionHeader, Tabs } from '@/components/admin/ui'
import { CapacityTab } from './_components/CapacityTab'
import { ModelsCacheTab } from './_components/ModelsCacheTab'
import { PricingAuditTab } from './_components/PricingAuditTab'
import { UsersBurnTab } from './_components/UsersBurnTab'
import {
  type AnalyticsFilterState,
  type PresetKey,
  type ScopeKey,
  isCustomDateRangeValid,
} from './_components/format'

const ANALYTICS_TABS = [
  { id: 'models', label: 'Spend & Cache' },
  { id: 'users', label: 'Users & Profit' },
  { id: 'capacity', label: 'Budgets & Tokens' },
  { id: 'pricing', label: 'Pricing Audit' },
] as const

const TAB_GUIDES: Record<(typeof ANALYTICS_TABS)[number]['id'], string> = {
  models:
    'Start here to see how much upstream providers cost, how much prompt caching saves, and click any model row to inspect its failover routes.',
  users:
    'Find users costing more than they pay. Use "Loss-Making Only" and click any row for daily spend and model details.',
  capacity:
    'Track how many tokens or dollars you have budgeted per provider, how much is spent, and how much capacity remains.',
  pricing:
    'Audit whether each model’s credit price covers wholesale provider costs (including worst-case failover routes) and simulate any turn.',
}

type AnalyticsTabId = (typeof ANALYTICS_TABS)[number]['id']

const PRESET_OPTIONS: Array<{ value: PresetKey; label: string }> = [
  { value: '24h', label: '24h' },
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
  { value: '90d', label: '90d' },
  { value: 'all', label: 'All' },
  { value: 'custom', label: 'Custom' },
]

const SCOPE_OPTIONS: Array<{ value: ScopeKey; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'personal', label: 'Personal' },
  { value: 'team', label: 'Team' },
]

function utcDateDaysAgo(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000)
  return d.toISOString().slice(0, 10)
}

export default function ModelAnalyticsPage() {
  const [activeTab, setActiveTab] = useState<AnalyticsTabId>('models')

  const [preset, setPreset] = useState<PresetKey>('30d')
  const [customFrom, setCustomFrom] = useState<string>(() => utcDateDaysAgo(30))
  const [customTo, setCustomTo] = useState<string>(() => utcDateDaysAgo(0))
  const [committedRange, setCommittedRange] = useState<{ from: string; to: string }>(() => ({
    from: utcDateDaysAgo(30),
    to: utcDateDaysAgo(0),
  }))

  const [scope, setScope] = useState<ScopeKey>('all')
  const [includeMedia, setIncludeMedia] = useState(false)
  const [refreshTick, setRefreshTick] = useState(0)

  const customRangeValid = isCustomDateRangeValid(customFrom, customTo)
  const isWindowTab = activeTab === 'models' || activeTab === 'users'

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
    () =>
      preset === 'custom'
        ? {
            preset: 'custom',
            from: committedRange.from,
            to: committedRange.to,
            scope,
            includeMedia,
          }
        : {
            preset,
            scope,
            includeMedia,
          },
    [preset, committedRange.from, committedRange.to, scope, includeMedia],
  )

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Model & Cost Analytics"
        subtitle="See what providers cost you, which users burn past their plans, remaining token budgets, and model profitability."
        actions={
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-sans font-medium text-[var(--text)] bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer"
          >
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* Shared Filter Bar */}
      <div className="card p-4 rounded-xl border border-[var(--border)] bg-[var(--bg2)] space-y-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            {/* Time Window Presets */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-sans font-semibold uppercase tracking-wider text-slate-300">
                <Calendar size={13} />
                Window
              </span>
              <div className="seg" role="group" aria-label="Time window preset">
                {PRESET_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={preset === opt.value}
                    className={preset === opt.value ? 'active' : ''}
                    onClick={() => setPreset(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Scope Toggle */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-sans font-semibold uppercase tracking-wider text-slate-300">
                Scope
              </span>
              <div className="seg" role="group" aria-label="Usage scope">
                {SCOPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={scope === opt.value}
                    className={scope === opt.value ? 'active' : ''}
                    onClick={() => setScope(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Include Media Toggle */}
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg3)] text-[13px] font-sans text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeMedia}
                onChange={(e) => setIncludeMedia(e.target.checked)}
                className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
              />
              <span>Include Media</span>
            </label>
          </div>

          {!isWindowTab && (
            <span className="text-xs font-sans text-slate-400">
              {activeTab === 'capacity'
                ? 'Showing live provider budget cycles'
                : 'Showing current catalog rates & simulator'}
            </span>
          )}
        </div>

        {/* Custom Date Range Pickers */}
        {preset === 'custom' && (
          <div className="flex items-center gap-3 flex-wrap pt-2 border-t border-[var(--border)]">
            <label className="inline-flex items-center gap-2 text-xs font-mono text-[var(--muted)]">
              <span>From (UTC)</span>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => handleCustomFromChange(e.target.value)}
                aria-label="Custom start date UTC"
                className="admin-input py-1.5 px-2.5 text-xs font-mono"
              />
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-mono text-[var(--muted)]">
              <span>To (UTC)</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => handleCustomToChange(e.target.value)}
                aria-label="Custom end date UTC"
                className="admin-input py-1.5 px-2.5 text-xs font-mono"
              />
            </label>
            {!customRangeValid && (
              <span className="text-xs font-mono text-amber-300">
                Start date must be on or before end date.
              </span>
            )}
          </div>
        )}
      </div>

      {/* 4-Tab Switcher */}
      <div className="space-y-2.5">
        <Tabs
          tabs={ANALYTICS_TABS.map((t) => ({ ...t }))}
          active={activeTab}
          onChange={(id) => setActiveTab(id as AnalyticsTabId)}
        />
        <p className="m-0 text-[13px] text-slate-300 font-sans">
          {TAB_GUIDES[activeTab]}
        </p>
      </div>

      {/* Lazy Tab Panels */}
      {activeTab === 'models' && (
        <ModelsCacheTab filters={effectiveFilters} refreshTick={refreshTick} />
      )}
      {activeTab === 'users' && (
        <UsersBurnTab filters={effectiveFilters} refreshTick={refreshTick} />
      )}
      {activeTab === 'capacity' && <CapacityTab refreshTick={refreshTick} />}
      {activeTab === 'pricing' && <PricingAuditTab refreshTick={refreshTick} />}
    </div>
  )
}