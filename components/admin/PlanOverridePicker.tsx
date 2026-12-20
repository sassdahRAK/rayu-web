'use client'

import { useState } from 'react'
import {
  BILLING_INTERVALS,
  BILLING_INTERVAL_META,
  type BillingInterval,
} from '@/lib/plans'
import {
  filterPlansForPickerMode,
  type FilteredPickerGroups,
  type OverridePlanOption,
  type PlanOverridePickerMode,
} from '@/app/admin/planOverride'
import { Field } from './ui'

export {
  filterPlansForPickerMode,
  type FilteredPickerGroups,
  type OverridePlanOption,
  type PlanOverridePickerMode,
}

const MODE_DEFAULTS: Record<
  PlanOverridePickerMode,
  {
    publicGroupLabel: string
    privateGroupLabel: string
    placeholder: string
    submitLabel: string
    busyLabel: string
    emptyMessage: string
  }
> = {
  'personal-base': {
    publicGroupLabel: 'Public Personal Base Plans',
    privateGroupLabel: 'Private Custom Base Plans',
    placeholder: 'Select a personal plan…',
    submitLabel: 'Apply Personal Plan',
    busyLabel: 'Applying…',
    emptyMessage: 'No active personal base plans available.',
  },
  team: {
    publicGroupLabel: 'Public Team Plans',
    privateGroupLabel: 'Private Custom Team Plans',
    placeholder: 'Select a team plan…',
    submitLabel: 'Apply Team Plan',
    busyLabel: 'Applying…',
    emptyMessage: 'No active team plans available.',
  },
  addon: {
    publicGroupLabel: 'Public Add-on Plans',
    privateGroupLabel: 'Private Custom Add-on Plans',
    placeholder: 'Select an add-on plan…',
    submitLabel: 'Assign Add-on Plan',
    busyLabel: 'Assigning…',
    emptyMessage: 'No active add-on plans configured yet.',
  },
}

/**
 * Shared admin plan-override picker with mode-scoped Public vs Private Custom
 * `<optgroup>`s and a multi-cycle billing interval selector (`1m / 3m / 6m / 12m`).
 *
 * Reused across `/admin/users/[id]` (Personal Base, Team, and Add-on controls)
 * and `/admin/organizations/[id]` (Team control).
 */
export default function PlanOverridePicker({
  currentCode,
  plans,
  mode = 'personal-base',
  busy,
  disabled,
  submitDisabled,
  label = 'Plan',
  placeholder,
  submitLabel,
  busyLabel,
  emptyMessage,
  helperText,
  onApply,
}: {
  currentCode: string
  plans: OverridePlanOption[]
  mode?: PlanOverridePickerMode
  busy?: boolean
  disabled?: boolean
  submitDisabled?: boolean
  label?: string
  placeholder?: string
  submitLabel?: string
  busyLabel?: string
  emptyMessage?: string
  helperText?: string
  onApply: (planCode: string, billingInterval: BillingInterval) => Promise<void> | void
}) {
  const [selectedCode, setSelectedCode] = useState(currentCode)
  const [interval, setInterval] = useState<BillingInterval>('monthly')

  const meta = MODE_DEFAULTS[mode]
  const { publicPlans, privatePlans, allLivePlans } = filterPlansForPickerMode(plans, mode)
  const currentMissing =
    Boolean(currentCode) && !allLivePlans.some((p) => p.code === currentCode)

  const effectiveCode = selectedCode || currentCode
  const isFree = effectiveCode === 'free'
  const applyingRetired = currentMissing && effectiveCode === currentCode
  const isEmpty = allLivePlans.length === 0 && !currentCode
  const controlsDisabled = Boolean(busy || disabled || isEmpty)

  return (
    <div className="space-y-3">
      {isEmpty ? (
        <div className="rounded-xl border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs font-mono text-slate-400">
          {emptyMessage ?? meta.emptyMessage}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_180px_auto] gap-3 items-end">
          <Field label={label}>
            <select
              className="admin-select w-full text-sm"
              value={effectiveCode}
              disabled={controlsDisabled}
              onChange={(e) => setSelectedCode(e.target.value)}
            >
              {!effectiveCode && (
                <option value="">{placeholder ?? meta.placeholder}</option>
              )}
              {currentMissing && (
                <option value={currentCode}>{currentCode} (current / retired)</option>
              )}
              {publicPlans.length > 0 && (
                <optgroup label={meta.publicGroupLabel}>
                  {publicPlans.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name} ({p.code})
                      {mode === 'addon' && p.stackGroup ? ` · ${p.stackGroup}` : ''}
                    </option>
                  ))}
                </optgroup>
              )}
              {privatePlans.length > 0 && (
                <optgroup label={meta.privateGroupLabel}>
                  {privatePlans.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name} ({p.code})
                      {mode === 'addon' && p.stackGroup ? ` · ${p.stackGroup}` : ''} [Private]
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </Field>

          <Field label="Billing cycle">
            <select
              className="admin-select w-full text-sm"
              value={isFree ? 'monthly' : interval}
              disabled={controlsDisabled || isFree}
              onChange={(e) => setInterval(e.target.value as BillingInterval)}
            >
              {BILLING_INTERVALS.map((i) => (
                <option key={i} value={i}>
                  {BILLING_INTERVAL_META[i].label} ({BILLING_INTERVAL_META[i].termDays}d)
                </option>
              ))}
            </select>
          </Field>

          <button
            type="button"
            className="btn-primary text-xs py-2.5 px-4 h-10 whitespace-nowrap"
            disabled={controlsDisabled || Boolean(submitDisabled) || !effectiveCode || applyingRetired}
            onClick={() => void onApply(effectiveCode, isFree ? 'monthly' : interval)}
          >
            {busy ? (busyLabel ?? meta.busyLabel) : (submitLabel ?? meta.submitLabel)}
          </button>
        </div>
      )}

      {helperText && (
        <div className="text-[11px] font-mono text-slate-400 leading-snug">
          {helperText}
        </div>
      )}
    </div>
  )
}
