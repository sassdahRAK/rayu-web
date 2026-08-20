import { NextResponse, type NextRequest } from 'next/server'

// Admin uses localStorage-based sessions (email + password login hits the
// backend's /admin-login). There is NO NextAuth / Google OAuth on the admin app.
// Auth gating happens client-side in AdminProvider/AdminShell — not here.
export default function middleware(req: NextRequest) {
  // Let everything through. The client-side AdminProvider checks localStorage
  // for the admin session token and redirects to /sign-in if missing.
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|.*\\.png$).*)'],
}
