import type { Metadata } from 'next'
import { Space_Grotesk, Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'

/**
 * The site's three type roles:
 *  - display: Space Grotesk — headings and brand moments. Characterful without
 *    being loud; its tight apertures read "engineered" next to Inter.
 *  - sans: Inter — body copy, UI chrome.
 *  - mono: JetBrains Mono — code, terminal snippets, eyebrow labels. Replaces
 *    the system mono stack everywhere `font-mono` / var(--font-mono) is used.
 *
 * All three only set CSS variables here; globals.css and tailwind.config.js
 * decide where each role applies, so every page inherits the system at once.
 */
const display = Space_Grotesk({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
})

const sans = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://rayucode.com'),
  title: {
    default: 'Rayu - Agentic AI Coding Agent | Multi-Provider CLI Tool',
    template: '%s | Rayu',
  },
  description:
    'Rayu is a multi-provider Agentic AI coding agent. Connect any LLM, use 600+ MCP tools, and ship faster with autonomous agents that write, test, and deploy your code.',
  icons: {
    icon: [{ url: '/icon.png', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png', type: 'image/png' }],
  },
}

export default function WebLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // DESIGN.md specifies a dark-only canvas; there is no [data-theme] selector
  // in globals.css and no light mode, so the former pre-hydration theme
  // bootstrap script was dead code and has been removed.
  return (
    <html lang="en">
      <body className={`${display.variable} ${sans.variable} ${mono.variable}`}>{children}</body>
    </html>
  )
}
