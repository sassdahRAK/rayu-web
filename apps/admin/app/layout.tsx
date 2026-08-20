import { SessionProvider } from 'next-auth/react'
import '@workspace/shared/styles/globals.css'

export const dynamic = 'force-dynamic'

// Root layout: just the HTML shell + NextAuth session context.
// Protected routes (everything except /sign-in) are wrapped in AdminShell
// via the (protected)/layout.tsx route group.
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  )
}
