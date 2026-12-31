import { NextRequest, NextResponse } from 'next/server'
import proxy from '../../proxy'
import { auth } from '../../auth'
import { allowWebsiteRequest } from './requestProtection'

jest.mock('./requestProtection', () => ({ allowWebsiteRequest: jest.fn(() => true) }))
// The session wrapper is a pass-through, exactly like the real `auth(handler)`
// on an anonymous request. Any assertion on an auth rewrite/cookie below is
// therefore proving that the *public* early return produced no such thing.
jest.mock('../../auth', () => ({ auth: jest.fn((handler: () => Response) => handler) }))

function request(path: string, host = 'rayucode.com', headers: Record<string, string> = {}) {
  return new NextRequest(`https://${host}${path}`, { headers: { host, ...headers } })
}

beforeEach(() => {
  jest.mocked(allowWebsiteRequest).mockReturnValue(true)
  jest.mocked(auth).mockClear()
})

it('keeps admin-domain rewrites and forwards request identity headers', async () => {
  const res = await proxy(request('/sign-in', 'admin.rayucode.com', {
    cookie: 'session=example', 'x-forwarded-for': '203.0.113.9',
  })) as NextResponse
  expect(new URL(res.headers.get('x-middleware-rewrite')!).pathname).toBe('/admin/sign-in')
  expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow')
  expect(res.headers.get('x-middleware-request-cookie')).toBe('session=example')
  expect(res.headers.get('x-middleware-request-x-forwarded-for')).toBe('203.0.113.9')
})

it('keeps the main-domain admin restriction and Studio redirect', async () => {
  const admin = await proxy(request('/admin/plans')) as NextResponse
  expect(new URL(admin.headers.get('x-middleware-rewrite')!).pathname).toBe('/404')
  const studio = await proxy(request('/studio/remote?session=example')) as NextResponse
  expect(studio.status).toBe(308)
  expect(studio.headers.get('location')).toContain('studio.rayucode.com/remote?session=example')
})

it('ignores a forged internal rewrite marker on the public domain', async () => {
  const forged = { 'x-rayu-admin-rewrite': '1' }
  const admin = await proxy(request('/admin/plans', 'rayucode.com', forged)) as NextResponse
  expect(new URL(admin.headers.get('x-middleware-rewrite')!).pathname).toBe('/404')
  const studio = await proxy(request('/studio/remote', 'rayucode.com', forged)) as NextResponse
  expect(studio.status).toBe(308)
})

it('a forged X-Forwarded-Host cannot reach the admin UI on the public domain', async () => {
  const forged = { 'x-forwarded-host': 'admin.rayucode.com' }
  const root = await proxy(request('/', 'rayucode.com', forged)) as NextResponse
  expect(root.headers.get('x-middleware-rewrite') ?? '').not.toContain('/admin')
  const admin = await proxy(request('/admin/plans', 'rayucode.com', forged)) as NextResponse
  expect(new URL(admin.headers.get('x-middleware-rewrite')!).pathname).toBe('/404')
})

it('rejects oversized bodies and exhausted ingress before routing', async () => {
  expect((await proxy(request('/api/support-chat', 'rayucode.com', {
    'content-length': '65537',
  })) as Response).status).toBe(413)
  jest.mocked(allowWebsiteRequest).mockReturnValue(false)
  const res = await proxy(request('/sign-in', 'admin.rayucode.com')) as Response
  expect(res.status).toBe(429)
  expect(res.headers.get('retry-after')).toBe('1')
})

it('charges image optimization to ingress without rewriting it on the admin host', async () => {
  const res = await proxy(request('/_next/image?url=%2Ficon.png&w=64&q=75', 'admin.rayucode.com')) as Response
  expect(allowWebsiteRequest).toHaveBeenCalled()
  expect(res.headers.get('x-middleware-next')).toBe('1')
  expect(res.headers.get('x-middleware-rewrite')).toBeNull()
})

/**
 * The cacheable public pages must pass straight through: no rewrite, no
 * redirect, and above all no auth response, because a NextAuth wrapper is what
 * attaches Set-Cookie and the session-bearing Vary that stop a CDN from storing
 * the page. `x-middleware-next: 1` is the pass-through marker Next forwards to
 * the renderer.
 */
describe('public marketing pages skip NextAuth', () => {
  const cacheable = [
    '/',
    '/download',
    '/product',
    '/product/cli',
    '/product/vscode',
    '/product/desktop',
    '/product/',
    '/plans',
    '/about',
    '/changelog',
    '/social',
    '/privacy',
    '/terms',
    '/refund-policy',
    '/docs',
    '/docs/01-installation',
    '/api/docs-search',
    '/models',
    '/models/claude-sonnet-4-5',
    '/chatbot',
    '/download/',
  ]

  it('passes every cacheable public path through untouched', async () => {
    for (const path of cacheable) {
      const res = await proxy(request(path)) as NextResponse
      expect(res.headers.get('x-middleware-next')).toBe('1')
      expect(res.headers.get('x-middleware-rewrite')).toBeNull()
      expect(res.headers.get('location')).toBeNull()
      expect(res.headers.get('set-cookie')).toBeNull()
      expect(res.headers.get('x-middleware-set-cookie')).toBeNull()
      // The public early return runs before the dynamic auth import, so the
      // session wrapper is never constructed on any of these paths.
      expect(auth).not.toHaveBeenCalled()
    }
  })

  it('normalizes one trailing slash before matching', async () => {
    const res = await proxy(request('/download/')) as NextResponse
    expect(res.headers.get('x-middleware-next')).toBe('1')
    expect(res.headers.get('x-middleware-rewrite')).toBeNull()
    expect(res.headers.get('set-cookie')).toBeNull()
    expect(auth).not.toHaveBeenCalled()
  })

  it('still passes a signed-in visitor through: identity is resolved client-side', async () => {
    const res = await proxy(request('/download', 'rayucode.com', {
      cookie: 'authjs.session-token=example',
    })) as NextResponse
    expect(res.headers.get('x-middleware-next')).toBe('1')
    expect(res.headers.get('set-cookie')).toBeNull()
    expect(res.headers.get('x-middleware-request-cookie')).toBeNull()
  })

  /**
   * The excluded list is an allowlist, not a pattern: a path that merely starts
   * with a marketing word must still reach auth. `/docsfoo` is not `/docs`.
   */
  const authPaths = [
    '/sign-in',
    '/sign-up',
    '/cli-login',
    '/vscode-login',
    '/studio-login',
    '/billing',
    '/billing/invoices/abc',
    '/credits',
    '/dashboard',
    '/api/auth/session',
    '/docsfoo',
    '/models-archive',
    '/product/studio',
    '/product/swarm',
    '/products',
  ]

  it('still runs the auth wrapper for every path outside the allowlist', async () => {
    for (const path of authPaths) {
      jest.mocked(auth).mockClear()
      const res = await proxy(request(path)) as NextResponse
      expect(auth).toHaveBeenCalledTimes(1)
      expect(res.headers.get('x-middleware-next')).toBe('1')
      expect(res.headers.get('x-middleware-rewrite')).toBeNull()
    }
  })

  /**
   * /admin on the public host is a 404 rewrite that runs BEFORE both the public
   * early return and auth: it must never be cached, so it must never be treated
   * as a marketing page.
   */
  it('rewrites /admin to /404 before auth and before the public early return', async () => {
    for (const path of ['/admin', '/admin/plans']) {
      const res = await proxy(request(path)) as NextResponse
      expect(new URL(res.headers.get('x-middleware-rewrite')!).pathname).toBe('/404')
      expect(res.headers.get('x-middleware-next')).toBeNull()
      expect(auth).not.toHaveBeenCalled()
    }
  })

  it('serves the marketing page from the admin-mapped URL space only after rewriting', async () => {
    // On the admin host `/` is /admin, never the public landing page: the
    // rewrite branch runs before the public early return.
    const res = await proxy(request('/', 'admin.rayucode.com')) as NextResponse
    expect(new URL(res.headers.get('x-middleware-rewrite')!).pathname).toBe('/admin')
    expect(res.headers.get('x-middleware-next')).toBeNull()
    expect(auth).not.toHaveBeenCalled()
  })
})

describe('hosted isolated demo guard', () => {
  const originalEnv = process.env

  function setEnv(overrides: Record<string, string | undefined> = {}): void {
    const next: Record<string, string | undefined> = {
      ...originalEnv,
      NODE_ENV: 'production',
      VERCEL: '1',
      VERCEL_ENV: 'preview',
      VERCEL_GIT_COMMIT_REF: 'mock-preview',
      RAYU_ISOLATED_DEMO_BUILD: '1',
      NEXT_PUBLIC_RAYU_MOCK: '1',
      NEXT_PUBLIC_RAYU_API_URL: '/api/dev-mock',
      NEXT_PUBLIC_RAYU_GATEWAY_URL: '/api/dev-mock',
    }
    for (const [key, value] of Object.entries(overrides)) {
      if (value === undefined) delete next[key]
      else next[key] = value
    }
    process.env = next as NodeJS.ProcessEnv
  }

  afterEach(() => {
    process.env = originalEnv
  })

  it('returns no NextAuth session and keeps the mock API off auth', async () => {
    setEnv()
    const session = await proxy(request('/api/auth/session', 'rayucode.com', {
      cookie: 'authjs.session-token=example',
    })) as NextResponse
    expect(session.status).toBe(200)
    expect(await session.json()).toBeNull()
    expect(session.headers.get('cache-control')).toBe('no-store')
    expect(session.headers.get('set-cookie')).toBeNull()

    for (const path of ['/api/dev-mock/me', '/api/dev-mock/']) {
      const res = await proxy(request(path, 'rayucode.com', {
        cookie: 'authjs.session-token=example',
      })) as NextResponse
      expect(res.headers.get('x-middleware-next')).toBe('1')
      expect(res.headers.get('location')).toBeNull()
      expect(res.headers.get('set-cookie')).toBeNull()
    }
    expect(auth).not.toHaveBeenCalled()
  })

  it('blocks real auth, bridge, support and backend APIs with no-store 404', async () => {
    setEnv()
    const blocked = [
      '/api/auth/callback/google',
      '/api/auth/csrf',
      '/api/auth/signout',
      '/api/studio-login',
      '/api/support-chat',
      '/api/docs-revalidate',
      '/api/version',
      '/api/dev-mockevil',
    ]
    for (const path of blocked) {
      const res = await proxy(request(path)) as NextResponse
      expect(res.status).toBe(404)
      expect(res.headers.get('cache-control')).toBe('no-store')
      expect(res.headers.get('location')).toBeNull()
      expect(res.headers.get('set-cookie')).toBeNull()
      expect(await res.json()).toEqual({ message: 'Not found' })
    }
    expect(auth).not.toHaveBeenCalled()
  })

  it('redirects demo login pages to the dashboard', async () => {
    setEnv()
    const logins = ['/sign-in', '/sign-up', '/cli-login', '/vscode-login', '/studio-login', '/sign-in/']
    for (const path of logins) {
      const res = await proxy(request(`${path}?next=%2Fplans`)) as NextResponse
      expect(res.status).toBe(307)
      const location = new URL(res.headers.get('location')!)
      expect(location.pathname).toBe('/dashboard')
      expect(location.search).toBe('')
      expect(res.headers.get('set-cookie')).toBeNull()
    }
    expect(auth).not.toHaveBeenCalled()
  })

  it('keeps public pages/docs search and the demo dashboard available without auth', async () => {
    setEnv()
    const docsSearch = await proxy(request('/api/docs-search')) as NextResponse
    expect(docsSearch.headers.get('x-middleware-next')).toBe('1')
    expect(docsSearch.headers.get('location')).toBeNull()

    const landing = await proxy(request('/')) as NextResponse
    expect(landing.headers.get('x-middleware-next')).toBe('1')

    for (const path of ['/dashboard', '/dashboard/', '/dashboard/usage', '/dashboard/settings']) {
      const res = await proxy(request(path, 'rayucode.com', {
        cookie: 'authjs.session-token=example',
      })) as NextResponse
      expect(res.headers.get('x-middleware-next')).toBe('1')
      expect(res.headers.get('location')).toBeNull()
      expect(res.headers.get('set-cookie')).toBeNull()
    }
    expect(auth).not.toHaveBeenCalled()

    // Other private pages still take the existing auth-wrapped path.
    const billing = await proxy(request('/billing')) as NextResponse
    expect(auth).toHaveBeenCalledTimes(1)
    expect(billing.headers.get('x-middleware-next')).toBe('1')
    expect(billing.headers.get('location')).toBeNull()
  })

  it('keeps admin domain routing ahead of the demo guard', async () => {
    setEnv()
    const res = await proxy(request('/plans', 'admin.rayucode.com')) as NextResponse
    expect(new URL(res.headers.get('x-middleware-rewrite')!).pathname).toBe('/admin/plans')
    expect(auth).not.toHaveBeenCalled()
  })

  it('stays inactive for local mock dev and when promoted to production', async () => {
    setEnv({ RAYU_ISOLATED_DEMO_BUILD: '0', NODE_ENV: 'development' })
    const localSignIn = await proxy(request('/sign-in')) as NextResponse
    expect(auth).toHaveBeenCalledTimes(1)
    expect(localSignIn.headers.get('location')).toBeNull()

    setEnv({ VERCEL_ENV: 'production' })
    jest.mocked(auth).mockClear()
    const promoted = await proxy(request('/api/auth/session')) as NextResponse
    expect(auth).toHaveBeenCalledTimes(1)
    expect(promoted.headers.get('cache-control')).toBeNull()
  })
})
