import React from 'react'
import Link from 'next/link'
import DocsLayout from './DocsLayout'
import { extractDocIntro, slugify } from './docText'
import { getDocsState } from './getDocs'
import { buildNav, type NavGroup } from './docsNav'
import { isDocsBuildPhase } from '@/lib/docsSource'
import s from './docs.module.css'

export const revalidate = 300

/** Docs home: what Rayu is, then one card per sidebar group linking to its pages. */
export default async function DocsPage() {
  const { available, docs, files, manifest } = await getDocsState()
  if (!available && !isDocsBuildPhase()) {
    throw new Error('RayuCode-Docs snapshot unavailable while rendering /docs')
  }
  const nav: NavGroup[] = available ? buildNav(docs, manifest) : []
  const toc = nav.map((g, i) => ({ id: slugify(g.label), text: g.label, depth: 2, line: i }))

  return (
    <DocsLayout docs={docs} activeSlug="" toc={toc} manifest={manifest}>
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
      {!available && (
        <section className={s.homeGroup}>
          <h2 className={s.homeGroupTitle}>Documentation temporarily unavailable</h2>
          <p className={s.lede}>
            Could not load the latest docs from GitHub right now. Please refresh in a moment or browse{' '}
            <a href="https://github.com/Rayu-Code/RayuCode-Docs" target="_blank" rel="noopener noreferrer" className={s.link}>
              Rayu-Code/RayuCode-Docs
            </a>{' '}
            directly.
          </p>
        </section>
      )}
      {nav.map((g) => (
        <section key={g.label} id={slugify(g.label)} className={s.homeGroup}>
          <h2 className={s.homeGroupTitle}>{g.label}</h2>
          <div className={s.homeGrid}>
            {g.items.map((item) => (
              <Link key={item.slug} href={`/docs/${item.slug}`} className={s.homeCard}>
                <span className={s.homeCardTitle}>{item.title}</span>
                <span className={s.homeCardText}>{extractDocIntro(files.get(item.slug) ?? '')}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </DocsLayout>
  )
}
