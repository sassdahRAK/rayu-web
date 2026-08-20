import { auth } from './auth'
import { NextResponse } from 'next/server'

const STUDIO_PREFIX = '/studio'
const studioEnabled = process.env.NEXT_PUBLIC_STUDIO_ENABLED === 'true'

export default auth((req) => {
  const { pathname } = req.nextUrl
  const hostname = req.headers.get('host') ?? ''
  const isAdminDomain = hostname.startsWith('admin.')

  // ─── Admin domain: only allow /sign-in and /admin routes ───
  if (isAdminDomain) {
    // Let /sign-in, /admin/*, /api/*, and static assets through
    if (
      pathname.startsWith('/sign-in') ||
      pathname.startsWith('/admin') ||
      pathname.startsWith('/api')
    ) {
      return NextResponse.next()
    }
    // Redirect everything else to /sign-in on admin domain
    return NextResponse.redirect(new URL('/sign-in', req.url))
  }

  // ─── Main domain: block /admin routes ───
  if (pathname.startsWith('/admin')) {
    return NextResponse.rewrite(new URL('/404', req.url))
  }

  if (pathname === STUDIO_PREFIX || pathname.startsWith(`${STUDIO_PREFIX}/`)) {
    if (!studioEnabled) {
      return NextResponse.rewrite(new URL('/404', req.url))
    }
    if (!req.auth?.user) {
      const signIn = new URL('/sign-in', req.url)
      signIn.searchParams.set('next', pathname)
      return NextResponse.redirect(signIn)
    }
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|.*\\.png$).*)'],
}
