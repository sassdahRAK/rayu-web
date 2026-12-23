/**
 * Shared helpers for per-model `discountPercent` (integer 0..100).
 *
 * Consumer APIs already return effective prices and multipliers, so public and
 * dashboard surfaces use `normalizeDiscountPercent` / `formatDiscountBadge` only
 * for display. `applyDiscountPreview` is strictly for admin previews alongside
 * stored base rates.
 */

export const MIN_DISCOUNT_PERCENT = 0
export const MAX_DISCOUNT_PERCENT = 100

/** True only for whole numbers in the inclusive range 0..100. */
export function isValidDiscountPercent(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= MIN_DISCOUNT_PERCENT &&
    value <= MAX_DISCOUNT_PERCENT
  )
}

/** Normalizes missing, null, or invalid discount values to 0. */
export function normalizeDiscountPercent(value: unknown): number {
  return isValidDiscountPercent(value) ? value : 0
}

/** Display badge label (e.g. "20% off"), or null when disabled (0). */
export function formatDiscountBadge(discountPercent: unknown): string | null {
  const pct = normalizeDiscountPercent(discountPercent)
  return pct > 0 ? `${pct}% off` : null
}

/**
 * Validates an admin form discount input (0..100 integer).
 * Empty/missing is allowed and treated as 0 (disabled).
 */
export function validateDiscountPercent(
  value: string | number | null | undefined,
): string | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed === '') return null
    if (!/^\d+$/.test(trimmed)) {
      return 'must be a whole number between 0 and 100'
    }
    const n = Number(trimmed)
    if (!isValidDiscountPercent(n)) {
      return 'must be a whole number between 0 and 100'
    }
    return null
  }
  if (!isValidDiscountPercent(value)) {
    return 'must be a whole number between 0 and 100'
  }
  return null
}

/**
 * Admin-only preview helper: applies `discountPercent` ONCE before rounding.
 * Do not call on consumer/public catalog prices, which are already effective.
 */
export function applyDiscountPreview(amount: number, discountPercent: unknown): number {
  const pct = normalizeDiscountPercent(discountPercent)
  if (!Number.isFinite(amount) || pct <= 0) return amount
  if (pct >= 100) return 0
  return (amount * (100 - pct)) / 100
}
