'use client'

/**
 * Persistent app frame for the authenticated area (app/(app)).
 *
 * ONE console-native chrome: no marketing nav is mounted here. A fixed 264px
 * sidebar (lg and up) and a sticky 64px content header share a single hairline
 * grid. The sidebar brand row and the header are both exactly `h-16` with a
 * `border-b`, so the two horizontal rules meet at the vertical border instead
 * of stacking a marketing bar above a separate rail. Below 1024px the sidebar
 * is a slide-over drawer driven by the hamburger in that same header, so there
 * is one header at every breakpoint rather than two.
 *
 * DESIGN.md hairline language throughout: `--canvas-soft` panels, 1px
 * `--hairline` borders, 10px controls, one green accent. The only shadow is
 * the account dropdown (`rc-card-shadow`).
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
  BookOpen,
  ChevronDown,
  CreditCard,
  Cpu,
  Gift,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Settings,
  Sun,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { useCustomer } from '@/lib/useCustomer'
import { homeLink } from '@/lib/homeNavigation'
import { Skeleton } from './ui'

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
    items: [{ label: 'Settings', href: '/dashboard/settings', icon: Settings }],
  },
]

/** /dashboard matches exactly (else it would always be active); the rest prefix-match so children like /dashboard/team/new highlight Team. */
function isActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') return pathname === '/dashboard' || pathname === ''
  return pathname === href || pathname.startsWith(`${href}/`)
}

function activeLabel(pathname: string): string {
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (isActive(pathname, item.href)) return item.label
    }
  }
  return 'Dashboard'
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

function NavList({
  pathname,
  onNavigate,
}: {
  pathname: string
  onNavigate?: () => void
}) {
  return (
    <nav
      className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2.5 pb-4 pt-3"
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
                    onClick={onNavigate}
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
      className="sticky top-16 z-20 flex h-11 shrink-0 snap-x snap-proximity items-center gap-1.5 overflow-x-auto border-b border-[var(--hairline)] bg-[var(--canvas-soft)] px-3 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:hidden"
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

/* ------------------------------------------------------------------- brand */

function BrandRow({ trailing }: { trailing?: ReactNode }) {
  return (
    <div className="flex h-16 shrink-0 items-center gap-2 border-b border-[var(--hairline)] px-4">
      <Link href={homeLink()} aria-label="Rayu Code home" className="flex min-w-0 items-center gap-2">
        <Image
          src="/rayu-fox.png"
          width={24}
          height={24}
          alt=""
          className="block h-6 w-6 flex-none object-contain"
        />
        <span className="truncate text-[14.5px] font-semibold tracking-[-0.02em] text-[var(--ink-strong)]">
          Rayu Code
        </span>
      </Link>
      <span className="ml-auto shrink-0 rounded-full border border-[var(--hairline)] px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[var(--mute)]">
        Console
      </span>
      {trailing}
    </div>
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

/* -------------------------------------------------------------- account menu */

const ACCOUNT_LINKS: { label: string; href: string }[] = [
  { label: 'Overview', href: '/dashboard' },
  { label: 'API keys', href: '/dashboard/api-keys' },
  { label: 'Plan & billing', href: '/dashboard/plan' },
  { label: 'Settings', href: '/dashboard/settings' },
]

function AccountMenu({ me, onSignOut }: { me: Me | null; onSignOut: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
        className="flex h-9 items-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] pl-1.5 pr-2 transition-colors hover:border-[var(--hairline-soft)] hover:bg-[var(--canvas-3)]"
      >
        <Avatar me={me} />
        <span className="hidden max-w-[130px] truncate text-[12.5px] font-medium text-[var(--ink)] sm:inline">
          {displayName(me)}
        </span>
        <ChevronDown
          size={14}
          aria-hidden
          className={`text-[var(--mute)] transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open ? (
        <div
          role="menu"
          className="rc-card-shadow absolute right-0 top-[calc(100%+8px)] z-40 w-60 rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-1"
        >
          <div className="flex items-center gap-2.5 px-1.5 py-2">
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
          <div className="my-1 h-px bg-[var(--hairline)]" />
          {ACCOUNT_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex h-9 items-center rounded-[10px] px-2.5 text-[13px] text-[var(--body)] hover:bg-[var(--canvas-3)] hover:text-[var(--ink-strong)]"
            >
              {link.label}
            </Link>
          ))}
          <div className="my-1 h-px bg-[var(--hairline)]" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onSignOut()
            }}
            className="flex h-9 w-full items-center gap-2 rounded-[10px] px-2.5 text-left text-[13px] text-[var(--body)] hover:bg-[var(--canvas-3)] hover:text-[var(--ink-strong)]"
          >
            <LogOut size={14} aria-hidden />
            Sign out
          </button>
        </div>
      ) : null}
    </div>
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
}: {
  title: string
  body: string
  detail?: string
}) {
  return (
    <div className="gate relative min-h-[calc(100vh-64px)]" role="region" aria-label={title}>
      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-64px)] max-w-[880px] flex-col items-center justify-center px-6 py-20 text-center">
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
            href="/sign-in"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[var(--primary)] px-5 text-sm font-semibold text-[var(--on-primary)] shadow-[0_1px_0_rgba(255,255,255,0.22)_inset,0_10px_24px_-12px_rgba(var(--sh),0.5)] transition-colors hover:bg-[var(--primary-soft)]"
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
  const [drawerOpen, setDrawerOpen] = useState(false)

  const account: Me | null = me
    ? { displayName: me.displayName, email: me.email, avatarUrl: me.avatarUrl }
    : null

  // Close the drawer on any route change.
  useEffect(() => {
    setDrawerOpen(false)
  }, [pathname])

  // Escape closes the drawer; body scroll is locked while it is open.
  useEffect(() => {
    if (!drawerOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [drawerOpen])

  const section = activeLabel(pathname)
  /**
   * Gating only swaps the CONTENT column. The console frame is stable chrome,
   * so it renders on the server for every state instead of blinking in after
   * the session resolves.
   */
  const content = !ready ? (
    <ShellSkeleton />
  ) : authError ? (
    <Gate title="Sign-in problem" body={authError} detail="Authentication error" />
  ) : !token ? (
    <Gate
      title="Sign in to continue"
      body="The console shows your usage, credits, plan, API keys, and team. Nothing here loads until you have a Rayu session."
    />
  ) : (
    children
  )

  return (
    <div className="rc">
      {/* Desktop sidebar: one column, one hairline grid with the header below. */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col border-r border-[var(--hairline)] bg-[var(--canvas-soft)] lg:flex">
        <BrandRow />
        <NavList pathname={pathname} />
        <SidebarFooter me={account} onSignOut={logout} />
      </aside>

      {/* Mobile drawer + overlay (above the header so it stays usable). */}
      <div
        aria-hidden={!drawerOpen}
        onClick={() => setDrawerOpen(false)}
        className={
          drawerOpen
            ? 'fixed inset-0 z-[60] bg-[var(--overlay)] lg:hidden'
            : 'pointer-events-none fixed inset-0 z-[60] bg-[var(--overlay)] opacity-0 transition-opacity lg:hidden'
        }
      />
      <aside
        aria-label="Dashboard navigation"
        className={
          drawerOpen
            ? 'fixed inset-y-0 left-0 z-[60] flex w-[264px] flex-col border-r border-[var(--hairline)] bg-[var(--canvas-soft)] transition-transform lg:hidden'
            : 'fixed inset-y-0 left-0 z-[60] flex w-[264px] -translate-x-full flex-col border-r border-[var(--hairline)] bg-[var(--canvas-soft)] transition-transform lg:hidden'
        }
      >
        <BrandRow
          trailing={
            <button
              type="button"
              aria-label="Close navigation"
              onClick={() => setDrawerOpen(false)}
              className="shrink-0 rounded-[10px] p-1.5 text-[var(--body)] transition-colors hover:bg-[var(--canvas-3)] hover:text-[var(--ink-strong)]"
            >
              <X size={18} aria-hidden />
            </button>
          }
        />
        <NavList pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
        <SidebarFooter me={account} onSignOut={logout} />
      </aside>

      {/* Main column */}
      <div className="z-10 flex min-h-screen flex-col lg:pl-[264px]">
        {/* One sticky header for every breakpoint: its bottom hairline and the
            brand row's share the same 64px line. The inner row repeats main's
            max width and padding so header and page content share exact edges. */}
        <header className="sticky top-0 z-30 shrink-0 border-b border-[var(--hairline)] bg-[var(--glass-top)] backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setDrawerOpen(true)}
              className="-ml-1 shrink-0 rounded-[10px] p-2 text-[var(--body)] transition-colors hover:bg-[var(--canvas-3)] hover:text-[var(--ink-strong)] lg:hidden"
            >
              <Menu size={18} aria-hidden />
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2">
              <Link
                href="/dashboard"
                className="hidden font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)] hover:text-[var(--ink)] sm:inline"
              >
                Console
              </Link>
              <span
                aria-hidden
                className="hidden text-[var(--hairline-strong)] sm:inline"
              >
                /
              </span>
              <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
                {section}
              </span>
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
              <Link
                href="/docs"
                aria-label="Docs"
                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] px-2.5 text-[12.5px] font-medium text-[var(--body)] transition-colors hover:bg-[var(--canvas-3)] hover:text-[var(--ink-strong)]"
              >
                <BookOpen size={15} aria-hidden />
                <span className="hidden sm:inline">Docs</span>
              </Link>
              <span aria-hidden className="mx-0.5 h-5 w-px bg-[var(--hairline)]" />
              <AccountMenu me={account} onSignOut={logout} />
            </div>
          </div>
        </header>

        <MobileNavStrip pathname={pathname} />

        <main className="mx-auto w-full max-w-[1200px] grow px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
          {content}
        </main>
      </div>
    </div>
  )
}
