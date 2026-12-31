import { readFileSync } from 'fs'
import { join } from 'path'

const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8')

describe('integrated /models catalog', () => {
  test('keeps the public SEO catalog server-rendered and mounted through one experience', () => {
    const page = read('app/(main)/models/page.tsx')
    expect(page).toContain('fetchPublicModelCatalogCached()')
    expect(page).toContain('export const revalidate = 300')
    expect(page).toContain("path: '/models'")
    expect(page).toContain('<ModelsCatalogExperience models={models} minBlended={min} />')

    const experience = read('app/(main)/models/ModelsCatalogExperience.tsx')
    expect(experience).toContain('<ModelCatalogTable')
    expect(experience).toContain('All models')
    expect(experience).toContain('My models')
    expect(experience).toContain('Restricted')
    expect(experience).toContain('fetch(apiUrl(\'/me/entitlements\')')
    expect(experience).toContain('if (!token) return')
    // Public-site session read without consuming referral claim or starting an OAuth exchange.
    expect(experience).toContain('getFreshStoredSession')
    expect(experience).not.toContain('useRayuToken(')
    expect(experience).not.toContain('useCustomer(')
  })

  test('private tabs do not depend on the public catalog and link to existing access flows', () => {
    const experience = read('app/(main)/models/ModelsCatalogExperience.tsx')
    // Both tabs render from entitlement-derived data even when models is empty.
    expect(experience).toContain('tab === \'my\'')
    expect(experience).toContain('tab === \'restricted\'')
    expect(experience).toContain('splitEntitlementModels(entitlements)')

    const views = read('app/(main)/models/ModelAccessViews.tsx')
    expect(views).toContain('navigator.clipboard.writeText(code)')
    expect(views).toContain('m.creditPricePer1M.cacheRead')
    expect(views).toContain('/dashboard/models/request/')
    expect(views).toContain('/dashboard/plan')
    expect(views).toContain('Review & Accept Policy')
    expect(views).toContain('Verify Identity & Activate')
    expect(views).toContain('View Request Status')
  })

  test('/dashboard/models forwards to the integrated view behind the auth-gated shell', () => {
    const legacy = read('app/(app)/dashboard/models/page.tsx')
    expect(legacy).toContain("router.replace('/models')")
    expect(legacy).toContain('useCustomer()')
    expect(legacy).not.toContain('allowedModels')
    expect(legacy).not.toContain('hostedModels')
    expect(legacy).not.toContain('/me/entitlements')

    const requestPage = read('app/(app)/dashboard/models/request/[modelCode]/page.tsx')
    expect(requestPage).not.toContain('href="/dashboard/models"')
    expect(requestPage).toContain('href="/models"')
  })

  test('the public table renders personalized access badges only when supplied', () => {
    const table = read('app/(main)/models/ModelCatalogTable.tsx')
    expect(table).toContain('accessByCode?: Record<string, ModelAccessStatus>')
    expect(table).toContain('{accessStatus && (')
    expect(table).toContain('<ModelIdCopy')
    expect(table).toContain('const r = model.creditChargePer1M')
    expect(table).toContain('fmt(r.cacheRead)')
  })
})
