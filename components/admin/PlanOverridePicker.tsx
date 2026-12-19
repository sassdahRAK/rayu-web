'use client'

import { useState } from 'react'
import {
  BILLING_INTERVALS,
  BILLING_INTERVAL_META,
  type BillingInterval,
  type PlanKind,
} from '@/lib/plans'
import { Field } from './ui'

export interface OverridePlanOption {
  code: string
  name: string
  visibility: 'public' | 'private'
  availability: string
  planKind?: PlanKind
}

/**
 * Shared admin plan-override picker with Public vs Private Custom `<optgroup>`s
 * and a multi-cycle billing interval selector (`1m / 3m / 6m / 12m`).
 *
 * Reused on both `/admin/users/[id]` and `/admin/organizations/[id]`.
 */
export default function PlanOverridePicker({
  currentCode,
  plans,
  busy,
  label = 'Plan',
  helperText,
  onApply,
}: {
  currentCode: string
  plans: OverridePlanOption[]
  busy?: boolean
  label?: string
  helperText?: string
  onApply: (planCode: string, billingInterval: BillingInterval) => Promise<void> | void
}) {
  const [selectedCode, setSelectedCode] = useState(currentCode)
  const [interval, setInterval] = useState<BillingInterval>('monthly')

  const livePlans = plans.filter((p) => p.availability !== 'retired')
  const publicBasePlans = livePlans.filter(
    (p) => p.visibility !== 'private' && p.planKind !== 'addon',
  )
  const addonPlans = livePlans.filter((p) => p.planKind === 'addon')
  const privateBasePlans = livePlans.filter(
    (p) => p.visibility === 'private' && p.planKind !== 'addon',
  )
  const currentMissing =
    Boolean(currentCode) && !livePlans.some((p) => p.code === currentCode)

  const effectiveCode = selectedCode || currentCode
  const isFree = effectiveCode === 'free'
  const applyingRetired = currentMissing && effectiveCode === currentCode

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_180px_auto] gap-3 items-end">
        <Field label={label}>
          <select
            className="admin-select w-full text-sm"
            value={effectiveCode}
            disabled={busy || (livePlans.length === 0 && !currentCode)}
            onChange={(e) => setSelectedCode(e.target.value)}
          >
            {!effectiveCode && <option value="">Select a plan…</option>}
            {currentMissing && (
              <option value={currentCode}>{currentCode} (current / retired)</option>
            )}
            {publicBasePlans.length > 0 && (
              <optgroup label="Public Base Plans">
                {publicBasePlans.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name} ({p.code})
                  </option>
                ))}
              </optgroup>
            )}
            {addonPlans.length > 0 && (
              <optgroup label="Stackable Add-on Plans (keeps Base untouched)">
                {addonPlans.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name} ({p.code}) [Add-on{p.visibility === 'private' ? ' · Private' : ''}]
                  </option>
                ))}
              </optgroup>
            )}
            {privateBasePlans.length > 0 && (
              <optgroup label="Private Custom Base Plans">
                {privateBasePlans.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name} ({p.code})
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
            disabled={busy || isFree}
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
          className="btn-primary text-xs py-2.5 px-4 h-10"
          disabled={busy || !effectiveCode || applyingRetired}
          onClick={() => void onApply(effectiveCode, isFree ? 'monthly' : interval)}
        >
          {busy ? 'Applying…' : 'Apply Plan'}
        </button>
      </div>

      {helperText && (
        <div className="text-[11px] font-mono text-slate-400 leading-snug">
          {helperText}
        </div>
      )}
    </div>
  )
}
