'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { apiUrl } from '@/lib/config'
import { Mail, Lock, Eye, EyeOff, Loader2, ShieldCheck, ArrowLeft, AlertCircle } from 'lucide-react'
import {
  ADMIN_SESSION_KEY,
  classifyAdminLoginResponse,
  isAdminRole,
  type AdminTokens,
  type AdminTwoFactorChallenge,
} from './adminLoginFlow'

// mm:ss until the Telegram code expires; null when the backend gave no expiry.
function formatCountdown(expiresAt: number, now: number): string | null {
  if (!expiresAt) return null
  const remaining = Math.max(0, Math.ceil((expiresAt - now) / 1000))
  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export default function AdminSignInPage() {
  const router = useRouter()
  const [step, setStep] = useState<'credentials' | 'code'>('credentials')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [challenge, setChallenge] = useState<AdminTwoFactorChallenge | null>(null)
  const [code, setCode] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Tick the countdown only while the code step is showing.
  useEffect(() => {
    if (step !== 'code') return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [step])

  // Validate the FINAL token response, persist the session, then leave. Kept in
  // one place so the direct and 2FA paths can never diverge.
  const completeSignIn = (tokens: AdminTokens) => {
    if (!isAdminRole(tokens.user?.role)) {
      throw new Error('Your account does not have administrator access.')
    }
    localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(tokens))
    // "/" IS the admin dashboard on admin.rayucode.com (proxy rewrite).
    // On direct localhost paths, navigate to "/admin".
    const isSubdomain = typeof window !== 'undefined' && window.location.hostname.startsWith('admin.')
    router.push(isSubdomain ? '/' : '/admin')
  }

  // Step 1 (and "Resend code"): post credentials and branch on the response.
  const submitCredentials = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(apiUrl('/admin-login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const body = await res.json().catch(() => null)
      const result = classifyAdminLoginResponse(body)
      // A non-OK response is always an error, even if the body looked token-ish.
      if (!res.ok || result.kind === 'error') {
        throw new Error(result.kind === 'error' ? result.message : 'Login failed')
      }
      if (result.kind === 'twoFactor') {
        setChallenge(result.challenge)
        setCode('')
        setStep('code')
        return
      }
      completeSignIn(result.tokens)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  // Step 2: exchange the Telegram code for tokens.
  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!challenge) return
    if (code.length !== 6) {
      setError('Enter the 6-digit code sent to Telegram.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const res = await fetch(apiUrl('/admin-login/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: challenge.challengeId, code }),
      })
      const body = await res.json().catch(() => null)
      const result = classifyAdminLoginResponse(body)
      if (!res.ok || result.kind !== 'tokens') {
        throw new Error(result.kind === 'error' ? result.message : 'Invalid or expired code.')
      }
      completeSignIn(result.tokens)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  const backToCredentials = () => {
    setStep('credentials')
    setChallenge(null)
    setCode('')
    setError('')
  }

  const countdown = challenge ? formatCountdown(challenge.expiresAt, now) : null
  const codeExpired = countdown === '0:00'

  const errorBanner = error && (
    <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[rgba(255,51,102,0.08)] border border-[rgba(255,51,102,0.25)] text-[var(--red)] text-xs font-mono">
      <AlertCircle size={16} className="shrink-0 mt-0.5" />
      <span>{error}</span>
    </div>
  )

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
            {step === 'code'
              ? 'Confirm the verification code sent to your Telegram'
              : 'Sign in with authorized administrator credentials'}
          </p>
        </div>

        {/* Card */}
        <div className="relative overflow-hidden bg-[rgba(7,11,15,0.88)] backdrop-blur-xl border border-[var(--border)] hover:border-[var(--border-bright)] rounded-2xl p-7 shadow-2xl transition-all duration-300">
          {step === 'code' ? (
            <form onSubmit={submitCode} className="flex flex-col gap-4">
              {errorBanner}

              {/* Verification code field */}
              <div>
                <label className="admin-field-label" htmlFor="admin-code">
                  Verification Code
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[var(--muted)]">
                    <Lock size={16} />
                  </div>
                  <input
                    id="admin-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="······"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    required
                    autoFocus
                    className="w-full pl-9 pr-9 py-2.5 rounded-lg bg-[var(--bg3)] border border-[var(--border)] text-base text-white placeholder:text-[var(--muted)] text-center tracking-[0.4em] font-mono focus:outline-none focus:border-[var(--green)] focus:ring-1 focus:ring-[var(--green)] transition-all"
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-[var(--muted)] font-mono">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck size={12} className="text-[var(--green)]" />
                    <span>{challenge?.hint ? `Sent to ${challenge.hint}` : 'Code sent to Telegram'}</span>
                  </span>
                  {countdown && (
                    <span className={codeExpired ? 'text-[var(--red)]' : undefined}>
                      {codeExpired ? 'Expired' : `Expires in ${countdown}`}
                    </span>
                  )}
                </div>
              </div>

              {/* Verify Button */}
              <button
                type="submit"
                disabled={loading}
                className="mt-2 w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[var(--green)] hover:bg-[var(--green-dim)] text-[#030507] font-semibold text-sm font-sans shadow-[0_0_16px_var(--green-glow-btn)] hover:shadow-[0_0_24px_rgba(0,255,136,0.45)] transition-all duration-200 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Verifying Code…</span>
                  </>
                ) : (
                  <span>Verify &amp; Access →</span>
                )}
              </button>

              {/* Back / Resend */}
              <div className="flex items-center justify-between text-xs font-mono">
                <button
                  type="button"
                  onClick={backToCredentials}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-white transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <ArrowLeft size={13} />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={() => submitCredentials()}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 text-[var(--green)] hover:text-white transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span>Resend code</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={submitCredentials} className="flex flex-col gap-4">
              {errorBanner}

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
                  <span>Authenticate &amp; Access →</span>
                )}
              </button>
            </form>
          )}

          {/* Card footer */}
          <div className="mt-6 pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--muted)] font-mono">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--green)]" />
              PORT 3000 / 4000
            </span>
            <span>{step === 'code' ? 'TWO-FACTOR' : 'RESTRICTED'}</span>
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
