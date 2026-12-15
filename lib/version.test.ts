import { FALLBACK_VERSION, getLatestChangelogVersion, parseLatestChangelogVersion } from './version'
import { GET } from '../app/api/version/route'
import { setDocsSourceForTests } from './docsSource'

describe('Version resolution', () => {
  afterEach(() => {
    setDocsSourceForTests(null)
  })

  it('parses the latest version header cleanly', () => {
    expect(parseLatestChangelogVersion('# Changelog\n\n## 3.2.1 - 2026-12-01\n- Added stuff')).toBe('v3.2.1')
    expect(parseLatestChangelogVersion('# Changelog\n\n## [v3.4.0] - 2026-12-10')).toBe('v3.4.0')
    expect(parseLatestChangelogVersion('no headers')).toBeNull()
  })

  it('extracts the latest version from the docs source snapshot', async () => {
    setDocsSourceForTests({
      files: new Map([['01-installation', '# Installation\n\nInstall Rayu.']]),
      readme: '# RayuCode',
      changelog: '# Changelog\n\n## 3.5.0 - 2026-12-15\n- Docs live from GitHub\n',
      manifest: undefined,
      fetchedAt: Date.now(),
    })

    const version = await getLatestChangelogVersion()
    expect(version).toBe('v3.5.0')

    const res = await GET()
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.version).toBe('v3.5.0')
  })

  it('falls back safely when the changelog is unavailable offline', async () => {
    const prevOffline = process.env.DOCS_OFFLINE
    process.env.DOCS_OFFLINE = '1'
    setDocsSourceForTests(null)
    try {
      const version = await getLatestChangelogVersion()
      expect(version).toBe(FALLBACK_VERSION)
      expect(version).toMatch(/^v\d+\.\d+\.\d+/)
    } finally {
      if (prevOffline === undefined) delete process.env.DOCS_OFFLINE
      else process.env.DOCS_OFFLINE = prevOffline
    }
  })
})
