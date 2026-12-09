'use client'

import { Calendar, Globe } from 'lucide-react'
import {
  type AnalyticsFilterState,
  type CohortKey,
  type PresetKey,
  type ScopeKey,
  isCustomDateRangeValid,
} from './format'

const PRESET_OPTIONS: Array<{ value: PresetKey; label: string }> = [
  { value: 'today', label: 'Today (24h)' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: '7d', label: '7d' },
  { value: 'mtd', label: 'MTD' },
  { value: '30d', label: '30d' },
  { value: 'last_month', label: 'Last Mo' },
  { value: '90d', label: '90d' },
  { value: 'all', label: 'All' },
  { value: 'custom', label: 'Custom' },
]

const SCOPE_OPTIONS: Array<{ value: ScopeKey; label: string }> = [
  { value: 'all', label: 'All traffic' },
  { value: 'personal', label: 'Personal' },
  { value: 'team', label: 'Team' },
]

const COHORT_OPTIONS: Array<{ value: CohortKey; label: string }> = [
  { value: 'all', label: 'All customers' },
  { value: 'paid', label: 'Paid (excl. Free)' },
  { value: 'free', label: 'Free only' },
  { value: 'subscriber', label: 'Paid subscribers' },
  { value: 'payg', label: 'PAYG buyers' },
  { value: 'unknown', label: 'Unknown' },
]

export interface AnalyticsFilterBarProps {
  preset: PresetKey
  onPresetChange: (preset: PresetKey) => void
  customFrom: string
  customTo: string
  onCustomFromChange: (from: string) => void
  onCustomToChange: (to: string) => void
  tz: string
  localTz: string
  onTzChange: (tz: string) => void
  scope: ScopeKey
  onScopeChange: (scope: ScopeKey) => void
  includeMedia: boolean
  onIncludeMediaChange: (includeMedia: boolean) => void
  cohort: CohortKey
  onCohortChange: (cohort: CohortKey) => void
  billingPlan: string
  onBillingPlanChange: (plan: string) => void
  excludeFreePlan: boolean
  onExcludeFreePlanChange: (exclude: boolean) => void
  plans: Array<{ code: string; name: string }>
}

/**
 * Shared time-window, timezone, account-scope, cohort/plan, and media-traffic filter bar
 * rendered across time-windowed analytics tabs.
 */
export function AnalyticsFilterBar({
  preset,
  onPresetChange,
  customFrom,
  customTo,
  onCustomFromChange,
  onCustomToChange,
  tz,
  localTz,
  onTzChange,
  scope,
  onScopeChange,
  includeMedia,
  onIncludeMediaChange,
  cohort,
  onCohortChange,
  billingPlan,
  onBillingPlanChange,
  excludeFreePlan,
  onExcludeFreePlanChange,
  plans,
}: AnalyticsFilterBarProps) {
  const customRangeValid = isCustomDateRangeValid(customFrom, customTo)
  const effectiveLocalLabel = localTz === 'UTC' ? 'Local' : localTz.split('/').pop()?.replace(/_/g, ' ') || localTz
  const isLocalActive = tz !== 'UTC' && localTz !== 'UTC'

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] px-4 py-3 space-y-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-sans font-medium text-[var(--muted)]">
              <Calendar size={13} aria-hidden="true" />
              Window
            </span>
            <div className="seg flex-wrap" role="group" aria-label="Time window preset">
              {PRESET_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={preset === opt.value || (opt.value === 'today' && preset === '24h')}
                  className={preset === opt.value || (opt.value === 'today' && preset === '24h') ? 'active' : ''}
                  onClick={() => onPresetChange(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {localTz !== 'UTC' && (
            <div className="flex items-center gap-1.5">
              <Globe size={13} className="text-[var(--muted)]" aria-hidden="true" />
              <div className="seg" role="group" aria-label="Day bucket timezone">
                <button
                  type="button"
                  aria-pressed={isLocalActive}
                  className={isLocalActive ? 'active' : ''}
                  onClick={() => onTzChange(localTz)}
                  title={`Group daily buckets in ${localTz}`}
                >
                  {effectiveLocalLabel}
                </button>
                <button
                  type="button"
                  aria-pressed={!isLocalActive}
                  className={!isLocalActive ? 'active' : ''}
                  onClick={() => onTzChange('UTC')}
                  title="Group daily buckets in UTC"
                >
                  UTC
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-[var(--border)]">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-sans font-medium text-[var(--muted)]">Account</span>
            <div className="seg" role="group" aria-label="Usage scope">
              {SCOPE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={scope === opt.value}
                  className={scope === opt.value ? 'active' : ''}
                  onClick={() => onScopeChange(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
            Customer
            <select
              value={cohort}
              onChange={(e) => {
                const next = e.target.value as CohortKey
                onCohortChange(next)
                if (next === 'free') onExcludeFreePlanChange(false)
              }}
              className="admin-select py-1.5 text-xs"
            >
              {COHORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-[var(--muted)]">
            Plan
            <select
              value={billingPlan}
              onChange={(e) => onBillingPlanChange(e.target.value)}
              className="admin-select py-1.5 text-xs"
            >
              <option value="">All plans</option>
              {plans.map((plan) => (
                <option key={plan.code} value={plan.code}>
                  {plan.name}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            aria-pressed={excludeFreePlan || cohort === 'paid'}
            onClick={() => {
              if (cohort === 'paid') {
                onCohortChange('all')
                onExcludeFreePlanChange(false)
              } else {
                const next = !excludeFreePlan
                onExcludeFreePlanChange(next)
                if (next && cohort === 'free') onCohortChange('all')
              }
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-sans border transition-colors cursor-pointer ${
              excludeFreePlan || cohort === 'paid'
                ? 'bg-[rgba(137,94,246,0.12)] text-[var(--green)] border-[rgba(137,94,246,0.35)] font-semibold'
                : 'bg-[var(--bg3)] text-[var(--text)] border-[var(--border)] hover:border-white/20'
            }`}
          >
            <span>Exclude Free Plan</span>
          </button>
        </div>

        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg3)] text-xs font-sans text-[var(--text)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includeMedia}
            onChange={(e) => onIncludeMediaChange(e.target.checked)}
            className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
          />
          <span>Include media</span>
        </label>
      </div>

      {preset === 'custom' && (
        <div className="flex items-center gap-3 flex-wrap pt-2.5 border-t border-[var(--border)]">
          <label className="inline-flex items-center gap-2 text-xs font-sans text-[var(--muted)]">
            <span>From ({tz})</span>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => onCustomFromChange(e.target.value)}
              aria-label={`Custom start date (${tz})`}
              className="admin-input py-1.5 px-2.5 text-xs font-mono"
            />
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-sans text-[var(--muted)]">
            <span>To ({tz})</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => onCustomToChange(e.target.value)}
              aria-label={`Custom end date (${tz})`}
              className="admin-input py-1.5 px-2.5 text-xs font-mono"
            />
          </label>
          {!customRangeValid && (
            <span className="text-xs font-sans text-amber-300">
              Start date must be on or before end date.
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export type WindowTabFilterProps = AnalyticsFilterBarProps & {
  filters: AnalyticsFilterState
}
