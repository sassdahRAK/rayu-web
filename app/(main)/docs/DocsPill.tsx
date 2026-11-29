'use client'

import { useEffect, useState, type ReactNode } from 'react'
import s from './docs.module.css'

/**
 * The docs pill: the console's floating glass header, with the one piece of
 * behaviour CSS cannot express — the `scrolled` state.
 *
 * DocsLayout is a server component, so this is the smallest client boundary
 * that can own a scroll listener; the header's contents (brand, search, theme
 * toggle, account, mobile disclosure) are passed straight through as children
 * and stay exactly where they are in the tree, so no focus order changes.
 *
 * Same rule as SiteNav: one passive listener, a boolean flipped at 8px, no
 * per-frame layout reads. The background cross-fade itself is in
 * docs.module.css (`--glass` -> `--glass-strong`).
 *
 * # The article-track offset used to live here, and why it does not any more
 *
 * This component used to read the article's rect and write `--docs-track-offset`
 * from state. Two problems, one of which shipped: the offset starts at 0 on the
 * server and in the first paint, then jumps once the effect runs, so the search
 * box visibly SLID right after hydration (measured 304 -> 425 at 1600, ~2s after
 * load on a dev build). Correctness that arrives late is a visual bug.
 *
 * It is now pure CSS on `.topbar` (`padding-left: max(0px, (100% - 1348px) / 2)`,
 * with a second constant under the 1240 breakpoint). A percentage on a
 * `position: fixed` element resolves against the initial containing block, i.e.
 * `documentElement.clientWidth`, which is exactly the page width the centring
 * slack depends on — so the arithmetic that needed a DOM read is expressible in
 * the stylesheet. Nothing here runs at layout time any more, so there is nothing
 * left to slide. See the block comment on `.topbar` for the derivation.
 */
export default function DocsPill({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    // Sync once on mount: a deep link or a reload keeps its scroll position,
    // and the pill must not start translucent over already-scrolled content.
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className={`${s.topbar}${scrolled ? ` ${s.scrolled}` : ''}`}>
      {children}
    </header>
  )
}
