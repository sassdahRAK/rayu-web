import { auth } from './auth'
import { NextResponse, type NextRequest } from 'next/server'

const STUDIO_PREFIX = '/studio'
const studioEnabled = process.env.NEXT_PUBLIC_STUDIO_ENABLED === 'true'

/**
 * The admin panel is served by the standalone apps/admin app (its own deploy,
 * routed at admin.rayucode.com — see deploy/docker-compose.coolify.yml), so
 * this app only ever needs NextAuth session handling for its own routes.
 */
export default async function middleware(req: NextRequest) {
  const authMiddleware = auth((authReq) => {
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

  return authMiddleware(req, {} as any)
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|.*\\.png$).*)'],
}
