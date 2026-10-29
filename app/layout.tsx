import type { Metadata } from 'next'
import { Space_Grotesk, Inter, JetBrains_Mono, Instrument_Serif } from 'next/font/google'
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

// Home page only: the one italic word in each headline (see DESIGN.md).
const serif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: 'italic',
  variable: '--font-serif',
  display: 'swap',
})

// Runs before first paint so the home page never flashes the wrong theme:
// saved choice first, then the OS setting. Only the home page reads it today.
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("rayu-theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}})()`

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
  // The home page has light and dark themes keyed on <html data-theme>; the
  // rest of the site is still dark-only and ignores the attribute.
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className={`${display.variable} ${sans.variable} ${mono.variable} ${serif.variable}`}>{children}</body>
    </html>
  )
}
