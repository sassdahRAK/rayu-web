import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { BookOpen, ChevronDown } from 'lucide-react'
import DocsSearch from './DocsSearch'
import CopyPage from './CopyPage'
import DocsToc from './DocsToc'
import DocsAccount from './DocsAccount'
import PillThemeToggle from './PillThemeToggle'
import DocsPill from './DocsPill'
import SidebarFocus from './SidebarFocus'
import ThemeSwitch from './ThemeSwitch'
import { buildNav, docGroup, docTitle, readingOrder, type NavGroup } from './docsNav'
import { getDocsNavManifest } from './getDocs'
import { ICONS } from './docIcons'
import { SITE_NAV, isNavActive } from '@/lib/siteNav'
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

/**
 * Full-screen docs shell (SiteChrome renders no site nav or footer under /docs):
 * a fixed sidebar with brand and grouped pages, a sticky glass bar with the
 * Docs breadcrumb, search and the reader's account, the article column, and an "On this page" rail.
 */
export default function DocsLayout({
  children,
  docs,
  activeSlug,
  content = '',
  toc: tocItems,
}: {
  children: React.ReactNode
  docs: DocItem[]
  /** '' for the docs home. */
  activeSlug: string
  /** Raw markdown of the current doc; used for the "On this page" list and copy page. */
  content?: string
  /** Rail items for pages without markdown (the docs home); defaults to the content's h2/h3. */
  toc?: Heading[]
}) {
  const manifest = getDocsNavManifest()
  const nav = buildNav(docs, manifest)
  const order = readingOrder(nav)
  const at = order.indexOf(activeSlug)
  const prev = at > 0 ? order[at - 1] : undefined
  const next = at >= 0 && at < order.length - 1 ? order[at + 1] : activeSlug === '' ? order[0] : undefined
  const titleOf = (slug: string) => docTitle(slug, docs.find((d) => d.slug === slug)?.title ?? slug, manifest)
  const toc = tocItems ?? extractHeadings(content).filter((h) => h.depth === 2 || h.depth === 3)
  const label = activeSlug ? docGroup(activeSlug, manifest) : 'Start here'
  const title = activeSlug ? titleOf(activeSlug) : 'Rayu Code documentation'
  /**
   * The current path, derived from the route instead of `usePathname()`. This is a
   * SERVER component, so it cannot call that hook, and it does not need to: the
   * only routes that render this layout are `/docs` and `/docs/<slug>`. That makes
   * "Docs" the current item and every other marketing link not-current, which is
   * exactly what `isNavActive` would compute on the client.
   */
  const atPath = activeSlug ? `/docs/${activeSlug}` : '/docs'

  return (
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
          {/* The marketing links, re-hosted here for the widths where the pill
              cannot hold them (<=1240). Hidden above that, where the pill shows
              them, so the same four links never appear twice on one screen. This
              is what keeps `/plans` and `/about` reachable at 960-1240, where the
              sidebar is still visible but the pill's row is too narrow. */}
          <nav className={s.sideSiteLinks} aria-label="Main">
            {SITE_NAV.map((n) => (
              <Link key={n.label} href={n.href} aria-current={isNavActive(atPath, n.href) ? 'page' : undefined}>
                {n.label}
              </Link>
            ))}
          </nav>
          <div className={s.sideRow}><span>Theme</span><ThemeSwitch /></div>
          <Link href="/download" className={`hbtn hbtn-primary ${s.sideCta}`}>Install Rayu</Link>
        </div>
      </aside>

      <div className={s.body}>
        <DocsPill>
          {/* The brand lives in the pill, over the sidebar column, so the logo
              and the rail hairline read as one continuous top edge. */}
          <div className={s.brandCell}>
            <Link href="/?stay=1" className={s.brand} aria-label="Rayu Code home">
              {/* 28x28, the same intrinsic size the dashboard's mark uses: the CSS
                  sizes the rendered logo to 28px, and leaving the props at 24 would
                  put a 24x24 intrinsic box behind a 28px paint for no reason. */}
              <Image src="/rayu-fox.png" width={28} height={28} alt="" priority />
              <span className={s.brandText}>Rayu Code</span>
            </Link>
          </div>
          <div className={s.pillTrack}>
            <div className={s.topInner}>
              <div className={s.topLead}>
                <details className={s.mobileNav} key={activeSlug}>
                  <summary>
                    <span className={s.mobileTitle}>{activeSlug ? title : 'Documentation'}</span>
                    <ChevronDown size={16} strokeWidth={1.75} className={s.chev} aria-hidden="true" />
                  </summary>
                  <div className={s.mobileSheet}>
                    <nav aria-label="Docs pages">
                      <NavGroups nav={nav} activeSlug={activeSlug} />
                    </nav>
                    {/* Below 960 the sidebar is gone, so this sheet is the only
                        nav left and it has to carry the four marketing links too —
                        otherwise `/plans` and `/about` would be unreachable on a
                        phone, which is a real navigation loss, not a cosmetic one. */}
                    <div className={s.mobileSite}>
                      {SITE_NAV.map((n) => (
                        <Link key={n.label} href={n.href} aria-current={isNavActive(atPath, n.href) ? 'page' : undefined}>
                          {n.label}
                        </Link>
                      ))}
                    </div>
                    <div className={s.mobileTheme}><span>Theme</span><ThemeSwitch /></div>
                  </div>
                </details>
                <div className={s.topSearch}><DocsSearch /></div>
              </div>
              {/* The same four links the marketing/dashboard bar renders, from the
                  same list (`lib/siteNav`) so the bars cannot drift, and with the
                  same `margin: 0 auto` centring. It sits BETWEEN the search and the
                  tools cluster so both of those stay `flex: none` and the nav's auto
                  margins get real free space to split — see the CSS note.

                  `aria-current` uses a pathname derived from the route rather than
                  `usePathname`, because this is a server component; on every route
                  that renders this pill the path is `/docs` or `/docs/<slug>`, so
                  "Docs" is current and the anchor link never is. */}
              <nav className={s.pillNav} aria-label="Main">
                {SITE_NAV.map((n) => (
                  <Link
                    key={n.label}
                    href={n.href}
                    aria-current={isNavActive(atPath, n.href) ? 'page' : undefined}
                  >
                    {n.label}
                  </Link>
                ))}
              </nav>
              <div className={s.topTools}>
                {/* Order matches the marketing pill: theme toggle, then the
                    account control. No vertical rule between them — the docs
                    bar was asked to drop it, and the 1px hairline was reading
                    as a stray mark against the glass rather than a separator. */}
                <PillThemeToggle />
                <DocsAccount />
              </div>
            </div>
          </div>
        </DocsPill>

        <div className={s.columns}>
          <main className={s.article} data-docs-article>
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
  )
}
