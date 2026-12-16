import React from 'react'
import Link from 'next/link'
import { BookOpen, ChevronDown } from 'lucide-react'
import DocsSearch from './DocsSearch'
import CopyPage from './CopyPage'
import DocsToc from './DocsToc'
import SiteNav from '../components/SiteNav'
import SidebarFocus from './SidebarFocus'
import ThemeSwitch from './ThemeSwitch'
import { buildNav, docGroup, docTitle, readingOrder, type NavGroup } from './docsNav'
import { getDocsNavManifest } from './getDocs'
import { ICONS } from './docIcons'
import s from './docs.module.css'

/**
 * The docs text helpers and their types live in `./docText` (a module with no
 * React or Next imports) so client components can use them without pulling this
 * layout — and its siblings — into the browser bundle. Re-exported here for
 * existing server-side call sites.
 *
 * The explicit imports below are REQUIRED, not redundant: a re-export does not
 * put a name in this file's own scope, and this component uses all three.
 */
export type { DocItem, Heading } from './docText'
export { slugify, createSlugger, extractHeadings } from './docText'
import type { DocItem, Heading } from './docText'
import { extractHeadings } from './docText'

function NavGroups({ nav, activeSlug }: { nav: NavGroup[]; activeSlug: string }) {
  return (
    <>
      <Link href="/docs" className={s.navLink} aria-current={activeSlug === '' ? 'page' : undefined}>
        <BookOpen size={16} strokeWidth={1.6} aria-hidden="true" />
        <span>Documentation</span>
      </Link>
      {nav.map((g) => (
        <div key={g.label} className={s.navGroup}>
          <div className={s.groupLabel}>{g.label}</div>
          <ul className={s.navList}>
            {g.items.map((item) => {
              const Icon = ICONS[item.icon]
              return (
                <li key={item.slug}>
                  <Link href={`/docs/${item.slug}`} className={s.navLink} aria-current={item.slug === activeSlug ? 'page' : undefined}>
                    <Icon size={16} strokeWidth={1.6} aria-hidden="true" />
                    <span>{item.title}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </>
  )
}

export default async function DocsLayout({
  children,
  docs,
  activeSlug,
  content = '',
  toc: tocItems,
  manifest: providedManifest,
}: {
  children: React.ReactNode
  docs: DocItem[]
  /** '' for the docs home. */
  activeSlug: string
  /** Raw markdown of the current doc; used for the "On this page" list and copy page. */
  content?: string
  /** Rail items for pages without markdown (the docs home); defaults to the content's h2/h3. */
  toc?: Heading[]
  /** Optional preloaded sidebar manifest from the same snapshot as `docs`. */
  manifest?: NavGroup[]
}) {
  const manifest = providedManifest ?? (docs.length > 0 ? await getDocsNavManifest() : undefined)
  const nav = buildNav(docs, manifest)
  const order = readingOrder(nav)
  const at = order.indexOf(activeSlug)
  const prev = at > 0 ? order[at - 1] : undefined
  const next = at >= 0 && at < order.length - 1 ? order[at + 1] : activeSlug === '' ? order[0] : undefined
  const titleOf = (slug: string) => docTitle(slug, docs.find((d) => d.slug === slug)?.title ?? slug, manifest)
  const toc = tocItems ?? extractHeadings(content).filter((h) => h.depth === 2 || h.depth === 3)
  const label = activeSlug ? docGroup(activeSlug, manifest) : 'Start here'
  const title = activeSlug ? titleOf(activeSlug) : 'Rayu Code documentation'
  return (
    <>
      <SiteNav />
      <div className={s.app}>
        <aside className={s.sidebar} aria-label="Documentation">
          <nav className={s.sideNav} aria-label="Docs pages" data-docs-sidenav>
            <NavGroups nav={nav} activeSlug={activeSlug} />
          </nav>
          <SidebarFocus slug={activeSlug} />
          <div className={s.sideFoot}>
            <div className={s.sideLinks}>
              <Link href="/?stay=1">Home</Link><Link href="/changelog">Changelog</Link>
            </div>
            <div className={s.sideRow}><span>Theme</span><ThemeSwitch /></div>
            <Link href="/download" className={`hbtn hbtn-primary ${s.sideCta}`}>Install Rayu</Link>
          </div>
        </aside>

        <div className={s.body}>
          <div className={s.columns}>
            <main className={s.article} data-docs-article>
              <div className={s.docsTools}>
                <details className={s.mobileNav} key={activeSlug}>
                  <summary>
                    <span className={s.mobileTitle}>Documentation menu</span>
                    <ChevronDown size={16} className={s.chev} aria-hidden="true" />
                  </summary>
                  <div className={s.mobileSheet}>
                    <nav aria-label="Docs pages"><NavGroups nav={nav} activeSlug={activeSlug} /></nav>
                    <div className={s.mobileTheme}><span>Theme</span><ThemeSwitch /></div>
                  </div>
                </details>
                <DocsSearch />
              </div>
              <div className={s.pageHead}>
                <div className={s.pageLabel}>{label}</div>
                <div className={s.titleRow}>
                  <h1 className={s.pageTitle}>{title}</h1>
                  {content && <CopyPage markdown={content} />}
                </div>
              </div>

              <article>{children}</article>

              {(prev || next) && (
                <nav className={s.pager} aria-label="Previous and next">
                  {prev && (
                    <Link href={`/docs/${prev}`} className={s.pagerLink} rel="prev">
                      <span className={s.pagerDir}>Previous</span>
                      <span className={s.pagerTitle}>{titleOf(prev)}</span>
                    </Link>
                  )}
                  {next && (
                    <Link href={`/docs/${next}`} className={`${s.pagerLink} ${s.pagerNext}`} rel="next">
                      <span className={s.pagerDir}>Next</span>
                      <span className={s.pagerTitle}>{titleOf(next)}</span>
                    </Link>
                  )}
                </nav>
              )}
            </main>

            <aside className={s.toc} aria-label="On this page">
              {toc.length > 1 && <DocsToc items={toc} />}
              {content && <div className={s.tocCopy}><CopyPage markdown={content} compact /></div>}
            </aside>
          </div>
        </div>
      </div>
    </>
  )
}
