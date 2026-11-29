'use client'

import { SessionProvider } from 'next-auth/react'

/**
 * On the admin domain, admin uses localStorage sessions only.
 * We still mount SessionProvider (so useSession() never returns undefined)
 * but pass refetchInterval={0} and session={undefined} so it only makes
 * one /api/auth/session call (which harmlessly returns null).
 *
 * Previously we stripped SessionProvider post-hydration on admin, which:
 *  1. Caused useSession() to return undefined → destructure crash
 *  2. Triggered React hydration mismatch (error #418)
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider refetchInterval={0}>
      {children}
    </SessionProvider>
  )
}
