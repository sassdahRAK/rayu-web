/**
 * The shared top-level site navigation: Dashboard ▾ (signed in only), Product ▾,
 * Plans ▾, Docs and Resources ▾ — in that order. Routes live here so the header,
 * mobile drawer, account menu and any other bar that wants the same links reads
 * one source instead of copying paths.
 */

export type SiteNavAuth = 'public' | 'signed-in'

interface SiteNavItemShape {
  key: string
  href: string
  menu: boolean
  auth: SiteNavAuth
}

export const SITE_NAV = [
  { key: 'dashboard', href: '/dashboard', menu: true, auth: 'signed-in' },
  { key: 'product', href: '/product', menu: true, auth: 'public' },
  { key: 'plans', href: '/plans', menu: true, auth: 'public' },
  { key: 'docs', href: '/docs', menu: false, auth: 'public' },
  // Resources has no hub page; the trigger is a disclosure and its first item
  // doubles as the fallback route for the item type.
  { key: 'resources', href: '/faq', menu: true, auth: 'public' },
] as const satisfies readonly SiteNavItemShape[]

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

/** Plans ▾ public group: plan pricing, the models catalog and the public credits docs. */
export const PLANS_MENU = [
  { key: 'plans', href: '/plans' },
  { key: 'models', href: '/models' },
  { key: 'credits', href: '/docs/19-credits-and-limits' },
] as const

export type PlansMenuKey = (typeof PLANS_MENU)[number]['key']

/** Plans ▾ signed-in group: subscription, credit balance and billing history. */
export const PLAN_ACCOUNT_MENU = [
  { key: 'subscription', href: '/dashboard/plan' },
  { key: 'credits', href: '/dashboard/credits' },
  { key: 'billing', href: '/dashboard/plan#billing-history' },
] as const

export type PlanAccountMenuKey = (typeof PLAN_ACCOUNT_MENU)[number]['key']

/** Dashboard ▾ (signed in only): the console destinations and Models catalog. */
export const DASHBOARD_MENU = [
  { key: 'overview', href: '/dashboard' },
  { key: 'usage', href: '/dashboard/usage' },
  { key: 'apiKeys', href: '/dashboard/api-keys' },
  { key: 'models', href: '/models' },
  { key: 'team', href: '/dashboard/team' },
  { key: 'referrals', href: '/dashboard/referrals' },
] as const

export type DashboardMenuKey = (typeof DASHBOARD_MENU)[number]['key']

export const SUPPORT_URL = 'https://t.me/rayucode'
export const STUDIO_URL = 'https://studio.rayucode.com'

/** Resources ▾: docs-adjacent pages grouped into Learn and Community. */
export const RESOURCES_MENU = [
  { key: 'faq', href: '/faq', group: 'learn' },
  { key: 'about', href: '/about', group: 'learn' },
  { key: 'changelog', href: '/changelog', group: 'learn' },
  { key: 'brand', href: '/brand', group: 'connect' },
  { key: 'social', href: '/social', group: 'connect' },
  { key: 'support', href: SUPPORT_URL, group: 'connect', external: true },
] as const satisfies readonly {
  key: string
  href: string
  group: 'learn' | 'connect'
  external?: boolean
}[]

export type ResourcesMenuKey = (typeof RESOURCES_MENU)[number]['key']
export type ResourcesMenuGroup = (typeof RESOURCES_MENU)[number]['group']

/** Signed-in account menu + drawer account block. */
export const ACCOUNT_MENU = [
  { key: 'subscription', href: '/dashboard/plan', group: 'billing' },
  { key: 'credits', href: '/dashboard/credits', group: 'billing' },
  { key: 'billing', href: '/dashboard/plan#billing-history', group: 'billing' },
  { key: 'settings', href: '/dashboard/settings', group: 'account' },
  { key: 'apps', href: '/dashboard/apps', group: 'account' },
  { key: 'download', href: '/download', group: 'account' },
] as const

export type AccountMenuKey = (typeof ACCOUNT_MENU)[number]['key']
export type AccountMenuGroup = (typeof ACCOUNT_MENU)[number]['group']

/**
 * "Is this link the page we are on?"
 *
 * Everything matches its own path and its subpaths, which is what makes
 * `/docs` stay current on `/docs/01-installation`.
 */
export function isNavActive(pathname: string | null, href: string): boolean {
  if (!pathname || href.startsWith('/#') || /^https?:\/\//.test(href)) return false
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** Active route check for a menu row: exact or subpath; hash/external never claim it. */
export function isCurrent(pathname: string | null, href: string): boolean {
  if (!pathname || href.includes('#') || /^https?:\/\//.test(href)) return false
  if (pathname === href) return true
  // `/product` is the family overview; detail pages highlight their own row.
  if (href === '/product') return false
  // `/dashboard` is the overview itself; nested dashboard routes highlight their
  // own row instead of lighting Overview on every console page.
  if (href === '/dashboard') return pathname === '/dashboard'
  return href !== '/' && pathname.startsWith(`${href}/`)
}

function isPlansAccountPath(pathname: string | null): boolean {
  return isNavActive(pathname, '/dashboard/plan') || isNavActive(pathname, '/dashboard/credits')
}

/** Active top-level entry, including the product and signed-in plan aliases. */
export function isNavKeyActive(pathname: string | null, key: SiteNavKey): boolean {
  if (key === 'product') {
    return (
      isNavActive(pathname, '/product') ||
      pathname === '/download' ||
      (pathname?.startsWith('/download/') ?? false)
    )
  }
  if (key === 'plans') return isNavActive(pathname, '/plans') || isPlansAccountPath(pathname)
  if (key === 'dashboard') {
    if (!isNavActive(pathname, '/dashboard') && !isNavActive(pathname, '/models')) return false
    return !isPlansAccountPath(pathname)
  }
  if (key === 'docs') return isNavActive(pathname, '/docs')
  return (
    isNavActive(pathname, '/faq') ||
    isNavActive(pathname, '/about') ||
    isNavActive(pathname, '/changelog') ||
    isNavActive(pathname, '/brand') ||
    isNavActive(pathname, '/social')
  )
}
