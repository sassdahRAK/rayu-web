import { NextResponse, type NextRequest } from 'next/server'

const STUDIO_PREFIX = '/studio'
const studioEnabled = process.env.NEXT_PUBLIC_STUDIO_ENABLED === 'true'

/**
 * Set on the rewrite /admin/* request so the second proxy pass (rewrites are
 * re-evaluated) knows the admin-host check already happened and lets it pass.
 */
const ADMIN_REWRITE_HEADER = 'x-rayu-admin-rewrite'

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
export default async function middleware(req: NextRequest) {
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
      // The rewritten request re-enters this proxy with host normalized away,
      // so mark it: the second pass must NOT run it through the main-domain
      // /admin block below.
      const res = NextResponse.rewrite(url, {
        request: { headers: new Headers({ [ADMIN_REWRITE_HEADER]: '1' }) },
      })
      res.headers.set('X-Robots-Tag', 'noindex, nofollow')
      return res
    }
    // Already an /admin path (e.g. someone typed it) — fine, serve it.
    const res = NextResponse.next()
    res.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return res
  }

  // ─── Main domain: NextAuth session handling ───
  // An internal admin-host rewrite landing here is already authorized — pass.
  if (req.headers.get(ADMIN_REWRITE_HEADER)) {
    return NextResponse.next()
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
  const authProxy = auth((authReq) => {
    const p = authReq.nextUrl.pathname

    if (p === STUDIO_PREFIX || p.startsWith(`${STUDIO_PREFIX}/`)) {
      if (!studioEnabled) {
        return NextResponse.rewrite(new URL('/404', authReq.url))
      }
      if (!authReq.auth?.user) {
        const signIn = new URL('/sign-in', authReq.url)
        signIn.searchParams.set('next', p)
        return NextResponse.redirect(signIn)
      }
    }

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
    '/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|install$|install\\.sh$|install\\.ps1$|.*\\.png$).*)',
  ],
}
