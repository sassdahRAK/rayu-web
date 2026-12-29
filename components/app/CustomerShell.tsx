'use client'

/**
 * Persistent app frame for the authenticated area (app/(app)).
 *
 * The marketing glass pill bar (SiteNav) floats above the console, exactly as it
 * does on the public site, and the console chrome hangs beneath it:
 *
 *   - the pill owns brand, Models/Pricing/Docs/About, the theme toggle, the
 *     account menu and sign-out, plus the mobile drawer.
 *   - a fixed graphite rail at lg and up (The Relay: graphite rail, warm paper
 *     content), starting below the pill and running to the viewport floor.
 *   - a content column to its right, padded down past the pill.
 *
 * All three offsets come from the --rc-pill-* tokens in ./console.css, so the
 * bar, the rail and the sticky phone chip strip cannot drift out of alignment.
 * Below 1024px the rail is replaced by a scroll-snapping chip strip that pins
 * under the pill.
 *
 * Auth gating lives here (not in each page): the shell renders a skeleton
 * while the session resolves, a "Sign in to continue" surface when there is
 * no token, and an error surface when the Rayu exchange failed. It never
 * auto-redirects: /sign-in always returns to /dashboard, and an automatic
 * redirect here would loop. Never gate on NextAuth status: an email/password
 * user holds a Rayu token with no NextAuth cookie.
 */
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import {
  Activity,
  ArrowRight,
  CreditCard,
  Cpu,
  Gift,
  KeyRound,
  Laptop,
  LayoutDashboard,
  LogOut,
  Monitor,
  Moon,
  Settings,
  Sun,
  Users,
  Wallet,
} from 'lucide-react'
import { useCustomer } from '@/lib/useCustomer'
import { homeLink } from '@/lib/homeNavigation'
import { Skeleton } from './ui'
import { useConfirmSignOut } from './ConfirmSignOut'
import SiteNav from '@/app/(main)/components/SiteNav'

type IconType = ComponentType<{ size?: number | string; className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>

interface NavItem {
  label: string
  href: string
  icon: IconType
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'WORKSPACE',
    items: [
      { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
      { label: 'Usage', href: '/dashboard/usage', icon: Activity },
      { label: 'Credits', href: '/dashboard/credits', icon: Wallet },
      { label: 'Plan', href: '/dashboard/plan', icon: CreditCard },
    ],
  },
  {
    title: 'DEVELOP',
    items: [
      { label: 'API Keys', href: '/dashboard/api-keys', icon: KeyRound },
      { label: 'Models', href: '/dashboard/models', icon: Cpu },
      { label: 'Referrals', href: '/dashboard/referrals', icon: Gift },
    ],
  },
  {
    title: 'ORGANIZATION',
    items: [{ label: 'Team', href: '/dashboard/team', icon: Users }],
  },
  {
    title: 'ACCOUNT',
    items: [
      { label: 'Signed-in apps', href: '/dashboard/apps', icon: Laptop },
      { label: 'Settings', href: '/dashboard/settings', icon: Settings },
    ],
  },
]

/** /dashboard matches exactly (else it would always be active); the rest prefix-match so children like /dashboard/team/new highlight Team. */
function isActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') return pathname === '/dashboard' || pathname === ''
  return pathname === href || pathname.startsWith(`${href}/`)
}

interface Me {
  displayName: string | null
  email: string | null
  avatarUrl: string | null
}

function displayName(me: Me | null): string {
  return me?.displayName || me?.email || 'Account'
}

/* ------------------------------------------------------------------- avatar */

function Avatar({ me, size = 'sm' }: { me: Me | null; size?: 'sm' | 'md' }) {
  const dims = size === 'sm' ? 'h-[26px] w-[26px] text-[11px]' : 'h-8 w-8 text-xs'
  if (me?.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote OAuth avatar
      <img
        src={me.avatarUrl}
        alt=""
        referrerPolicy="no-referrer"
        className={`rc-rail-avatar ${dims}`}
      />
    )
  }
  return (
    <span aria-hidden className={`rc-rail-avatar ${dims}`}>
      {displayName(me).charAt(0).toUpperCase()}
    </span>
  )
}

/* ------------------------------------------------------------------ nav list */

function NavList({ pathname }: { pathname: string }) {
  return (
    <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-4 pt-4" aria-label="Dashboard">
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="rc-rail-group">
          <div className="rc-rail-label">{group.title}</div>
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href)
              const Icon = item.icon
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className="rc-rail-link"
                  >
                    <Icon size={17} aria-hidden />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

/* ------------------------------------------------------- mobile nav strip */

/**
 * Below 1024px there is no rail, so the same NAV_GROUPS items render as one
 * scroll-snapping chip row under the header. Flattened from NAV_GROUPS so a
 * label or icon is only ever edited in one place, and hidden at lg where the
 * desktop sidebar takes over.
 */
function MobileNavStrip({ pathname }: { pathname: string }) {
  const stripRef = useRef<HTMLElement>(null)
  const activeRef = useRef<HTMLAnchorElement>(null)

  // Centre the active chip on mount and on every route change. Scrolls the
  // strip only (never the page) and clamps at both ends, so a deep link opens
  // with its chip in view instead of off the right edge.
  useEffect(() => {
    const strip = stripRef.current
    const active = activeRef.current
    if (!strip || !active) return
    const frame = requestAnimationFrame(() => {
      const sr = strip.getBoundingClientRect()
      const ar = active.getBoundingClientRect()
      const target = strip.scrollLeft + ar.left - sr.left - (sr.width - ar.width) / 2
      strip.scrollLeft = Math.max(0, Math.min(target, strip.scrollWidth - strip.clientWidth))
    })
    return () => cancelAnimationFrame(frame)
  }, [pathname])

  return (
    <nav
      ref={stripRef}
      aria-label="Dashboard sections"
      className="rc-chipstrip sticky z-20 flex h-12 shrink-0 snap-x snap-proximity items-center gap-1.5 overflow-x-auto px-3 py-1 lg:hidden"
      // Pinned to the pill's BORDER box, not its content box (see --rc-pill-bottom).
      style={{ top: 'var(--rc-pill-bottom)' }}
    >
      {NAV_GROUPS.flatMap((group) => group.items).map((item) => {
        const active = isActive(pathname, item.href)
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            ref={active ? activeRef : undefined}
            aria-current={active ? 'page' : undefined}
            className="rc-chip snap-center"
          >
            <Icon size={15} aria-hidden />
            <span>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

/* ------------------------------------------------------------ sidebar footer */

function SidebarFooter({ me, onSignOut }: { me: Me | null; onSignOut: () => void }) {
  return (
    <div className="rc-rail-footer shrink-0">
      <div className="rc-rail-account">
        <Avatar me={me} size="md" />
        <div className="min-w-0">
          <div className="rc-rail-name truncate">{displayName(me)}</div>
          {me?.email ? <div className="rc-rail-email truncate">{me.email}</div> : null}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 px-0.5">
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--rail-mute)]">
          Theme
        </span>
        <ThemeSwitch />
      </div>
      <button type="button" onClick={onSignOut} className="rc-rail-signout">
        <LogOut size={14} aria-hidden />
        Sign out
      </button>
    </div>
  )
}

/* -------------------------------------------------- theme switch (footer) */

type ThemeMode = 'light' | 'dark' | 'system'

const THEME_MODES: { mode: ThemeMode; label: string; icon: ComponentType<{ size?: number | string; 'aria-hidden'?: boolean }> }[] = [
  { mode: 'light', label: 'Light', icon: Sun },
  { mode: 'dark', label: 'Dark', icon: Moon },
  { mode: 'system', label: 'System', icon: Monitor },
]

const THEME_KEY = 'rayu-theme'
const themeMedia = () => window.matchMedia('(prefers-color-scheme: dark)')
/** The desktop sidebar and the mobile drawer each mount a switch; keep them agreeing. */
const THEME_EVENT = 'rayu-theme-mode'

/** Applies a mode to <html data-theme>; "system" resolves to the OS setting. */
function applyTheme(mode: ThemeMode) {
  document.documentElement.dataset.theme =
    mode === 'system' ? (themeMedia().matches ? 'dark' : 'light') : mode
}

/**
 * Light / Dark / System switch pinned to the rail footer. Shares the
 * site-wide `rayu-theme` key with the docs/docs-home toggle; no stored value
 * means System, which also follows the OS while the console is open.
 */
function ThemeSwitch() {
  const [mode, setMode] = useState<ThemeMode>('system')

  useEffect(() => {
    let stored: string | null = null
    try { stored = localStorage.getItem(THEME_KEY) } catch { /* storage unavailable */ }
    setMode(stored === 'light' || stored === 'dark' ? stored : 'system')
    const sync = (e: Event) => setMode((e as CustomEvent<ThemeMode>).detail)
    window.addEventListener(THEME_EVENT, sync)
    return () => window.removeEventListener(THEME_EVENT, sync)
  }, [])

  useEffect(() => {
    if (mode !== 'system') return
    const mq = themeMedia()
    const onChange = () => applyTheme('system')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [mode])

  const choose = (next: ThemeMode) => {
    setMode(next)
    window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_EVENT, { detail: next }))
    applyTheme(next)
    try {
      if (next === 'system') localStorage.removeItem(THEME_KEY)
      else localStorage.setItem(THEME_KEY, next)
    } catch { /* storage unavailable */ }
  }

  return (
    <span className="tseg" role="radiogroup" aria-label="Theme">
      {THEME_MODES.map(({ mode: m, label, icon: Icon }) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={mode === m}
          aria-label={label}
          title={label}
          onClick={() => choose(m)}
        >
          <Icon size={13} aria-hidden />
        </button>
      ))}
    </span>
  )
}

/* ------------------------------------------------------------------ gating */

function ShellSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      <Skeleton h={10} w={72} />
      <Skeleton h={30} w={240} />
      <Skeleton h={14} w={440} className="max-w-full" />
      <Skeleton h={168} />
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} h={104} />
        ))}
      </div>
    </div>
  )
}

function Gate({
  title,
  body,
  detail,
  returnPath,
}: {
  title: string
  body: string
  detail?: string
  returnPath?: string | null
}) {
  const signInHref =
    returnPath && returnPath.startsWith('/dashboard/')
      ? `/sign-in?next=${encodeURIComponent(returnPath)}`
      : '/sign-in'
  return (
    <div className="rc-gate" role="region" aria-label={title}>
      <div className="mx-auto flex min-h-[calc(100vh-84px)] max-w-[880px] flex-col items-center justify-center px-2 py-14 text-center sm:px-6">
        <Link href={homeLink()} aria-label="Rayu Code home" className="flex items-center gap-2.5 rounded-lg">
          <Image className="block h-9 w-9" src="/rayu-fox.png" width={36} height={36} alt="" />
          <span className="rc-gate-title text-[20px] text-[var(--ink-strong)]">Rayu Code</span>
        </Link>

        <h1 className="rc-gate-title mt-10 max-w-[20ch] text-balance text-[clamp(36px,6vw,60px)] leading-[1.06] text-[var(--ink-strong)]">
          Your console is ready when you are.
        </h1>
        <p className="mt-5 max-w-[52ch] text-[15px] leading-[1.65] text-[var(--body)]">
          {body}
        </p>
        <div className="mt-8">
          <Link href={signInHref} className="rc-gate-cta">
            Sign in to continue
            <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--mute)]">
          {detail ?? 'Your session continues where it left off'}
        </p>

        <SessionPreview />
      </div>
    </div>
  )
}

/** Static preview of the console: structure, never invented balances. */
function SessionPreview() {
  return (
    <div className="mt-12 w-full max-w-[680px]">
      <div
        className="gate-demo"
        role="img"
        aria-label="Console preview: a graphite navigation rail beside a warm paper overview with a credit meter and four workspace tiles."
      >
        <div className="gate-demo-rail" aria-hidden="true">
          <div className="gate-demo-brand">
            {/* eslint-disable-next-line @next/next/no-img-element -- 16px static mark */}
            <img src="/rayu-fox.png" alt="" width={16} height={16} className="block" />
            Rayu Code
          </div>
          <div className="gate-demo-group">Workspace</div>
          <div className="gate-demo-item" data-active="true">Overview</div>
          <div className="gate-demo-item">Usage</div>
          <div className="gate-demo-item">Credits</div>
          <div className="gate-demo-item">Plan</div>
          <div className="gate-demo-group">Develop</div>
          <div className="gate-demo-item">API keys</div>
          <div className="gate-demo-item">Models</div>
        </div>
        <div className="gate-demo-main" aria-hidden="true">
          <div className="gate-demo-bar">
            <span>Overview</span>
            <span>Console</span>
          </div>
          <div className="gate-demo-body">
            <div className="gate-demo-title">Plan and credits at a glance</div>
            <div className="gate-demo-sub">One meter traces the month from used to resets.</div>
            <div className="gate-demo-meter">
              <span />
            </div>
            <div className="gate-demo-stops">
              <span>Used</span>
              <span>Remaining</span>
              <span>Resets</span>
            </div>
            <div className="gate-demo-grid">
              <div className="gate-demo-tile">
                <b>Usage</b>
                <span>Daily credits and requests</span>
              </div>
              <div className="gate-demo-tile">
                <b>Credits</b>
                <span>Top up and history</span>
              </div>
              <div className="gate-demo-tile">
                <b>API keys</b>
                <span>Secret keys for your apps</span>
              </div>
              <div className="gate-demo-tile">
                <b>Plan</b>
                <span>Subscription and receipts</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-[11.5px] text-[var(--mute)]">
        Preview of the console — your own plan, credits, and usage appear after you sign in.
      </p>
    </div>
  )
}

/* -------------------------------------------------------------------- shell */

export default function CustomerShell({ children }: { children: ReactNode }) {
  const { token, me, ready, authError, logout } = useCustomer()
  const pathname = usePathname()
  // Signing out is reversible, but it is still a session-ending click in a
  // dense rail where the button sits one row under a nav link. Gate it.
  const { requestSignOut, signOutDialog } = useConfirmSignOut(logout)

  const account: Me | null = me
    ? { displayName: me.displayName, email: me.email, avatarUrl: me.avatarUrl }
    : null

  /**
   * Gating only swaps the CONTENT column. The console frame is stable chrome,
   * so it renders on the server for every state instead of blinking in after
   * the session resolves.
   */
  const content = !ready ? (
    <ShellSkeleton />
  ) : authError ? (
    <Gate title="Sign-in problem" body={authError} detail="Authentication error" returnPath={pathname} />
  ) : !token ? (
    <Gate
      title="Sign in to continue"
      returnPath={pathname}
      body="The console shows your usage, credits, plan, API keys, and team. Nothing here loads until you have a Rayu session."
    />
  ) : (
    children
  )

  return (
    <div className="rc">
      {/* The site's own pill bar, hosted ABOVE the graphite rail. `.rs` is
          required for SiteNav's stylesheet; `.rsNavHost` collapses the fixed
          bar's layout contribution. Geometry comes from --rc-pill-* tokens. */}
      <div className="rs rsNavHost">
        <SiteNav />
      </div>

      {/* Portals itself to <body> (the pill bar above has backdrop-filter, which
          would otherwise become its containing block). */}
      {signOutDialog}

      {/* Desktop rail: starts below the pill, runs to the viewport floor.
          Below 1024px the rail is replaced by the chip strip inside the content
          column, and the pill's own drawer carries the section links. */}
      <aside
        className="rc-rail fixed bottom-0 left-0 z-30 hidden w-[264px] flex-col overflow-y-auto lg:flex"
        style={{ top: 'var(--rc-pill-offset)' }}
        aria-label="Console navigation"
      >
        <NavList pathname={pathname} />
        <SidebarFooter me={account} onSignOut={requestSignOut} />
      </aside>

      {/* Main column */}
      <div
        className="z-10 flex min-h-screen flex-col lg:pl-[264px]"
        style={{ paddingTop: 'var(--rc-pill-offset)' }}
      >
        <MobileNavStrip pathname={pathname} />

        <main className="mx-auto w-full max-w-[1200px] grow px-4 pb-20 pt-6 sm:px-6 lg:px-8 lg:pt-8">
          {content}
        </main>
      </div>
    </div>
  )
}
