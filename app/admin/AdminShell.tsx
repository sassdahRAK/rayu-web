'use client'

import { useEffect, useState } from 'react'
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

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)]">
        <div className="w-full max-w-md p-8 rounded-2xl bg-[var(--bg2)] border border-[var(--border)] text-center shadow-2xl">
          <div className="w-12 h-12 rounded-xl bg-[rgba(137,94,246,0.08)] border border-[rgba(137,94,246,0.25)] flex items-center justify-center mx-auto mb-4 text-[var(--green)]">
            <Loader2 size={24} className="animate-spin" />
          </div>
          <span className="text-xs font-mono uppercase tracking-widest text-[var(--green)]">
            AUTHORIZING SESSION
          </span>
          <h2 className="text-xl font-bold text-white mt-2 mb-2 font-sans">Connecting to Control Room</h2>
          <p className="text-sm text-[var(--muted)] m-0">Verifying administrative privilege tokens…</p>
        </div>
      </div>
    )
  }

  if (forbidden) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)]">
        <div className="w-full max-w-md p-8 rounded-2xl bg-[var(--bg2)] border border-[rgba(255,51,102,0.3)] text-center shadow-2xl">
          <div className="w-12 h-12 rounded-xl bg-[rgba(255,51,102,0.1)] border border-[rgba(255,51,102,0.3)] flex items-center justify-center mx-auto mb-4 text-[var(--red)]">
            <AlertTriangle size={24} />
          </div>
          <span className="text-xs font-mono uppercase tracking-widest text-[var(--red)]">
            ACCESS RESTRICTED
          </span>
          <h2 className="text-xl font-bold text-white mt-2 mb-2 font-sans">Permission Denied</h2>
          <p className="text-sm text-[var(--muted)] mb-6">
            Your account does not possess authorized administrator privileges to access this system.
          </p>
          <button
            onClick={() => logout()}
            className="w-full py-2.5 px-4 rounded-lg bg-white/5 hover:bg-white/10 text-white font-medium border border-[var(--border)] transition-colors text-sm"
          >
            Sign out &amp; Switch Account
          </button>
        </div>
      </div>
    )
  }

  if (error && !token) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)]">
        <div className="w-full max-w-md p-8 rounded-2xl bg-[var(--bg2)] border border-[rgba(255,189,46,0.3)] text-center shadow-2xl">
          <div className="w-12 h-12 rounded-xl bg-[rgba(255,189,46,0.1)] border border-[rgba(255,189,46,0.3)] flex items-center justify-center mx-auto mb-4 text-[#ffbd2e]">
            <AlertTriangle size={24} />
          </div>
          <span className="text-xs font-mono uppercase tracking-widest text-[#ffbd2e]">
            SYSTEM CONNECTION ERROR
          </span>
          <h2 className="text-xl font-bold text-white mt-2 mb-2 font-sans">Unable to Connect</h2>
          <p className="text-sm text-[var(--red)] mb-6 font-mono">{error}</p>
          <button
            onClick={() => logout()}
            className="w-full py-2.5 px-4 rounded-lg bg-white/5 hover:bg-white/10 text-white font-medium border border-[var(--border)] transition-colors text-sm"
          >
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

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        {/* Brand header */}
        <div className="flex items-center justify-between gap-3 px-2 py-1 mb-4 border-b border-[var(--border)] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[rgba(137,94,246,0.12)] border border-[rgba(137,94,246,0.25)] flex items-center justify-center text-[var(--green)] font-mono font-bold text-sm shadow-[0_0_12px_rgba(137,94,246,0.2)]">
              R
            </div>
            <div>
              <div className="font-bold text-sm tracking-wide text-white leading-tight font-sans flex items-center gap-1.5">
                RAYU <span className="text-[var(--green)] text-[10px] font-mono px-1.5 py-0.2 rounded bg-[rgba(137,94,246,0.1)] border border-[rgba(137,94,246,0.2)]">CORE</span>
              </div>
              <div className="text-[10px] text-[var(--muted)] font-mono tracking-wider">COMMAND CENTER</div>
            </div>
          </div>
          <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[rgba(137,94,246,0.08)] border border-[rgba(137,94,246,0.2)] text-[var(--green)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)] animate-pulse" />
            LIVE
          </span>
        </div>

        {/* Grouped navigation (permission-filtered) */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {visibleGroups.map((group) => (
            <div key={group.section}>
              <div className="admin-nav-group-title">{group.section}</div>
              <ul className="admin-nav">
                {group.items.map((n) => {
                  const Icon = n.icon
                  const activeItem = isActive(pathname, n.href, n.exact)
                  return (
                    <li key={n.href}>
                      <Link
                        href={n.href}
                        className={`admin-nav-link${activeItem ? ' active' : ''}`}
                      >
                        <span className="admin-nav-ico">
                          <Icon size={16} />
                        </span>
                        <span>{n.label}</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>

        {/* User profile footer */}
        <div className="mt-auto pt-3 border-t border-[var(--border)] px-0.5">
          <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white/[0.02] border border-white/5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--green-glow)] to-white/5 border border-[var(--border-bright)] flex items-center justify-center text-xs font-bold text-[var(--green)] shrink-0 font-mono">
                {(me.displayName?.[0] || me.email?.[0] || 'A').toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate font-sans flex items-center gap-1.5">
                  <span className="truncate">{me.displayName || me.email?.split('@')[0]}</span>
                </div>
                <div className="text-[10px] text-[var(--muted)] font-mono truncate">
                  {me.email}
                </div>
                <div className="mt-1">
                  <span
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold uppercase tracking-wider border ${
                      isSuperAdmin
                        ? 'bg-[rgba(255,189,46,0.12)] text-[#ffbd2e] border-[rgba(255,189,46,0.3)]'
                        : 'bg-[rgba(54,197,255,0.1)] text-[#36c5ff] border-[rgba(54,197,255,0.25)]'
                    }`}
                  >
                    {isSuperAdmin && <Crown size={9} />}
                    {adminRoleName}
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => requestSignOut()}
              title="Sign out"
              className="p-1.5 rounded-md hover:bg-white/10 text-[var(--muted)] hover:text-[var(--red)] transition-colors shrink-0"
            >
              <LogOut size={15} />
            </button>
          </div>
          <div className="mt-2.5 flex items-center justify-between px-1 text-[11px] text-[var(--muted)] font-mono">
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1 hover:text-white transition-colors"
            >
              <span>Main App</span>
              <ExternalLink size={11} />
            </Link>
            <span className="text-[10px] opacity-60">ADMIN v2.0</span>
          </div>
        </div>
      </aside>

      <div className="admin-main">
        <div className="admin-topbar">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-mono text-[var(--muted)] uppercase tracking-wider">Admin</span>
            <ChevronRight size={13} className="text-[var(--muted)]" />
            <h1 className="text-base sm:text-lg font-bold text-white font-sans m-0">
              {active?.label ?? 'Dashboard'}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSessionModalOpen(true)
                setRefreshingSession(true)
                void refreshAccess().finally(() => setRefreshingSession(false))
              }}
              title="View your current signed-in device, IP address & session details"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono border border-[rgba(137,94,246,0.22)] bg-[rgba(137,94,246,0.06)] hover:bg-[rgba(137,94,246,0.12)] text-slate-200 transition-colors cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)] animate-pulse" />
              <AdminDeviceIcon deviceType={adminSession?.deviceType} size={12} className="text-[var(--green)]" />
              <span className="hidden sm:inline">{adminSession?.lastIp ?? adminSession?.ip ?? 'This Session'}</span>
            </button>
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono border ${
                isSuperAdmin
                  ? 'bg-[rgba(255,189,46,0.08)] border-[rgba(255,189,46,0.3)] text-[#ffbd2e]'
                  : 'bg-white/[0.03] border-[var(--border)] text-slate-200'
              }`}
            >
              {isSuperAdmin ? (
                <Crown size={13} className="text-[#ffbd2e]" />
              ) : (
                <ShieldCheck size={13} className="text-[var(--green)]" />
              )}
              <span>{adminRoleName.toUpperCase()}</span>
            </span>
            <button
              onClick={() => requestSignOut()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text)] bg-white/5 hover:bg-white/10 hover:text-[var(--red)] border border-[var(--border)] transition-colors"
            >
              <LogOut size={13} />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
        <div className="admin-content">
          {routePermission ? (
            <RequirePermission permission={routePermission}>
              {children}
            </RequirePermission>
          ) : (
            children
          )}
        </div>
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
