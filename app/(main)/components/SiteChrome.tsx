'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { ChevronDown, LayoutDashboard, KeyRound, LogOut, Moon, Sun, Users, CreditCard, Globe } from 'lucide-react'
import { homeLink, hasStoredSession, HOME_PATH, signOutToLanding } from '@/lib/homeNavigation'
import ProductMenu, { PRODUCT_ITEMS } from './ProductMenu'
import '../_site/site.css'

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

/** Section anchors only exist on the home page; elsewhere they link back to it. */
const NAV = [
  { href: '/#models', label: 'Models' },
  { href: '/plans', label: 'Pricing' },
  { href: '/docs', label: 'Docs' },
  { href: '/changelog', label: 'Changelog' },
]

/**
 * Public-site chrome: the glass nav and footer around every (main) page, and
 * the `.rs` root that scopes the shared design tokens in ../_site/site.css.
 * Sign-in, CLI/VS Code login, Studio login and the docs render their own
 * full-screen layout, so they get the root and tokens but no nav or footer.
 */
export default function SiteChrome({ children, version = 'v2.0.1' }: SiteChromeProps) {
  const pathname = usePathname()
  const isHome = pathname === HOME_PATH
  // Auth pages and the docs app draw their own full-screen frame: no site nav or footer.
  const bare = /^\/(sign-in|sign-up|cli-login|vscode-login|studio-login|docs)(\/|$)/.test(pathname ?? '')
  const { data: session, status } = useSession()
  const signedIn = status === 'authenticated' && !!session?.user

  const [currentVersion, setCurrentVersion] = useState(version)
  const [scrolled, setScrolled] = useState(false)
  const [menu, setMenu] = useState(false)
  const [account, setAccount] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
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
    setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (version) setCurrentVersion(version)
    fetch('/api/version')
      .then((res) => res.json())
      .then((data) => { if (data?.version) setCurrentVersion(data.version) })
      .catch(() => {})
  }, [version])

  useEffect(() => { setMenu(false); setAccount(false) }, [pathname])

  /* Reveal on scroll for any `.rv` element on the page; content stays visible without JS. */
  useEffect(() => {
    const root = document.querySelector('.rs')
    if (!root) return
    root.classList.add('rv-on')
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }),
      { threshold: 0.15 },
    )
    root.querySelectorAll('.rv:not(.in)').forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [pathname])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('rayu-theme', next) } catch { /* storage unavailable */ }
    setTheme(next)
  }

  const isActive = (href: string) => !href.startsWith('/#') && (pathname === href || pathname?.startsWith(`${href}/`))

  return (
    <div className="rs">
      {!bare && (
        <div className={`hnav-shell${scrolled ? ' scrolled' : ''}${menu ? ' open' : ''}`}>
          <nav className="hnav" aria-label="Main">
            <div className="brand">
              {/* Canonical "/" for everyone; the ?stay=1 opt-out is applied only
                  once a stored session is known (see logoHref). */}
              <Link className="mark" href={logoHref} aria-label="Rayu Code home">
                <Image className="logo" src="/rayu-fox.png" width={28} height={28} alt="" priority />Rayu Code
              </Link>
              <Link className="ver" href="/changelog" title="Latest release notes">{currentVersion}</Link>
            </div>
            <ul>
              <li><ProductMenu pathname={pathname} /></li>
              {NAV.map((n) => (
                <li key={n.label}>
                  <Link href={n.href} aria-current={isActive(n.href) ? 'page' : undefined}>{n.label}</Link>
                </li>
              ))}
            </ul>
            <div className="r">
              <button className="icon-btn theme-btn" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
                <Sun className="sun" size={17} strokeWidth={1.6} aria-hidden="true" />
                <Moon className="moon" size={17} strokeWidth={1.6} aria-hidden="true" />
              </button>
              {signedIn ? (
                <div className="acct">
                  <button className="hbtn hbtn-white" type="button" aria-expanded={account} aria-haspopup="menu" onClick={() => setAccount((a) => !a)}>
                    {session.user?.image
                      ? <img className="avatar" src={session.user.image} alt="" width={20} height={20} />
                      : <span className="avatar">{(session.user?.name?.[0] ?? session.user?.email?.[0] ?? 'R').toUpperCase()}</span>}
                    {session.user?.name?.split(' ')[0] ?? 'Account'}
                    <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" />
                  </button>
                  {account && (
                    <div className="acct-menu" role="menu">
                      <Link role="menuitem" href="/dashboard"><LayoutDashboard size={15} strokeWidth={1.6} aria-hidden="true" />Dashboard</Link>
                      <Link role="menuitem" href="/dashboard/api-keys"><KeyRound size={15} strokeWidth={1.6} aria-hidden="true" />API keys</Link>
                      <Link role="menuitem" href="/dashboard/team"><Users size={15} strokeWidth={1.6} aria-hidden="true" />Team</Link>
                      <Link role="menuitem" href="/dashboard/plan"><CreditCard size={15} strokeWidth={1.6} aria-hidden="true" />Plan and billing</Link>
                      <a role="menuitem" href="https://studio.rayucode.com"><Globe size={15} strokeWidth={1.6} aria-hidden="true" />Rayu Studio</a>
                      <button role="menuitem" type="button" onClick={() => void signOutToLanding()}><LogOut size={15} strokeWidth={1.6} aria-hidden="true" />Sign out</button>
                    </div>
                  )}
                </div>
              ) : (
                <Link className="hbtn hbtn-white" href="/sign-in">Sign in</Link>
              )}
              <Link className="hbtn hbtn-primary" href="/download">Install</Link>
              <button className="icon-btn menu-btn" type="button" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><span /></button>
            </div>
          </nav>
          <div className="drawer">
            <div className="drawer-group">Product</div>
            {PRODUCT_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <Link key={item.title} href={item.href} className="drawer-item">
                  <Icon size={17} strokeWidth={1.6} aria-hidden="true" />
                  <span><b>{item.title}</b><small>{item.line}</small></span>
                </Link>
              )
            })}
            <div className="drawer-group">Rayu Code</div>
            {NAV.map((n) => <Link key={n.label} href={n.href}>{n.label === 'Changelog' ? `Changelog ${currentVersion}` : n.label}</Link>)}
            <Link href={signedIn ? '/dashboard' : '/sign-in'}>{signedIn ? 'Dashboard' : 'Sign in'}</Link>
          </div>
        </div>
      )}

      <div className={`rs-main${isHome || bare ? ' flush' : ''}`}>{children}</div>

      {!bare && (
        <footer>
          <div className="c">
            <div className="fgrid">
              <div>
                <Link className="mark" href={logoHref}><Image className="logo" src="/rayu-fox.png" width={28} height={28} alt="" />Rayu Code</Link>
                <p>An AI coding agent for the terminal and VS Code. Assign a model to each job, on one credit balance or your own keys.</p>
                <div className="socials">
                  {SOCIAL_LINKS.map((s) => (
                    <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`Rayu on ${s.label}`} title={s.label}>
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d={s.d} /></svg>
                    </a>
                  ))}
                </div>
              </div>
              <div><div className="fh">Product</div>
                <Link className="l" href="/download">Install</Link>
                <a className="l" href="https://marketplace.visualstudio.com/items?itemName=RayuCode.rayucode">VS Code extension</a>
                <a className="l" href="https://studio.rayucode.com">Rayu Studio</a>
                <a className="l" href="https://github.com/Choeng-Rayu/rayu-cli">GitHub</a>
              </div>
              <div><div className="fh">Pricing</div>
                <Link className="l" href="/plans">Plans</Link>
                <Link className="l" href="/models">Models and rates</Link>
                <Link className="l" href="/docs/19-credits-and-limits">Credits and limits</Link>
              </div>
              <div><div className="fh">Resources</div>
                <Link className="l" href="/docs">Docs</Link>
                <Link className="l" href="/changelog">Changelog</Link>
                <a className="l" href="https://t.me/rayu_code">Telegram community</a>
                <a className="l" href="https://t.me/rayucode">Support @rayucode</a>
                <Link className="l" href="/terms">Terms</Link>
              </div>
            </div>
            <div className="giant" aria-hidden="true">rayu<span>.</span></div>
            <div className="legal"><span>© {new Date().getFullYear()} Rayu Code</span><span>Made in Cambodia</span></div>
          </div>
        </footer>
      )}
    </div>
  )
}
