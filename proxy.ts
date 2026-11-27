import { NextResponse, type NextRequest } from 'next/server'
import { studioRedirectTarget } from './lib/studioRedirect'
import { allowWebsiteRequest } from './lib/server/requestProtection'

const STUDIO_PREFIX = '/studio'

/**
 * One codebase, two domains:
 *   - rayucode.com       → user app (NextAuth / Google OAuth)
 *   - admin.rayucode.com → admin panel (email/password, localStorage session)
 *
 * The admin domain rewrites "/" → "/admin/..." so the SAME container serves
 * both UIs; nothing else needs to know about domains. Admin requests MUST
 * bypass NextAuth entirely — NextAuth redirects via NEXTAUTH_URL which would
 * send admin traffic to rayucode.com.
 *
 * Real authorization still happens in app/admin/AdminProvider (token
 * validation + role check against the backend); this file is routing only.
 */
export default async function proxy(req: NextRequest) {
  if (Number(req.headers.get('content-length')) > 64 * 1024) {
    return NextResponse.json({ error: 'request_too_large' }, { status: 413 })
  }
  if (!allowWebsiteRequest(req.headers)) {
    return NextResponse.json({ error: 'rate_limited' }, {
      status: 429, headers: { 'Retry-After': '1', 'Cache-Control': 'no-store' },
    })
  }
  // Image optimization still needs the ingress budget, but no auth session work.
  if (req.nextUrl.pathname === '/_next/image') return NextResponse.next()

  const { pathname } = req.nextUrl
  const rawHost = req.headers.get('x-forwarded-host') || req.headers.get('host') || ''
  const hostname = rawHost.split(':')[0].toLowerCase()
  const isAdminDomain = hostname.startsWith('admin.')

  // ─── Admin domain: rewrite into /admin/*, no NextAuth ───
  if (isAdminDomain) {
    if (!pathname.startsWith('/admin')) {
      const url = req.nextUrl.clone()
      // Includes /sign-in → /admin/sign-in, the chrome-free admin login
      // (the (main) /sign-in page carries the marketing header/footer).
      url.pathname = `/admin${pathname === '/' ? '' : pathname}`
      // Preserve host, cookies and forwarding identity for the internal rewrite.
      const res = NextResponse.rewrite(url, { request: { headers: new Headers(req.headers) } })
      res.headers.set('X-Robots-Tag', 'noindex, nofollow')
      return res
    }
    // Already an /admin path (e.g. someone typed it) — fine, serve it.
    const res = NextResponse.next()
    res.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return res
  }

  // ─── Main domain: NextAuth session handling ───
  if (pathname === STUDIO_PREFIX || pathname.startsWith(`${STUDIO_PREFIX}/`)) {
    const target = studioRedirectTarget(pathname, req.nextUrl.search)
    return NextResponse.redirect(target, 308)
  }

  const isLocalDev =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local')

  // Never expose the admin panel on the public production domain.
  if (!isLocalDev && (pathname === '/admin' || pathname.startsWith('/admin/'))) {
    return NextResponse.rewrite(new URL('/404', req.url))
  }

  const { auth } = await import('./auth')
  const authProxy = auth(() => {
    return NextResponse.next()
  })

  return authProxy(req, {} as any)
}

export const config = {
  // The installer endpoints (`curl -fsSL https://rayucode.com/install | bash`)
  // are excluded deliberately: running them through NextAuth would attach
  // Set-Cookie and Vary headers to a public, CDN-cacheable script and add a
  // session round-trip to every install, for no benefit.
  //
  // Spelled out one path at a time — Next's matcher parser rejects capturing
  // groups, so `install(\.sh|\.ps1)?$` is not allowed here.
  matcher: [
    '/((?!_next/static|healthz$|favicon.ico|robots\\.txt|sitemap\\.xml|install$|install\\.sh$|install\\.ps1$|install-rayu-legacy\\.sh$|install-rayu-legacy\\.ps1$|desktop$|desktop\\.sh$|desktop\\.ps1$|install-desktop$|install-desktop\\.sh$|install-desktop\\.ps1$|.*\\.png$).*)',
  ],
}
