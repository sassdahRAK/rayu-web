'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAdmin } from './AdminProvider'
import { normalizeAdminPathname, toAdminHref } from './adminPath'
import {
  AdminCurrentSessionModal,
  AdminDeviceIcon,
} from '@/components/admin/AdminCurrentSessionCard'
import { RequirePermission } from '@/components/admin/RequirePermission'
import { useConfirmSignOut } from '@/components/app/ConfirmSignOut'
import {
  LayoutDashboard,
  TrendingUp,
  Coins,
  Users,
  Building2,
  Sliders,
  Tag,
  Gift,
  Cpu,
  Layers,
  ArrowUpDown,
  CreditCard,
  AudioLines,
  Video,
  Scale,
  Receipt,
  FileText,
  MessageSquare,
  Quote,
  Megaphone,
  LogOut,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  AlertTriangle,
  Loader2,
  UserCog,
  KeyRound,
  Crown,
  ScrollText,
  ClipboardCheck,
  Menu,
  X,
  Moon,
  Sun,
} from 'lucide-react'

type NavItem = {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string; size?: number }>
  permission: string
  exact?: boolean
}

type NavSection = {
  section: string
  items: NavItem[]
}

const NAV_GROUPS: NavSection[] = [
  {
    section: 'Core',
    items: [
      { href: '/admin', label: 'Overview', icon: LayoutDashboard, permission: 'overview.view', exact: true },
      { href: '/admin/analytics', label: 'Analytics', icon: TrendingUp, permission: 'analytics.view' },
      { href: '/admin/model-analytics', label: 'Model & Cost', icon: Coins, permission: 'model_analytics.view' },
      { href: '/admin/users', label: 'Users', icon: Users, permission: 'users.view' },
      { href: '/admin/organizations', label: 'Teams', icon: Building2, permission: 'organizations.view' },
    ],
  },
  {
    section: 'Monetization',
    items: [
      { href: '/admin/plans', label: 'Plans & Credits', icon: Sliders, permission: 'plans.view' },
      { href: '/admin/invoice-settings', label: 'Invoice Settings', icon: Receipt, permission: 'invoices.view' },
      { href: '/admin/invoices', label: 'Invoices', icon: Receipt, permission: 'invoices.view' },
      { href: '/admin/promo-codes', label: 'Promo Codes', icon: Tag, permission: 'promo.view' },
      { href: '/admin/referrals', label: 'Referrals', icon: Gift, permission: 'referrals.view' },
      { href: '/admin/payments', label: 'Payments', icon: CreditCard, permission: 'payments.view' },
      { href: '/admin/billing', label: 'Billing Ops', icon: Scale, permission: 'billing.view' },
    ],
  },
  {
    section: 'System',
    items: [
      { href: '/admin/providers', label: 'Providers', icon: Cpu, permission: 'providers.view' },
      { href: '/admin/models', label: 'All Models', icon: Layers, permission: 'models.view' },
      { href: '/admin/model-policies', label: 'Model Policies', icon: ScrollText, permission: 'model_policies.view' },
      { href: '/admin/model-access-requests', label: 'Access Requests', icon: ClipboardCheck, permission: 'model_access_requests.view' },
      { href: '/admin/media', label: 'Media Catalogs', icon: Video, permission: 'media.view' },
      { href: '/admin/audio', label: 'TTS & STT Models', icon: AudioLines, permission: 'media.view' },
      { href: '/admin/studio', label: 'Studio', icon: Building2, permission: 'studio.view' },
      { href: '/admin/model-order', label: 'Model Order', icon: ArrowUpDown, permission: 'models.view' },
      { href: '/admin/testimonials', label: 'Testimonials', icon: Quote, permission: 'testimonials.view' },
      { href: '/admin/pop-messages', label: 'Pop Messages', icon: Megaphone, permission: 'pop_messages.view' },
      { href: '/admin/feedback', label: 'Feedback', icon: MessageSquare, permission: 'feedback.view' },
    ],
  },
  {
    section: 'Security',
    items: [
      { href: '/admin/access-control', label: 'Access Control', icon: UserCog, permission: 'admin_staff.manage' },
      { href: '/admin/login-logs', label: 'Login Logs', icon: KeyRound, permission: 'admin_login_logs.view' },
      { href: '/admin/audit', label: 'Audit Trail', icon: FileText, permission: 'audit.view' },
    ],
  },
]

const ALL_NAV = NAV_GROUPS.flatMap((g) => g.items)

/** Extra route-to-permission bindings for pages not directly listed in the sidebar. */
const EXTRA_ROUTE_PERMISSIONS: Array<{ prefix: string; permission: string }> = [
  { prefix: '/admin/credit-settings', permission: 'plans.view' },
  { prefix: '/admin/team-plans', permission: 'plans.view' },
]

function isActive(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) return pathname === href
  return pathname === href || pathname.startsWith(href + '/')
}

function requiredPermissionForPath(pathname: string): string | null {
  const navMatch = ALL_NAV.find((n) => isActive(pathname, n.href, n.exact))
  if (navMatch) return navMatch.permission
  const extraMatch = EXTRA_ROUTE_PERMISSIONS.find((r) => isActive(pathname, r.prefix))
  return extraMatch?.permission ?? null
}

/**
 * Light/dark control sharing the site-wide `rayu-theme` key and the
 * `<html data-theme>` attribute set before paint by app/layout.tsx.
 */
function AdminThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
    setTheme(current)
  }, [])

  const next = theme === 'light' ? 'dark' : 'light'
  return (
    <button
      type="button"
      className="au-theme-toggle"
      onClick={() => {
        document.documentElement.dataset.theme = next
        try {
          localStorage.setItem('rayu-theme', next)
        } catch {
          // Private-mode storage denial: the in-page theme still applies.
        }
        setTheme(next)
      }}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
    >
      {theme === 'light' ? <Moon size={13} /> : <Sun size={13} />}
      <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
    </button>
  )
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const {
    ready,
    forbidden,
    error,
    me,
    token,
    adminSession,
    isSuperAdmin,
    adminRoleName,
    can,
    refreshAccess,
    logout,
  } = useAdmin()
  const [sessionModalOpen, setSessionModalOpen] = useState(false)
  const [refreshingSession, setRefreshingSession] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const sidebarRef = useRef<HTMLElement>(null)
  const menuBtnRef = useRef<HTMLButtonElement>(null)
  /**
   * Confirms only the VOLUNTARY sign-outs (the sidebar icon and the top-bar
   * button). The permission-denied and connection-error screens keep their
   * unconfirmed escape hatches: a user who is already locked out needs the door,
   * and a confirm there is friction on top of a failure.
   */
  const { requestSignOut, signOutDialog } = useConfirmSignOut(logout)
  const rawPathname = usePathname()
  const router = useRouter()
  const pathname = normalizeAdminPathname(rawPathname)

  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => can(item.permission)),
  })).filter((group) => group.items.length > 0)

  const firstPermittedHref = visibleGroups[0]?.items[0]?.href ?? null
  const shouldRedirectFromOverview =
    ready &&
    !forbidden &&
    Boolean(token && me) &&
    pathname === '/admin' &&
    !can('overview.view') &&
    firstPermittedHref !== null &&
    firstPermittedHref !== '/admin'

  useEffect(() => {
    if (!shouldRedirectFromOverview || !firstPermittedHref) return
    const isSubdomain =
      typeof window !== 'undefined' && window.location.hostname.startsWith('admin.')
    router.replace(toAdminHref(firstPermittedHref, isSubdomain))
  }, [shouldRedirectFromOverview, firstPermittedHref, router])

  // The drawer closes whenever navigation lands on a new route.
  useEffect(() => {
    setNavOpen(false)
  }, [pathname])

  // Mobile drawer: focus trap, Escape to close, restore focus to the opener.
  useEffect(() => {
    if (!navOpen) return
    const sidebar = sidebarRef.current
    const opener = menuBtnRef.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusables = () =>
      Array.from(
        sidebar?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [],
      ).filter((el) => el.getClientRects().length > 0)

    focusables()[0]?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setNavOpen(false)
        return
      }
      if (e.key !== 'Tab') return
      const items = focusables()
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const activeEl = document.activeElement
      if (!sidebar?.contains(activeEl)) {
        e.preventDefault()
        first.focus()
        return
      }
      if (e.shiftKey && activeEl === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && activeEl === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = previousOverflow
      opener?.focus?.()
    }
  }, [navOpen])

  if (!ready) {
    return (
      <div className="au-gate" role="status" aria-live="polite">
        <div className="au-gate-card">
          <div className="au-gate-icon">
            <Loader2 size={22} className="animate-spin" aria-hidden="true" />
          </div>
          <span className="au-gate-label">Authorizing Session</span>
          <h2 className="au-gate-title">Connecting to Control Room</h2>
          <p className="au-gate-copy">Verifying administrative privilege tokens…</p>
          <div className="au-gate-trace" aria-hidden="true" />
        </div>
      </div>
    )
  }

  if (forbidden) {
    return (
      <div className="au-gate" role="alert">
        <div className="au-gate-card">
          <div className="au-gate-icon danger">
            <AlertTriangle size={22} aria-hidden="true" />
          </div>
          <span className="au-gate-label danger">Access Restricted</span>
          <h2 className="au-gate-title">Permission Denied</h2>
          <p className="au-gate-copy">
            Your account does not possess authorized administrator privileges to access
            this system.
          </p>
          <button type="button" onClick={() => logout()} className="au-btn au-btn-primary w-full">
            Sign out &amp; Switch Account
          </button>
        </div>
      </div>
    )
  }

  if (error && !token) {
    return (
      <div className="au-gate" role="alert">
        <div className="au-gate-card">
          <div className="au-gate-icon warn">
            <AlertTriangle size={22} aria-hidden="true" />
          </div>
          <span className="au-gate-label warn">System Connection Error</span>
          <h2 className="au-gate-title">Unable to Connect</h2>
          <p className="au-gate-copy au-mono">{error}</p>
          <button type="button" onClick={() => logout()} className="au-btn w-full">
            Return to Login
          </button>
        </div>
      </div>
    )
  }

  // Not authenticated — AdminProvider will redirect to /sign-in
  if (!token || !me) return null
  if (shouldRedirectFromOverview) return null

  const active = ALL_NAV.find((n) => isActive(pathname, n.href, n.exact))
  const routePermission = requiredPermissionForPath(pathname)
  const sessionIp = adminSession?.lastIp ?? adminSession?.ip ?? 'This Session'
  const displayName = me.displayName || me.email?.split('@')[0] || 'Admin'
  const initial = (me.displayName?.[0] || me.email?.[0] || 'A').toUpperCase()

  return (
    <div className={`au-shell${navOpen ? ' nav-open' : ''}`}>
      <a href="#admin-content" className="au-skip">
        Skip to content
      </a>

      <aside id="admin-sidebar" ref={sidebarRef} className="au-sidebar" aria-label="Admin navigation">
        <div className="au-brand">
          <Link href="/admin" className="au-brand-link" aria-label="Rayu Console home">
            <span className="au-brand-mark" aria-hidden="true">
              R
            </span>
            <span className="au-brand-text">
              <span className="au-brand-word">Rayu Console</span>
              <span className="au-brand-tag">Staff control room</span>
            </span>
          </Link>
          <button
            type="button"
            className="au-icon-btn au-menu-close"
            onClick={() => setNavOpen(false)}
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="au-nav" aria-label="Staff console sections">
          {visibleGroups.map((group) => (
            <div key={group.section} className="au-nav-group">
              <div className="au-nav-group-title">{group.section}</div>
              <ul className="au-nav-list">
                {group.items.map((n) => {
                  const Icon = n.icon
                  const activeItem = isActive(pathname, n.href, n.exact)
                  return (
                    <li key={n.href}>
                      <Link
                        href={n.href}
                        className="au-nav-link"
                        aria-current={activeItem ? 'page' : undefined}
                        title={n.label}
                        onClick={() => setNavOpen(false)}
                      >
                        <span className="au-nav-icon" aria-hidden="true">
                          <Icon size={16} />
                        </span>
                        <span className="au-nav-label">{n.label}</span>
                        <span className="au-nav-dot" aria-hidden="true" />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="au-side-foot">
          <div className="au-account">
            <div className="au-avatar" aria-hidden="true">
              {initial}
            </div>
            <div className="au-account-text">
              <div className="au-account-name">{displayName}</div>
              <div className="au-account-mail">{me.email}</div>
              <div className={`au-role-chip${isSuperAdmin ? ' super' : ''}`}>
                {isSuperAdmin && <Crown size={10} aria-hidden="true" />}
                <span>{adminRoleName}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => requestSignOut()}
              title="Sign out"
              aria-label="Sign out"
              className="au-icon-btn"
            >
              <LogOut size={15} />
            </button>
          </div>
          <div className="au-side-tools">
            <AdminThemeToggle />
            <Link href="/" target="_blank" className="au-side-link">
              <span>Main App</span>
              <ExternalLink size={11} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </aside>

      <button
        type="button"
        className="au-scrim"
        aria-label="Close navigation"
        tabIndex={-1}
        onClick={() => setNavOpen(false)}
      />

      <div className="au-main">
        <header className="au-topbar">
          <div className="au-topbar-lead">
            <button
              ref={menuBtnRef}
              type="button"
              className="au-icon-btn au-menu-btn"
              onClick={() => setNavOpen(true)}
              aria-label="Open navigation"
              aria-expanded={navOpen}
              aria-controls="admin-sidebar"
            >
              <Menu size={17} />
            </button>
            <span className="au-crumb">Admin</span>
            <ChevronRight size={13} className="au-crumb-sep" aria-hidden="true" />
            <h1>{active?.label ?? 'Dashboard'}</h1>
          </div>
          <div className="au-topbar-actions">
            <button
              type="button"
              onClick={() => {
                setSessionModalOpen(true)
                setRefreshingSession(true)
                void refreshAccess().finally(() => setRefreshingSession(false))
              }}
              title="View your current signed-in device, IP address & session details"
              aria-label={`Current session — ${sessionIp}. View device and session details`}
              className="au-session-chip"
            >
              <span className="au-presence-dot" aria-hidden="true" />
              <AdminDeviceIcon
                deviceType={adminSession?.deviceType}
                size={12}
                className="text-[var(--muted)]"
              />
              <span className="au-session-ip">{sessionIp}</span>
            </button>
            <span className={`au-role-badge${isSuperAdmin ? ' super' : ''}`}>
              {isSuperAdmin ? (
                <Crown size={12} aria-hidden="true" />
              ) : (
                <ShieldCheck size={12} aria-hidden="true" />
              )}
              <span>{adminRoleName}</span>
            </span>
            <button
              type="button"
              onClick={() => requestSignOut()}
              className="au-signout-btn"
              aria-label="Sign out"
            >
              <LogOut size={13} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        <main id="admin-content" className="au-content" tabIndex={-1}>
          {routePermission ? (
            <RequirePermission permission={routePermission}>{children}</RequirePermission>
          ) : (
            children
          )}
        </main>
      </div>

      <AdminCurrentSessionModal
        open={sessionModalOpen}
        session={adminSession}
        onClose={() => setSessionModalOpen(false)}
        refreshing={refreshingSession}
        onRefresh={() => {
          setRefreshingSession(true)
          void refreshAccess().finally(() => setRefreshingSession(false))
        }}
      />
      {signOutDialog}
    </div>
  )
}
