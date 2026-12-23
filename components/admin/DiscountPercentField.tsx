'use client'

import { Field } from '@/components/admin/ui'
import {
  MAX_DISCOUNT_PERCENT,
  MIN_DISCOUNT_PERCENT,
  validateDiscountPercent,
} from '@/lib/modelDiscount'

export interface DiscountPercentFieldProps {
  value: number
  onChange: (value: number) => void
  label?: string
  hint?: string
  error?: string | null
  id?: string
}

/**
 * Reusable admin input for per-model `discountPercent` (integer 0..100).
 * Empty clears to 0 (disabled). Non-integers and out-of-range values remain
 * surfaced to `error` so parent forms can block submission.
 */
export function DiscountPercentField({
  value,
  onChange,
  label = 'Discount (%)',
  hint = 'Whole number 0–100. 0 disables; 100 makes the model free (access, rate & concurrency limits still apply).',
  error,
  id,
}: DiscountPercentFieldProps) {
  const validationError = error ?? validateDiscountPercent(value)
  const inputValue = Number.isFinite(value) ? value : ''

  return (
    <div>
      <Field label={label}>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={MIN_DISCOUNT_PERCENT}
          max={MAX_DISCOUNT_PERCENT}
          step={1}
          aria-label={label}
          aria-invalid={validationError ? true : undefined}
          className="admin-input w-full font-mono text-xs"
          value={inputValue}
          onChange={(e) => {
            const raw = e.target.value.trim()
            onChange(raw === '' ? 0 : Number(raw))
          }}
        />
      </Field>
      {validationError ? (
        <p className="text-[11px] font-mono text-rose-400 mt-1 mb-0">{validationError}</p>
      ) : hint ? (
        <p className="text-[10px] text-slate-500 mt-1 mb-0 font-mono">{hint}</p>
      ) : null}
    </div>
  )
}
