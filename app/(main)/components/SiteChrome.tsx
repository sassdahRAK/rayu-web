'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import GithubStars from './GithubStars'
import NavAuth from './NavAuth'
import { homeLink, hasStoredSession, HOME_PATH } from '@/lib/homeNavigation'

interface SiteChromeProps {
  children: React.ReactNode
  version?: string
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

/** Telegram community & support destinations shown in the footer. */
const TELEGRAM_COMMUNITY_URL = 'https://t.me/rayu_code'
const TELEGRAM_SUPPORT_HANDLE = '@rayucode'
const TELEGRAM_SUPPORT_URL = 'https://t.me/rayucode'

/**
 * Marketing site header + footer, wrapped around every page.
 * Features a clean, responsive header with dynamic versioning based on CHANGELOG.md.
 */
export default function SiteChrome({ children, version = 'v2.0.1' }: SiteChromeProps) {
  // The home page draws its own glass nav and footer (app/(main)/_home).
  const isHome = usePathname() === HOME_PATH
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [currentVersion, setCurrentVersion] = useState(version)
  /**
   * The logo's target. Canonical `/` by default — signed-out visitors and
   * crawlers must see the plain homepage link — and only switched to the
   * `?stay=1` opt-out once we know this browser holds a session, because for a
   * signed-in reader `/` would bounce them into the dashboard instead of the
   * landing page they asked for.
   */
  const [logoHref, setLogoHref] = useState(HOME_PATH)

  useEffect(() => {
    // Client-only read: on the server there is no localStorage, so the first
    // paint and the SSR HTML both carry the canonical link.
    if (hasStoredSession()) setLogoHref(homeLink())
  }, [])

  useEffect(() => {
    if (version) {
      setCurrentVersion(version)
    }
    fetch('/api/version')
      .then(res => res.json())
      .then(data => {
        if (data?.version) setCurrentVersion(data.version)
      })
      .catch(() => {})
  }, [version])

  return (
    <div className="site min-h-screen flex flex-col bg-[var(--canvas)] text-[var(--ink)]">
      {/* Main Sticky Navbar */}
      {!isHome && (
      <header className="sticky top-0 z-50 w-full bg-[rgba(16,16,16,0.95)] backdrop-blur-xl border-b border-[#262626] shadow-[0_4px_30px_rgba(0,0,0,0.6)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Left: Brand + Dynamic Version */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Canonical "/" for everyone; the ?stay=1 opt-out is applied only
                once a stored session is known (see logoHref) so a crawler or a
                signed-out visitor never gets a query-string homepage link. */}
            <Link href={logoHref} className="flex items-center gap-2.5 group">
              <div className="relative w-8 h-8 rounded-[6px] overflow-hidden border border-[var(--hairline)] bg-[var(--canvas-3)] p-0.5 group-hover:border-[rgba(0,217,146,0.6)] group-hover:shadow-[0_0_12px_rgba(0,217,146,0.25)] transition-all">
                <Image
                  src="/rayucode-logo.png"
                  alt="RAYU"
                  width={28}
                  height={28}
                  className="w-full h-full object-cover rounded-[4px]"
                  priority
                />
              </div>
              <span className="font-mono font-bold text-lg tracking-[0.06em] text-white group-hover:text-[var(--primary)] transition-colors">
                RAYU
              </span>
            </Link>

            {/* Dynamic Version Badge linking to Changelog — hidden below 420px
                so the brand row never overflows the smallest phones (the
                version still appears in the mobile menu's Changelog link). */}
            <Link
              href="/changelog"
              className="hidden min-[420px]:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[var(--canvas-3)] hover:bg-[#202020] border border-[var(--hairline)] hover:border-[rgba(0,217,146,0.5)] transition-all text-xs font-mono text-[var(--mute)] hover:text-[var(--primary)] group/ver"
              title={`Rayu ${currentVersion} — Click to view Changelog`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--primary)] shadow-[0_0_6px_var(--primary)] animate-pulse" />
              <span className="font-medium text-[11px] text-[var(--body)] group-hover/ver:text-[var(--primary)] transition-colors">
                {currentVersion}
              </span>
            </Link>
          </div>

          {/* Center: Desktop Navigation Links (Only Models, Install, Pricing, Docs, Changelog) —
              lg+ only: at md the row (brand + nav + GitHub stars + auth) exceeds the
              viewport and pushes page-level horizontal scroll, so md–lg uses the
              hamburger menu instead. */}
          <nav className="hidden lg:flex items-center gap-1">
            <Link
              href="/#models"
              className="px-3.5 py-1.5 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-white/[0.04] transition-colors"
            >
              Models
            </Link>
            <Link
              href="/download"
              className="px-3.5 py-1.5 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-white/[0.04] transition-colors"
            >
              Install
            </Link>
            <Link
              href="/plans"
              className="px-3.5 py-1.5 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-white/[0.04] transition-colors"
            >
              Pricing
            </Link>
            <Link
              href="/docs"
              className="px-3.5 py-1.5 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-white/[0.04] transition-colors"
            >
              Docs
            </Link>
            <Link
              href="/changelog"
              className="px-3.5 py-1.5 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-white/[0.04] transition-colors"
            >
              Changelog
            </Link>
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="hidden sm:flex items-center">
              <GithubStars />
            </div>
            <div className="hidden sm:block h-4 w-px bg-[var(--hairline)]" />
            <NavAuth />

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="h-9 w-9 flex items-center justify-center rounded-[6px] text-[var(--body)] hover:text-white hover:bg-[var(--canvas-3)] transition-colors lg:hidden border border-[var(--hairline)] cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? (
                <svg className="w-4 h-4 text-[var(--primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Panel */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#262626] bg-[rgba(16,16,16,0.98)] backdrop-blur-2xl shadow-2xl px-4 py-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="flex flex-col space-y-1">
              <Link
                href="/#models"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-[var(--canvas-3)] transition-colors"
              >
                Models
              </Link>
              <Link
                href="/download"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-[var(--canvas-3)] transition-colors"
              >
                Install
              </Link>
              <Link
                href="/plans"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-[var(--canvas-3)] transition-colors"
              >
                Pricing
              </Link>
              <Link
                href="/docs"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-[var(--canvas-3)] transition-colors"
              >
                Docs
              </Link>
              <Link
                href="/changelog"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3.5 py-2 rounded-[6px] text-sm font-medium text-[var(--body)] hover:text-white hover:bg-[var(--canvas-3)] transition-colors flex items-center justify-between"
              >
                <span>Changelog</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--canvas-3)] text-[var(--primary)] border border-[var(--hairline)]">
                  {currentVersion}
                </span>
              </Link>
            </div>

            <div className="pt-3 border-t border-[#262626] flex items-center justify-between gap-3 sm:hidden">
              <div className="w-full flex justify-center">
                <GithubStars />
              </div>
            </div>

            {/* Social + Telegram (mirrors the footer) */}
            <div className="pt-3 border-t border-[#262626] space-y-3">
              <div className="flex items-center gap-2.5">
                {SOCIAL_LINKS.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Rayu on ${s.label}`}
                    title={s.label}
                    className="w-9 h-9 flex items-center justify-center rounded-[6px] border border-[var(--hairline)] bg-[var(--canvas-3)] text-[var(--body)] hover:text-[var(--primary)] hover:border-[rgba(0,217,146,0.5)] transition-all"
                  >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                      <path d={s.d} />
                    </svg>
                  </a>
                ))}
              </div>
              <ul className="space-y-1.5 text-sm text-[var(--body)]">
                <li>
                  Join the community:{' '}
                  <a
                    href={TELEGRAM_COMMUNITY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--primary)] hover:underline font-medium"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    @rayu_code
                  </a>
                </li>
                <li>
                  Support:{' '}
                  <a
                    href={TELEGRAM_SUPPORT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--primary)] hover:underline font-medium"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {TELEGRAM_SUPPORT_HANDLE}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        )}
      </header>
      )}

      {/* Main Page Content */}
      <div className="flex-1">
        {children}
      </div>

      {/* Engineering Footer */}
      {!isHome && (
      <footer className="w-full border-t border-[var(--hairline)] bg-[var(--canvas)] pt-16 pb-12 mt-24 text-[var(--mute)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-[var(--hairline)]">
            {/* Brand & Mission */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-3">
                <Image
                  src="/rayucode-logo.png"
                  alt="RAYU Code"
                  width={32}
                  height={32}
                  className="rounded-lg border border-[var(--hairline)]"
                />
                <span className="font-mono font-bold text-lg tracking-wider text-white">
                  RAYU CODE
                </span>
              </div>
              <p className="text-sm text-[var(--body)] max-w-sm leading-relaxed">
                The autonomous multi-provider AI coding agent built for software engineering teams.
                Orchestrate 20+ LLMs, 600+ MCP tools, and deterministic shell workflows with zero telemetry retention.
              </p>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-[var(--canvas-soft)] border border-[var(--hairline)] text-xs font-mono text-[var(--primary)]">
                <span className="w-2 h-2 rounded-full bg-[var(--primary)] animate-pulse" />
                All Systems Operational &middot; 99.9% Uptime
              </div>

              {/* Follow us on social media */}
              <div className="space-y-3 pt-3">
                <h4 className="font-mono text-xs uppercase tracking-[2px] text-white font-semibold">
                  Follow Us
                </h4>
                <div className="flex items-center gap-2.5">
                  {SOCIAL_LINKS.map((s) => (
                    <a
                      key={s.label}
                      href={s.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Rayu on ${s.label}`}
                      title={s.label}
                      className="w-9 h-9 flex items-center justify-center rounded-[6px] border border-[var(--hairline)] bg-[var(--canvas-3)] text-[var(--body)] hover:text-[var(--primary)] hover:border-[rgba(0,217,146,0.5)] hover:shadow-[0_0_12px_rgba(0,217,146,0.25)] transition-all"
                    >
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                        <path d={s.d} />
                      </svg>
                    </a>
                  ))}
                </div>

                {/* Telegram — community group + support handle */}
                <ul className="space-y-1.5 pt-1 text-sm text-[var(--body)]">
                  <li>
                    Join the community:{' '}
                    <a
                      href={TELEGRAM_COMMUNITY_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--primary)] hover:underline font-medium"
                    >
                      @rayu_code
                    </a>
                  </li>
                  <li>
                    Support:{' '}
                    <a
                      href={TELEGRAM_SUPPORT_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--primary)] hover:underline font-medium"
                    >
                      {TELEGRAM_SUPPORT_HANDLE}
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            {/* Product Column */}
            <div className="space-y-3">
              <h4 className="font-mono text-xs uppercase tracking-[2px] text-white font-semibold">Product</h4>
              <ul className="space-y-2 text-sm text-[var(--body)]">
                <li><Link href="/download" className="hover:text-white transition-colors">Install CLI &amp; VS Code Extension</Link></li>
                <li><Link href="/#features" className="hover:text-white transition-colors">Features</Link></li>
                <li><Link href="/#architecture" className="hover:text-white transition-colors">Architecture</Link></li>
                <li><Link href="/#models" className="hover:text-white transition-colors">Supported Models</Link></li>
                <li><Link href="/#benchmarks" className="hover:text-white transition-colors">Benchmarks</Link></li>
                <li><Link href="/plans" className="hover:text-white transition-colors">Pricing &amp; Plans</Link></li>
              </ul>
            </div>

            {/* Resources Column */}
            <div className="space-y-3">
              <h4 className="font-mono text-xs uppercase tracking-[2px] text-white font-semibold">Developers</h4>
              <ul className="space-y-2 text-sm text-[var(--body)]">
                <li><Link href="/docs" className="hover:text-white transition-colors">Documentation</Link></li>
                <li><Link href="/docs/15-api-keys" className="hover:text-white transition-colors">API Keys &amp; SDK</Link></li>
                <li><Link href="/changelog" className="hover:text-white transition-colors">Release Notes</Link></li>
                <li>
                  <a
                    href="https://marketplace.visualstudio.com/items?itemName=RayuCode.rayucode"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    VS Code Marketplace
                  </a>
                </li>
                <li><a href="https://modelcontextprotocol.io" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">MCP Protocol</a></li>
                <li><a href="https://github.com/Choeng-Rayu/rayu-cli" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">GitHub Repository</a></li>
              </ul>
            </div>

            {/* Legal & Trust Column */}
            <div className="space-y-3">
              <h4 className="font-mono text-xs uppercase tracking-[2px] text-white font-semibold">Trust &amp; Legal</h4>
              <ul className="space-y-2 text-sm text-[var(--body)]">
                <li><span className="text-[var(--mute)]">Zero Code Retention</span></li>
                <li><span className="text-[var(--mute)]">Air-Gapped Local Mode</span></li>
                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
                <li><a href="/terms" className="hover:text-white transition-colors">Local Payment Terms</a></li>
                <li><span className="text-[var(--primary)] font-mono text-xs">MIT Licensed Core</span></li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[var(--mute)]">
            <div>
              &copy; {new Date().getFullYear()} RAYU Inc. Built by software engineers for software engineers.
            </div>
            <div className="flex items-center gap-6">
              <span>Open Source under MIT</span>
              <a
                href="https://github.com/Choeng-Rayu/rayu-cli"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--body)] hover:text-[var(--primary)] transition-colors flex items-center gap-1.5"
              >
                <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor">
                  <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
                </svg>
                GitHub
              </a>
            </div>
          </div>
        </div>
      </footer>
      )}
    </div>
  )
}
