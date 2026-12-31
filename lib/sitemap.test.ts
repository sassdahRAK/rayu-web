jest.mock('@/lib/publicModels', () => ({
  fetchPublicModelCatalogCached: jest.fn(),
}))

jest.mock('../app/(main)/docs/getDocs', () => ({
  getDocs: () => [{ slug: 'api-reference' }],
}))

import sitemap from '../app/(main)/sitemap'
import { fetchPublicModelCatalogCached } from '@/lib/publicModels'

const catalog = fetchPublicModelCatalogCached as jest.MockedFunction<typeof fetchPublicModelCatalogCached>

describe('dynamic model sitemap', () => {
  beforeEach(() => {
    catalog.mockReset()
  })

  test('includes every enabled catalog model with URL encoding and excludes private routes', async () => {
    catalog.mockResolvedValue({
      models: [{
        id: 'longcat/chat v2',
        name: 'LongCat Chat V2',
        description: null,
        updatedAt: '2026-09-14T00:00:00.000Z',
        creditChargePer1M: { input: 1, output: 2, cacheRead: 0.1, cacheWrite: 1 },
        pricingVersion: 1,
        contextWindow: 128_000,
        capabilities: { reasoning: false, image: false, tools: true },
      }],
    })

    const urls = (await sitemap()).map((entry) => entry.url)
    expect(urls).toContain('https://rayucode.com/models/longcat%2Fchat%20v2')
    expect(urls).toContain('https://rayucode.com/docs/api-reference')
    expect(urls.some((url) => /dashboard|admin|sign-in|billing/.test(url))).toBe(false)
  })

  test('lists the public product family and excludes private routes', async () => {
    catalog.mockResolvedValue({ models: [] })
    const urls = (await sitemap()).map((entry) => entry.url)

    expect(urls).toEqual(expect.arrayContaining([
      'https://rayucode.com/product',
      'https://rayucode.com/product/cli',
      'https://rayucode.com/product/vscode',
      'https://rayucode.com/product/desktop',
    ]))
    expect(urls).not.toContain('https://rayucode.com/product/swarm')
    expect(urls).not.toContain('https://rayucode.com/product/studio')
    expect(urls).not.toContain('https://rayucode.com/concept')
  })

  test('keeps public and documentation URLs when the catalog is unavailable', async () => {
    catalog.mockRejectedValue(new Error('backend unavailable'))
    const urls = (await sitemap()).map((entry) => entry.url)

    expect(urls).toContain('https://rayucode.com')
    expect(urls).toContain('https://rayucode.com/models')
    expect(urls).toContain('https://rayucode.com/docs/api-reference')
    expect(urls.filter((url) => url.includes('/models/'))).toHaveLength(0)
  })
})
