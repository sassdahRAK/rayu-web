import { authAdmin } from './auth'
import { NextResponse } from 'next/server'

export default authAdmin((req) => {
  const { pathname } = req.nextUrl

  // Allow sign-in and auth API routes
  if (pathname.startsWith('/sign-in') || pathname.startsWith('/api/admin')) {
    return NextResponse.next()
  }

  // Block non-admin routes on admin domain
  // (everything except /sign-in and /api/admin requires admin session)
  if (!req.auth?.user) {
    const signIn = new URL('/sign-in', req.url)
    signIn.searchParams.set('next', pathname)
    return NextResponse.redirect(signIn)
  }

  const role = (req.auth.user as any)?.role
  if (role !== 'admin' && role !== 'superadmin') {
    return NextResponse.rewrite(new URL('/404', req.url))
  }

  return NextResponse.next()
})

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|.*\\.png$).*)'],
}
