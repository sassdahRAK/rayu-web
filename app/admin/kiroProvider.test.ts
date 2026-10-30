import {
  PROVIDER_FORMATS,
  PROVIDER_FORMAT_LABELS,
  PROVIDER_FORMATS_BY_KIND,
} from './types'

// Kiro (AWS CodeWhisperer) is a one-off vendor surface spelled `kiro-provider`
// in kebab-case (not snake_case like every other format) and is scoped to the
// `llm` kind only. The admin UI's select, defaults and requirement copy all key
// off these maps, so a wrong scope or a missing label would break the form.

describe('kiro-provider format registration', () => {
  it('is present in PROVIDER_FORMATS exactly once', () => {
    expect(PROVIDER_FORMATS.filter((f) => f === 'kiro-provider')).toHaveLength(1)
  })

  it('is scoped to the llm kind only', () => {
    expect(PROVIDER_FORMATS_BY_KIND.llm).toContain('kiro-provider')
    expect(PROVIDER_FORMATS_BY_KIND.ocr).not.toContain('kiro-provider')
    expect(PROVIDER_FORMATS_BY_KIND.audio).not.toContain('kiro-provider')
    expect(PROVIDER_FORMATS_BY_KIND.image).not.toContain('kiro-provider')
    expect(PROVIDER_FORMATS_BY_KIND.video).not.toContain('kiro-provider')
  })

  it('has a non-empty human label', () => {
    const label = PROVIDER_FORMAT_LABELS['kiro-provider']
    expect(typeof label).toBe('string')
    expect(label.trim().length).toBeGreaterThan(0)
  })

  it('labels every format (exhaustiveness guard)', () => {
    for (const format of PROVIDER_FORMATS) {
      const label = PROVIDER_FORMAT_LABELS[format]
      expect(typeof label).toBe('string')
      expect(label.trim().length).toBeGreaterThan(0)
    }
  })
})
