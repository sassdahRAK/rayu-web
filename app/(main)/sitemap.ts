import { MetadataRoute } from 'next'
import { getDocs } from './docs/getDocs'
import { fetchPublicModelCatalogCached } from '@/lib/publicModels'

const BASE_URL = 'https://rayucode.com'

// Refresh the live admin-managed model catalog and GitHub docs list every five minutes.
export const revalidate = 300

/**
 * Only publicly accessible, canonical pages belong in this sitemap. Account,
 * billing, dashboard, admin, and API routes are intentionally excluded.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()

  const publicPages: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/download`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/product`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/product/cli`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/product/vscode`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/product/desktop`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/product/swarm`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/models`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: BASE_URL,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${BASE_URL}/plans`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/docs`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/changelog`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/faq`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/social`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/brand`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/brand/typography`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/brand/mascot`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/refund-policy`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ]

  let docs: Awaited<ReturnType<typeof getDocs>> = []
  try {
    docs = await getDocs()
  } catch {
    docs = []
  }
  const documentationPages: MetadataRoute.Sitemap = docs.map((doc) => ({
    url: `${BASE_URL}/docs/${encodeURIComponent(doc.slug)}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.7,
  }))

  const catalog = await fetchPublicModelCatalogCached().catch(() => ({ models: [] }))
  const modelPages: MetadataRoute.Sitemap = catalog.models.map((model) => ({
    url: `${BASE_URL}/models/${encodeURIComponent(model.id)}`,
    lastModified: new Date(model.updatedAt),
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  return [...publicPages, ...documentationPages, ...modelPages]
}
