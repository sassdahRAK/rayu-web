/**
 * The shared top-level site navigation: Product ▾, Plans ▾, Docs, Q&A, About —
 * in that order. Routes live here so the header, drawer and any other bar that
 * wants the same links reads one source instead of copying paths.
 */
export const SITE_NAV = [
  { key: 'product', href: '/product', menu: true },
  { key: 'plans', href: '/plans', menu: true },
  { key: 'docs', href: '/docs', menu: false },
  { key: 'faq', href: '/faq', menu: false },
  { key: 'about', href: '/about', menu: false },
] as const

export type SiteNavItem = (typeof SITE_NAV)[number]
export type SiteNavKey = SiteNavItem['key']

/** Product ▾: the existing product surfaces. */
export const PRODUCT_MENU = [
  { key: 'overview', href: '/product' },
  { key: 'cli', href: '/product/cli' },
  { key: 'vscode', href: '/product/vscode' },
  { key: 'desktop', href: '/product/desktop' },
  { key: 'studio', href: '/download#studio' },
  { key: 'swarm', href: '/product/swarm' },
] as const

export type ProductMenuKey = (typeof PRODUCT_MENU)[number]['key']

/** Plans ▾: plan pricing, the models catalog and the public credits docs. */
export const PLANS_MENU = [
  { key: 'plans', href: '/plans' },
  { key: 'models', href: '/models' },
  { key: 'credits', href: '/docs/19-credits-and-limits' },
] as const

export type PlansMenuKey = (typeof PLANS_MENU)[number]['key']

/**
 * "Is this link the page we are on?"
 *
 * Everything matches its own path and its subpaths, which is what makes
 * `/docs` stay current on `/docs/01-installation`.
 */
export function isNavActive(pathname: string | null, href: string): boolean {
  if (href.startsWith('/#')) return false
  return pathname === href || (pathname?.startsWith(`${href}/`) ?? false)
}
