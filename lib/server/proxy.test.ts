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
    '/product/swarm',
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
