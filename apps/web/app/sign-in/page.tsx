'use client'

import { signIn, signOut, useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { apiUrl } from '../../../../packages/shared/src/lib/config'
import { RAYU_SESSION_KEY } from '../../../../packages/shared/src/lib/useRayuToken'

const ADMIN_SESSION_KEY = 'rayu_admin_session'

/**
 * Detect admin domain synchronously. The blocking script in layout.tsx
 * sets document.body.dataset.admin='1' before React hydrates, so this
 * initializer matches the DOM React sees — no hydration mismatch.
 */
function getIsAdminDomain(): boolean {
  if (typeof document === 'undefined') return false
  return document.body?.dataset?.admin === '1'
}

export default function SignInPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [isAdmin] = useState(getIsAdminDomain)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // On admin domain: kill any lingering NextAuth Google session so it never
  // interferes with the email/password-only login flow.
  useEffect(() => {
    if (isAdmin && status === 'authenticated') {
      void signOut({ redirect: false })
    }
  }, [isAdmin, status])

  // User domain only: if already signed in via Google, exchange for Rayu session.
  useEffect(() => {
    if (isAdmin) return
    if (status !== 'authenticated' || !session?.idToken) return
    setLoading(true)
    fetch(apiUrl('/auth/oauth/google'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: session.idToken }),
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
        router.push('/dashboard')
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false))
  }, [status, session, router, isAdmin])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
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
        // Full page load to /admin — not router.push which stays inside
        // the user layout (header/footer/nav). window.location ensures the
        // admin shell renders fresh without the marketing site chrome.
        window.location.href = '/admin'
      } else {
        localStorage.setItem(RAYU_SESSION_KEY, JSON.stringify(data))
        router.push('/dashboard')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  // ─── Admin domain: email/password only ───
  if (isAdmin) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg)',
      }}>
        <div style={{ width: '100%', maxWidth: 400, padding: '0 1.5rem' }}>
          <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
            <span className="section-eyebrow">ADMIN ACCESS</span>
            <h1 style={{ marginTop: '0.5rem', marginBottom: '0.5rem', fontSize: '1.75rem' }}>
              Control Room
            </h1>
            <p style={{ opacity: 0.5, fontSize: '0.9rem', margin: 0 }}>
              Sign in with your admin credentials
            </p>
          </div>

          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8rem', opacity: 0.6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rayucode.com"
                required
                autoFocus
                style={{
                  padding: '0.65rem 0.875rem',
                  background: 'var(--bg3)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  color: 'var(--text)',
                  fontSize: '0.95rem',
                  outline: 'none',
                }}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <label style={{ fontSize: '0.8rem', opacity: 0.6, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                style={{
                  padding: '0.65rem 0.875rem',
                  background: 'var(--bg3)',
                  border: '1px solid var(--border)',
                  borderRadius: 6,
                  color: 'var(--text)',
                  fontSize: '0.95rem',
                  outline: 'none',
                }}
              />
            </div>
            {error && <p style={{ color: 'var(--red)', fontSize: '0.85rem', margin: 0 }}>{error}</p>}
            <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '0.25rem' }}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // ─── User domain: Google + email ───
  return (
    <main className="container" style={{ maxWidth: 420, marginTop: '4rem' }}>
      <div className="card">
        <h1 style={{ marginBottom: '1.5rem' }}>Sign in to Rayu</h1>

        <button
          className="btn-primary"
          style={{ width: '100%', marginBottom: '1.5rem' }}
          onClick={() => void signIn('google', { callbackUrl: '/dashboard' })}
          disabled={loading}
        >
          Sign in with Google
        </button>

        <div
          style={{
            textAlign: 'center',
            marginBottom: '1.5rem',
            color: 'var(--muted)',
            fontSize: '0.85rem',
          }}
        >
          or with email
        </div>

        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ padding: '0.7rem 0.9rem' }}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ padding: '0.7rem 0.9rem' }}
          />
          {error && <p style={{ color: 'var(--red)', fontSize: '0.9rem' }}>{error}</p>}
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p style={{ marginTop: '1rem', fontSize: '0.9rem', opacity: 0.7 }}>
          Don&apos;t have an account? <Link href="/sign-up">Sign up</Link>.
        </p>
      </div>
    </main>
  )
}
