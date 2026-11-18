import { NextRequest, NextResponse } from 'next/server'
import proxy from '../../proxy'
import { allowWebsiteRequest } from './requestProtection'

jest.mock('./requestProtection', () => ({ allowWebsiteRequest: jest.fn(() => true) }))
jest.mock('../../auth', () => ({ auth: (handler: () => Response) => handler }))

function request(path: string, host = 'rayucode.com', headers: Record<string, string> = {}) {
  return new NextRequest(`https://${host}${path}`, { headers: { host, ...headers } })
}

beforeEach(() => { jest.mocked(allowWebsiteRequest).mockReturnValue(true) })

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
