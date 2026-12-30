/**
 * The docs' pure text layer: heading extraction and GitHub-compatible slugs.
 *
 * WHY THIS FILE EXISTS: `DocsRenderer` (a 'use client' component) needs
 * `createSlugger`/`extractHeadings`, and it used to import them from
 * `DocsLayout`. Even though those functions are pure, importing VALUES from a
 * module pulls that module's whole graph into the client bundle: DocsSearch,
 * CopyPage, DocsToc, DocsAccount, DocsPill, SidebarFocus, ThemeSwitch,
 * next/image, lucide, docsNav, docIcons. This module therefore imports NOTHING
 * — no React, no Next, no CSS — so the client can use the helpers without
 * dragging the layout (and its siblings) into the browser.
 *
 * Everything here is a pure string function, and the ids it produces must stay
 * identical to what `DocsRenderer` puts on rendered headings, or every deep
 * link and search result breaks.
 */

export interface DocItem {
  slug: string
  filename: string
  title: string
}

export interface Heading {
  id: string
  text: string
  /** Khmer heading text, when a reviewed translation exists. */
  textKm?: string
  depth: number
  /** 1-based source line, used to match the rendered heading node. */
  line: number
}

/** GitHub-style heading slug, so in-page links written for GitHub keep working. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-')
}

/** Returns a slugger that de-duplicates ids the way GitHub does (`x`, `x-1`, `x-2`). */
export function createSlugger() {
  const seen = new Map<string, number>()
  return (text: string) => {
    const base = slugify(text) || 'section'
    const n = seen.get(base) ?? 0
    seen.set(base, n + 1)
    return n === 0 ? base : `${base}-${n}`
  }
}

/**
 * Khmer full stop (។, U+17D4) is dropped from headings and titles, so big
 * Khmer headings and diagram titles never end in it.
 */
export function stripTitleKhan(text: string): string {
  return text.replace(/។/g, '').replace(/[ \t]{2,}/g, ' ').trim()
}

/** Plain text of a markdown heading line (drops code ticks, emphasis and link targets). */
export function headingText(raw: string): string {
  const text = raw
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__|\*|_|~~)(.+?)\1/g, '$2')
    .replace(/\s+#+\s*$/, '')
    .trim()
  return stripTitleKhan(text)
}

/**
 * Collects every ATX heading outside code fences, in document order, using the
 * same slugger as DocsRenderer so the ids match.
 */
export function extractHeadings(markdown: string): Heading[] {
  const slug = createSlugger()
  const out: Heading[] = []
  let fence: string | null = null
  const lines = markdown.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const f = /^\s{0,3}(`{3,}|~{3,})/.exec(line)
    if (f) {
      if (!fence) fence = f[1][0]
      else if (f[1][0] === fence) fence = null
      continue
    }
    if (fence) continue
    const m = /^\s{0,3}(#{1,6})\s+(.+)$/.exec(line)
    if (!m) continue
    const text = headingText(m[2])
    out.push({ id: slug(text), text, depth: m[1].length, line: i + 1 })
  }
  return out
}

/**
 * Rewrites markdown file hrefs into web docs routes while preserving query
 * strings and `#fragment` anchors:
 *   ./01-installation.md#install -> /docs/01-installation#install
 *   ./README.md                  -> /docs
 *   ./CHANGELOG.md               -> /changelog
 */
export function resolveDocHref(href: string | undefined): string | undefined {
  if (!href) return href
  if (href.startsWith('#') || href.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(href)) {
    return href
  }
  const match = /^([^?#]*)(\?[^#]*)?(#.*)?$/.exec(href)
  if (!match) return href
  const [, rawPath, query = '', hash = ''] = match
  if (!rawPath || !/\.md$/i.test(rawPath)) return href

  const normalized = rawPath
    .replace(/^\/docs\//i, '')
    .replace(/^(?:\.\.?\/)+/, '')
    .replace(/\.md$/i, '')

  if (!normalized) return href
  if (/^readme$/i.test(normalized)) return `/docs${query}${hash}`
  if (/^changelog$/i.test(normalized)) return `/changelog${query}${hash}`
  return `/docs/${normalized}${query}${hash}`
}

const DEFAULT_DOCS_REPO = 'Rayu-Code/RayuCode-Docs'
const DEFAULT_DOCS_REF = 'main'

/** Strips markdown syntax into normalized single-line plain text for cards and search snippets. */
export function plainDocText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_>#|~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Extracts the leading intro paragraph before the first H2+ heading, matching DocsPage cards and search index entries. */
export function extractDocIntro(markdown: string, maxChars = 160): string {
  const lines = markdown.split('\n')
  const firstHead = extractHeadings(markdown).find((h) => h.depth >= 2)
  return plainDocText(lines.slice(1, firstHead ? firstHead.line - 1 : 20).join(' ')).slice(0, maxChars)
}

/** Maps relative doc image paths (e.g. `./images/foo.png`) onto raw GitHub URLs in `RayuCode-Docs`. */
export function resolveDocImageSrc(src: string | undefined): string | undefined {
  if (!src) return undefined
  if (src.startsWith('/') || /^(?:https?:|data:|blob:)/i.test(src)) return src
  const clean = src.replace(/^(?:\.\.?\/)+/, '')
  if (!clean) return undefined
  const repo = process.env.NEXT_PUBLIC_RAYU_DOCS_REPO?.trim() || DEFAULT_DOCS_REPO
  const ref = (process.env.NEXT_PUBLIC_RAYU_DOCS_REF?.trim() || DEFAULT_DOCS_REF)
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
  return `https://raw.githubusercontent.com/${repo}/${ref}/${clean}`
}

/** Public GitHub repository URL for `RayuCode-Docs`. */
export function githubDocsRepoUrl(): string {
  const repo = process.env.NEXT_PUBLIC_RAYU_DOCS_REPO?.trim() || DEFAULT_DOCS_REPO
  return `https://github.com/${repo}`
}

/** Direct GitHub file URL for a docs slug (or `CHANGELOG`), falling back to the repo root. */
export function githubDocFileUrl(slug?: string): string {
  const repoUrl = githubDocsRepoUrl()
  const clean = slug?.trim().replace(/\.md$/i, '')
  if (!clean || /[\\/?#]/.test(clean)) return repoUrl
  const ref = (process.env.NEXT_PUBLIC_RAYU_DOCS_REF?.trim() || DEFAULT_DOCS_REF)
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/')
  return `${repoUrl}/blob/${ref}/${encodeURIComponent(clean)}.md`
}
