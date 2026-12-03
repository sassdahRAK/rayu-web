import { readFileSync } from 'fs'
import { join } from 'path'

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8')

describe('dynamic customer model catalog', () => {
  test('the landing page renders the live catalog instead of the static provider directory', () => {
    // The home page fetches the live catalog on the server and passes it to
    // the client page; the static defaults are only a fallback when it fails.
    const page = read('app/(main)/page.tsx')
    expect(page).toContain('fetchPublicModelCatalogCached()')
    expect(page).toContain('models ?? DEFAULT_MODELS')
    const home = read('app/(main)/_home/HomePage.tsx')
    for (const src of [page, home]) {
      expect(src).not.toContain('filteredProviders.map')
      expect(src).not.toContain('All Providers')
    }
  })

  test('the landing catalog has copy, pricing, loading, empty, and retry states', () => {
    const catalog = read('app/(main)/components/PublicModelCatalog.tsx')
    expect(catalog).toContain('navigator.clipboard.writeText(model.id)')
    expect(catalog).toContain('model.creditChargePer1M.input')
    expect(catalog).toContain('model.creditChargePer1M.output')
    expect(catalog).toContain('model.creditChargePer1M.cacheRead')
    expect(catalog).not.toContain('model.creditChargePer1M.cacheWrite')
    expect(catalog).toContain('Loading available models')
    expect(catalog).toContain('No hosted models are enabled right now.')
    expect(catalog).toContain('Retry catalog')
    expect(catalog).not.toMatch(/model\.provider/)
  })

  test('admins can author and clear a bounded plain-text description', () => {
    // The model form moved out of the providers page into the shared ModelEditor
    // drawer, and both save paths (create + edit) now build their body in
    // modelApi.ts. The guarantees are unchanged: the field is labelled, bounded at
    // 500 characters, and an empty description is sent as null so the public
    // catalog stops publishing it.
    const editor = read('app/admin/(protected)/providers/_components/ModelEditor.tsx')
    expect(editor).toContain('Model Description / Credit Summary')
    expect(editor).toContain('maxLength={500}')
    expect(editor).toContain('draft.description')

    const api = read('app/admin/modelApi.ts')
    expect(api).toContain('description: draft.description.trim() || null')
    // Every model write goes through body(), so create and edit cannot diverge.
    expect(api.match(/\.\.\.body\(/g)?.length).toBe(1)
    expect(api).toContain('body({ draft, enabled: false })')
    expect(api).toContain('body({ draft, enabled })')
  })

  test('the provider form documents kiro-provider and hides its fixed endpoint path', () => {
    // Kiro is API-key-only and path-fixed: the requirement copy must name the
    // region-scoped base URL, and the ONE provider form (shared by the wizard and
    // the edit panel) gates the Endpoint Path input behind a `kiro-provider` branch.
    const form = read('app/admin/(protected)/providers/_components/ProviderForm.tsx')
    expect(form).toContain('q.<region>.amazonaws.com')
    expect(form).toContain('ksk_')
    expect(form).toContain("format === 'kiro-provider'")
    expect(form).toContain('Endpoint path')
  })

  test('signed-in model cards show customer metadata without provider identity', () => {
    // Packet C moved the model grid from the tabbed dashboard to its own route.
    const models = read('app/(app)/dashboard/models/page.tsx')
    expect(models).toContain("['Input', m.creditPricePer1M.input]")
    expect(models).toContain("['Output', m.creditPricePer1M.output]")
    expect(models).toContain('m.description ??')
    expect(models).not.toMatch(/m\.provider/)
    expect(models).not.toContain('providerFilter')
  })
})
