'use client'

import { signIn, useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { RAYU_SESSION_KEY } from '@/lib/useRayuToken'

const REFERRAL_CODE_KEY = 'rayu_referral_code'
const ADMIN_SESSION_KEY = 'rayu_admin_session'

interface ReferralPreview {
  valid?: boolean
  referrerName?: string | null
}

/** Detect admin domain (admin.rayucode.com) at runtime in the browser. */
function getIsAdminDomain(): boolean {
  if (typeof window === 'undefined') return false
  return window.location.hostname.startsWith('admin.')
}

function SignInInner() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const search = useSearchParams()
  const [isAdmin] = useState(getIsAdminDomain)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  // Invite actually applied (validated via the public preview endpoint):
  // sent along with the Google exchange in case it creates a new account.
  const [referral, setReferral] = useState<{ code: string; name: string | null } | null>(null)
  // True once the preview lookup settled — the OAuth exchange waits for it so
  // the referral code is never raced.
  const [refReady, setRefReady] = useState(false)

  // Referral code capture — user domain only (admin doesn't use referrals)
  useEffect(() => {
    if (isAdmin) { setRefReady(true); return }
    const urlCode = search.get('ref')?.trim()
    if (urlCode) localStorage.setItem(REFERRAL_CODE_KEY, urlCode)
    const code = urlCode || localStorage.getItem(REFERRAL_CODE_KEY)?.trim() || ''
    if (!code) {
      setRefReady(true)
      return
    }
    let cancelled = false
    void (async () => {
      try {
        const res = await fetch(apiUrl(`/referrals/preview/${encodeURIComponent(code)}`))
        const preview = res.ok ? ((await res.json()) as ReferralPreview) : null
        if (cancelled) return
        if (preview?.valid) {
          setReferral({ code, name: preview.referrerName ?? null })
        } else if (localStorage.getItem(REFERRAL_CODE_KEY) === code) {
          localStorage.removeItem(REFERRAL_CODE_KEY)
        }
      } catch {
        // Preview unavailable — continue without a code; signup comes first.
      } finally {
        if (!cancelled) setRefReady(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [search, isAdmin])

  const getRedirectTarget = (defaultTarget: string) => {
    const next = search.get('next')
    if (next && next.startsWith('/') && !next.startsWith('//')) {
      return next
    }
    return defaultTarget
  }

  // User domain: if already signed in via Google, exchange for a Rayu session.
  useEffect(() => {
    if (isAdmin || !refReady || status !== 'authenticated' || !session?.idToken) return
    setLoading(true)
    fetch(apiUrl('/auth/oauth/google'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idToken: session.idToken,
        ...(referral ? { referralCode: referral.code } : {}),
      }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`OAuth session failed (${res.status})`)
        const data = (await res.json()) as {
          accessToken: string
          refreshToken: string
          expiresAt: number
          user: { id: number; email: string | null; displayName: string | null; avatarUrl: string | null; role: string }
        }
        localStorage.setItem(RAYU_SESSION_KEY, JSON.stringify(data))
        localStorage.removeItem(REFERRAL_CODE_KEY)
        router.push(getRedirectTarget('/dashboard'))
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false))
  }, [status, session, router, refReady, referral, isAdmin, search])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      // Admin domain: POST /admin-login → store admin session → "/" (admin root)
      // User domain: POST /auth/login → store user session → /dashboard
      const endpoint = isAdmin ? '/admin-login' : '/auth/login'
      const res = await fetch(apiUrl(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      if (!res.ok) {
        const msg = await res.json().catch(() => ({ message: 'Login failed' }))
        throw new Error((msg as { message?: string }).message ?? 'Invalid credentials')
      }
      const data = (await res.json()) as {
        accessToken: string
        refreshToken: string
        expiresAt: number
        user: { id: number; email: string | null; displayName: string | null; role: string }
      }
      if (isAdmin) {
        if (data.user.role !== 'admin' && data.user.role !== 'superadmin') {
          throw new Error('Your account does not have administrator access.')
        }
        localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(data))
        // On admin.rayucode.com the root path IS the admin dashboard
        // (proxy.ts rewrites "/" → "/admin"), so navigate to "/".
        router.push(getRedirectTarget('/'))
      } else {
        localStorage.setItem(RAYU_SESSION_KEY, JSON.stringify(data))
        if (data.user.role === 'admin' || data.user.role === 'superadmin') {
          localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(data))
        }
        localStorage.removeItem(REFERRAL_CODE_KEY)
        const fallback = data.user.role === 'admin' || data.user.role === 'superadmin' ? '/admin' : '/dashboard'
        router.push(getRedirectTarget(fallback))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  // ─── Admin domain: email/password only (no Google OAuth) ───
  if (isAdmin) {
    return (
      <main className="relative z-[2] mx-auto max-w-[420px] px-10 py-16 mt-16">
        <div className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
          <div className="text-center mb-6">
            <div className="text-[0.7rem] uppercase tracking-[0.08em] opacity-50 mb-2">Admin Access</div>
            <h1 className="mb-1">Control Room</h1>
            <p className="text-[0.9rem] opacity-50 m-0">Sign in with your admin credentials</p>
          </div>
          <form onSubmit={submit} className="flex flex-col gap-3">
            <input type="email" placeholder="admin@rayucode.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus className="px-[0.9rem] py-[0.7rem]" />
            <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required className="px-[0.9rem] py-[0.7rem]" />
            {error && <p className="text-[var(--red)] text-[0.9rem]">{error}</p>}
            <button type="submit" disabled={loading} className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-5 py-2.5 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out]">
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </main>
    )
  }

  return (
    <main className="relative z-[2] mx-auto max-w-[420px] px-10 py-16 mt-16">
      <div className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
        <h1 className="mb-6">Sign in to Rayu</h1>

        {referral && (
          <div className="mb-6 px-[0.9rem] py-[0.7rem] border border-[var(--border-bright)] rounded-md bg-[var(--green-glow)] text-[0.88rem]">
            {referral.name ? (
              <>
                Invited by <strong>{referral.name}</strong> — create an account to get your free
                credits.
              </>
            ) : (
              'Referral code applied'
            )}
          </div>
        )}

        <button
          className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-5 py-2.5 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center w-full mb-6 shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out]"
          onClick={() => void signIn('google', { callbackUrl: '/dashboard' })}
          disabled={loading}
        >
          Sign in with Google
        </button>

        <div className="text-center mb-6 text-[var(--muted)] text-[0.85rem]">
          or with email
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="px-[0.9rem] py-[0.7rem]"
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="px-[0.9rem] py-[0.7rem]"
          />
          {error && <p className="text-[var(--red)] text-[0.9rem]">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-5 py-2.5 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out]"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-4 text-[0.9rem] opacity-70">
          Don&apos;t have an account? <Link href="/sign-up">Sign up</Link>.
        </p>
      </div>
    </main>
  )
}

export default function SignInPage() {
  return (
    <Suspense fallback={<main className="container">Loading…</main>}>
      <SignInInner />
    </Suspense>
  )
}
