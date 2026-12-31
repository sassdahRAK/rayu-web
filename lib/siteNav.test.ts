import {
  ACCOUNT_MENU,
  DASHBOARD_MENU,
  PLANS_MENU,
  PLAN_ACCOUNT_MENU,
  PRODUCT_MENU,
  RESOURCES_MENU,
  SITE_NAV,
  isCurrent,
  isNavActive,
  isNavKeyActive,
} from './siteNav'

describe('site navigation model', () => {
  it('orders the top-level entries and marks Dashboard signed-in only', () => {
    expect(SITE_NAV.map((item) => item.key)).toEqual([
      'dashboard',
      'product',
      'plans',
      'docs',
      'resources',
    ])
    expect(SITE_NAV.filter((item) => item.auth === 'signed-in').map((item) => item.key)).toEqual([
      'dashboard',
    ])
    expect(SITE_NAV.find((item) => item.key === 'docs')).toMatchObject({ href: '/docs', menu: false })
  })

  it('keeps the public Product and Plans menus and adds signed-in plan shortcuts', () => {
    expect(PRODUCT_MENU.map((item) => item.href)).toEqual([
      '/product',
      '/product/cli',
      '/product/vscode',
      '/product/desktop',
      '/download#studio',
      '/product/swarm',
    ])
    expect(PLANS_MENU.map((item) => item.href)).toEqual([
      '/plans',
      '/models',
      '/docs/19-credits-and-limits',
    ])
    expect(PLAN_ACCOUNT_MENU.map((item) => item.href)).toEqual([
      '/dashboard/plan',
      '/dashboard/credits',
      '/dashboard/plan#billing-history',
    ])
  })

  it('lists the Dashboard menu at existing console paths', () => {
    expect(DASHBOARD_MENU.map((item) => [item.key, item.href])).toEqual([
      ['overview', '/dashboard'],
      ['usage', '/dashboard/usage'],
      ['apiKeys', '/dashboard/api-keys'],
      ['models', '/models'],
      ['team', '/dashboard/team'],
      ['referrals', '/dashboard/referrals'],
    ])
  })

  it('groups Resources into Learn and Community with external Support', () => {
    expect(RESOURCES_MENU.map((item) => [item.key, item.href, item.group])).toEqual([
      ['faq', '/faq', 'learn'],
      ['about', '/about', 'learn'],
      ['changelog', '/changelog', 'learn'],
      ['brand', '/brand', 'connect'],
      ['social', '/social', 'connect'],
      ['support', 'https://t.me/rayucode', 'connect'],
    ])
    const support = RESOURCES_MENU.find((item) => item.key === 'support')
    expect(support && 'external' in support && support.external).toBe(true)
  })

  it('includes subscription, credits, billing, settings, apps and download in the account menu', () => {
    expect(ACCOUNT_MENU.map((item) => item.href)).toEqual([
      '/dashboard/plan',
      '/dashboard/credits',
      '/dashboard/plan#billing-history',
      '/dashboard/settings',
      '/dashboard/apps',
      '/download',
    ])
  })
})

describe('navigation active helpers', () => {
  it('matches paths and subpaths but never hash or external destinations', () => {
    expect(isNavActive('/docs/01-installation', '/docs')).toBe(true)
    expect(isNavActive('/docs', '/docs')).toBe(true)
    expect(isNavActive('/faq', '/about')).toBe(false)
    expect(isNavActive('/download', '/download#studio')).toBe(false)
    expect(isNavActive('/social', 'https://t.me/rayucode')).toBe(false)
    expect(isNavActive(null, '/docs')).toBe(false)
  })

  it('keeps Overview and Product overview from lighting on nested routes', () => {
    expect(isCurrent('/dashboard', '/dashboard')).toBe(true)
    expect(isCurrent('/dashboard/plan', '/dashboard')).toBe(false)
    expect(isCurrent('/dashboard/team/new', '/dashboard/team')).toBe(true)
    expect(isCurrent('/product/cli', '/product')).toBe(false)
    expect(isCurrent('/dashboard/plan', '/dashboard/plan#billing-history')).toBe(false)
  })

  it('maps top-level highlights including signed-in plan aliases', () => {
    expect(isNavKeyActive('/product/cli', 'product')).toBe(true)
    expect(isNavKeyActive('/download', 'product')).toBe(true)
    expect(isNavKeyActive('/models', 'dashboard')).toBe(true)
    expect(isNavKeyActive('/models/gpt', 'dashboard')).toBe(true)
    expect(isNavKeyActive('/models/gpt', 'plans')).toBe(false)
    expect(isNavKeyActive('/plans', 'plans')).toBe(true)
    expect(isNavKeyActive('/dashboard/plan', 'plans')).toBe(true)
    expect(isNavKeyActive('/dashboard/credits', 'plans')).toBe(true)
    expect(isNavKeyActive('/dashboard/plan', 'dashboard')).toBe(false)
    expect(isNavKeyActive('/dashboard', 'dashboard')).toBe(true)
    expect(isNavKeyActive('/dashboard/team/new', 'dashboard')).toBe(true)
    expect(isNavKeyActive('/dashboard/credits', 'dashboard')).toBe(false)
    expect(isNavKeyActive('/docs/18-subscription-plans', 'docs')).toBe(true)
    for (const href of ['/faq', '/about', '/changelog', '/brand', '/social']) {
      expect(isNavKeyActive(href, 'resources')).toBe(true)
    }
    expect(isNavKeyActive('/product', 'resources')).toBe(false)
  })
})
