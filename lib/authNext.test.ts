import { authPageHref, DEFAULT_AUTH_NEXT, resolveAuthNext, safeNextPath } from './authNext'

describe('safe ?next handling for auth pages', () => {
  it('keeps same-site path, query and hash intact', () => {
    expect(safeNextPath('/plans?plan=pro&cycle=yearly#compare'))
      .toBe('/plans?plan=pro&cycle=yearly#compare')
    expect(safeNextPath('/')).toBe('/')
    expect(safeNextPath('/?tab=usage#top')).toBe('/?tab=usage#top')
    expect(safeNextPath('/models')).toBe('/models')
  })

  it('resolves valid targets and defaults to the dashboard', () => {
    expect(resolveAuthNext('/plans?plan=pro#faq')).toBe('/plans?plan=pro#faq')
    expect(resolveAuthNext(null)).toBe(DEFAULT_AUTH_NEXT)
    expect(resolveAuthNext('')).toBe(DEFAULT_AUTH_NEXT)
    expect(resolveAuthNext(undefined)).toBe(DEFAULT_AUTH_NEXT)
    expect(resolveAuthNext(null, '/docs')).toBe('/docs')
  })

  const rejectedTargets = [
    'https://evil.example/steal',
    'http://evil.example',
    'https://rayu.invalid/plans',
    '//evil.example/steal',
    '///evil.example/steal',
    '/\\evil.example/steal',
    '\\/evil.example/steal',
    'javascript:alert(1)',
    'data:text/html,hi',
    'evil.example/path',
    '%2F%2Fevil.example/steal',
    '/plans\nLocation: https://evil.example',
    '/plans\r',
    '/.//evil.example/steal',
    '/..//evil.example/steal',
    '/%2e%2e//evil.example/steal',
    '/%2F%2Fevil.example/steal',
  ]
  for (const target of rejectedTargets) {
    it(`rejects off-site or malformed target ${JSON.stringify(target)}`, () => {
      expect(safeNextPath(target)).toBeNull()
      expect(resolveAuthNext(target)).toBe(DEFAULT_AUTH_NEXT)
    })
  }

  const loopTargets = [
    '/sign-in',
    '/sign-in/',
    '/sign-in?next=/plans',
    '/sign-up',
    '/sign-up/step',
    '/SIGN-IN',
    '/foo/../sign-in',
    '/sign%2Din',
  ]
  for (const target of loopTargets) {
    it(`rejects loop target ${JSON.stringify(target)}`, () => {
      expect(safeNextPath(target)).toBeNull()
    })
  }

  it('builds auth links carrying only a safe encoded next target', () => {
    expect(authPageHref('/sign-up', '/plans?plan=pro#faq'))
      .toBe('/sign-up?next=%2Fplans%3Fplan%3Dpro%23faq')
    expect(authPageHref('/sign-in', '/dashboard/usage')).toBe('/sign-in?next=%2Fdashboard%2Fusage')
    expect(authPageHref('/sign-up', 'https://evil.example')).toBe('/sign-up')
    expect(authPageHref('/sign-in', null)).toBe('/sign-in')
    expect(authPageHref('/sign-up', '/sign-in')).toBe('/sign-up')
  })

  it('round-trips the next value through the auth-page query', () => {
    const target = '/plans?plan=pro&cycle=yearly#compare'
    const href = authPageHref('/sign-in', target)
    const query = href.slice(href.indexOf('?'))
    expect(new URLSearchParams(query).get('next')).toBe(target)
  })
})
