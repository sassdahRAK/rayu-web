import React from 'react'
import Link from 'next/link'
import DocsLayout, { extractHeadings } from './DocsLayout'
import { getDocs, getSearchIndex } from './getDocs'
import { buildNav, docGroup, docTitle } from './docsNav'
import { slugify } from './DocsLayout'
import { getLatestChangelogVersion } from '@/lib/version'
import s from './docs.module.css'

/** Docs home: what Rayu is, then one card per sidebar group linking to its pages. */
export default function DocsPage() {
  const docs = getDocs()
  const nav = buildNav(docs)
  const index = getSearchIndex(docs, docTitle, docGroup, extractHeadings)
  const intro = (slug: string) => index.find((e) => e.slug === slug && e.heading === null)?.text ?? ''

  const toc = nav.map((g, i) => ({ id: slugify(g.label), text: g.label, depth: 2, line: i }))

  return (
    <DocsLayout docs={docs} activeSlug="" index={index} version={getLatestChangelogVersion()} toc={toc}>
      <p className={s.lede}>
        Rayu Code v3 is a native terminal AI coding agent: one binary, no runtime to
        install. Sign in once to use hosted models on one credit balance, narrow the
        tools it may use, and script it headless with <code>rayu run</code>.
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
                <span className={s.homeCardText}>{intro(item.slug)}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </DocsLayout>
  )
}
