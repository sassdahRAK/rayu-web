import type { Metadata } from 'next'
import Script from 'next/script'

/**
 * Telegram Mini App shell.
 *
 * Lives OUTSIDE the `(main)` route group on purpose: that group wraps pages in
 * SiteChrome (site header, nav, footer), which is wrong inside a Telegram webview
 * — the webview supplies its own chrome and the viewport is phone-sized.
 *
 * Not indexable and never statically rendered: every view depends on the launch
 * credential Telegram passes at runtime, so there is nothing meaningful to
 * prerender or crawl.
 */
export const metadata: Metadata = {
  title: 'Rayu',
  description: 'Manage your Rayu devices and sessions.',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default function MiniAppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <>
      {/*
        Telegram's Mini App SDK. Loaded beforeInteractive so
        `window.Telegram.WebApp.initData` is populated before the page reads it —
        with a later strategy the first render would see no credential and show a
        spurious "open this from the bot" error.
      */}
      <Script
        src="https://telegram.org/js/telegram-web-app.js"
        strategy="beforeInteractive"
      />
      <div className="min-h-screen bg-neutral-950 text-neutral-100">
        {children}
      </div>
    </>
  )
}
