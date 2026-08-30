'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAdmin } from './AdminProvider'

// All paths are the REAL /admin/* URLs. On admin.rayucode.com the proxy
// rewrites "/" → "/admin" so usePathname() reports /admin/* — matching these
// keeps the active highlight correct and client-side nav consistent with the
// links used inside pages (/admin/users/:id etc).
const NAV = [
  { href: '/admin', label: 'Overview', icon: '◎', exact: true },
  { href: '/admin/analytics', label: 'Analytics', icon: '📈' },
  { href: '/admin/users', label: 'Users', icon: '👥' },
  { href: '/admin/organizations', label: 'Teams', icon: '🏢' },
  { href: '/admin/plans', label: 'Plans & Credits', icon: '🎚' },
  { href: '/admin/promo-codes', label: 'Promo Codes', icon: '🏷' },
  { href: '/admin/referrals', label: 'Referrals', icon: '🎁' },
  { href: '/admin/providers', label: 'Providers', icon: '🔌' },
  { href: '/admin/model-order', label: 'Model Order', icon: '⇅' },
  { href: '/admin/payments', label: 'Payments', icon: '💰' },
  // Billing integrity, the stuck-event queue, and manual credit adjustment. Placed
  // next to Payments because an operator investigating a charge needs both.
  { href: '/admin/billing', label: 'Billing Ops', icon: '⚖' },
  { href: '/admin/audit', label: 'Audit Trail', icon: '🧾' },
  { href: '/admin/feedback', label: 'Feedback', icon: '✉' },
]

function isActive(pathname: string, href: string, exact?: boolean): boolean {
  if (exact) return pathname === href
  return pathname === href || pathname.startsWith(href + '/')
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { ready, forbidden, error, me, token, logout } = useAdmin()
  const pathname = usePathname()

  if (!ready) {
    return (
      <div className="container" style={{ maxWidth: 560, paddingTop: '4rem' }}>
        <span className="section-eyebrow">SYSTEM ACCESS</span>
        <h1 style={{ marginTop: '0.5rem' }}>Loading…</h1>
        <p style={{ opacity: 0.6 }}>Authorizing your admin session.</p>
      </div>
    )
  }

  if (forbidden) {
    return (
      <div className="container" style={{ maxWidth: 560, paddingTop: '4rem' }}>
        <span className="section-eyebrow" style={{ color: 'var(--red)' }}>ACCESS DENIED</span>
        <h1 style={{ marginTop: '0.5rem' }}>Permission Denied</h1>
        <p style={{ color: 'var(--red)', opacity: 0.85 }}>
          Your account does not have administrator access.
        </p>
        <button onClick={logout} className="btn-ghost" style={{ marginTop: '1rem' }}>
          Sign out
        </button>
      </div>
    )
  }

  if (error && !token) {
    return (
      <div className="container" style={{ maxWidth: 560, paddingTop: '4rem' }}>
        <span className="section-eyebrow">SYSTEM ACCESS</span>
        <h1 style={{ marginTop: '0.5rem' }}>Connection error</h1>
        <p style={{ color: 'var(--red)' }}>{error}</p>
        <button onClick={logout} className="btn-ghost" style={{ marginTop: '1rem' }}>
          Back to login
        </button>
      </div>
    )
  }

  // Not authenticated — AdminProvider will redirect to /sign-in
  if (!token || !me) return null

  const active = NAV.find((n) => isActive(pathname, n.href, n.exact))

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-title">Control Room</div>
        <ul className="admin-nav">
          {NAV.map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                className={`admin-nav-link${isActive(pathname, n.href, n.exact) ? ' active' : ''}`}
              >
                <span className="admin-nav-ico">{n.icon}</span>
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      </aside>
      <div className="admin-main">
        <div className="admin-topbar">
          <h1>{active?.label ?? 'Admin'}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ opacity: 0.6, fontSize: '0.85rem' }}>{me.email ?? ''}</span>
            <button
              onClick={logout}
              className="admin-nav-link"
              style={{ opacity: 0.7, background: 'none', border: 'none', cursor: 'pointer' }}
            >
              Logout
            </button>
          </div>
        </div>
        <div className="admin-content">{children}</div>
      </div>
    </div>
  )
}
