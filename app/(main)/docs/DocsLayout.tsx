import React from 'react'
import Link from 'next/link'
import Glyph from '../_home/Glyph'
import s from './docs.module.css'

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
function headingText(raw: string): string {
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

function NavList({ docs, activeSlug }: { docs: DocItem[]; activeSlug: string }) {
  return (
    <ul className={s.navList}>
      {docs.map((doc) => {
        const num = /^(\d+)-/.exec(doc.slug)?.[1]
        return (
          <li key={doc.slug}>
            <Link
              href={`/docs/${doc.slug}`}
              className={s.navLink}
              aria-current={doc.slug === activeSlug ? 'page' : undefined}
            >
              <span className={s.num} aria-hidden="true">{num ?? ''}</span>
              <span>{doc.title}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export default function DocsLayout({
  children,
  docs,
  activeSlug,
  content = '',
}: {
  children: React.ReactNode
  docs: DocItem[]
  activeSlug: string
  /** Raw markdown of the current doc; used for the "On this page" list. */
  content?: string
}) {
  const index = docs.findIndex((d) => d.slug === activeSlug)
  const active = docs[index]
  const prev = index > 0 ? docs[index - 1] : undefined
  const next = index >= 0 && index < docs.length - 1 ? docs[index + 1] : undefined
  const toc = extractHeadings(content).filter((h) => h.depth === 2 || h.depth === 3)

  return (
    <div className={s.shell}>
      <aside className={s.sidebar} aria-label="Documentation">
        <div className={s.sideHead}>
          <span className="label"><Glyph kind="dots" />Documentation</span>
        </div>
        <nav aria-label="Docs pages">
          <NavList docs={docs} activeSlug={activeSlug} />
        </nav>
      </aside>

      <main className={s.article}>
        <details className={s.mobileNav} key={activeSlug}>
          <summary>
            <span>{active?.title ?? 'Documentation'}</span>
            <span className="small">All docs</span>
            <svg className={s.chev} width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M2.5 4.5 6 8l3.5-3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </summary>
          <nav aria-label="Docs pages">
            <NavList docs={docs} activeSlug={activeSlug} />
          </nav>
        </details>

        <article>{children}</article>

        {(prev || next) && (
          <nav className={s.pager} aria-label="Previous and next">
            {prev && (
              <Link href={`/docs/${prev.slug}`} className={s.pagerLink} rel="prev">
                <span className={s.pagerDir}>Previous</span>
                <span className={s.pagerTitle}>{prev.title}</span>
              </Link>
            )}
            {next && (
              <Link href={`/docs/${next.slug}`} className={`${s.pagerLink} ${s.pagerNext}`} rel="next">
                <span className={s.pagerDir}>Next</span>
                <span className={s.pagerTitle}>{next.title}</span>
              </Link>
            )}
          </nav>
        )}
      </main>

      <aside className={s.toc} aria-label="On this page">
        {toc.length > 1 && (
          <>
            <span className="label">On this page</span>
            <ul className={s.tocList}>
              {toc.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`} className={`${s.tocLink}${h.depth === 3 ? ` ${s.tocSub}` : ''}`}>{h.text}</a>
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>
    </div>
  )
}
