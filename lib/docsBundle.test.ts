import { extractHeadings, resolveDocHref } from '../app/(main)/docs/docText'
import { GROUPS, buildNav, parseNavManifest } from '../app/(main)/docs/docsNav'
import { getDoc, getDocs, getDocsState } from '../app/(main)/docs/getDocs'
import { LOCAL_DOC_FILES, LOCAL_DOCS_MANIFEST, LOCAL_DOCS_MIRROR_DATE } from '../app/(main)/docs/localDocs'
import { buildSearchEntries, clearDocsSourceCache, setDocsSourceForTests, type DocsSnapshot } from './docsSource'

const SLUGS = Object.keys(LOCAL_DOC_FILES).sort()

function markdownLinks(markdown: string): string[] {
  const links: string[] = []
  let fence: string | null = null
  for (const line of markdown.split('\n')) {
    const f = /^\s{0,3}(`{3,}|~{3,})/.exec(line)
    if (f) {
      if (!fence) fence = f[1][0]
      else if (f[1][0] === fence) fence = null
      continue
    }
    if (fence) continue
    for (const m of line.matchAll(/(?<!!)\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) links.push(m[1])
  }
  return links
}

describe('bundled RayuCode-Docs snapshot', () => {
  const originalOffline = process.env.DOCS_OFFLINE

  afterEach(() => {
    if (originalOffline === undefined) delete process.env.DOCS_OFFLINE
    else process.env.DOCS_OFFLINE = originalOffline
    setDocsSourceForTests(null)
    clearDocsSourceCache()
  })

  it('ships all authored chapters under the authored nav manifest', () => {
    expect(LOCAL_DOCS_MIRROR_DATE).toBe('2026-12-15')
    expect(SLUGS).toHaveLength(30)

    const manifest = parseNavManifest(LOCAL_DOCS_MANIFEST)
    expect(manifest).toEqual(GROUPS)
    const manifestSlugs = manifest!.flatMap((group) => group.items.map((item) => item.slug))
    expect(manifestSlugs).toHaveLength(30)
    expect(new Set(manifestSlugs).size).toBe(30)
    expect([...manifestSlugs].sort()).toEqual(SLUGS)

    for (const slug of SLUGS) {
      expect(LOCAL_DOC_FILES[slug].startsWith('# ')).toBe(true)
    }

    const nav = buildNav(SLUGS.map((slug) => ({ slug, title: slug })), manifest)
    expect(nav.flatMap((group) => group.items.map((item) => item.slug)).sort()).toEqual(SLUGS)
  })

  it('resolves every internal .md link and anchor to a bundled chapter', () => {
    const ids = new Map(
      SLUGS.map((slug) => [slug, new Set(extractHeadings(LOCAL_DOC_FILES[slug]).map((h) => h.id))] as const),
    )
    const problems: string[] = []
    let checked = 0

    for (const slug of SLUGS) {
      for (const href of markdownLinks(LOCAL_DOC_FILES[slug])) {
        const route = resolveDocHref(href)
        if (!route) continue
        if (route.startsWith('#')) {
          checked += 1
          const id = decodeURIComponent(route.slice(1)).toLowerCase()
          if (!ids.get(slug)!.has(id)) problems.push(`${slug}: ${href}`)
          continue
        }
        if (!route.startsWith('/docs/')) continue
        checked += 1
        const [pathAndQuery, hash = ''] = route.slice('/docs/'.length).split('#')
        const [targetSlug] = pathAndQuery.split('?')
        if (!ids.has(targetSlug)) {
          problems.push(`${slug}: ${href}`)
          continue
        }
        if (hash && !ids.get(targetSlug)!.has(decodeURIComponent(hash).toLowerCase())) {
          problems.push(`${slug}: ${href}`)
        }
      }
    }

    expect(problems).toEqual([])
    expect(checked).toBeGreaterThan(100)
  })

  it('serves every chapter, nav and search index from the bundle when live is unavailable', async () => {
    process.env.DOCS_OFFLINE = '1'
    setDocsSourceForTests(null)

    const state = await getDocsState()
    expect(state.available).toBe(true)
    expect(state.source).toBe('local')
    expect(state.docs).toHaveLength(30)
    expect(state.files.size).toBe(30)
    expect(state.manifest).toEqual(parseNavManifest(LOCAL_DOCS_MANIFEST))
    expect(await getDocs()).toHaveLength(30)
    expect(await getDoc('33-audio-api')).toBe(LOCAL_DOC_FILES['33-audio-api'])
    expect(await getDoc('../escape')).toBeNull()

    const snapshot: DocsSnapshot = {
      files: new Map(Object.entries(LOCAL_DOC_FILES)),
      readme: null,
      changelog: null,
      manifest: parseNavManifest(LOCAL_DOCS_MANIFEST),
      fetchedAt: 0,
    }
    const entries = buildSearchEntries(snapshot)
    expect(state.searchFallback).toEqual(entries)
    const pageEntries = entries.filter((entry) => entry.heading === null)
    expect(pageEntries).toHaveLength(30)
    expect(pageEntries.map((entry) => entry.slug).sort()).toEqual(SLUGS)
    expect(entries.filter((entry) => entry.heading !== null).length).toBeGreaterThan(200)
    expect(entries.some((entry) => entry.slug === '33-audio-api' && entry.heading !== null && entry.id)).toBe(true)
  })
})
