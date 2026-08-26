'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { apiUrl } from '@/lib/config'

const ADMIN_SESSION_KEY = 'rayu_admin_session'

/**
 * Admin sign-in — served at /admin/sign-in and reached on admin.rayucode.com
 * (the proxy maps "/" and "/sign-in" here). Chrome-free: it renders inside
 * app/admin/layout.tsx, so no marketing header/footer.
 *
 * POST /admin-login → require admin/superadmin role → store the localStorage
 * session AdminProvider validates → land on "/" (the admin dashboard).
 */
export default function AdminSignInPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(apiUrl('/admin-login'), {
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
      if (data.user.role !== 'admin' && data.user.role !== 'superadmin') {
        throw new Error('Your account does not have administrator access.')
      }
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(data))
      // "/" IS the admin dashboard on admin.rayucode.com (proxy rewrite).
      router.push('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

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
