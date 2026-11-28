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
    <div className="min-h-[55vh] flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-2xl border border-[rgba(255,51,102,0.28)] bg-[var(--bg2)] p-8 text-center shadow-2xl space-y-4">
        <div className="w-12 h-12 rounded-xl bg-[rgba(255,51,102,0.1)] border border-[rgba(255,51,102,0.3)] flex items-center justify-center mx-auto text-[var(--red)]">
          <ShieldAlert size={24} />
        </div>
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-[var(--red)]">
            <Lock size={12} />
            PERMISSION REQUIRED
          </span>
          <h2 className="text-xl font-bold text-white mt-2 mb-1 font-sans">
            Access Restricted
          </h2>
          <p className="text-sm text-[var(--muted)] m-0 leading-relaxed">
            Your current role (<span className="text-white font-medium">{adminRoleName}</span>) does not include{' '}
            <code className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-xs font-mono text-slate-200">
              {permission}
            </code>
            . Ask the Super Admin if you need access to this area.
          </p>
        </div>
      </div>
    </div>
  )
}
