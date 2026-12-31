'use client'

import { useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { HOME_PATH } from '@/lib/homeNavigation'
import SiteNav from './SiteNav'
import { BlueHomeFooter, GitHubMark } from './BlueHomeChrome'
import LangSwitch from './LangSwitch'
import { CHROME_TEXT, useRelayLang } from './relayLang'
import SupportChatWidget from './SupportChatWidget'
import '../_site/site.css'
import '../_home/blue-home.css'

interface SiteChromeProps {
  children: React.ReactNode
}

/** Public social profiles, shown in the footer. Each `d` is a 24×24 logo path. */
const SOCIAL_LINKS: { label: string; href: string; d: string }[] = [
  {
    label: 'Facebook',
    href: 'https://web.facebook.com/profile.php?id=61564054611610',
    d: 'M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z',
  },
  {
    label: 'X',
    href: 'https://x.com/ChoengRayu',
    d: 'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/rayu-choeng-351243335/',
    d: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  },
  {
    label: 'Telegram',
    href: 'https://t.me/rayu_code',
    d: 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z',
  },
]

/**
 * Public-site chrome: the shared SiteNav header, the footer around every
 * page, and the `.rs` root that scopes the shared design tokens in
 * ../_site/site.css. On the `/` homepage, `/download`, `/product`, `/models`,
 * `/plans` and the signed-in `/dashboard` tree, `.rs` also carries `.rs-blue`
 * and the Blue Aurora footer from BlueHomeChrome (styled in
 * ../_home/blue-home.css), so every other route keeps the paper theme
 * untouched while sharing the same header.
 * Sign-in, CLI/VS Code login, Studio login and the docs render their own
 * full-screen layout, so they get the root and tokens but no nav or footer.
 *
 * Dashboard content is rendered outside the `.rs` root on purpose: its shared
 * primitives use single-class Tailwind utilities, which must not lose to the
 * `.rs` element resets in site.css. The header/footer wrappers still carry
 * `.rs.rs-blue`, so the same blue tokens, theme and chrome apply.
 *
 * The footer follows the shared chrome language: labels, legal lines and the
 * colophon switch to Khmer, and the brand line becomes the Khmer wordmark.
 */
export default function SiteChrome({ children }: SiteChromeProps) {
  const pathname = usePathname()
  const isHome = pathname === HOME_PATH
  // Blue Aurora covers the homepage, install/product pages, the public
  // models/plans pages and the signed-in dashboard; other public routes keep
  // the shared paper chrome.
  const isBlue = isHome || /^\/(?:download|product|dashboard|models|plans)(?:\/|$)/.test(pathname ?? '')
  const isDashboard = /^\/dashboard(?:\/|$)/.test(pathname ?? '')
  const [lang] = useRelayLang()
  const text = CHROME_TEXT[lang]
  const km = lang === 'km'
  const kmProps = km ? { lang: 'km' as const } : {}
  // Auth pages and the docs app draw their own full-screen frame: no site nav or footer.
  const bare = /^\/(sign-in|sign-up|cli-login|vscode-login|studio-login|docs)(\/|$)/.test(pathname ?? '')
  /* Reveal on scroll for any `.rv` element on the page; content stays visible
     without JS, and reduced-motion skips the observer entirely (final state). */
  useEffect(() => {
    const root = document.querySelector('.rs')
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (typeof IntersectionObserver === 'undefined') return
    root.classList.add('rv-on')
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in')
            io.unobserve(e.target)
          }
        }),
      { threshold: 0.15 },
    )
    const observe = () => root.querySelectorAll('.rv:not(.in)').forEach((n) => io.observe(n))
    observe()
    // Pages that fetch content after mount (e.g. /plans) add `.rv` nodes later; watch for them.
    const mo = new MutationObserver((mutations) => {
      if (mutations.some((m) => m.addedNodes.length > 0)) observe()
    })
    mo.observe(root, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [pathname])

  /* Scroll state for the shared header: past 8px the bar condenses to 60px,
     picks up the --glass backdrop and fades its 1px hairline in (all styled in
     BlueHomeChrome.module.css). The state rides on the header element as
     `data-scrolled` so BlueHomeNav stays untouched; expanding again below 4px
     adds hysteresis so the 12px height change never flickers at the edge. */
  useEffect(() => {
    if (bare) return
    const header = document.querySelector<HTMLElement>('header.bhn-shell')
    if (!header) return
    let raf = 0
    let condensed = header.hasAttribute('data-scrolled')
    const apply = () => {
      raf = 0
      const y = window.scrollY
      const next = y > 8 || (condensed && y >= 4)
      if (next === condensed) return
      condensed = next
      header.toggleAttribute('data-scrolled', condensed)
    }
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(apply)
    }
    apply()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (raf) window.cancelAnimationFrame(raf)
    }
  }, [bare, pathname])

  if (isDashboard) {
    return (
      <div className="rc-site">
        {/* Chrome wrappers carry .rs.rs-blue for the shared blue tokens/theme;
            the dashboard content itself stays outside .rs (see header note). */}
        <div className="rs rs-blue rc-chrome-host rc-chrome-header">
          <a className="skip" href="#main" {...(km ? kmProps : {})}>
            {text.skip}
          </a>
          <SiteNav />
        </div>

        <main id="main" tabIndex={-1} className="rc-content">
          {children}
        </main>

        <div className="rs rs-blue rc-chrome-host rc-chrome-footer">
          <BlueHomeFooter />
          <SupportChatWidget />
        </div>
      </div>
    )
  }

  return (
    <div className={`rs${isBlue ? ' rs-blue' : ''}`}>
      {!bare && (
        <a className="skip" href="#main" {...(km ? kmProps : {})}>
          {text.skip}
        </a>
      )}
      {!bare && <SiteNav />}

      <div id="main" tabIndex={-1} className={`rs-main${isBlue || bare ? ' flush' : ''}`}>
        {children}
      </div>

      {!bare && isBlue && <BlueHomeFooter />}

      {!bare && !isBlue && (
        <footer>
          <div className="c">
            <div className="fgrid">
              <div className="fbrand">
                <Link className="mark" href="/">
                  <Image className="logo" src="/brand/Fox.svg" width={30} height={30} alt="" unoptimized />
                  {km ? (
                    <span className="brand-khmer" lang="km">
                      រាយុកូដ
                    </span>
                  ) : (
                    <span>Rayu Code</span>
                  )}
                </Link>
                <p {...(km ? kmProps : {})}>{text.footerBlurb}</p>
                <div className="socials">
                  {SOCIAL_LINKS.map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={km ? `RayuCode នៅលើ ${s.label}` : `Rayu on ${s.label}`}
                      title={s.label}
                      {...(km ? kmProps : {})}
                    >
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                        <path d={s.d} />
                      </svg>
                    </a>
                  ))}
                </div>
              </div>
              <div>
                <div className="fh" {...(km ? kmProps : {})}>
                  {text.footerProduct}
                </div>
                <Link className="l" href="/download" {...(km ? kmProps : {})}>
                  {text.install}
                </Link>
                <a
                  className="l"
                  href="https://marketplace.visualstudio.com/items?itemName=RayuCode.rayucode"
                  {...(km ? kmProps : {})}
                >
                  {text.vscodeExtension}
                </a>
                <a className="l" href="https://studio.rayucode.com">
                  Rayu Studio
                </a>
                <a className="l" href="https://github.com/Choeng-Rayu/rayucode-v2">
                  <GitHubMark size={16} />
                  GitHub
                </a>
              </div>
              <div>
                <div className="fh" {...(km ? kmProps : {})}>
                  {text.footerPricing}
                </div>
                <Link className="l" href="/plans" {...(km ? kmProps : {})}>
                  {text.plans}
                </Link>
                <Link className="l" href="/models" {...(km ? kmProps : {})}>
                  {text.modelsAndRates}
                </Link>
                <Link className="l" href="/docs/19-credits-and-limits" {...(km ? kmProps : {})}>
                  {text.creditsAndLimits}
                </Link>
              </div>
              <div>
                <div className="fh" {...(km ? kmProps : {})}>
                  {text.footerResources}
                </div>
                <Link className="l" href="/docs" {...(km ? kmProps : {})}>
                  {text.nav.docs}
                </Link>
                <Link className="l" href="/faq" {...(km ? kmProps : {})}>
                  {text.questions}
                </Link>
                <Link className="l" href="/changelog" {...(km ? kmProps : {})}>
                  {text.changelog}
                </Link>
                <Link className="l" href="/about" {...(km ? kmProps : {})}>
                  {text.aboutRayu}
                </Link>
                <Link className="l" href="/brand" {...(km ? kmProps : {})}>
                  {text.brand}
                </Link>
                <a className="l" href="https://t.me/rayu_code" {...(km ? kmProps : {})}>
                  {text.telegramCommunity}
                </a>
                <a className="l" href="https://t.me/rayucode" {...(km ? kmProps : {})}>
                  {text.supportTelegram}
                </a>
                <Link className="l" href="/terms" {...(km ? kmProps : {})}>
                  {text.terms}
                </Link>
                <Link className="l" href="/refund-policy" {...(km ? kmProps : {})}>
                  {text.refundPolicy}
                </Link>
                <Link className="l" href="/privacy" {...(km ? kmProps : {})}>
                  {text.privacy}
                </Link>
              </div>
            </div>
            <div className="giant" aria-hidden="true">
              {km ? (
                <span className="giant-khmer" lang="km">
                  រាយុកូដ
                </span>
              ) : (
                <>
                  rayu<span>.</span>
                </>
              )}
            </div>
            <div className="legal">
              <span>© {new Date().getFullYear()} Rayu Code</span>
              <span {...(km ? kmProps : {})}>{text.madeIn}</span>
            </div>
            <div className="foot-meta">
              <div className="foot-lang">
                <span className="drawer-label" id="footer-lang-label" {...(km ? kmProps : {})}>
                  {text.language}
                </span>
                <LangSwitch text={text} />
              </div>
              <p className="colophon" {...(km ? kmProps : {})}>
                {text.typefaces}{' '}
                <a href="/relay/OFL-KantumruyPro.txt" target="_blank" rel="noopener noreferrer">
                  Kantumruy Pro
                </a>{' '}
                ·{' '}
                <a href="/relay/OFL-RayuKhmer.txt" target="_blank" rel="noopener noreferrer">
                  Rayu Khmer
                </a>{' '}
                (SIL OFL 1.1) · Rayu Custom ({text.internalReview})
              </p>
            </div>
          </div>
        </footer>
      )}
      <SupportChatWidget />
    </div>
  )
}
