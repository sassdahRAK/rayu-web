'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useRouter } from 'next/navigation'
import { apiUrl } from '@/lib/config'
import {
  ADMIN_SESSION_KEY,
  isAdminRole,
  type AdminAccessSummary,
} from './sign-in/adminLoginFlow'

export interface AdminMe {
  id: number
  email: string | null
  displayName: string | null
  avatarUrl: string | null
  role: string
}

export interface AdminSessionInfo {
  id: string
  userId: number
  email: string | null
  displayName: string | null
  avatarUrl: string | null
  role: string
  isSuperAdmin: boolean
  roleSlug: string | null
  roleName: string | null
  status: string
  ip: string | null
  lastIp: string | null
  userAgent: string | null
  deviceLabel: string | null
  browserName: string | null
  browserVersion: string | null
  osName: string | null
  osVersion: string | null
  deviceType: string
  twoFactorLinked: boolean
  lastActiveAt: string
  expiresAt: string
  createdAt: string
  isCurrentSession: boolean
}

interface AdminSession {
  accessToken: string
  refreshToken: string
  expiresAt: number
  user: AdminMe
  adminAccess?: AdminAccessSummary
}

interface AdminCtx {
  ready: boolean
  forbidden: boolean
  error: string
  me: AdminMe | null
  adminAccess: AdminAccessSummary | null
  adminSession: AdminSessionInfo | null
  isSuperAdmin: boolean
  adminRoleName: string
  can: (permission: string) => boolean
  token: string | null
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  refreshAccess: () => Promise<void>
  logout: (reason?: string) => void
}

const Ctx = createContext<AdminCtx | null>(null)
const REFRESH_SKEW_MS = 60_000

class AuthHttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

function getAdminSignInUrl(reason?: string): string {
  const base =
    typeof window !== 'undefined' && window.location.hostname.startsWith('admin.')
      ? '/sign-in'
      : '/admin/sign-in'
  return reason ? `${base}?reason=${encodeURIComponent(reason)}` : base
}

function readStoredAdmin(): AdminSession | null {
  if (typeof window === 'undefined') return null
  const raw = localStorage.getItem(ADMIN_SESSION_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as AdminSession
    if (!parsed?.accessToken || !parsed?.refreshToken || !parsed?.expiresAt || !parsed?.user) {
      localStorage.removeItem(ADMIN_SESSION_KEY)
      return null
    }
    return parsed
  } catch {
    localStorage.removeItem(ADMIN_SESSION_KEY)
    return null
  }
}

function writeStoredAdmin(s: AdminSession): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(s))
}

function clearStoredAdmin(): void {
  if (typeof window === 'undefined') return
  localStorage.removeItem(ADMIN_SESSION_KEY)
}

async function refreshAdminSession(s: AdminSession): Promise<AdminSession | null> {
  try {
    const res = await fetch(apiUrl('/cli/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: s.refreshToken }),
    })
    if (!res.ok) return null
    const tokens = (await res.json()) as {
      accessToken: string
      refreshToken: string
      expiresAt: number
    }
    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      expiresAt: tokens.expiresAt,
      user: s.user,
      adminAccess: s.adminAccess,
    }
  } catch {
    return null
  }
}

export function useAdmin(): AdminCtx {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAdmin must be used within <AdminProvider>')
  return c
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const tokenRef = useRef<string | null>(null)
  tokenRef.current = token
  const [me, setMe] = useState<AdminMe | null>(null)
  const [adminAccess, setAdminAccess] = useState<AdminAccessSummary | null>(null)
  const [adminSession, setAdminSession] = useState<AdminSessionInfo | null>(null)
  const [forbidden, setForbidden] = useState(false)
  const [error] = useState('')
  const [ready, setReady] = useState(false)

  const validateToken = useCallback(
    async (
      t: string,
    ): Promise<{
      user: AdminMe
      adminAccess?: AdminAccessSummary
      adminSession?: AdminSessionInfo
    }> => {
      const res = await fetch(apiUrl('/me'), {
        headers: { Authorization: `Bearer ${t}` },
      })
      if (!res.ok) throw new AuthHttpError(res.status, `Token invalid (${res.status})`)
      const data = (await res.json()) as {
        user: AdminMe
        status: string
        adminAccess?: AdminAccessSummary
        adminSession?: AdminSessionInfo
      }
      return {
        user: data.user,
        adminAccess: data.adminAccess,
        adminSession: data.adminSession,
      }
    },
    [],
  )

  const forceSignOut = useCallback(
    (reason?: string) => {
      clearStoredAdmin()
      setToken(null)
      setMe(null)
      setAdminAccess(null)
      setAdminSession(null)
      setForbidden(false)
      router.replace(getAdminSignInUrl(reason))
    },
    [router],
  )

  const applySession = useCallback(
    async (s: AdminSession): Promise<void> => {
      try {
        const {
          user,
          adminAccess: liveAccess,
          adminSession: liveSession,
        } = await validateToken(s.accessToken)
        if (!isAdminRole(user.role)) {
          clearStoredAdmin()
          setForbidden(true)
          return
        }
        if (!liveSession) {
          forceSignOut('session_ended')
          return
        }
        const resolvedAccess: AdminAccessSummary = liveAccess ??
          s.adminAccess ?? {
            isSuperAdmin: user.role === 'superadmin',
            roleSlug: user.role === 'superadmin' ? 'superadmin' : 'viewer',
            roleName: user.role === 'superadmin' ? 'Super Admin' : 'Admin',
            permissions: [],
            twoFactorLinked: false,
            mustChangePassword: false,
          }
        const persisted: AdminSession = {
          ...s,
          user,
          adminAccess: resolvedAccess,
        }
        writeStoredAdmin(persisted)
        setToken(persisted.accessToken)
        setMe(persisted.user)
        setAdminAccess(resolvedAccess)
        setAdminSession(liveSession ?? null)
      } catch {
        // Token rejected (expired, revoked, or kicked by Super Admin) — drop it immediately.
        forceSignOut('session_ended')
      }
    },
    [validateToken, forceSignOut],
  )

  // On mount: check localStorage for existing session
  useEffect(() => {
    const stored = readStoredAdmin()
    if (!stored) {
      setReady(true)
      router.replace(getAdminSignInUrl())
      return
    }

    void (async () => {
      try {
        const live =
          stored.expiresAt - REFRESH_SKEW_MS > Date.now()
            ? stored
            : await refreshAdminSession(stored)
        if (!live) {
          forceSignOut('session_ended')
          return
        }
        await applySession(live)
      } catch {
        forceSignOut('session_ended')
      } finally {
        setReady(true)
      }
    })()
  }, [applySession, forceSignOut, router])

  // Proactive token refresh
  useEffect(() => {
    if (!token || !me) return
    const stored = readStoredAdmin()
    if (!stored) return
    const msUntilRefresh = stored.expiresAt - Date.now() - REFRESH_SKEW_MS
    if (msUntilRefresh <= 0) return
    const id = setTimeout(() => {
      void (async () => {
        const refreshed = await refreshAdminSession(stored)
        if (!refreshed) {
          forceSignOut('session_ended')
          return
        }
        await applySession(refreshed)
      })()
    }, msUntilRefresh)
    return () => clearTimeout(id)
  }, [token, me, applySession, forceSignOut])

  const logout = useCallback(
    (reason?: string) => {
      const currentToken = tokenRef.current
      if (currentToken && reason !== 'session_ended') {
        void fetch(apiUrl('/admin-login/logout'), {
          method: 'POST',
          headers: { Authorization: `Bearer ${currentToken}` },
          keepalive: true,
        }).catch(() => undefined)
      }
      forceSignOut(reason)
    },
    [forceSignOut],
  )

  const lastForbiddenSyncRef = useRef<number>(0)
  const lastSessionCheckRef = useRef<number>(0)

  const refreshAccess = useCallback(async () => {
    const t = tokenRef.current
    if (!t) return
    try {
      lastSessionCheckRef.current = Date.now()
      const {
        user,
        adminAccess: liveAccess,
        adminSession: liveSession,
      } = await validateToken(t)
      if (!isAdminRole(user.role) || !liveSession) {
        forceSignOut('session_ended')
        return
      }
      setMe(user)
      setAdminSession(liveSession)
      if (liveAccess) {
        setAdminAccess(liveAccess)
        const stored = readStoredAdmin()
        if (stored) {
          writeStoredAdmin({ ...stored, user, adminAccess: liveAccess })
        }
      }
    } catch (err) {
      if (err instanceof AuthHttpError && (err.status === 401 || err.status === 403)) {
        forceSignOut('session_ended')
      }
    }
  }, [validateToken, forceSignOut])

  // Live single-session & cross-tab sync: detect kicked/replaced sessions promptly
  // on tab focus, visibility return, periodic visible heartbeat, and localStorage sign-out.
  useEffect(() => {
    if (!token || !me) return

    const checkIfStale = () => {
      if (document.visibilityState !== 'visible') return
      if (Date.now() - lastSessionCheckRef.current < 10_000) return
      void refreshAccess()
    }

    const onVisibility = () => checkIfStale()
    const onFocus = () => checkIfStale()
    const onStorage = (e: StorageEvent) => {
      if (e.key !== ADMIN_SESSION_KEY) return
      if (!e.newValue) {
        forceSignOut('session_ended')
        return
      }
      try {
        const next = JSON.parse(e.newValue) as AdminSession
        if (next?.accessToken && next.accessToken !== tokenRef.current) {
          void applySession(next)
        }
      } catch {
        forceSignOut('session_ended')
      }
    }

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshAccess()
      }
    }, 30_000)

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('focus', onFocus)
    window.addEventListener('storage', onStorage)
    return () => {
      clearInterval(intervalId)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('storage', onStorage)
    }
  }, [token, me, applySession, forceSignOut, refreshAccess])

  const apiFetch = useCallback(
    async (path: string, init?: RequestInit): Promise<Response> => {
      const headers = new Headers(init?.headers)
      const t = tokenRef.current
      if (t) headers.set('Authorization', `Bearer ${t}`)
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json')
      }
      const res = await fetch(apiUrl(path), { ...init, headers })
      // Instant UI kick: whenever the backend rejects an invalidated tokenVersion,
      // missing 2FA session, or suspended/demoted admin session with 401, clear
      // local state and bounce back to sign-in immediately.
      if (res.status === 401) {
        forceSignOut('session_ended')
      } else if (res.status === 403) {
        // Live permission sync: if the Super Admin downgraded this admin's role or
        // permissions mid-session, refresh `/me` (throttled to once per 5s) so the
        // sidebar and action buttons update immediately without a page reload.
        const now = Date.now()
        if (now - lastForbiddenSyncRef.current > 5_000) {
          lastForbiddenSyncRef.current = now
          void refreshAccess()
        }
      }
      return res
    },
    [forceSignOut, refreshAccess],
  )

  const isSuperAdmin = adminAccess?.isSuperAdmin === true || me?.role === 'superadmin'
  const adminRoleName =
    adminAccess?.roleName ?? (isSuperAdmin ? 'Super Admin' : 'Admin')

  const permissionSet = useMemo(
    () => new Set(adminAccess?.permissions ?? []),
    [adminAccess],
  )

  const can = useCallback(
    (permission: string): boolean => {
      if (isSuperAdmin) return true
      return permissionSet.has(permission)
    },
    [isSuperAdmin, permissionSet],
  )

  const value = useMemo(
    () => ({
      ready,
      forbidden,
      error,
      me,
      adminAccess,
      adminSession,
      isSuperAdmin,
      adminRoleName,
      can,
      token,
      apiFetch,
      refreshAccess,
      logout,
    }),
    [
      ready,
      forbidden,
      error,
      me,
      adminAccess,
      adminSession,
      isSuperAdmin,
      adminRoleName,
      can,
      token,
      apiFetch,
      refreshAccess,
      logout,
    ],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
