import type { Metadata } from 'next'
import { kTheme } from '@/lib/stores/theme-key'
import './globals.css'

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

/**
 * Applies the persisted studio theme before first paint.
 *
 * The studio's CSS variables are keyed on :root[data-theme], so without this
 * the page renders light and flips to dark once the theme store hydrates.
 * This is the inline-script pattern from the Next guide "Preventing flash
 * before hydration": a synchronous <script> in <head> runs during HTML
 * parsing, before React hydrates, so the correct attribute is already in the
 * DOM at first paint. It must live in the root layout — `beforeInteractive`
 * in a nested layout is not a supported placement in the App Router.
 */
const themeBootstrap = `(function(){try{var t=localStorage.getItem(${JSON.stringify(kTheme)});if(!t)t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`

export default function WebLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    /*
     * The themeBootstrap script above mutates data-theme on this element
     * before React hydrates, so the DOM legitimately differs from the
     * server-rendered markup for users with a dark preference. That mismatch
     * is intentional and unavoidable — suppressHydrationWarning (scoped to
     * this element only, never its children) tells React to accept the DOM.
     * Removing it re-creates the "server rendered HTML didn't match the
     * client properties" hydration error on <html>.
     */
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
