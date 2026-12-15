import { getChangelogMarkdown } from './docsSource'

export const FALLBACK_VERSION = 'v3.0.0'

/**
 * Extracts the latest `## X.Y.Z` release header from CHANGELOG markdown.
 * Example: `## 3.0.0 - 2026-11-21` -> `'v3.0.0'`.
 */
export function parseLatestChangelogVersion(content: string): string | null {
  const match = content.match(/^##\s+\[?v?(\d+\.\d+(?:\.\d+)?(?:-[a-zA-Z0-9.]+)?)/m)
  if (!match || !match[1]) return null
  const version = match[1].trim()
  return version.startsWith('v') ? version : `v${version}`
}

export async function getLatestChangelogVersion(): Promise<string> {
  const content = await getChangelogMarkdown()
  if (content) {
    const parsed = parseLatestChangelogVersion(content)
    if (parsed) return parsed
  }
  return FALLBACK_VERSION
}
