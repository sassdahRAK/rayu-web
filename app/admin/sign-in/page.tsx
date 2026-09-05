'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { apiUrl } from '@/lib/config'
import { Mail, Lock, Eye, EyeOff, Loader2, ShieldCheck, ArrowLeft, AlertCircle } from 'lucide-react'

const ADMIN_SESSION_KEY = 'rayu_admin_session'

export default function AdminSignInPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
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
      // On direct localhost paths, navigate to "/admin".
      const isSubdomain = typeof window !== 'undefined' && window.location.hostname.startsWith('admin.')
      router.push(isSubdomain ? '/' : '/admin')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4 relative z-10">
      {/* Background ambient lighting */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[radial-gradient(circle,rgba(0,255,136,0.06)_0%,transparent_70%)] pointer-events-none -z-10" />

      <div className="w-full max-w-[420px]">
        {/* Header Branding */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[rgba(0,255,136,0.06)] border border-[rgba(0,255,136,0.2)] text-[var(--green)] text-xs font-mono font-medium mb-4 shadow-[0_0_15px_rgba(0,255,136,0.1)]">
            <ShieldCheck size={14} />
            <span>SECURITY GATEWAY</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-sans m-0">
            Control Room
          </h1>
          <p className="text-sm text-[var(--muted)] mt-1.5 mb-0 font-sans">
            Sign in with authorized administrator credentials
          </p>
        </div>

        {/* Card */}
        <div className="relative overflow-hidden bg-[rgba(7,11,15,0.88)] backdrop-blur-xl border border-[var(--border)] hover:border-[var(--border-bright)] rounded-2xl p-7 shadow-2xl transition-all duration-300">
          <form onSubmit={submit} className="flex flex-col gap-4">
            {error && (
              <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[rgba(255,51,102,0.08)] border border-[rgba(255,51,102,0.25)] text-[var(--red)] text-xs font-mono">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Email field */}
            <div>
              <label className="admin-field-label" htmlFor="admin-email">
                Admin Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[var(--muted)]">
                  <Mail size={16} />
                </div>
                <input
                  id="admin-email"
                  type="email"
                  placeholder="admin@rayucode.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-[var(--bg3)] border border-[var(--border)] text-sm text-white placeholder:text-[var(--muted)] font-sans focus:outline-none focus:border-[var(--green)] focus:ring-1 focus:ring-[var(--green)] transition-all"
                />
              </div>
            </div>

            {/* Password field */}
            <div>
              <label className="admin-field-label" htmlFor="admin-password">
                Password / Access Key
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[var(--muted)]">
                  <Lock size={16} />
                </div>
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full pl-9 pr-10 py-2.5 rounded-lg bg-[var(--bg3)] border border-[var(--border)] text-sm text-white placeholder:text-[var(--muted)] font-sans focus:outline-none focus:border-[var(--green)] focus:ring-1 focus:ring-[var(--green)] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--muted)] hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[var(--green)] hover:bg-[var(--green-dim)] text-[#030507] font-semibold text-sm font-sans shadow-[0_0_16px_var(--green-glow-btn)] hover:shadow-[0_0_24px_rgba(0,255,136,0.45)] transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Authorizing Session…</span>
                </>
              ) : (
                <span>Authenticate & Access →</span>
              )}
            </button>
          </form>

          {/* Card footer */}
          <div className="mt-6 pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--muted)] font-mono">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)]" />
              PORT 3000 / 4000
            </span>
            <span>RESTRICTED</span>
          </div>
        </div>

        {/* Back Link */}
        <div className="mt-6 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-white transition-colors font-mono"
          >
            <ArrowLeft size={13} />
            <span>Return to public website</span>
          </Link>
        </div>
      </div>
    </main>
  )
}
