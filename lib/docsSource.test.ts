import { gunzipSync, gzipSync } from 'node:zlib'
import {
  buildDocsSnapshotFromEntries,
  buildSearchEntries,
  clearDocsSourceCache,
  getDocsSnapshot,
  parseTarArchive,
  setDocsSourceForTests,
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
    clearDocsSourceCache()
  })

  it('parses GitHub-style ustar tarballs with pax_global_header and ignores non-root files', () => {
    const archiveGz = createTarGz([
      { name: 'pax_global_header', content: '52 comment=deadbeef\n', typeFlag: 'g' },
      {
        name: 'RayuCode-Docs-main/01-installation.md',
        content: '# Installation\n\nInstall Rayu quickly.\n\n## Quick install\nRun curl.',
      },
      { name: 'RayuCode-Docs-main/README.md', content: '# RayuCode Docs' },
      { name: 'RayuCode-Docs-main/CHANGELOG.md', content: '# Changelog\n\n## 3.1.0 - 2026-12-01' },
      {
        name: 'RayuCode-Docs-main/docs.json',
        content: JSON.stringify({
          groups: [{ label: 'Start', items: [{ slug: '01-installation', title: 'Install Rayu', icon: 'download' }] }],
        }),
      },
      { name: 'RayuCode-Docs-main/nested/ignored.md', content: '# Nested' },
    ])

    const entries = parseTarArchive(gunzipSync(archiveGz))
    const snapshot = buildDocsSnapshotFromEntries(entries, 1000)

    expect(Array.from(snapshot.files.keys())).toEqual(['01-installation'])
    expect(snapshot.readme).toBe('# RayuCode Docs')
    expect(snapshot.changelog).toContain('3.1.0')
    expect(snapshot.manifest?.[0]?.items[0]?.title).toBe('Install Rayu')

    const searchEntries = buildSearchEntries(snapshot)
    expect(searchEntries.some((e) => e.slug === '01-installation' && e.title === 'Install Rayu' && e.heading === null)).toBe(true)
    expect(searchEntries.some((e) => e.slug === '01-installation' && e.id === 'quick-install')).toBe(true)
  })

  it('caches snapshots across TTL and preserves last-good snapshot when upstream fails', async () => {
    const payload = createTarGz([
      { name: 'RayuCode-Docs-main/01-installation.md', content: '# Installation\n\nCached body.' },
    ])
    const fetchMock = jest.fn(async () => new Response(new Uint8Array(payload), { status: 200 }))
    global.fetch = fetchMock as unknown as typeof fetch

    const first = await getDocsSnapshot()
    const second = await getDocsSnapshot()
    expect(first).not.toBeNull()
    expect(second).toBe(first)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    // Expire cached snapshot and simulate upstream failure -> preserves last good
    first!.fetchedAt = 0
    fetchMock.mockRejectedValueOnce(new Error('network down'))
    const duringOutage = await getDocsSnapshot()
    expect(duringOutage).toBe(first)
  })
})
