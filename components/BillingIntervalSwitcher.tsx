'use client'

import {
  BILLING_INTERVAL_META,
  enabledIntervalsForPlans,
  maxIntervalSavingsPercent,
  type BillingInterval,
  type Plan,
} from '@/lib/plans'
import { cn } from '@/lib/utils'

const INTERVAL_LABEL_KM: Record<BillingInterval, string> = {
  monthly: 'ប្រចាំខែ',
  quarterly: '3 ខែ',
  semiannual: '6 ខែ',
  yearly: 'ប្រចាំឆ្នាំ',
}

/**
 * Shared billing-cycle selector (`Monthly` / `3 Months` / `6 Months` / `Yearly`).
 *
 * Reused on `/plans`, `/dashboard/plan`, `/dashboard/team/new`, and
 * `/dashboard/team/[slug]` so there is a single source of truth for which
 * intervals are offered and what max savings badge each pill advertises.
 * Renders nothing when only `monthly` is enabled across the provided plans.
 */
export default function BillingIntervalSwitcher({
  plans,
  value,
  onChange,
  variant = 'public',
  className,
  km = false,
}: {
  plans: Plan[]
  value: BillingInterval
  onChange: (next: BillingInterval) => void
  variant?: 'public' | 'app'
  className?: string
  /** Public pages pass their EN/KH switch here; app surfaces keep English. */
  km?: boolean
}) {
  const intervals = enabledIntervalsForPlans(plans)
  if (intervals.length <= 1) return null

  const activeInterval = intervals.includes(value) ? value : intervals[0]

  if (variant === 'app') {
    return (
      <div
        role="radiogroup"
        aria-label={km ? 'វដ្តគិតថ្លៃ' : 'Billing cycle'}
        className={cn(
          'inline-flex flex-wrap items-center gap-1 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] p-1',
          className,
        )}
      >
        {intervals.map((interval) => {
          const selected = interval === activeInterval
          const savings = maxIntervalSavingsPercent(plans, interval)
          return (
            <button
              key={interval}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(interval)}
              className={cn(
                'inline-flex h-8 items-center gap-1.5 rounded-[7px] px-3 text-[12.5px] font-medium transition-colors',
                selected
                  ? 'bg-[var(--primary)] text-[var(--on-primary-button)]'
                  : 'text-[var(--body)] hover:text-[var(--ink-strong)]',
              )}
            >
              <span>{km ? INTERVAL_LABEL_KM[interval] : BILLING_INTERVAL_META[interval].label}</span>
              {savings > 0 && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none',
                    selected
                      ? 'bg-black/20 text-current'
                      : 'bg-[var(--primary-tint)] text-[var(--primary-text)]',
                  )}
                >
                  -{savings}%
                </span>
              )}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div
      role="radiogroup"
      aria-label={km ? 'វដ្តគិតថ្លៃ' : 'Billing cycle'}
      className={cn(
        'inline-flex flex-wrap items-center gap-0.5 rounded-full border border-[var(--hairline)] bg-[var(--strong)] p-1',
        className,
      )}
    >
      {intervals.map((interval) => {
        const selected = interval === activeInterval
        const savings = maxIntervalSavingsPercent(plans, interval)
        return (
          <button
            key={interval}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(interval)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
              selected
                ? 'bg-[var(--ink)] text-[var(--canvas)] shadow-sm'
                : 'text-[var(--muted)] hover:text-[var(--body)]',
            )}
          >
            <span>{km ? INTERVAL_LABEL_KM[interval] : BILLING_INTERVAL_META[interval].label}</span>
            {savings > 0 && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10.5px] font-semibold leading-none',
                  selected
                    ? 'bg-[var(--primary)] text-[var(--on-primary-button)]'
                    : 'bg-[var(--primary-tint)] text-[var(--primary-text)]',
                )}
              >
                {km ? `សន្សំបានរហូតដល់ ${savings}%` : `Save up to ${savings}%`}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
