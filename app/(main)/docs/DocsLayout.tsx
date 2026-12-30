import React from 'react'
import DocsSearch from './DocsSearch'
import CopyPage from './CopyPage'
import DocsTocAside from './DocsTocAside'
import DocsSidebar from './DocsSidebar'
import DocsMobileNav from './DocsMobileNav'
import DocsPager from './DocsPager'
import LocalText from '../components/LocalText'
import SiteNav from '../components/SiteNav'
import {
  buildNav,
  docTitle,
  docTitleKm,
  readingOrder,
  type NavGroup,
  type SearchEntry,
} from './docsNav'
import type { DocsState } from './getDocs'
import { getDocsNavManifest } from './getDocs'
import { LOCAL_DOCS_MIRROR_DATE } from './localDocs'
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
import { extractHeadings, stripTitleKhan } from './docText'

function mirrorLabel(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

export default async function DocsLayout({
  children,
  docs,
  activeSlug,
  content = '',
  contentKm,
  toc: tocItems,
  manifest: providedManifest,
  source = 'none',
  searchFallback,
  titleOverride,
  titleOverrideKm,
  hideCopy = false,
  hidePager = false,
  flow,
}: {
  children: React.ReactNode
  docs: DocItem[]
  /** '' for the docs home. */
  activeSlug: string
  /** Raw markdown of the current doc; used for the "On this page" list and copy page. */
  content?: string
  /** Reviewed Khmer markdown for the current doc, when available. */
  contentKm?: string
  /** Rail items for pages without markdown (the docs home); defaults to the content's h2/h3. */
  toc?: Heading[]
  /** Optional preloaded sidebar manifest from the same snapshot as `docs`. */
  manifest?: NavGroup[]
  /** Where the docs came from, so an offline fallback can be labelled honestly. */
  source?: DocsState['source']
  /** Bundled search index, present only when the live snapshot is unavailable. */
  searchFallback?: SearchEntry[]
  /** Override the page heading (used by the docs-scoped not-found state). */
  titleOverride?: string
  titleOverrideKm?: string
  hideCopy?: boolean
  hidePager?: boolean
  /** Server-rendered ChapterFlows stage, shown full width right under the page title. */
  flow?: React.ReactNode
}) {
  const manifest = providedManifest ?? (docs.length > 0 ? await getDocsNavManifest() : undefined)
  const nav = buildNav(docs, manifest)
  const order = readingOrder(nav)
  const at = order.indexOf(activeSlug)
  const prev = at > 0 ? order[at - 1] : undefined
  const next = at >= 0 && at < order.length - 1 ? order[at + 1] : activeSlug === '' ? order[0] : undefined
  const titleOf = (slug: string) => docTitle(slug, docs.find((d) => d.slug === slug)?.title ?? slug, manifest)
  const titleOfKm = (slug: string) => stripTitleKhan(docTitleKm(slug, titleOf(slug)))
  const toc = (
    tocItems ?? extractHeadings(content).filter((h) => h.depth === 2 || h.depth === 3)
  ).map((h) => ({
    ...h,
    text: stripTitleKhan(h.text),
    ...(h.textKm !== undefined ? { textKm: stripTitleKhan(h.textKm) } : {}),
  }))
  const title = titleOverride ?? (activeSlug ? titleOf(activeSlug) : 'Rayu Code documentation')
  const titleKm = stripTitleKhan(
    titleOverrideKm ?? (activeSlug ? titleOfKm(activeSlug) : 'ឯកសារ Rayu Code'),
  )
  const localDate = mirrorLabel(LOCAL_DOCS_MIRROR_DATE)
  const isHome = activeSlug === ''

  return (
    <>
      <SiteNav />
      <a href="#docs-main" className={s.skipLink}>
        <LocalText en="Skip to content" km="រំលងទៅមាតិកា" />
      </a>
      <div className={s.app}>
        <DocsSidebar nav={nav} activeSlug={activeSlug} />

        <div className={s.body}>
          <main id="docs-main" tabIndex={-1} className={s.main} data-docs-article>
            <div className={`${s.docsTools}${isHome ? ` ${s.docsToolsHome}` : ''}`}>
              <DocsMobileNav key={activeSlug} nav={nav} activeSlug={activeSlug} />
              <DocsSearch fallbackIndex={searchFallback} />
            </div>
            <div className={`${s.pageBand}${isHome ? ` ${s.pageBandHome}` : ''}`}>
              {source === 'local' && (
                <p className={s.offlineNote} role="status">
                  <LocalText
                    en={<>Live docs are unavailable right now. Showing the bundled docs snapshot from {localDate}.</>}
                    km={<>ឯកសារផ្ទាល់មិនអាចប្រើបាននៅពេលនេះទេ។ កំពុងបង្ហាញឯកសារដែលបានរក្សាទុកពី {localDate}។</>}
                  />
                </p>
              )}

              {!isHome && (
                <div className={s.pageHead}>
                  <div className={s.titleRow}>
                    <h1 className={s.pageTitle}>
                      <LocalText en={title} km={titleKm} />
                    </h1>
                    {content && !hideCopy && <CopyPage markdown={content} markdownKm={contentKm} />}
                  </div>
                </div>
              )}

              {!isHome && flow}
            </div>

            <div className={`${s.columns}${isHome ? ` ${s.columnsHome}` : ''}`}>
              <article className={s.article}>{children}</article>

              {!isHome && <DocsTocAside items={toc} content={content} contentKm={contentKm} />}

              {!hidePager && !isHome && (prev || next) && (
                <DocsPager
                  prev={prev ? { slug: prev, title: titleOf(prev), titleKm: titleOfKm(prev) } : undefined}
                  next={next ? { slug: next, title: titleOf(next), titleKm: titleOfKm(next) } : undefined}
                />
              )}
            </div>
          </main>
        </div>
      </div>
    </>
  )
}
