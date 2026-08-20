'use client'

import { SessionProvider } from 'next-auth/react'
import { useEffect, useState } from 'react'

/**
 * On the admin domain, do NOT keep SessionProvider mounted after hydration —
 * admin uses localStorage sessions only. NextAuth's SessionProvider calls
 * /api/auth/session which uses NEXTAUTH_URL (rayucode.com) and causes
 * cross-domain redirects.
 *
 * During SSR/prerender the SessionProvider is ALWAYS rendered: it never
 * fetches on the server (the session request only fires in a client effect),
 * so it is safe, and without it every `useSession()` call on the server
 * returns undefined and crashes prerendering with
 * "Cannot destructure property 'data'". SessionProvider renders no DOM, so
 * skipping it post-mount on the admin domain causes no hydration mismatch.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setIsAdmin(window.location.hostname.startsWith('admin.'))
    setMounted(true)
  }, [])

  if (mounted && isAdmin) return <>{children}</>
  return <SessionProvider>{children}</SessionProvider>
}
