import { cardTaxCents, formatBpsPercent } from './cardTax'

describe('cardTax display math', () => {
  it('matches server rounding', () => {
    expect(cardTaxCents(200, 1000)).toBe(20)
    expect(cardTaxCents(199, 755)).toBe(15)
    expect(cardTaxCents(200, 0)).toBe(0)
  })
  it('formats percent trimmed', () => {
    expect(formatBpsPercent(1000)).toBe('10')
    expect(formatBpsPercent(755)).toBe('7.55')
    expect(formatBpsPercent(0)).toBe('0')
  })
})