import React from 'react'
import Link from 'next/link'
import DocsLayout from './DocsLayout'
import { extractHeadings, slugify } from './docText'
import { getDocContent, getDocs, getDocsNavManifest } from './getDocs'
import { buildNav, type NavGroup } from './docsNav'
import s from './docs.module.css'

/**
 * The card blurb: the page's intro paragraph as plain text.
 *
 * This is the same snippet the search index records for a page, derived here
 * from the one file instead of the whole index. The index is now a static asset
 * (see scripts/build-search-index.mjs) precisely so it is not read at render
 * time, so this must not reach for it.
 */
function introOf(slug: string): string {
  const md = getDocContent(slug)
  const lines = md.split('\n')
  const firstHead = extractHeadings(md).find((h) => h.depth >= 2)
  return lines
    .slice(1, firstHead ? firstHead.line - 1 : 20)
    .join(' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_>#|~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160)
}

/** Docs home: what Rayu is, then one card per sidebar group linking to its pages. */
export default function DocsPage() {
  const docs = getDocs()
  const nav: NavGroup[] = buildNav(docs, getDocsNavManifest())

  const toc = nav.map((g, i) => ({ id: slugify(g.label), text: g.label, depth: 2, line: i }))

  return (
    <DocsLayout docs={docs} activeSlug="" toc={toc}>
      <p className={s.lede}>
        Rayu Code v3 runs as a native Rust binary across your terminal, RayuCode
        Desktop, and VS Code. Sign in once to use hosted models on one credit
        balance, narrow the tools it may use, and script it headless with{' '}
        <code>rayu run</code>.
      </p>
      <div className={s.startRow}>
        <Link href="/docs/01-installation" className="hbtn hbtn-primary">Install Rayu</Link>
        <Link href="/docs/02-quickstart" className="hbtn hbtn-white">Quickstart</Link>
      </div>
      {nav.map((g) => (
        <section key={g.label} id={slugify(g.label)} className={s.homeGroup}>
          <h2 className={s.homeGroupTitle}>{g.label}</h2>
          <div className={s.homeGrid}>
            {g.items.map((item) => (
              <Link key={item.slug} href={`/docs/${item.slug}`} className={s.homeCard}>
                <span className={s.homeCardTitle}>{item.title}</span>
                <span className={s.homeCardText}>{introOf(item.slug)}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </DocsLayout>
  )
}
