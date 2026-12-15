import fs from 'fs'
import path from 'path'

/**
 * Parses the latest version dynamically from CHANGELOG.md.
 * Scans public/docs/CHANGELOG.md (and fallback paths) for the topmost `## <version>` entry.
 *
 * Example header in CHANGELOG.md:
 * ## 2.0.1 - 2026-09-14 (Beta)
 * -> returns 'v2.0.1'
 */
export function getLatestChangelogVersion(): string {
  const changelogPaths = [
    path.join(process.cwd(), 'public/docs/CHANGELOG.md'),
    path.join(process.cwd(), '../RayuCode-Docs/CHANGELOG.md'),
    path.join(process.cwd(), 'CHANGELOG.md'),
  ]

  for (const filePath of changelogPaths) {
    try {
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf-8')
        // Matches e.g. "## 2.0.1 - 2026-09-14" or "## [2.0.1]" or "## v2.0.1"
        const match = content.match(/^##\s+\[?v?(\d+\.\d+(?:\.\d+)?(?:-[a-zA-Z0-9.]+)?)/m)
        if (match && match[1]) {
          const version = match[1].trim()
          return version.startsWith('v') ? version : `v${version}`
        }
      }
    } catch {
      // Continue to next path
    }
  }

  return 'v2.0.1'
}
