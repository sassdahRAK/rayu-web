import type { Metadata } from 'next'
import Script from 'next/script'
import SiteChrome from './components/SiteChrome'
import { SupportChatProvider } from './components/SupportChatProvider'
import { Providers } from '../providers'
import { PopMessages } from '@/components/pop/PopMessages'
import { getOrganizationSchema, getWebsiteSchema } from '@/lib/structured-data'
import { getLatestChangelogVersion } from '@/lib/version'

export const metadata: Metadata = {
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
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://rayucode.com',
    siteName: 'Rayu',
    title: 'Rayu - Agentic AI Coding Agent | Multi-Provider CLI Tool',
    description:
      'Rayu is a multi-provider Agentic AI coding agent. Connect any LLM, use 600+ MCP tools, and ship faster with autonomous agents that write, test, and deploy your code.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Rayu - Agentic AI Coding Agent',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@rayucode',
    creator: '@rayucode',
    title: 'Rayu - Agentic AI Coding Agent | Multi-Provider CLI Tool',
    description:
      'Rayu is a multi-provider Agentic AI coding agent. Connect any LLM, use 600+ MCP tools, and ship faster with autonomous agents.',
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: 'https://rayucode.com',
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
  const organizationJson = JSON.stringify(getOrganizationSchema())
  const websiteJson = JSON.stringify(getWebsiteSchema())
  const version = getLatestChangelogVersion()

  return (
    <Providers>
      <Script
        id="schema-org-organization"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: organizationJson }}
      />
      <Script
        id="schema-org-website"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: websiteJson }}
      />
      {/* The assistant's thread lives above the chrome so the floating widget
          and the full /chatbot page share one conversation instead of starting
          over when the visitor expands it. */}
      <SupportChatProvider>
        <SiteChrome version={version}>{children}</SiteChrome>
        {/* Admin-authored announcements; resolves its own identity from storage. */}
        <PopMessages />
      </SupportChatProvider>
    </Providers>
  )
}
