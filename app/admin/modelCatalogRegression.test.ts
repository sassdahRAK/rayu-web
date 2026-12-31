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
    // The integrated /models personal view owns the signed-in cards; the
    // legacy /dashboard/models route now forwards there behind the auth gate.
    const models = read('app/(main)/models/ModelAccessViews.tsx')
    expect(models).toContain("['Input', m.creditPricePer1M.input]")
    expect(models).toContain("['Output', m.creditPricePer1M.output]")
    expect(models).toContain('m.description ??')
    expect(models).not.toMatch(/m\.provider/)
    expect(models).not.toContain('providerFilter')
    const legacy = read('app/(app)/dashboard/models/page.tsx')
    expect(legacy).toContain("router.replace('/models')")
  })

  test('reuses one DiscountPercentField across admin editors and sends discountPercent in payloads', () => {
    const modelEditor = read('app/admin/(protected)/providers/_components/ModelEditor.tsx')
    const mediaPage = read('app/admin/(protected)/media/page.tsx')
    const audioDialog = read('app/admin/(protected)/audio/AudioModelDialog.tsx')
    const modelApi = read('app/admin/modelApi.ts')
    const audioUtils = read('app/admin/(protected)/audio/audioUtils.ts')

    expect(modelEditor).toContain('<DiscountPercentField')
    expect(mediaPage.match(/<DiscountPercentField/g)?.length).toBe(3)
    expect(audioDialog).toContain('<DiscountPercentField')
    expect(modelApi).toContain('discountPercent: draft.discountPercent')
    expect(mediaPage.match(/discountPercent: draft\.discountPercent/g)?.length).toBe(2)
    expect(mediaPage).toContain("apiFetch(`/admin/ocr-models/${encodeURIComponent(model.code)}`")
    expect(mediaPage).toContain('body: JSON.stringify({ discountPercent })')
    expect(mediaPage).toContain('ocrLoadError')
    expect(audioUtils).toContain('discountPercent: draft.discountPercent')
  })

  test('reuses one ModelDiscountBadge across public and dashboard catalogs without recalculating consumer rates', () => {
    const home = read('app/(main)/_home/HomePage.tsx')
    const homeSections = read('app/(main)/_home/HomeSections.tsx')
    const catalog = read('app/(main)/components/PublicModelCatalog.tsx')
    const table = read('app/(main)/models/ModelCatalogTable.tsx')
    const detail = read('app/(main)/models/[modelCode]/page.tsx')
    const personal = read('app/(main)/models/ModelAccessViews.tsx')

    // The homepage mounts the interactive model cards; HomeSections keeps ModelsSection for other uses.
    expect(home).toContain('<ModelTiltCards models={models} usingDefaults={usingDefaults} />')
    for (const src of [homeSections, catalog, table, detail, personal]) {
      expect(src).toContain('<ModelDiscountBadge')
      expect(src).not.toContain('applyDiscountPreview')
    }
    expect(home).not.toContain('applyDiscountPreview')
    expect(homeSections).toContain('vals.map((rate, index)')
    expect(homeSections).toContain('max > 0 ? Math.max(2.5, (rate / max) * 100) : 2.5')
    expect(homeSections).not.toContain('vals[k]')
  })
})
