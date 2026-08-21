import type { Metadata } from 'next'
import Script from 'next/script'
import './globals.css'
import SiteChrome from './components/SiteChrome'
import { Providers } from './providers'
import { getOrganizationSchema, getWebsiteSchema } from '@/lib/structured-data'

export const metadata: Metadata = {
  metadataBase: new URL('https://rayucode.com'),
  title: {
    default: 'Rayu - Agentic AI Coding Agent | Multi-Provider CLI Tool',
    template: '%s | Rayu',
  },
  description:
    'Rayu is a multi-provider Agentic AI coding agent. Connect any LLM, use 600+ MCP tools, and ship faster with autonomous agents that write, test, and deploy your code.',
  keywords: [
    'AI coding agent',
    'terminal AI',
    'CLI coding tool',
    'multi-provider AI',
    'MCP servers',
    'AI developer tools',
    'autonomous coding',
    'terminal coding assistant',
  ],
  authors: [{ name: 'Rayu', url: 'https://rayucode.com' }],
  creator: 'Rayu',
  publisher: 'Rayu',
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

export default function WebLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const organizationJson = JSON.stringify(getOrganizationSchema())
  const websiteJson = JSON.stringify(getWebsiteSchema())

  return (
    <Providers>
      <html lang="en">
        <body>
          {/* Blocking script: sets data-admin before React hydrates so
              SiteChrome can SSR-match the admin layout without hydration errors */}
          <script
            dangerouslySetInnerHTML={{
              __html: `if(location.hostname.startsWith('admin.'))document.body.dataset.admin='1'`,
            }}
          />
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
          <SiteChrome>{children}</SiteChrome>
        </body>
      </html>
    </Providers>
  )
}
