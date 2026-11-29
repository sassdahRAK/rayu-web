'use client'

/**
 * The marketing glass nav, extracted from SiteChrome so the authenticated
 * console can host the exact same bar above its sidebar. Markup and classes
 * are the original header, unchanged: SiteChrome renders this where its
 * `<header>` used to be, and the console wraps it in `.rs.rsNavHost`.
 *
 * It carries its own `../_site/site.css` import because the nav's styles are
 * scoped under `.rs` and that stylesheet is otherwise only loaded by the
 * (main) tree. Every element it renders is either `.hnav-shell` (fixed,
 * z-index 50) or inside it, so it adds no page box of its own.
 *
 * # Two sources of "signed in"
 *
 * NextAuth is one of them, not the only one. A real email/password user, the
 * local demo entry and anyone the CLI has signed in on this browser hold a Rayu
 * session in localStorage and NO NextAuth cookie. Reading only `useSession()`
 * showed those users a "Sign in" pill floating above a console that was already
 * signed in. That resolution now lives in `components/app/useViewer`, shared
 * with the docs pill, so the two can no longer drift apart; this component just
 * renders whatever it returns.
 */
import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Moon, SquareTerminal, Sun } from 'lucide-react'
import { homeLink, hasStoredSession, HOME_PATH } from '@/lib/homeNavigation'
import { SITE_NAV, isNavActive } from '@/lib/siteNav'
import { useViewer, type Viewer } from '@/components/app/useViewer'
import AccountMenu from './AccountMenu'
import '../_site/site.css'

export default function SiteNav() {
  const pathname = usePathname()
  // NextAuth wins when it has a user; otherwise a stored session is a real local
  // sign-in (email/password, demo entry, or CLI sign-in on this machine). A
  // stored viewer renders during NextAuth's loading frame too, so a signed-in
  // reader never sees a "Sign in" flash.
  const viewer: Viewer | null = useViewer()
  const signedIn = viewer !== null

  const [scrolled, setScrolled] = useState(false)
  const [menu, setMenu] = useState(false)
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
    const readTheme = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
    readTheme()
    // The console's own switch also writes data-theme; keep the icon truthful.
    const mo = new MutationObserver(readTheme)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      mo.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  useEffect(() => { setMenu(false) }, [pathname])

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('rayu-theme', next) } catch { /* storage unavailable */ }
    setTheme(next)
  }

  // Shared with the docs pill so the two bars cannot list different pages; the
  // rule (and why `/#models` is never "current") lives in lib/siteNav.ts.
  const isActive = (href: string) => isNavActive(pathname, href)
  // The Install button is the nav's primary action: it inverts to ink while on /download.
  const installActive = isActive('/download')

  return (
    <div className={`hnav-shell${scrolled ? ' scrolled' : ''}${menu ? ' open' : ''}`}>
      <nav className="hnav" aria-label="Main">
        <div className="brand">
          {/* Canonical "/" for everyone; the ?stay=1 opt-out is applied only
              once a stored session is known (see logoHref). */}
          <Link className="mark" href={logoHref} aria-label="Rayu Code home">
            <Image className="logo" src="/rayu-fox.png" width={28} height={28} alt="" priority />Rayu Code
          </Link>
        </div>
        <ul>
          {SITE_NAV.map((n) => (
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
          {signedIn && viewer ? (
            <AccountMenu user={viewer} />
          ) : (
            <Link className="hbtn hbtn-white" href="/sign-in">Sign in</Link>
          )}
          <Link className="hbtn hbtn-primary" href="/download" aria-current={installActive ? 'page' : undefined}>Install</Link>
          <button className="icon-btn menu-btn" type="button" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}><span /></button>
        </div>
      </nav>
      <div className="drawer">
        <div className="drawer-group">Product</div>
        <Link href="/download" className="drawer-item">
          <SquareTerminal size={17} strokeWidth={1.6} aria-hidden="true" />
          <span><b>Install</b><small>CLI, VS Code extension and Web Bridge</small></span>
        </Link>
        <div className="drawer-group">Rayu Code</div>
        {SITE_NAV.map((n) => <Link key={n.label} href={n.href}>{n.label}</Link>)}
        <Link href={signedIn ? '/dashboard' : '/sign-in'}>{signedIn ? 'Dashboard' : 'Sign in'}</Link>
      </div>
    </div>
  )
}
