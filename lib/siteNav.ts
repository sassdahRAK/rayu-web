/**
 * The four top-level marketing links, and the rule for which one is "current".
 *
 * Single-sourced because TWO bars render this list — the marketing/dashboard
 * `.hnav` (SiteNav) and the docs pill (DocsLayout) — and the user's ask was
 * explicitly for the docs bar to look like "the other tab". Two copies of the
 * array would drift the moment a page is added, which is the same reasoning that
 * put the "who is signed in" answer in `components/app/useViewer`.
 *
 * Section anchors only exist on the home page, so `/#models` links back to it
 * from anywhere else. The Changelog stays in the footer and does not take a slot.
 */
export const SITE_NAV = [
  { href: '/#models', label: 'Models' },
  { href: '/plans', label: 'Pricing' },
  { href: '/docs', label: 'Docs' },
  { href: '/about', label: 'About' },
] as const

export type SiteNavItem = (typeof SITE_NAV)[number]

/**
 * "Is this link the page we are on?"
 *
 * `/#models` is excluded on purpose: it is an anchor on the home page, not a
 * route, so `aria-current` there would claim the reader is on a Models page that
 * does not exist. Everything else matches its own path and its subpaths, which is
 * what makes `/docs` stay current on `/docs/01-installation`.
 */
export function isNavActive(pathname: string | null, href: string): boolean {
  if (href.startsWith('/#')) return false
  return pathname === href || (pathname?.startsWith(`${href}/`) ?? false)
}
