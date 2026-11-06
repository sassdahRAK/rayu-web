import type { Metadata } from 'next'
import { Providers } from '../providers'
import CustomerProvider from '@/components/app/CustomerProvider'
import CustomerShell from '@/components/app/CustomerShell'
import { PopMessagesGate } from '@/components/pop/PopMessagesGate'
// DESIGN.md theme layer for the console — see this file for the token story.
import './console.css'

/**
 * Layout for the AUTHENTICATED app route group (/dashboard and friends).
 * Mounts the NextAuth SessionProvider (same as app/(main)/layout.tsx), then
 * the single CustomerProvider session instance, then the persistent hairline
 * CustomerShell. It deliberately does NOT mount
 * SiteChrome — the marketing header/footer have no place in the console.
 *
 * `force-dynamic` keeps this a per-request render (the shell is client-gated,
 * but the group must never be statically exported with a baked-in gate).
 * Cache Components is not enabled in next.config.mjs, so the `dynamic`
 * segment config is still the supported knob on Next 16 (see
 * node_modules/next/dist/docs/01-app/02-guides/caching-without-cache-components.md).
 */
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
}

export default function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Providers>
      <CustomerProvider>
        <CustomerShell>{children}</CustomerShell>
        {/* Reuses the single app-shell session token for targeting. */}
        <PopMessagesGate />
      </CustomerProvider>
    </Providers>
  )
}
