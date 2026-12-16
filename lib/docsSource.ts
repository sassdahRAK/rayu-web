import http from 'node:http'
import https from 'node:https'
import { gunzipSync } from 'node:zlib'
import { extractDocIntro, extractHeadings, plainDocText, type DocItem } from '@/app/(main)/docs/docText'
import { docGroup, docIconName, docRank, docTitle, parseNavManifest, type NavGroup, type SearchEntry } from '@/app/(main)/docs/docsNav'

export const DOCS_CACHE_TTL_MS = 5 * 60 * 1000
const FETCH_TIMEOUT_MS = 15_000
const FAILURE_COOLDOWN_MS = 15_000
const FALLBACK_CHANGELOG_TIMEOUT_MS = 6_000
const DEFAULT_DOCS_REPO = 'Rayu-Code/RayuCode-Docs'
const DEFAULT_DOCS_REF = 'main'
const FALLBACK_CHANGELOG_REPO = 'Choeng-Rayu/rayucode-v2'
const MAX_REDIRECTS = 5
const MAX_RESPONSE_BYTES = 25 * 1024 * 1024

export interface DocsSnapshot {
  /** Root `*.md` docs keyed by slug (excludes `README.md` and `CHANGELOG.md`). */
  files: ReadonlyMap<string, string>
  readme: string | null
  changelog: string | null
  manifest: NavGroup[] | undefined
  fetchedAt: number
}

type TestSource = DocsSnapshot | (() => Promise<DocsSnapshot>) | null
export type DocsTransport = (url: string, timeoutMs: number) => Promise<Buffer>

let testSourceOverride: TestSource = null
let testTransportOverride: DocsTransport | null = null
let cachedSnapshot: DocsSnapshot | null = null
let cachedFallbackChangelog: { text: string; fetchedAt: number } | null = null
let lastFailureAt = 0
let inflightSnapshot: Promise<DocsSnapshot | null> | null = null
let inflightChangelog: Promise<string | null> | null = null

export function isDocsBuildPhase(): boolean {
  return process.env.NEXT_PHASE === 'phase-production-build' || process.env.DOCS_OFFLINE === '1'
}

export function getDocsRepo(): string {
  return process.env.RAYU_DOCS_REPO?.trim() || DEFAULT_DOCS_REPO
}

export function getDocsRef(): string {
  return process.env.RAYU_DOCS_REF?.trim() || DEFAULT_DOCS_REF
}

function encodeRefPath(ref: string): string {
  return ref
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
}

function buildTarballUrl(repo: string, ref: string): string {
  const override = process.env.RAYU_DOCS_TARBALL_URL?.trim()
  if (override) return override
  return `https://codeload.github.com/${repo}/tar.gz/${encodeRefPath(ref)}`
}

/**
 * Fetches a binary/text resource using Node's native `http`/`https` modules
 * instead of `globalThis.fetch`.
 *
 * WHY: Next.js App Router monkey-patches `globalThis.fetch` and throws
 * `DynamicServerError: Page changed from static to dynamic at runtime`
 * (`app-static-to-dynamic-error`) whenever `cache: 'no-store'` is used inside
 * an ISR (`revalidate = 300`) route, and enforces a 2 MiB ceiling on Data Cache
 * entries. Using native `node:http`/`node:https` avoids both pitfalls while our
 * in-memory snapshot cache manages single-flight refresh, TTL, and failover.
 */
function httpGetBuffer(urlString: string, timeoutMs: number, redirectsLeft = MAX_REDIRECTS): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    let parsed: URL
    try {
      parsed = new URL(urlString)
    } catch {
      reject(new Error(`Invalid docs URL: ${urlString}`))
      return
    }

    const client = parsed.protocol === 'https:' ? https : parsed.protocol === 'http:' ? http : null
    if (!client) {
      reject(new Error(`Unsupported protocol for docs URL: ${parsed.protocol}`))
      return
    }

    let settled = false
    const done = (fn: () => void) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      fn()
    }

    const req = client.get(
      parsed,
      { headers: { 'User-Agent': 'rayu-web-docs-runtime' } },
      (res) => {
        const status = res.statusCode ?? 0
        const location = res.headers.location
        if (status >= 300 && status < 400 && location && redirectsLeft > 0) {
          res.resume()
          const nextUrl = new URL(location, parsed).toString()
          done(() => {
            httpGetBuffer(nextUrl, timeoutMs, redirectsLeft - 1).then(resolve, reject)
          })
          return
        }

        if (status < 200 || status >= 300) {
          res.resume()
          done(() => reject(new Error(`HTTP ${status} fetching ${parsed.hostname}${parsed.pathname}`)))
          return
        }

        const chunks: Buffer[] = []
        let total = 0
        res.on('data', (chunk: Buffer) => {
          total += chunk.length
          if (total > MAX_RESPONSE_BYTES) {
            req.destroy()
            res.destroy()
            done(() => reject(new Error(`Docs archive exceeded ${MAX_RESPONSE_BYTES} bytes`)))
            return
          }
          chunks.push(chunk)
        })
        res.on('end', () => done(() => resolve(Buffer.concat(chunks, total))))
        res.on('error', (err) => done(() => reject(err)))
      },
    )

    const timer = setTimeout(() => {
      req.destroy()
      done(() => reject(new Error(`Docs fetch timed out after ${timeoutMs}ms`)))
    }, timeoutMs)

    req.on('error', (err) => done(() => reject(err)))
  })
}

function downloadBuffer(url: string, timeoutMs: number): Promise<Buffer> {
  if (testTransportOverride) return testTransportOverride(url, timeoutMs)
  return httpGetBuffer(url, timeoutMs)
}

function readTarString(buf: Buffer, start: number, end: number): string {
  const slice = buf.subarray(start, end)
  const zero = slice.indexOf(0)
  return slice.subarray(0, zero === -1 ? slice.length : zero).toString('utf8')
}

function readTarOctal(buf: Buffer, start: number, end: number): number {
  const raw = readTarString(buf, start, end).trim()
  if (!raw) return 0
  const parsed = Number.parseInt(raw, 8)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function isZeroBlock(buf: Buffer, offset: number): boolean {
  for (let i = offset; i < offset + 512; i += 1) {
    if (buf[i] !== 0) return false
  }
  return true
}

function parsePaxPath(payload: Buffer): string | null {
  const text = payload.toString('utf8')
  for (const line of text.split('\n')) {
    const space = line.indexOf(' ')
    if (space < 0) continue
    const entry = line.slice(space + 1)
    if (entry.startsWith('path=')) {
      return entry.slice('path='.length)
    }
  }
  return null
}

/**
 * Pure-JS POSIX ustar tar parser supporting GitHub `pax_global_header` (`g`),
 * PAX extended headers (`x`), and GNU long names (`L`).
 */
export function parseTarArchive(tar: Buffer): Map<string, Buffer> {
  const out = new Map<string, Buffer>()
  let offset = 0
  let pendingPaxPath: string | null = null
  let pendingLongName: string | null = null

  while (offset + 512 <= tar.length) {
    if (isZeroBlock(tar, offset)) break

    const name = readTarString(tar, offset, offset + 100)
    const size = readTarOctal(tar, offset + 124, offset + 136)
    const typeFlag = tar.subarray(offset + 156, offset + 157).toString('ascii')
    const magic = readTarString(tar, offset + 257, offset + 263)
    const prefix = magic.startsWith('ustar') ? readTarString(tar, offset + 345, offset + 500) : ''

    const dataStart = offset + 512
    const dataEnd = dataStart + size
    if (dataEnd > tar.length) break
    const padded = Math.ceil(size / 512) * 512
    const nextOffset = dataStart + padded

    if (typeFlag === 'g') {
      offset = nextOffset
      continue
    }
    if (typeFlag === 'x') {
      pendingPaxPath = parsePaxPath(tar.subarray(dataStart, dataEnd))
      offset = nextOffset
      continue
    }
    if (typeFlag === 'L') {
      pendingLongName = readTarString(tar, dataStart, dataEnd)
      offset = nextOffset
      continue
    }

    const rawPath = pendingPaxPath ?? pendingLongName ?? (prefix ? `${prefix}/${name}` : name)
    pendingPaxPath = null
    pendingLongName = null

    if (typeFlag === '0' || typeFlag === '\0' || typeFlag === '') {
      const normalized = rawPath.replace(/^\.\//, '')
      if (normalized) {
        out.set(normalized, Buffer.from(tar.subarray(dataStart, dataEnd)))
      }
    }

    offset = nextOffset
  }

  return out
}

function stripArchiveRoot(entryPath: string): string {
  const slash = entryPath.indexOf('/')
  return slash >= 0 ? entryPath.slice(slash + 1) : entryPath
}

function validateDocMarkdown(raw: string): string | null {
  let clean = raw.replace(/^\uFEFF/, '')
  if (/^---\r?\n/.test(clean)) {
    clean = clean.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n*/, '')
  }
  if (!clean.trim()) return null
  return clean
}

export function buildDocsSnapshotFromEntries(
  entries: Map<string, Buffer>,
  fetchedAt = Date.now(),
): DocsSnapshot {
  const files = new Map<string, string>()
  let readme: string | null = null
  let changelog: string | null = null
  let manifest: NavGroup[] | undefined

  for (const [entryPath, payload] of entries) {
    const rel = stripArchiveRoot(entryPath)
    if (!rel || rel.includes('/') || rel.startsWith('.')) continue

    if (rel === 'docs.json') {
      try {
        manifest = parseNavManifest(JSON.parse(payload.toString('utf8')))
      } catch {
        manifest = undefined
      }
      continue
    }

    if (!rel.endsWith('.md')) continue
    const clean = validateDocMarkdown(payload.toString('utf8'))
    if (!clean) continue

    if (rel === 'README.md') {
      readme = clean
    } else if (rel === 'CHANGELOG.md') {
      changelog = clean
    } else {
      files.set(rel.replace(/\.md$/, ''), clean)
    }
  }

  return { files, readme, changelog, manifest, fetchedAt }
}

async function fetchRemoteDocsSnapshot(): Promise<DocsSnapshot> {
  const url = buildTarballUrl(getDocsRepo(), getDocsRef())
  const gzBuffer = await downloadBuffer(url, FETCH_TIMEOUT_MS)
  const tarBuffer = gunzipSync(gzBuffer)
  const entries = parseTarArchive(tarBuffer)
  const snapshot = buildDocsSnapshotFromEntries(entries, Date.now())
  if (snapshot.files.size === 0) {
    throw new Error('RayuCode-Docs archive contained zero markdown docs')
  }
  return snapshot
}

function startSnapshotRefresh(): Promise<DocsSnapshot | null> {
  if (inflightSnapshot) return inflightSnapshot
  inflightSnapshot = fetchRemoteDocsSnapshot()
    .then((snapshot) => {
      cachedSnapshot = snapshot
      lastFailureAt = 0
      return snapshot
    })
    .catch((err) => {
      lastFailureAt = Date.now()
      if (!isDocsBuildPhase()) {
        console.error('[docsSource] failed to refresh RayuCode-Docs snapshot:', err instanceof Error ? err.message : err)
      }
      return cachedSnapshot
    })
    .finally(() => {
      inflightSnapshot = null
    })
  return inflightSnapshot
}

/**
 * Returns the cached GitHub docs snapshot, refreshing after 5 minutes using
 * single-flight deduplication and stale-while-revalidate while preserving the
 * last good snapshot across transient GitHub failures.
 */
export async function getDocsSnapshot(): Promise<DocsSnapshot | null> {
  if (testSourceOverride !== null) {
    return typeof testSourceOverride === 'function' ? testSourceOverride() : testSourceOverride
  }

  if (process.env.DOCS_OFFLINE === '1') {
    return cachedSnapshot
  }

  const now = Date.now()
  if (cachedSnapshot) {
    if (now - cachedSnapshot.fetchedAt >= DOCS_CACHE_TTL_MS && now - lastFailureAt >= FAILURE_COOLDOWN_MS) {
      void startSnapshotRefresh()
    }
    return cachedSnapshot
  }

  if (lastFailureAt > 0 && now - lastFailureAt < FAILURE_COOLDOWN_MS) {
    return null
  }

  return startSnapshotRefresh()
}

export async function getChangelogMarkdown(): Promise<string | null> {
  const snapshot = await getDocsSnapshot()
  if (snapshot?.changelog) return snapshot.changelog
  if (testSourceOverride !== null || process.env.DOCS_OFFLINE === '1') {
    return null
  }

  const now = Date.now()
  if (cachedFallbackChangelog && now - cachedFallbackChangelog.fetchedAt < DOCS_CACHE_TTL_MS) {
    return cachedFallbackChangelog.text
  }

  if (!inflightChangelog) {
    const ref = encodeRefPath(getDocsRef())
    const url = `https://raw.githubusercontent.com/${FALLBACK_CHANGELOG_REPO}/${ref}/CHANGELOG.md`
    inflightChangelog = downloadBuffer(url, FALLBACK_CHANGELOG_TIMEOUT_MS)
      .then((buf) => {
        const text = buf.toString('utf8').replace(/^\uFEFF/, '')
        if (!text.trim()) return cachedFallbackChangelog?.text ?? null
        cachedFallbackChangelog = { text, fetchedAt: Date.now() }
        return text
      })
      .catch(() => cachedFallbackChangelog?.text ?? null)
      .finally(() => {
        inflightChangelog = null
      })
  }

  return inflightChangelog
}

export function slugToDocTitle(slug: string): string {
  return slug
    .replace(/^\d+-/, '')
    .split('-')
    .map((word) => {
      const upper = word.toUpperCase()
      if (upper === 'MCP') return 'MCP'
      if (upper === 'CLI') return 'CLI'
      if (upper === 'SSH') return 'SSH'
      if (upper === 'VSCODE') return 'VS Code'
      if (upper === 'API') return 'API'
      return word.charAt(0).toUpperCase() + word.slice(1)
    })
    .join(' ')
}

export function listDocItemsFromSnapshot(snapshot: DocsSnapshot): DocItem[] {
  return Array.from(snapshot.files.keys())
    .sort((a, b) => {
      const rankDiff = docRank(a, snapshot.manifest) - docRank(b, snapshot.manifest)
      return rankDiff !== 0 ? rankDiff : a.localeCompare(b)
    })
    .map((slug) => ({
      slug,
      filename: `${slug}.md`,
      title: slugToDocTitle(slug),
    }))
}

export function clearDocsSourceCache(): void {
  cachedSnapshot = null
  cachedFallbackChangelog = null
  lastFailureAt = 0
  inflightSnapshot = null
  inflightChangelog = null
}

/** Test-only injection hook for offline unit tests; pass `null` to restore. */
export function setDocsSourceForTests(source: TestSource): void {
  testSourceOverride = source
  clearDocsSourceCache()
}

/** Test-only transport hook for tarball/changelog fetches; pass `null` to restore. */
export function setDocsTransportForTests(transport: DocsTransport | null): void {
  testTransportOverride = transport
  clearDocsSourceCache()
}

export function buildSearchEntries(snapshot: DocsSnapshot): SearchEntry[] {
  const docs = listDocItemsFromSnapshot(snapshot)
  const out: SearchEntry[] = []

  for (const doc of docs) {
    const md = snapshot.files.get(doc.slug)
    if (!md) continue
    const lines = md.split('\n')
    const title = docTitle(doc.slug, doc.title, snapshot.manifest)
    const group = docGroup(doc.slug, snapshot.manifest)
    const icon = docIconName(doc.slug, snapshot.manifest)
    const heads = extractHeadings(md)
    const intro = extractDocIntro(md)
    out.push({ slug: doc.slug, title, group, icon, heading: null, id: null, text: intro })

    heads.forEach((h, index) => {
      if (h.depth !== 2 && h.depth !== 3) return
      const end = heads[index + 1]?.line ?? lines.length + 1
      const body = plainDocText(lines.slice(h.line, end - 1).join(' ')).slice(0, 140)
      out.push({ slug: doc.slug, title, group, icon, heading: h.text, id: h.id, text: body })
    })
  }

  return out
}
