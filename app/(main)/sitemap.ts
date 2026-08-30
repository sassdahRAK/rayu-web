import { MetadataRoute } from 'next'
import fs from 'fs'
import path from 'path'
import { getDocs } from './docs/getDocs'

const BASE_URL = 'https://rayucode.com'

// Revalidate every hour so lastModified reflects real file changes
export const revalidate = 3600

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
    fileMtime(path.join(process.cwd(), '../rayu/documentations', `${slug}.md`)),
  )
}

function changelogMtime(): Date {
  return fileMtime(
    path.join(process.cwd(), 'public/docs/CHANGELOG.md'),
    fileMtime(path.join(process.cwd(), '../rayu/CHANGELOG.md')),
  )
}

/**
 * Only publicly accessible, canonical pages belong in this sitemap. Account,
 * billing, dashboard, admin, and API routes are intentionally excluded.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()

  const publicPages: MetadataRoute.Sitemap = [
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
      url: `${BASE_URL}/sign-in`,
      lastModified: now,
      changeFrequency: 'yearly',
      priority: 0.3,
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
  ]

  const documentationPages: MetadataRoute.Sitemap = getDocs().map((doc) => ({
    url: `${BASE_URL}/docs/${encodeURIComponent(doc.slug)}`,
    lastModified: docMtime(doc.slug),
    changeFrequency: 'monthly',
    priority: 0.7,
  }))

  return [...publicPages, ...documentationPages]
}
