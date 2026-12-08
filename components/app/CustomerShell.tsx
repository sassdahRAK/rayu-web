'use client'

/**
 * Persistent app frame for the authenticated area (app/(app)).
 *
 * The marketing glass pill bar (SiteNav) floats above the console, exactly as it
 * does on the public site, and the console chrome hangs beneath it:
 *
 *   - the pill owns brand, Models/Pricing/Docs/About, the theme toggle, the
 *     account menu and sign-out, plus the mobile drawer. That is why this shell
 *     carries no header and no account menu of its own.
 *   - a fixed 264px rail at lg and up, starting below the pill and running to
 *     the viewport floor.
 *   - a content column to its right, padded down past the pill.
 *
 * All three offsets come from the --rc-pill-* tokens in ./console.css, so the
 * bar, the rail and the sticky phone chip strip cannot drift out of alignment.
 * Below 1024px the rail is replaced by a scroll-snapping chip strip that pins
 * under the pill.
 *
 * DESIGN.md hairline language throughout: `--canvas-soft` panels, 1px
 * `--hairline` borders, 10px controls, one green accent.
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
  const dims = size === 'sm' ? 'h-[26px] w-[26px] text-[11px]' : 'h-[30px] w-[30px] text-xs'
  if (me?.avatarUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- remote OAuth avatar
      <img
        src={me.avatarUrl}
        alt=""
        referrerPolicy="no-referrer"
        className={`${dims} flex-none rounded-full border border-[var(--hairline)] object-cover`}
      />
    )
  }
  return (
    <span
      aria-hidden
      className={`${dims} flex flex-none items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--canvas-3)] font-mono font-semibold text-[var(--primary-text)]`}
    >
      {displayName(me).charAt(0).toUpperCase()}
    </span>
  )
}

/* ------------------------------------------------------------------ nav list */

function NavList({ pathname }: { pathname: string }) {
  return (
    <nav
      className="rc-rail flex min-h-0 flex-1 flex-col overflow-y-auto px-2.5 pb-4 pt-3"
      aria-label="Dashboard"
    >
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className="mt-4 first:mt-0">
          <div className="px-2.5 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
            {group.title}
          </div>
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href)
              const Icon = item.icon
              return (
                <li key={item.href} className="relative">
                  {active ? (
                    <span
                      aria-hidden
                      className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-[var(--primary)]"
                    />
                  ) : null}
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={
                      active
                        ? 'flex h-9 items-center gap-2.5 rounded-[10px] bg-[var(--primary-tint)] px-2.5 text-[13.5px] font-medium text-[var(--primary-text)]'
                        : 'flex h-9 items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] text-[var(--body)] transition-colors hover:bg-[var(--canvas-3)] hover:text-[var(--ink-strong)]'
                    }
                  >
                    <Icon size={16} aria-hidden />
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
      className="sticky z-20 flex h-11 shrink-0 snap-x snap-proximity items-center gap-1.5 overflow-x-auto border-b border-[var(--hairline)] bg-[var(--canvas-soft)] px-3 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden"
      // Pinned to the pill's BORDER box, not its content box: `.hnav-shell` is
      // fixed at top:12 around a 56px bar, so the bar's own bottom edge is at
      // 70 (see --rc-pill-bottom). Using the bar height (68) left the strip
      // 2px underneath the pill while scrolling.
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
            className={
              active
                ? 'inline-flex h-9 shrink-0 snap-center items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-[var(--primary-tint)] px-3 text-[13px] font-medium text-[var(--primary-text)]'
                : 'inline-flex h-9 shrink-0 snap-center items-center gap-1.5 whitespace-nowrap rounded-[10px] px-3 text-[13px] text-[var(--body)] transition-colors hover:bg-[var(--canvas-3)]'
            }
          >
            <Icon size={15} aria-hidden />
            <span className="whitespace-nowrap">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

/* ------------------------------------------------------------ sidebar footer */

function SidebarFooter({ me, onSignOut }: { me: Me | null; onSignOut: () => void }) {
  return (
    <div className="shrink-0 border-t border-[var(--hairline)] p-2.5">
      <div className="flex items-center gap-2.5">
        <Avatar me={me} size="md" />
        <div className="min-w-0">
          <div className="truncate text-[13px] font-medium leading-5 text-[var(--ink)]">
            {displayName(me)}
          </div>
          {me?.email ? (
            <div className="truncate text-[11.5px] leading-4 text-[var(--mute)]">{me.email}</div>
          ) : null}
        </div>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 px-1.5">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
          Theme
        </span>
        <ThemeSwitch />
      </div>
      <button
        type="button"
        onClick={onSignOut}
        className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-2.5 text-[12.5px] font-medium text-[var(--body)] transition-colors hover:border-[var(--hairline-soft)] hover:bg-[var(--canvas-3)] hover:text-[var(--ink-strong)]"
      >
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
 * Light / Dark / System switch pinned to the sidebar footer. Shares the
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
    <div className="space-y-4" aria-busy="true">
      <Skeleton h={32} w={260} />
      <Skeleton h={120} />
      <Skeleton h={120} />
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
    <div className="gate relative min-h-[calc(100vh-84px)]" role="region" aria-label={title}>
      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-84px)] max-w-[880px] flex-col items-center justify-center px-6 py-20 text-center">
        <Link href={homeLink()} aria-label="Rayu Code home" className="flex items-center gap-2.5">
          <Image className="block h-9 w-9" src="/rayu-fox.png" width={36} height={36} alt="" />
          <span className="text-[17px] font-semibold tracking-[-0.02em] text-[var(--ink-strong)]">Rayu Code</span>
        </Link>

        <h1 className="mt-12 max-w-[22ch] font-sans text-[clamp(38px,6.2vw,64px)] font-normal leading-[1.04] tracking-[-0.035em] text-[var(--ink-strong)]">
          Your console is <em className="font-serif italic">ready</em> when you are.
        </h1>
        <p className="mt-5 max-w-[52ch] text-[16px] leading-[1.6] text-[var(--body)]">
          {body}
        </p>
        <div className="mt-8">
          <Link
            href={signInHref}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--on-primary-button)] shadow-[0_1px_0_rgba(255,255,255,0.22)_inset,0_10px_24px_-12px_rgba(var(--sh),0.5)] transition-colors hover:bg-[var(--primary-soft)]"
          >
            Sign in to continue
            <ArrowRight size={15} aria-hidden />
          </Link>
        </div>
        <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--mute)]">
          {detail ?? 'Your session continues where it left off'}
        </p>

        {/* The console, shown rather than pitched: a real Overview window with
            the sidebar, the credit meter, and the step pills, static so nothing
            on a gate pretends to be live. */}
        <SessionPreview />
      </div>
    </div>
  )
}

function SessionPreview() {
  // The console's real sections, rendered with the same active/hover treatment
  // the sidebar carries, so the gate reads as the product's own interface
  // instead of an illustration of one.
  const nav: { label: string; active?: boolean }[] = [
    { label: 'Overview', active: true },
    { label: 'Usage' },
    { label: 'Credits' },
    { label: 'Plan' },
    { label: 'API Keys' },
  ]
  const steps = [
    { label: 'Thinking', tint: 'var(--pk-think)', ink: 'var(--pf-think)' },
    { label: 'Searching', tint: 'var(--pk-grep)', ink: 'var(--pf-grep)' },
    { label: 'Reading', tint: 'var(--pk-read)', ink: 'var(--pf-read)' },
    { label: 'Editing', tint: 'var(--pk-edit)', ink: 'var(--pf-edit)' },
    { label: 'Done', tint: 'var(--pk-done)', ink: 'var(--pf-done)' },
  ] as const
  return (
    <div className="mt-14 w-full max-w-[660px] overflow-hidden rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] text-left shadow-[0_1px_2px_rgba(var(--sh),0.05),0_28px_56px_-28px_rgba(var(--sh),0.3)]">
      {/* Browser chrome */}
      <div className="flex items-center gap-2 border-b border-[var(--hairline)] px-4 py-2.5">
        <span className="h-2 w-2 rounded-full bg-[var(--hairline-soft)]" />
        <span className="h-2 w-2 rounded-full bg-[var(--hairline-soft)]" />
        <span className="h-2 w-2 rounded-full bg-[var(--hairline-soft)]" />
        <span className="ml-2 font-mono text-[11px] text-[var(--mute)]">dashboard.rayucode.com</span>
      </div>

      <div className="flex min-h-[300px]">
        {/* Sidebar: the same brand row, grouped rail, and footer the console
            renders for real, at mock scale. */}
        <div className="flex w-[172px] shrink-0 flex-col border-r border-[var(--hairline)]">
          <div className="flex h-10 items-center gap-2 border-b border-[var(--hairline)] px-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element -- 18px static mark */}
            <img src="/rayu-fox.png" alt="" width={18} height={18} className="block" />
            <span className="text-[12.5px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
              Rayu Code
            </span>
          </div>
          <div className="px-2.5 pb-2 pt-3 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
            Workspace
          </div>
          <ul className="m-0 flex list-none flex-col gap-0.5 px-2 p-0">
            {nav.map((item) => (
              <li
                key={item.label}
                aria-current={item.active ? 'page' : undefined}
                className={
                  item.active
                    ? 'rounded-md bg-[var(--primary-tint)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--primary-text)]'
                    : 'rounded-md px-2.5 py-1.5 text-[12px] text-[var(--body)]'
                }
              >
                {item.label}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-[var(--hairline)] px-2.5 py-2">
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--mute)]">Theme</span>
            <span className="flex gap-0.5 rounded-full border border-[var(--hairline)] bg-[var(--canvas)] p-0.5">
              <Sun size={9} className="text-[var(--mute)]" />
              <Moon size={9} className="text-[var(--mute)]" />
            </span>
          </div>
        </div>

        {/* Content: the shared header row, then the KPI band every Overview
            loads into, with the credit meter that reads at a glance. */}
        <div className="min-w-0 grow">
          <div className="flex h-10 items-center justify-between gap-2 border-b border-[var(--hairline)] px-3.5">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Overview
            </span>
            <span
              aria-hidden
              className="h-4 w-4 rounded-full border border-[var(--hairline)] bg-[var(--canvas-3)]"
            />
          </div>
          <div className="p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-[15px] font-semibold tracking-[-0.02em] text-[var(--ink-strong)]">
                Pro plan
              </span>
              <span className="rounded-full border border-[var(--hairline)] bg-[var(--canvas)] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--mute)]">
                30,988 / 50,000 cr
              </span>
            </div>
            <div
              className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--canvas-3)]"
              role="img"
              aria-label="Credit usage: thirty thousand nine hundred eighty-eight of fifty thousand"
            >
              <div className="h-full w-[62%] rounded-full bg-[var(--primary)]" />
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {steps.map((s) => (
                <span
                  key={s.label}
                  title={s.label}
                  className="rounded-full px-2 py-0.5 font-mono text-[10px]"
                  style={{ background: s.tint, color: s.ink }}
                >
                  {s.label}
                </span>
              ))}
            </div>
            <div className="mt-3 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 font-mono text-[11px] leading-[1.7] text-[var(--mute)]">
              <span className="text-[var(--primary-text)]">$ rayu</span> opens plan, credits, usage,
              keys and team.
            </div>
          </div>
        </div>
      </div>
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
      {/* The site's own glass pill bar, hosted ABOVE the console rail instead of
          being replaced by a console-only header. SiteNav carries brand,
          Models/Pricing/Docs/About, the theme toggle, the account menu and the
          Install button, so it is also the console's account surface and sign-out
          — which is why the shell needs no account menu of its own. `.rs` is
          required for its scoped stylesheet; `.rsNavHost` collapses the fixed
          bar's layout contribution. Geometry comes from the --rc-pill-* tokens in
          console.css so the bar, rail and chip strip cannot drift apart. */}
      <div className="rs rsNavHost">
        <SiteNav />
      </div>

      {/* Portals itself to <body> (the pill bar above has backdrop-filter, which
          would otherwise become its containing block). */}
      {signOutDialog}

      {/* Desktop sidebar: starts below the pill, runs to the viewport floor.
          Below 1024px the rail is replaced by the chip strip inside the content
          column, and the pill's own drawer carries the section links — this
          shell deliberately ships no second slide-over drawer. */}
      <aside
        className="rc-rail fixed bottom-0 left-0 z-30 hidden w-[264px] flex-col overflow-y-auto border-r border-[var(--hairline)] bg-[var(--canvas-soft)] lg:flex"
        style={{ top: 'var(--rc-pill-offset)' }}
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

        <main className="mx-auto w-full max-w-[1200px] grow px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
          {content}
        </main>
      </div>
    </div>
  )
}
