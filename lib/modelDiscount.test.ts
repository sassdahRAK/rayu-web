import {
  applyDiscountPreview,
  formatDiscountBadge,
  isValidDiscountPercent,
  normalizeDiscountPercent,
  validateDiscountPercent,
} from './modelDiscount'

describe('modelDiscount helpers', () => {
  test('isValidDiscountPercent accepts integers 0..100 only', () => {
    expect(isValidDiscountPercent(0)).toBe(true)
    expect(isValidDiscountPercent(20)).toBe(true)
    expect(isValidDiscountPercent(100)).toBe(true)
    expect(isValidDiscountPercent(-1)).toBe(false)
    expect(isValidDiscountPercent(101)).toBe(false)
    expect(isValidDiscountPercent(12.5)).toBe(false)
    expect(isValidDiscountPercent(NaN)).toBe(false)
    expect(isValidDiscountPercent(Infinity)).toBe(false)
    expect(isValidDiscountPercent('20')).toBe(false)
    expect(isValidDiscountPercent(null)).toBe(false)
    expect(isValidDiscountPercent(undefined)).toBe(false)
  })

  test('normalizeDiscountPercent treats missing, null, or invalid values as 0', () => {
    expect(normalizeDiscountPercent(undefined)).toBe(0)
    expect(normalizeDiscountPercent(null)).toBe(0)
    expect(normalizeDiscountPercent(0)).toBe(0)
    expect(normalizeDiscountPercent(25)).toBe(25)
    expect(normalizeDiscountPercent(100)).toBe(100)
    expect(normalizeDiscountPercent(105)).toBe(0)
    expect(normalizeDiscountPercent(12.5)).toBe(0)
    expect(normalizeDiscountPercent('20')).toBe(0)
  })

  test('formatDiscountBadge hides zero and renders "{n}% off"', () => {
    expect(formatDiscountBadge(undefined)).toBeNull()
    expect(formatDiscountBadge(null)).toBeNull()
    expect(formatDiscountBadge(0)).toBeNull()
    expect(formatDiscountBadge(20)).toBe('20% off')
    expect(formatDiscountBadge(100)).toBe('100% off')
  })

  test('validateDiscountPercent validates 0..100 integers cleanly', () => {
    expect(validateDiscountPercent('')).toBeNull()
    expect(validateDiscountPercent(null)).toBeNull()
    expect(validateDiscountPercent(0)).toBeNull()
    expect(validateDiscountPercent(20)).toBeNull()
    expect(validateDiscountPercent(100)).toBeNull()
    expect(validateDiscountPercent('0')).toBeNull()
    expect(validateDiscountPercent('100')).toBeNull()
    expect(validateDiscountPercent(-1)).toMatch(/whole number between 0 and 100/i)
    expect(validateDiscountPercent(101)).toMatch(/whole number between 0 and 100/i)
    expect(validateDiscountPercent(12.5)).toMatch(/whole number between 0 and 100/i)
    expect(validateDiscountPercent('12.5')).toMatch(/whole number between 0 and 100/i)
    expect(validateDiscountPercent('abc')).toMatch(/whole number between 0 and 100/i)
    expect(validateDiscountPercent(NaN)).toMatch(/whole number between 0 and 100/i)
  })

  test('applyDiscountPreview applies discount once without negative values', () => {
    expect(applyDiscountPreview(1000, 0)).toBe(1000)
    expect(applyDiscountPreview(1000, undefined)).toBe(1000)
    expect(applyDiscountPreview(1000, 20)).toBe(800)
    expect(applyDiscountPreview(1000, 100)).toBe(0)
    expect(applyDiscountPreview(5, 33)).toBeCloseTo(3.35, 6)
  })
})
