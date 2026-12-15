import { MetadataRoute } from 'next'
import fs from 'fs'
import path from 'path'
import { getDocs } from './docs/getDocs'
import { fetchPublicModelCatalogCached } from '@/lib/publicModels'

const BASE_URL = 'https://rayucode.com'

// Refresh the live admin-managed model catalog every five minutes.
export const revalidate = 300

function fileMtime(filePath: string, fallback = new Date()): Date {
  try {
    return fs.statSync(filePath).mtime
  } catch {
    return fallback
  }
}

function docMtime(slug: string): Date {
  const docsDir = path.join(process.cwd(), 'public/docs')
  return fileMtime(
    path.join(docsDir, `${slug}.md`),
    fileMtime(path.join(process.cwd(), '../RayuCode-Docs', `${slug}.md`)),
  )
}

function changelogMtime(): Date {
  return fileMtime(
    path.join(process.cwd(), 'public/docs/CHANGELOG.md'),
    fileMtime(path.join(process.cwd(), '../RayuCode-Docs/CHANGELOG.md')),
  )
}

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
      lastModified: changelogMtime(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.6,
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

  const documentationPages: MetadataRoute.Sitemap = getDocs().map((doc) => ({
    url: `${BASE_URL}/docs/${encodeURIComponent(doc.slug)}`,
    lastModified: docMtime(doc.slug),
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
