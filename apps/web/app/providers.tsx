'use client'

import { SessionProvider } from 'next-auth/react'
import { useEffect, useState } from 'react'

/**
 * On admin domain, do NOT mount SessionProvider — admin uses localStorage
 * sessions only. NextAuth's SessionProvider calls /api/auth/session which
 * uses NEXTAUTH_URL (rayucode.com) and causes cross-domain redirects.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  const [isAdmin, setIsAdmin] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setIsAdmin(window.location.hostname.startsWith('admin.'))
    setMounted(true)
  }, [])

  if (!mounted) return <>{children}</>
  if (isAdmin) return <>{children}</>
  return <SessionProvider>{children}</SessionProvider>
}
