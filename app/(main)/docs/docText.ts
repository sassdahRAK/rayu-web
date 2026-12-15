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

/** Plain text of a markdown heading line (drops code ticks, emphasis and link targets). */
export function headingText(raw: string): string {
  return raw
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__|\*|_|~~)(.+?)\1/g, '$2')
    .replace(/\s+#+\s*$/, '')
    .trim()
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

/** Maps relative doc image paths (e.g. `./images/foo.png`) onto `/docs/...`. */
export function resolveDocImageSrc(src: string | undefined): string | undefined {
  if (!src) return undefined
  if (src.startsWith('/') || /^(?:https?:|data:|blob:)/i.test(src)) return src
  const clean = src.replace(/^(?:\.\.?\/)+/, '')
  return clean ? `/docs/${clean}` : undefined
}
