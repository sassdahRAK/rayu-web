'use client'

import React from 'react'
import { ShieldAlert, Lock } from 'lucide-react'
import { useAdmin } from '@/app/admin/AdminProvider'

/**
 * UI permission gate backed by live `/me` RBAC claims from `AdminProvider`.
 *
 * - Default mode (`silent = false`): renders a crisp "Restricted Permission"
 *   panel when the signed-in admin lacks `permission` (for page-level gating).
 * - Inline mode (`silent = true`): renders nothing (or `fallback`) when the
 *   admin lacks `permission` (for hiding Edit/Delete/Create action buttons).
 */
export function RequirePermission({
  permission,
  silent = false,
  fallback = null,
  children,
}: {
  permission: string
  silent?: boolean
  fallback?: React.ReactNode
  children: React.ReactNode
}) {
  const { can, adminRoleName } = useAdmin()

  if (can(permission)) {
    return <>{children}</>
  }

  if (silent) {
    return <>{fallback}</>
  }

  return (
    <div className="flex items-center justify-center" style={{ minHeight: '55vh', padding: '1rem' }}>
      <div className="au-gate-card">
        <div className="au-gate-icon danger">
          <ShieldAlert size={22} aria-hidden="true" />
        </div>
        <span className="au-gate-label danger">
          <Lock size={12} aria-hidden="true" />
          <span>Permission required</span>
        </span>
        <h2 className="au-gate-title">Access Restricted</h2>
        <p className="au-gate-copy">
          Your current role (<span className="font-semibold text-[var(--ink)]">{adminRoleName}</span>)
          does not include{' '}
          <code
            className="au-mono"
            style={{
              padding: '1px 6px',
              borderRadius: 6,
              background: 'var(--fill-2)',
              border: '1px solid var(--hairline)',
              fontSize: 12,
            }}
          >
            {permission}
          </code>
          . Ask the Super Admin if you need access to this area.
        </p>
        <div className="au-gate-trace" aria-hidden="true" />
      </div>
    </div>
  )
}
