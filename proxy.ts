import { NextResponse, type NextRequest } from 'next/server'
import { studioRedirectTarget } from './lib/studioRedirect'
import { allowWebsiteRequest } from './lib/server/requestProtection'
import { isTier1PublicPath } from './lib/cachePolicy.js'
import { DEV_MOCK_API_BASE, isDevMockSessionEnabled } from './lib/devMockSession'

const STUDIO_PREFIX = '/studio'
const ISOLATED_DEMO_LOGIN_PATHS = new Set([
  '/sign-in',
  '/sign-up',
  '/cli-login',
  '/vscode-login',
  '/studio-login',
])

function normalizePathname(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
}

/** Hosted mock-preview build only; local `dev:mock` and production stay untouched. */
function isHostedIsolatedDemo(): boolean {
  return process.env.RAYU_ISOLATED_DEMO_BUILD === '1' && isDevMockSessionEnabled()
}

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
  // Host ONLY. Traefik routes on Host, so the Host this container receives is the
  // one the router matched. X-Forwarded-Host is caller-controlled and must never
  // decide which UI (admin or public) a request reaches (audit S-1/S-2 class).
  const rawHost = req.headers.get('host') || ''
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
    // `no-store` is explicit because the not-found page Next serves is a static
    // route and would otherwise carry `s-maxage=31536000`: a CDN would pin this
    // 404 for a year. This response must never be cached.
    const res = NextResponse.rewrite(new URL('/404', req.url))
    res.headers.set('Cache-Control', 'no-store')
    return res
  }

  // ─── Public marketing pages: skip NextAuth entirely ───
  //
  // Returning here, before the `await import('./auth')` below, is what makes
  // these responses CDN-cacheable: the NextAuth wrapper is what attaches
  // Set-Cookie (csrf + callback-url) and the session-bearing Vary to every
  // public page, and browsers/CDNs will not store a response with Set-Cookie.
  //
  // Which paths: TIER1_SOURCES in lib/cachePolicy.js, the same list that gives
  // them their `public, s-maxage=...` header in next.config.mjs. One list, two
  // consumers, so the header and the proxy can never disagree.
  //
  // Safety: these pages render the same HTML for signed-in and anonymous
  // visitors. `app/(main)/layout.tsx` mounts a client `SessionProvider`, and
  // SiteChrome / DocsAccount / PopMessages all resolve
  // identity in the browser from `/api/auth/session`. A grep for `cookies(`,
  // `headers(`, `auth()` or `getServerSession` across app/(main) and its
  // components finds no hits, which is why none of them is in tier 2.
  // The trade-off is that skipping middleware also stops the rolling
  // session-cookie refresh on these paths; that is acceptable for anonymous
  // marketing pages, and the first request to any session-aware route
  // (/dashboard, /sign-in, /api/auth/*) refreshes the cookie as usual.
  //
  // `Cache-Control` for these sources is set in next.config.mjs, which runs
  // before proxy and is therefore not overwritten by this response.
  if (isTier1PublicPath(pathname)) return NextResponse.next()

  // ─── Hosted isolated demo: never run real auth or backend APIs ───
  // Compiled to true only in the mock-preview Vercel preview build. Sign-in
  // pages collapse to the mock dashboard, the session endpoint reports no
  // NextAuth session, and only the mock API + public docs search pass through
  // without the auth wrapper. Private pages still reach the existing routing.
  if (isHostedIsolatedDemo()) {
    const demoPath = normalizePathname(pathname)

    // The console is driven entirely by the in-memory mock customer; skipping
    // NextAuth here avoids reading session cookies or needing NEXTAUTH_SECRET.
    if (demoPath === '/dashboard' || demoPath.startsWith('/dashboard/')) {
      return NextResponse.next()
    }

    if (ISOLATED_DEMO_LOGIN_PATHS.has(demoPath)) {
      return NextResponse.redirect(new URL('/dashboard', req.url))
    }

    if (demoPath === '/api/auth/session') {
      return NextResponse.json(null, { headers: { 'Cache-Control': 'no-store' } })
    }

    if (
      demoPath === DEV_MOCK_API_BASE ||
      demoPath.startsWith(`${DEV_MOCK_API_BASE}/`) ||
      demoPath === '/api/docs-search'
    ) {
      return NextResponse.next()
    }

    if (demoPath === '/api' || demoPath.startsWith('/api/')) {
      return NextResponse.json(
        { message: 'Not found' },
        { status: 404, headers: { 'Cache-Control': 'no-store' } },
      )
    }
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
    '/((?!_next/static|healthz$|favicon.ico|robots\\.txt|sitemap\\.xml|llms\\.txt|llms-full\\.txt|install$|install\\.sh$|install\\.ps1$|install-rayu-legacy\\.sh$|install-rayu-legacy\\.ps1$|desktop$|desktop\\.sh$|desktop\\.ps1$|install-desktop$|install-desktop\\.sh$|install-desktop\\.ps1$|.*\\.png$).*)',
  ],
}
