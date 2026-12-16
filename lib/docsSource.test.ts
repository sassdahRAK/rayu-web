import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { gunzipSync, gzipSync } from 'node:zlib'
import {
  buildDocsSnapshotFromEntries,
  buildSearchEntries,
  clearDocsSourceCache,
  getDocsSnapshot,
  parseTarArchive,
  setDocsSourceForTests,
  setDocsTransportForTests,
} from './docsSource'

function tarHeader(name: string, size: number, typeFlag = '0'): Buffer {
  const header = Buffer.alloc(512, 0)
  header.write(name, 0, Math.min(name.length, 100), 'utf8')
  header.write('0000644\0', 100, 'ascii')
  header.write('0000000\0', 108, 'ascii')
  header.write('0000000\0', 116, 'ascii')
  header.write(`${size.toString(8).padStart(11, '0')}\0`, 124, 'ascii')
  header.write('00000000000\0', 136, 'ascii')
  header.fill(0x20, 148, 156)
  header.write(typeFlag, 156, 'ascii')
  header.write('ustar\0', 257, 'ascii')
  header.write('00', 263, 'ascii')
  let checksum = 0
  for (let i = 0; i < 512; i += 1) checksum += header[i]
  header.write(`${checksum.toString(8).padStart(6, '0')}\0 `, 148, 'ascii')
  return header
}

function createTarGz(files: Array<{ name: string; content: string; typeFlag?: string }>): Buffer {
  const parts: Buffer[] = []
  for (const file of files) {
    const body = Buffer.from(file.content, 'utf8')
    parts.push(tarHeader(file.name, body.length, file.typeFlag ?? '0'))
    const rem = body.length % 512
    parts.push(rem === 0 ? body : Buffer.concat([body, Buffer.alloc(512 - rem, 0)]))
  }
  parts.push(Buffer.alloc(1024, 0))
  return gzipSync(Buffer.concat(parts))
}

describe('docsSource', () => {
  const originalFetch = global.fetch
  const originalUrl = process.env.RAYU_DOCS_TARBALL_URL

  afterEach(() => {
    global.fetch = originalFetch
    if (originalUrl === undefined) delete process.env.RAYU_DOCS_TARBALL_URL
    else process.env.RAYU_DOCS_TARBALL_URL = originalUrl
    setDocsSourceForTests(null)
    setDocsTransportForTests(null)
    clearDocsSourceCache()
  })

  it('parses GitHub-style ustar tarballs, strips optional frontmatter, and orders search entries by docs.json manifest', () => {
    const archiveGz = createTarGz([
      { name: 'pax_global_header', content: '52 comment=deadbeef\n', typeFlag: 'g' },
      {
        name: 'RayuCode-Docs-main/01-installation.md',
        content: '# Installation\n\nInstall Rayu quickly.\n\n## Quick install\nRun curl.',
      },
      {
        name: 'RayuCode-Docs-main/99-frontmatter.md',
        content: '---\ntitle: Frontmatter Guide\n---\n# Frontmatter Guide\n\nStill loads cleanly.',
      },
      { name: 'RayuCode-Docs-main/README.md', content: '# RayuCode Docs' },
      { name: 'RayuCode-Docs-main/CHANGELOG.md', content: '# Changelog\n\n## 3.1.0 - 2026-12-01' },
      {
        name: 'RayuCode-Docs-main/docs.json',
        content: JSON.stringify({
          groups: [
            {
              label: 'Start',
              items: [
                { slug: '99-frontmatter', title: 'Frontmatter First', icon: 'rocket' },
                { slug: '01-installation', title: 'Install Rayu', icon: 'download' },
              ],
            },
          ],
        }),
      },
      { name: 'RayuCode-Docs-main/nested/ignored.md', content: '# Nested' },
    ])

    const entries = parseTarArchive(gunzipSync(archiveGz))
    const snapshot = buildDocsSnapshotFromEntries(entries, 1000)

    expect(Array.from(snapshot.files.keys()).sort()).toEqual(['01-installation', '99-frontmatter'])
    expect(snapshot.files.get('99-frontmatter')).toMatch(/^# Frontmatter Guide/)
    expect(snapshot.readme).toBe('# RayuCode Docs')
    expect(snapshot.changelog).toContain('3.1.0')
    expect(snapshot.manifest?.[0]?.items[0]?.title).toBe('Frontmatter First')

    const searchEntries = buildSearchEntries(snapshot)
    const pageEntries = searchEntries.filter((e) => e.heading === null)
    expect(pageEntries.map((e) => e.slug)).toEqual(['99-frontmatter', '01-installation'])
    expect(pageEntries[0]?.icon).toBe('rocket')
    expect(searchEntries.some((e) => e.slug === '01-installation' && e.title === 'Install Rayu' && e.heading === null)).toBe(true)
    expect(searchEntries.some((e) => e.slug === '01-installation' && e.id === 'quick-install')).toBe(true)
  })

  it('caches snapshots across TTL and preserves last-good snapshot when upstream fails', async () => {
    const payload = createTarGz([
      { name: 'RayuCode-Docs-main/01-installation.md', content: '# Installation\n\nCached body.' },
    ])
    const transportMock = jest.fn(async () => payload)
    setDocsTransportForTests(transportMock)

    const first = await getDocsSnapshot()
    const second = await getDocsSnapshot()
    expect(first).not.toBeNull()
    expect(second).toBe(first)
    expect(transportMock).toHaveBeenCalledTimes(1)

    // Expire cached snapshot and simulate upstream failure -> preserves last good
    first!.fetchedAt = 0
    transportMock.mockRejectedValueOnce(new Error('network down'))
    const duringOutage = await getDocsSnapshot()
    expect(duringOutage).toBe(first)
  })

  it('fetches via native node:http (following redirects) without calling Next-patched global.fetch', async () => {
    const payload = createTarGz([
      { name: 'RayuCode-Docs-main/17-vscode-extension.md', content: '# VS Code extension\n\nLoaded via node:http.' },
    ])
    // Guard against Next.js `app-static-to-dynamic-error`: `global.fetch` must NOT be invoked.
    global.fetch = jest.fn(() => {
      throw new Error('DynamicServerError: revalidate: 0 fetch must not be called')
    }) as unknown as typeof fetch

    const server = http.createServer((req, res) => {
      if (req.url === '/tar.gz') {
        res.writeHead(302, { Location: '/archive.tar.gz' })
        res.end()
        return
      }
      if (req.url === '/archive.tar.gz') {
        res.writeHead(200, { 'Content-Type': 'application/x-gzip' })
        res.end(payload)
        return
      }
      res.writeHead(404)
      res.end()
    })

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    try {
      const port = (server.address() as AddressInfo).port
      process.env.RAYU_DOCS_TARBALL_URL = `http://127.0.0.1:${port}/tar.gz`

      const snapshot = await getDocsSnapshot()
      expect(snapshot).not.toBeNull()
      expect(snapshot?.files.get('17-vscode-extension')).toContain('Loaded via node:http.')
      expect(global.fetch).not.toHaveBeenCalled()
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
  })
})
