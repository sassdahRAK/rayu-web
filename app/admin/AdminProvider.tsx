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
// Single source of truth for "who may open the control room" and for the
// localStorage key the session lives under. Both are also used by the sign-in
// page; sharing them keeps the two boundaries from drifting.
import { ADMIN_SESSION_KEY, isAdminRole } from './sign-in/adminLoginFlow'

export interface AdminMe {
  id: number
  email: string | null
  displayName: string | null
  avatarUrl: string | null
  role: string
}

interface AdminSession {
  accessToken: string
  refreshToken: string
  expiresAt: number
  user: AdminMe
}

interface AdminCtx {
  ready: boolean
  forbidden: boolean
  error: string
  me: AdminMe | null
  token: string | null
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  logout: () => void
}

const Ctx = createContext<AdminCtx | null>(null)
const REFRESH_SKEW_MS = 60_000

function getAdminSignInUrl(): string {
  if (typeof window === 'undefined') return '/admin/sign-in'
  return window.location.hostname.startsWith('admin.') ? '/sign-in' : '/admin/sign-in'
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
  const [me, setMe] = useState<AdminMe | null>(null)
  const [forbidden, setForbidden] = useState(false)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  const validateToken = useCallback(async (t: string): Promise<AdminMe> => {
    const res = await fetch(apiUrl('/me'), {
      headers: { Authorization: `Bearer ${t}` },
    })
    if (!res.ok) throw new Error(`Token invalid (${res.status})`)
    const data = (await res.json()) as { user: AdminMe; status: string }
    return data.user
  }, [])

  const applySession = useCallback(
    async (s: AdminSession): Promise<void> => {
      try {
        const user = await validateToken(s.accessToken)
        if (!isAdminRole(user.role)) {
          clearStoredAdmin()
          setForbidden(true)
          return
        }
        const persisted: AdminSession = { ...s, user }
        writeStoredAdmin(persisted)
        setToken(persisted.accessToken)
        setMe(persisted.user)
      } catch {
        // Token rejected (expired/revoked) — drop it and go to sign-in.
        // Without this the shell stays blank forever: ready=true with no
        // session and no navigation.
        clearStoredAdmin()
        router.replace(getAdminSignInUrl())
      }
    },
    [validateToken, router],
  )

  // On mount: check localStorage for existing session
  useEffect(() => {
    const stored = readStoredAdmin()
    if (!stored) {
      setReady(true)
      // No session — redirect to sign-in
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
          clearStoredAdmin()
          router.replace(getAdminSignInUrl())
          return
        }
        await applySession(live)
      } catch {
        clearStoredAdmin()
        router.replace(getAdminSignInUrl())
      } finally {
        setReady(true)
      }
    })()
  }, [applySession, router])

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
          clearStoredAdmin()
          setToken(null)
          setMe(null)
          router.replace(getAdminSignInUrl())
          return
        }
        writeStoredAdmin(refreshed)
        setToken(refreshed.accessToken)
      })()
    }, msUntilRefresh)
    return () => clearTimeout(id)
  }, [token, me, router])

  const logout = useCallback(() => {
    clearStoredAdmin()
    setToken(null)
    setMe(null)
    setForbidden(false)
    router.replace(getAdminSignInUrl())
  }, [router])

  const tokenRef = useRef<string | null>(null)
  tokenRef.current = token

  const apiFetch = useCallback(
    async (path: string, init?: RequestInit): Promise<Response> => {
      const headers = new Headers(init?.headers)
      const t = tokenRef.current
      if (t) headers.set('Authorization', `Bearer ${t}`)
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json')
      }
      return fetch(apiUrl(path), { ...init, headers })
    },
    [],
  )

  const value = useMemo(
    () => ({ ready, forbidden, error, me, token, apiFetch, logout }),
    [ready, forbidden, error, me, token, apiFetch, logout],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
