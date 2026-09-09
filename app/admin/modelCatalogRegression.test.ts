import { readFileSync } from 'fs'
import { join } from 'path'

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8')

describe('dynamic customer model catalog', () => {
  test('the landing page renders the live catalog instead of the static provider directory', () => {
    const page = read('app/(main)/page.tsx')
    expect(page).toContain('<PublicModelCatalog />')
    expect(page).not.toContain('filteredProviders.map')
    expect(page).not.toContain('All Providers')
  })

  test('the landing catalog has copy, pricing, loading, empty, and retry states', () => {
    const catalog = read('app/(main)/components/PublicModelCatalog.tsx')
    expect(catalog).toContain('navigator.clipboard.writeText(model.id)')
    expect(catalog).toContain('model.creditChargePer1M.input')
    expect(catalog).toContain('model.creditChargePer1M.output')
    expect(catalog).toContain('model.creditChargePer1M.cacheRead')
    expect(catalog).toContain('model.creditChargePer1M.cacheWrite')
    expect(catalog).toContain('Loading available models')
    expect(catalog).toContain('No hosted models are enabled right now.')
    expect(catalog).toContain('Retry catalog')
    expect(catalog).not.toMatch(/model\.provider/)
  })

  test('admins can author and clear a bounded plain-text description', () => {
    const providers = read('app/admin/(protected)/providers/page.tsx')
    expect(providers).toContain('Model Description / Credit Summary')
    expect(providers).toContain('maxLength={500}')
    expect(providers).toContain('description: m.description?.trim() || null')
    expect(providers).toContain('description: d.description.trim() || null')
  })

  test('signed-in model cards show customer metadata without provider identity', () => {
    const dashboard = read('app/(main)/dashboard/page.tsx')
    expect(dashboard).toContain("['Input', m.creditPricePer1M.input]")
    expect(dashboard).toContain("['Output', m.creditPricePer1M.output]")
    expect(dashboard).toContain('m.description ??')
    expect(dashboard).not.toMatch(/m\.provider/)
    expect(dashboard).not.toContain('providerFilter')
  })
})
