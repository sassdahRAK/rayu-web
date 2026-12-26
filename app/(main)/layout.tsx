import type { Metadata } from 'next'
import SiteChrome from './components/SiteChrome'
import { SupportChatProvider } from './components/SupportChatProvider'
import { Providers } from '../providers'
import JsonLd from '@/components/JsonLd'
import { PopMessages } from '@/components/pop/PopMessages'
import { SHARED_PREVIEW } from '@/lib/pageMetadata'
import { getOrganizationSchema, getWebsiteSchema } from '@/lib/structured-data'

/**
 * The title, description and address of a page belong to the page itself, see
 * `pageMetadata`. Here, they would show up on every page that has none.
 */
export const metadata: Metadata = {
  ...SHARED_PREVIEW,
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
  },
}

/**
 * Layout for the PUBLIC site route group (rayucode.com).
 * Wraps every page in the marketing header/footer and mounts the NextAuth
 * SessionProvider. The admin tree (app/admin) does NOT pass through here —
 * it has its own layout under app/admin/layout.tsx.
 */
export default function MainLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Providers>
      <JsonLd schema={getOrganizationSchema()} />
      <JsonLd schema={getWebsiteSchema()} />
      {/* The assistant's thread lives above the chrome so the floating widget
          and the full /chatbot page share one conversation instead of starting
          over when the visitor expands it. */}
      <SupportChatProvider>
        <SiteChrome>{children}</SiteChrome>
        {/* Admin-authored announcements; resolves its own identity from storage. */}
        <PopMessages />
      </SupportChatProvider>
    </Providers>
  )
}
