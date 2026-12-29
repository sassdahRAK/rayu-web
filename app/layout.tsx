import type { Metadata, Viewport } from 'next'
import InlineScript from './InlineScript'
import './globals.css'
import './blue-aurora.css'

/**
 * Fonts are self-hosted, not fetched: the canonical brand stylesheet
 * /brand/brand.css (public/brand/brand.css) registers "Rayu Custom Color",
 * "Rayu Khmer" and "Kantumruy Pro" from /brand and defines --rayu-heading
 * (headings and titles) and --rayu-body (body, UI, nav, buttons). app/globals.css
 * maps --font-sans / --font-display / --font-brand onto those roles. The
 * build therefore makes no request to a font CDN, and the browser only ever
 * talks to this origin (CSP `font-src 'self' data:`).
 *
 * Pre-paint preferences: theme (`rayu-theme`: light | dark, else the OS
 * setting) and the shared chrome language (`rayu-lang`: en | km, default en).
 * Both land on <html> as data attributes before first paint so the page never
 * flashes the wrong theme or the wrong chrome labels. The theme listener stays
 * attached so System follows live OS changes and other tabs on every route.
 *
 * `data-lang` does NOT change `<html lang>`: page content stays English until
 * a Khmer edition is published (see the honest note beside the language
 * switch). Khmer chrome labels carry their own `lang="km"`.
 */
const PREFS_SCRIPT = `(function(){var d=document.documentElement,m=matchMedia("(prefers-color-scheme: dark)"),k="rayu-theme";function read(){try{return localStorage.getItem(k)}catch(e){return null}}function theme(){var t=read();if(t!=="light"&&t!=="dark")t=m.matches?"dark":"light";d.dataset.theme=t}theme();try{d.dataset.lang=localStorage.getItem("rayu-lang")==="km"?"km":"en"}catch(e){d.dataset.lang="en"}m.addEventListener("change",theme);addEventListener("storage",function(e){if(!e.key||e.key===k)theme()})})()`

export const metadata: Metadata = {
  metadataBase: new URL('https://rayucode.com'),
  title: {
    default: 'Rayu Code — One request. One orchestrator. A team of agents.',
    template: '%s | Rayu Code',
  },
  description:
    'Rayu Code is the coding agent for your terminal and VS Code. It plans the work, splits only what divides cleanly, and returns the changes for you to review and approve.',
  applicationName: 'Rayu Code',
  icons: {
    icon: [
      { url: '/brand/Fox.svg', type: 'image/svg+xml' },
      { url: '/icon.png', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', type: 'image/png' }],
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F4F8FF' },
    { media: '(prefers-color-scheme: dark)', color: '#050B1C' },
  ],
}

export default function WebLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" data-theme="light" data-lang="en" suppressHydrationWarning>
      <head>
        <link rel="stylesheet" href="/brand/brand.css" />
        <InlineScript html={PREFS_SCRIPT} />
      </head>
      {/* Grammarly can add body attributes before React hydrates. */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}
