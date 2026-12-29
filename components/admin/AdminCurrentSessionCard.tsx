'use client'

import { useEffect, useRef } from 'react'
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
    <div className={`au-session-card${compact ? ' compact' : ''}`}>
      <div className="au-session-head">
        <div className="au-session-id">
          <div className="au-session-icon" aria-hidden="true">
            <AdminDeviceIcon deviceType={session.deviceType} size={17} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="au-row" style={{ gap: 8 }}>
              <span className="au-session-title">Your Current Signed-In Session</span>
              <Badge tone="active" dot>
                Online · This Device
              </Badge>
              <Badge tone={roleTone}>
                {session.isSuperAdmin ? (
                  <Crown size={11} aria-hidden="true" />
                ) : (
                  <ShieldCheck size={11} aria-hidden="true" />
                )}
                <span>{session.roleName ?? (session.isSuperAdmin ? 'Super Admin' : 'Admin')}</span>
              </Badge>
            </div>
            <div className="au-session-sub">
              {session.email ?? `user#${session.userId}`} · Single-session lock active (new login on
              another device signs this device out)
            </div>
          </div>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="au-btn au-btn-sm"
          >
            <RefreshCw size={12} className={refreshing ? 'animate-spin' : ''} aria-hidden="true" />
            <span>Sync</span>
          </button>
        )}
      </div>

      <div className="au-session-grid">
        <div className="au-session-tile">
          <div className="au-session-tile-label">
            <Globe size={11} className="text-[var(--info)]" aria-hidden="true" />
            <span>IP Address</span>
          </div>
          <div className="au-session-tile-value">{currentIp}</div>
          {ipChanged && (
            <div className="au-session-tile-note text-[var(--warn)]">
              Sign-in IP: {session.ip}
            </div>
          )}
        </div>

        <div className="au-session-tile">
          <div className="au-session-tile-label">
            <AdminDeviceIcon
              deviceType={session.deviceType}
              size={11}
              className="text-[var(--ok)]"
            />
            <span>Device &amp; Browser</span>
          </div>
          <div className="au-session-tile-value">
            {session.deviceLabel || browserSummary || 'Unknown client'}
          </div>
          <div className="au-session-tile-note">
            {browserSummary || session.deviceType}
            {session.twoFactorLinked ? ' · Telegram 2FA' : ''}
          </div>
        </div>

        <div className="au-session-tile">
          <div className="au-session-tile-label">
            <Clock size={11} className="text-[var(--action-text)]" aria-hidden="true" />
            <span>Signed In &amp; Activity</span>
          </div>
          <div className="au-session-tile-value">
            Signed in: {fmtDateTime(session.createdAt)}
          </div>
          <div className="au-session-tile-note">
            Last active: {fmtDateTime(session.lastActiveAt)}
          </div>
        </div>

        <div className="au-session-tile">
          <div className="au-session-tile-label">
            <span>Session ID &amp; Expiry</span>
          </div>
          <div className="au-session-tile-value" title={session.id}>
            {session.id.slice(0, 8)}…{session.id.slice(-4)}
          </div>
          <div className="au-session-tile-note">
            Expires: {fmtDateTime(session.expiresAt)}
          </div>
        </div>
      </div>

      {session.userAgent && (
        <div className="au-session-ua" title={session.userAgent}>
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
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!open) return
    const opener = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusables = () =>
      Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((el) => el.getClientRects().length > 0)

    focusables()[0]?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = focusables()
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const activeEl = document.activeElement
      if (!panelRef.current?.contains(activeEl)) {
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
  }, [open])

  if (!open) return null

  return (
    <div
      className="au-modal-overlay"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={panelRef}
        className="au-modal-card"
        style={{ maxWidth: 760 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-session-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="au-modal-head">
          <div>
            <h3 id="admin-session-modal-title" className="au-modal-title">
              Active Device &amp; Session Details
            </h3>
            <p className="au-modal-sub">
              Live connection telemetry for your current administrator login.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="au-icon-btn"
            aria-label="Close session details"
          >
            <X size={16} />
          </button>
        </div>

        <div>
          {session ? (
            <AdminCurrentSessionCard
              session={session}
              onRefresh={onRefresh}
              refreshing={refreshing}
              compact
            />
          ) : (
            <div className="au-empty">
              Session telemetry not yet loaded — click Refresh Session below.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
