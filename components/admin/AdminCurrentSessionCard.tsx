'use client'

import {
  Badge,
  fmtDateTime,
  type BadgeTone,
} from '@/components/admin/ui'
import type { AdminSessionInfo } from '@/app/admin/AdminProvider'
import {
  Clock,
  Crown,
  Globe,
  Laptop,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react'

export function AdminDeviceIcon({
  deviceType,
  size = 14,
  className = '',
}: {
  deviceType?: string | null
  size?: number
  className?: string
}) {
  switch (deviceType) {
    case 'mobile':
      return <Smartphone size={size} className={className} />
    case 'tablet':
      return <Tablet size={size} className={className} />
    case 'desktop':
      return <Monitor size={size} className={className} />
    default:
      return <Laptop size={size} className={className} />
  }
}

export function AdminCurrentSessionCard({
  session,
  onRefresh,
  refreshing = false,
  compact = false,
}: {
  session: AdminSessionInfo | null
  onRefresh?: () => void
  refreshing?: boolean
  compact?: boolean
}) {
  if (!session) {
    return null
  }

  const currentIp = session.lastIp ?? session.ip ?? 'Unavailable'
  const ipChanged = Boolean(session.ip && session.lastIp && session.ip !== session.lastIp)
  const browserSummary = [
    session.browserName
      ? `${session.browserName}${session.browserVersion ? ` ${session.browserVersion.split('.')[0]}` : ''}`
      : null,
    session.osName
      ? `${session.osName}${session.osVersion ? ` ${session.osVersion}` : ''}`
      : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const roleTone: BadgeTone = session.isSuperAdmin ? 'warn' : 'info'

  return (
    <div
      className={`rounded-2xl border border-[rgba(137,94,246,0.22)] bg-gradient-to-br from-[rgba(137,94,246,0.06)] via-[var(--bg2)] to-[var(--bg2)] ${
        compact ? 'p-4' : 'p-5'
      }`}
    >
      <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[rgba(137,94,246,0.12)] border border-[rgba(137,94,246,0.28)] flex items-center justify-center text-[var(--green)] shrink-0">
            <AdminDeviceIcon deviceType={session.deviceType} size={17} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-white font-sans">
                Your Current Signed-In Session
              </span>
              <Badge tone="active">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)] animate-pulse" />
                <span>Online · This Device</span>
              </Badge>
              <Badge tone={roleTone}>
                {session.isSuperAdmin ? <Crown size={11} /> : <ShieldCheck size={11} />}
                <span>{session.roleName ?? (session.isSuperAdmin ? 'Super Admin' : 'Admin')}</span>
              </Badge>
            </div>
            <div className="text-xs font-mono text-[var(--muted)] mt-0.5 truncate">
              {session.email ?? `user#${session.userId}`} · Single-session lock active (new login on another device signs this device out)
            </div>
          </div>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="btn-ghost inline-flex items-center gap-1.5 text-xs font-mono shrink-0"
          >
            <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} />
            <span>Sync</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl bg-white/[0.03] border border-white/8 p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] mb-1 flex items-center gap-1.5">
            <Globe size={11} className="text-sky-400" />
            <span>IP Address</span>
          </div>
          <div className="font-mono font-semibold text-white break-all">{currentIp}</div>
          {ipChanged && (
            <div className="font-mono text-[10px] text-amber-300 mt-0.5">
              Sign-in IP: {session.ip}
            </div>
          )}
        </div>

        <div className="rounded-xl bg-white/[0.03] border border-white/8 p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] mb-1 flex items-center gap-1.5">
            <AdminDeviceIcon deviceType={session.deviceType} size={11} className="text-emerald-400" />
            <span>Device &amp; Browser</span>
          </div>
          <div className="font-mono font-semibold text-white truncate">
            {session.deviceLabel || browserSummary || 'Unknown client'}
          </div>
          <div className="font-mono text-[10px] text-[var(--muted)] mt-0.5 truncate">
            {browserSummary || session.deviceType}
            {session.twoFactorLinked ? ' · Telegram 2FA' : ''}
          </div>
        </div>

        <div className="rounded-xl bg-white/[0.03] border border-white/8 p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] mb-1 flex items-center gap-1.5">
            <Clock size={11} className="text-purple-400" />
            <span>Signed In &amp; Activity</span>
          </div>
          <div className="font-mono text-white">
            Signed in: {fmtDateTime(session.createdAt)}
          </div>
          <div className="font-mono text-[10px] text-[var(--muted)] mt-0.5">
            Last active: {fmtDateTime(session.lastActiveAt)}
          </div>
        </div>

        <div className="rounded-xl bg-white/[0.03] border border-white/8 p-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted)] mb-1">
            Session ID &amp; Expiry
          </div>
          <div className="font-mono text-white truncate" title={session.id}>
            {session.id.slice(0, 8)}…{session.id.slice(-4)}
          </div>
          <div className="font-mono text-[10px] text-[var(--muted)] mt-0.5">
            Expires: {fmtDateTime(session.expiresAt)}
          </div>
        </div>
      </div>

      {session.userAgent && (
        <div className="mt-2.5 px-3 py-2 rounded-lg bg-black/25 border border-white/5 text-[11px] font-mono text-[var(--muted)] truncate" title={session.userAgent}>
          UA: {session.userAgent}
        </div>
      )}
    </div>
  )
}

export function AdminCurrentSessionModal({
  open,
  session,
  onClose,
  onRefresh,
  refreshing,
}: {
  open: boolean
  session: AdminSessionInfo | null
  onClose: () => void
  onRefresh: () => void
  refreshing: boolean
}) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl border border-[var(--border-bright)] bg-[var(--bg2)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border)] bg-white/[0.02]">
          <div>
            <h3 className="m-0 text-sm font-bold text-white font-sans">
              Active Device &amp; Session Details
            </h3>
            <p className="m-0 mt-0.5 text-xs text-[var(--muted)] font-sans">
              Live connection telemetry for your current administrator login.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5">
          {session ? (
            <AdminCurrentSessionCard
              session={session}
              onRefresh={onRefresh}
              refreshing={refreshing}
              compact
            />
          ) : (
            <div className="text-xs font-mono text-[var(--muted)] py-6 text-center">
              Session telemetry not yet loaded — click Refresh Session below.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
