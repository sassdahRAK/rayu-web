import type { Metadata } from 'next'
import { Space_Grotesk, Inter, JetBrains_Mono, Instrument_Serif } from 'next/font/google'
import InlineScript from './InlineScript'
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
//
// WHY NOT `next/script`: this must EXECUTE during HTML parse, before hydration
// and before the first paint. `next/script` with `strategy="beforeInteractive"`
// is NOT that — measured on the served HTML, it emits nothing inline in <head>;
// it queues the body into the client loader
// (`(self.__next_s=self.__next_s||[]).push([0,{"children":"..."}])`) near the
// end of <body> and runs it after the document loads. With a stored `dark`
// preference that rendered the page light through parse, DOMContentLoaded and
// two animation frames, then flipped to dark at `load` — the exact flash this
// script exists to prevent. The docs agree, and route the theme case to
// `useServerInsertedHTML` instead: the script is server-inlined before
// `</head>` and React never sees a <script> in its own tree, so there is no
// "Encountered a script tag while rendering React component" warning either.
// See `app/InlineScript.tsx` for the mechanism.
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("rayu-theme");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}})()`

export const metadata: Metadata = {
  metadataBase: new URL('https://rayucode.com'),
  title: {
    default: 'RayuCode - Native AI Coding Agent for CLI, Desktop & VS Code',
    template: '%s | RayuCode',
  },
  description:
    'RayuCode is a high-performance AI coding agent for your terminal, desktop app, and VS Code. Assign models per job, run subagent swarms, and connect MCP servers on one credit balance.',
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
        <InlineScript html={THEME_SCRIPT} />
      </head>
      {/* Grammarly can add body attributes before React hydrates. */}
      <body suppressHydrationWarning className={`${display.variable} ${sans.variable} ${mono.variable} ${serif.variable}`}>{children}</body>
    </html>
  )
}
