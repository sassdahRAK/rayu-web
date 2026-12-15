import fs from 'fs'
import path from 'path'
import { parseNavManifest, type NavGroup } from './docsNav'

export interface DocItem {
  slug: string     // e.g. "01-installation"
  filename: string // e.g. "01-installation.md"
  title: string    // e.g. "Installation"
}

const LOCAL_DOCS_FALLBACK = '../RayuCode-Docs'

function resolveDocsDir(): string | null {
  const primary = path.join(process.cwd(), 'public/docs')
  if (fs.existsSync(primary)) return primary
  const fallback = path.join(process.cwd(), LOCAL_DOCS_FALLBACK)
  return fs.existsSync(fallback) ? fallback : null
}

/**
 * Optional sidebar manifest synced from `RayuCode-Docs/docs.json`.
 * Falls back to the built-in `GROUPS` in `docsNav.ts` when absent or invalid.
 */
export function getDocsNavManifest(): NavGroup[] | undefined {
  const dir = resolveDocsDir()
  if (!dir) return undefined
  const manifestPath = path.join(dir, 'docs.json')
  if (!fs.existsSync(manifestPath)) return undefined
  try {
    const raw: unknown = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'))
    return parseNavManifest(raw)
  } catch {
    return undefined
  }
}

export function getDocs(): DocItem[] {
  const dir = resolveDocsDir()
  const filenames = dir ? fs.readdirSync(dir) : []

  return filenames
    .filter(file => file.endsWith('.md') && file !== 'README.md' && file !== 'CHANGELOG.md')
    .sort((a, b) => a.localeCompare(b))
    .map(file => {
      const slug = file.replace(/\.md$/, '')

      // Beautiful human-readable title extraction
      const title = slug
        .replace(/^\d+-/, '') // strip leading "01-", "12-", etc.
        .split('-')
        .map(word => {
          if (word.toUpperCase() === 'MCP') return 'MCP'
          if (word.toUpperCase() === 'CLI') return 'CLI'
          if (word.toUpperCase() === 'SSH') return 'SSH'
          if (word.toUpperCase() === 'VSCODE') return 'VS Code'
          if (word.toUpperCase() === 'API') return 'API'
          return word.charAt(0).toUpperCase() + word.slice(1)
        })
        .join(' ')

      return {
        slug,
        filename: file,
        title,
      }
    })
}

export function getDocContent(slug: string): string {
  if (!slug || /[\\/]/.test(slug)) {
    return '# Document Not Found\nThe requested documentation could not be loaded.'
  }

  const docsDir = path.join(process.cwd(), 'public/docs')
  const filePath = path.join(docsDir, `${slug}.md`)

  if (fs.existsSync(filePath)) {
    return fs.readFileSync(filePath, 'utf-8')
  }

  // Fallback to sibling RayuCode-Docs checkout if sync hasn't populated public/docs yet.
  const fallbackDir = path.join(process.cwd(), LOCAL_DOCS_FALLBACK)
  const fallbackPath = path.join(fallbackDir, `${slug}.md`)

  if (fs.existsSync(fallbackPath)) {
    return fs.readFileSync(fallbackPath, 'utf-8')
  }

  return '# Document Not Found\nThe requested documentation could not be loaded.'
}

/**
 * The search index is no longer built here. It is generated once per build by
 * scripts/build-search-index.mjs into public/docs/search-index.json and fetched
 * by DocsSearch on first use. Reading it at render time put ~90KB of identical
 * JSON into the RSC payload of every docs page (and on every navigation), which
 * was the dominant cost of a sidebar click. The output is byte-identical.
 */
