import { auth } from './auth'
import { NextResponse, type NextRequest } from 'next/server'

const STUDIO_PREFIX = '/studio'
const studioEnabled = process.env.NEXT_PUBLIC_STUDIO_ENABLED === 'true'

/**
 * Plain middleware (NOT wrapped in NextAuth's auth()) so that admin domain
 * requests never touch NextAuth. NextAuth uses NEXTAUTH_URL internally for
 * redirects, which would send admin.rayucode.com traffic to rayucode.com.
 */
export default async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl
  const hostname = req.headers.get('host') ?? ''
  const isAdminDomain = hostname.startsWith('admin.')

  // ─── Admin domain: no NextAuth, just route gating ───
  if (isAdminDomain) {
    // Allow /sign-in, /admin/*, /api/* through
    if (
      pathname.startsWith('/sign-in') ||
      pathname.startsWith('/admin') ||
      pathname.startsWith('/api')
    ) {
      const res = NextResponse.next()
      // Prevent search engines from indexing admin pages
      res.headers.set('X-Robots-Tag', 'noindex, nofollow')
      return res
    }
    // Everything else → /sign-in (auth is client-side via localStorage)
    return NextResponse.redirect(new URL('/sign-in', req.url))
  }

  // ─── Main domain: use NextAuth for session checks ───
  // Call auth() only for the main domain where Google OAuth is used.
  const authMiddleware = auth((authReq) => {
    const p = authReq.nextUrl.pathname

    // Block /admin routes on main domain
    if (p.startsWith('/admin')) {
      return NextResponse.rewrite(new URL('/404', authReq.url))
    }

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

  return authMiddleware(req, {} as any)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|.*\\.png$).*)'],
}
