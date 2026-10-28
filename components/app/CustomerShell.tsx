'use client'

/**
 * Persistent app shell for the authenticated area (app/(app)).
 *
 * DESIGN.md hairline language: 248px sidebar on `--canvas-soft` with a
 * `--hairline` right border, a sticky 56px blurred topbar, no marketing chrome.
 * Desktop (>=1024px) shows the sidebar fixed; below that it is a slide-over
 * drawer opened from the topbar hamburger.
 *
 * Auth gating lives here (not in each page): the shell renders a skeleton
 * while the session resolves, a "Sign in to continue" surface when there is
 * no token, and an error surface when the Rayu exchange failed. It never
 * auto-redirects — /sign-in always returns to /dashboard, and an automatic
 * redirect here would loop.
 */
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Activity,
  BookOpen,
  CreditCard,
  Cpu,
  Gift,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { useCustomer } from '@/lib/useCustomer'
import { homeLink } from '@/lib/homeNavigation'
import { Skeleton, Surface } from './ui'

type IconType = ComponentType<{ size?: number | string; className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>

interface NavItem {
  label: string
  href: string
  icon: IconType
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Workspace',
    items: [
      { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
      { label: 'Usage', href: '/dashboard/usage', icon: Activity },
      { label: 'Credits', href: '/dashboard/credits', icon: Wallet },
      { label: 'Plan', href: '/dashboard/plan', icon: CreditCard },
    ],
  },
  {
    title: 'Develop',
    items: [
      { label: 'API Keys', href: '/dashboard/api-keys', icon: KeyRound },
      { label: 'Models', href: '/dashboard/models', icon: Cpu },
      { label: 'Referrals', href: '/dashboard/referrals', icon: Gift },
    ],
  },
  {
    title: 'Organization',
    items: [{ label: 'Team', href: '/dashboard/team', icon: Users }],
  },
  {
    title: 'Account',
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

function displayName(me: { displayName: string | null; email: string | null } | null): string {
  return me?.displayName || me?.email || 'Account'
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
    <nav className="flex flex-col gap-5 px-3 py-4" aria-label="Dashboard">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          <div className="px-3 pb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--mute)]">
            {group.title}
          </div>
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href)
              const Icon = item.icon
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={
                      active
                        ? 'flex items-center gap-2.5 rounded-md border-l-2 border-[var(--primary)] bg-[rgba(0,217,146,0.08)] px-3 py-2 text-sm font-medium text-[var(--ink-strong)]'
                        : 'flex items-center gap-2.5 rounded-md border-l-2 border-transparent px-3 py-2 text-sm text-[var(--mute)] transition-colors hover:bg-[var(--canvas-3)] hover:text-[var(--body)]'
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

/* ---------------------------------------------------------------- sidebar */

function SidebarFooter({
  me,
  onSignOut,
}: {
  me: { displayName: string | null; email: string | null } | null
  onSignOut: () => void
}) {
  const name = displayName(me)
  const initial = name.charAt(0).toUpperCase()
  return (
    <div className="mt-auto border-t border-[var(--hairline)] px-4 py-4">
      <div className="flex items-center gap-3">
        <div
          aria-hidden
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--canvas-3)] font-mono text-sm font-semibold text-[var(--primary)]"
        >
          {initial}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-[var(--ink)]">{name}</div>
          {me?.email ? (
            <div className="truncate text-xs text-[var(--mute)]">{me.email}</div>
          ) : null}
        </div>
      </div>
      <button
        type="button"
        onClick={onSignOut}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-[var(--hairline)] px-3 py-2 text-xs font-medium text-[var(--mute)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink)]"
      >
        <LogOut size={14} aria-hidden />
        Sign out
      </button>
    </div>
  )
}

function BrandMark() {
  return (
    <Link href={homeLink()} aria-label="Rayu home" className="block px-5 pb-2 pt-6">
      <div className="font-display text-lg font-bold tracking-[0.35em] text-[var(--ink-strong)]">
        RAYU
      </div>
      <div className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--mute)]">
        Console
      </div>
    </Link>
  )
}

/* ------------------------------------------------------------------ gating */

function ShellSkeleton() {
  return (
    <div className="flex min-h-screen">
      <div className="hidden w-[248px] shrink-0 flex-col gap-3 border-r border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 lg:flex">
        <Skeleton h={24} w={100} />
        <div className="pt-6">
          <Skeleton h={16} className="mb-4" />
        </div>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} h={32} className="mb-2" />
        ))}
      </div>
      <div className="flex-1">
        <div className="border-b border-[var(--hairline)] p-4">
          <Skeleton h={18} w={140} />
        </div>
        <div className="mx-auto max-w-[1200px] space-y-4 p-8">
          <Skeleton h={32} w={260} />
          <Skeleton h={120} />
          <Skeleton h={120} />
        </div>
      </div>
    </div>
  )
}

const linkButtonClass =
  'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--canvas)] transition-colors hover:bg-[var(--primary-soft)]'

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
    <div className="flex min-h-screen items-center justify-center p-6">
      <Surface className="w-full max-w-md text-center" padded>
        <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--mute)]">
          {detail ?? 'Rayu Console'}
        </div>
        <h1 className="mt-2 font-display text-xl font-semibold text-[var(--ink-strong)]">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--body)]">{body}</p>
        <div className="mt-6">
          <Link href="/sign-in" className={linkButtonClass}>
            Sign in to continue
          </Link>
        </div>
      </Surface>
    </div>
  )
}

/* -------------------------------------------------------------------- shell */

export default function CustomerShell({ children }: { children: ReactNode }) {
  const { token, me, ready, authError, logout } = useCustomer()
  const pathname = usePathname()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Close the drawer on any route change.
  useEffect(() => {
    setDrawerOpen(false)
    setMenuOpen(false)
  }, [pathname])

  // Escape closes drawer and user menu; also lock body scroll while the drawer is open.
  useEffect(() => {
    if (!drawerOpen && !menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false)
        setMenuOpen(false)
      }
    }
    document.addEventListener('keydown', onKey)
    if (drawerOpen) {
      const prev = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.removeEventListener('keydown', onKey)
        document.body.style.overflow = prev
      }
    }
    return () => document.removeEventListener('keydown', onKey)
  }, [drawerOpen, menuOpen])

  if (!ready) return <ShellSkeleton />

  if (authError) {
    return (
      <Gate
        title="Sign-in problem"
        body={authError}
        detail="Authentication error"
      />
    )
  }

  if (!token) {
    return (
      <Gate
        title="Sign in to continue"
        body="The console shows your usage, credits, plan, API keys, and team. Nothing here loads until you have a Rayu session."
      />
    )
  }

  const section = activeLabel(pathname)

  return (
    <div className="relative z-[1] min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col overflow-y-auto border-r border-[var(--hairline)] bg-[var(--canvas-soft)] lg:flex">
        <BrandMark />
        <NavList pathname={pathname} />
        <SidebarFooter me={me} onSignOut={logout} />
      </aside>

      {/* Mobile drawer + overlay */}
      <div
        aria-hidden={!drawerOpen}
        onClick={() => setDrawerOpen(false)}
        className={
          drawerOpen
            ? 'fixed inset-0 z-40 bg-[rgba(0,0,0,0.6)] lg:hidden'
            : 'pointer-events-none fixed inset-0 z-40 bg-[rgba(0,0,0,0.6)] opacity-0 transition-opacity lg:hidden'
        }
      />
      <aside
        aria-label="Dashboard navigation"
        className={
          drawerOpen
            ? 'fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col overflow-y-auto border-r border-[var(--hairline)] bg-[var(--canvas-soft)] transition-transform lg:hidden'
            : 'fixed inset-y-0 left-0 z-50 flex w-[248px] -translate-x-full flex-col overflow-y-auto border-r border-[var(--hairline)] bg-[var(--canvas-soft)] transition-transform lg:hidden'
        }
      >
        <div className="flex items-center justify-between pr-3">
          <BrandMark />
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setDrawerOpen(false)}
            className="rounded-md p-2 text-[var(--mute)] transition-colors hover:bg-[var(--canvas-3)] hover:text-[var(--ink)]"
          >
            <X size={18} aria-hidden />
          </button>
        </div>
        <NavList pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
        <SidebarFooter me={me} onSignOut={logout} />
      </aside>

      {/* Main column */}
      <div className="flex min-h-screen flex-col lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between border-b border-[var(--hairline)] bg-[rgba(16,16,16,0.85)] px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setDrawerOpen(true)}
              className="rounded-md p-2 text-[var(--body)] transition-colors hover:bg-[var(--canvas-3)] hover:text-[var(--ink-strong)] lg:hidden"
            >
              <Menu size={18} aria-hidden />
            </button>
            <div className="truncate font-display text-sm font-semibold text-[var(--ink)]">
              {section}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <Link
              href="/docs"
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--mute)] transition-colors hover:bg-[var(--canvas-3)] hover:text-[var(--body)]"
            >
              <BookOpen size={14} aria-hidden />
              <span className="hidden sm:inline">Docs</span>
            </Link>
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-[var(--canvas-3)]"
              >
                <span
                  aria-hidden
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--canvas-3)] font-mono text-xs font-semibold text-[var(--primary)]"
                >
                  {displayName(me).charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-[160px] truncate text-xs font-medium text-[var(--ink)] sm:inline">
                  {displayName(me)}
                </span>
              </button>
              {menuOpen ? (
                <>
                  {/* click-away layer */}
                  <div className="fixed inset-0 z-10" aria-hidden onClick={() => setMenuOpen(false)} />
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-20 mt-1 w-56 rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-1"
                  >
                    <div className="px-3 py-2">
                      <div className="truncate text-sm font-medium text-[var(--ink)]">
                        {displayName(me)}
                      </div>
                      {me?.email ? (
                        <div className="truncate text-xs text-[var(--mute)]">{me.email}</div>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        logout()
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-[var(--mute)] transition-colors hover:bg-[var(--canvas-3)] hover:text-[var(--ink)]"
                    >
                      <LogOut size={14} aria-hidden />
                      Sign out
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] grow px-6 pb-16 pt-8">{children}</main>
      </div>
    </div>
  )
}
