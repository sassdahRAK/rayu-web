'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { QRCodeSVG } from 'qrcode.react'
import { apiUrl } from '@/lib/config'
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  ArrowLeft,
  AlertCircle,
  ExternalLink,
  Copy,
  Check,
  Smartphone,
  AlertTriangle,
} from 'lucide-react'
import {
  ADMIN_SESSION_KEY,
  classifyAdminLoginResponse,
  isAdminRole,
  type AdminTokens,
  type AdminTwoFactorChallenge,
  type AdminTwoFactorSetupChallenge,
} from './adminLoginFlow'

// mm:ss until the Telegram code or setup token expires; null when the backend gave no expiry.
function formatCountdown(expiresAt: number, now: number): string | null {
  if (!expiresAt) return null
  const remaining = Math.max(0, Math.ceil((expiresAt - now) / 1000))
  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export default function AdminSignInPage() {
  const router = useRouter()
  const [step, setStep] = useState<'credentials' | 'code' | 'setup-2fa'>('credentials')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [challenge, setChallenge] = useState<AdminTwoFactorChallenge | null>(null)
  const [setup, setSetup] = useState<AdminTwoFactorSetupChallenge | null>(null)
  const [setupStatus, setSetupStatus] = useState<'waiting' | 'code_sent' | 'conflict' | 'expired'>('waiting')
  const [setupHint, setSetupHint] = useState('')
  const [copiedCmd, setCopiedCmd] = useState(false)
  const [code, setCode] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sessionEndedNotice, setSessionEndedNotice] = useState(false)

  // Detect ?reason=session_ended after a Super Admin kick or session expiry.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    if (params.get('reason') === 'session_ended') {
      setSessionEndedNotice(true)
    }
  }, [])

  // Tick the countdown while the code or setup-2fa step is showing.
  useEffect(() => {
    if (step === 'credentials') return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [step])

  // Poll backend while waiting for the admin to tap `/start <pairingCode>` in Telegram.
  useEffect(() => {
    if (step !== 'setup-2fa' || !setup || setupStatus !== 'waiting') return
    let cancelled = false

    const poll = async () => {
      try {
        const res = await fetch(apiUrl('/admin-login/2fa/setup-status'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ setupToken: setup.setupToken }),
        })
        if (!res.ok || cancelled) return
        const body = (await res.json().catch(() => null)) as
          | { status: 'waiting'; expiresAt: number }
          | { status: 'code_sent'; hint: string; expiresAt: number }
          | { status: 'expired' }
          | { status: 'conflict'; message?: string }
          | null
        if (!body || cancelled) return
        if (body.status === 'code_sent') {
          setSetupHint(body.hint ?? '')
          setSetupStatus('code_sent')
          setError('')
        } else if (body.status === 'conflict') {
          setSetupStatus('conflict')
          setError(
            body.message ??
              'This Telegram account is already linked to another admin. Use a different Telegram account.',
          )
        } else if (body.status === 'expired') {
          setSetupStatus('expired')
          setError('Setup session expired. Please sign in again to restart.')
        }
      } catch {
        // Transient network hiccup — next poll tick retries automatically.
      }
    }

    const id = setInterval(() => {
      void poll()
    }, 2500)
    void poll()

    return () => {
      cancelled = true
      clearInterval(id)
    }
  }, [step, setup, setupStatus])

  // Validate the FINAL token response, persist the session, then leave. Kept in
  // one place so direct, 2FA, and first-login setup paths can never diverge.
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
    setSessionEndedNotice(false)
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
      if (result.kind === 'twoFactorSetup') {
        setSetup(result.setup)
        setSetupStatus('waiting')
        setSetupHint('')
        setCode('')
        setStep('setup-2fa')
        return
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

  // Step 2 (returning admin): exchange the Telegram code for tokens.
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

  // Step 2 (first-login setup wizard): confirm OTP to save personal Telegram binding + sign in.
  const submitSetupConfirm = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!setup) return
    if (code.length !== 6) {
      setError('Enter the 6-digit confirmation code sent to your Telegram.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const res = await fetch(apiUrl('/admin-login/2fa/confirm-setup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ setupToken: setup.setupToken, code }),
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
    setSetup(null)
    setSetupStatus('waiting')
    setSetupHint('')
    setCode('')
    setError('')
  }

  const copyStartCommand = async () => {
    if (!setup) return
    try {
      await navigator.clipboard.writeText(`/start ${setup.pairingCode}`)
      setCopiedCmd(true)
      setTimeout(() => setCopiedCmd(false), 2000)
    } catch {
      // Fallback: ignore clipboard denial.
    }
  }

  const countdown =
    step === 'code' && challenge
      ? formatCountdown(challenge.expiresAt, now)
      : step === 'setup-2fa' && setup
        ? formatCountdown(setup.expiresAt, now)
        : null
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

      <div className="w-full max-w-[440px]">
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
            {step === 'setup-2fa'
              ? 'Link your personal Telegram account to enable mandatory 2FA'
              : step === 'code'
                ? 'Confirm the verification code sent to your Telegram'
                : 'Sign in with authorized administrator credentials'}
          </p>
        </div>

        {/* Card */}
        <div className="relative overflow-hidden bg-[rgba(7,11,15,0.88)] backdrop-blur-xl border border-[var(--border)] hover:border-[var(--border-bright)] rounded-2xl p-7 shadow-2xl transition-all duration-300">
          {step === 'setup-2fa' && setup ? (
            <div className="flex flex-col gap-4">
              {errorBanner}

              {setupStatus !== 'code_sent' ? (
                <>
                  <div className="rounded-xl border border-[rgba(0,255,136,0.2)] bg-[rgba(0,255,136,0.04)] p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="inline-flex items-center gap-1.5 text-[var(--green)] font-semibold">
                        <Smartphone size={14} />
                        STEP 1 OF 2 · PAIR TELEGRAM
                      </span>
                      {countdown && (
                        <span className={codeExpired ? 'text-[var(--red)]' : 'text-[var(--muted)]'}>
                          {codeExpired ? 'Expired' : countdown}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed m-0">
                      Every admin account requires personal Telegram 2FA. Scan this QR code or open the link below and press{' '}
                      <span className="text-white font-semibold">Start</span> in Telegram.
                    </p>

                    {setup.deepLinkUrl && (
                      <div className="flex flex-col items-center gap-3 py-2">
                        <div className="p-3 rounded-xl bg-white shadow-lg">
                          <QRCodeSVG value={setup.deepLinkUrl} size={156} level="M" />
                        </div>
                        <a
                          href={setup.deepLinkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#229ED9] hover:bg-[#1e8ec5] text-white font-semibold text-sm transition-colors"
                        >
                          <span>Open @{setup.botUsername} in Telegram</span>
                          <ExternalLink size={14} />
                        </a>
                      </div>
                    )}

                    {/* Manual fallback command */}
                    <div className="pt-2 border-t border-white/10">
                      <div className="text-[11px] font-mono text-[var(--muted)] mb-1.5">
                        Or send this command directly to {setup.botUsername ? `@${setup.botUsername}` : 'the Rayu 2FA bot'}:
                      </div>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 px-2.5 py-1.5 rounded bg-[var(--bg3)] border border-[var(--border)] text-[11px] font-mono text-[var(--green)] truncate">
                          /start {setup.pairingCode}
                        </code>
                        <button
                          type="button"
                          onClick={copyStartCommand}
                          className="px-2.5 py-1.5 rounded bg-white/5 hover:bg-white/10 border border-[var(--border)] text-xs font-mono text-white inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedCmd ? <Check size={13} className="text-[var(--green)]" /> : <Copy size={13} />}
                          <span>{copiedCmd ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {setupStatus === 'waiting' && (
                    <div className="flex items-center justify-center gap-2 py-2 text-xs font-mono text-[var(--muted)]">
                      <Loader2 size={14} className="animate-spin text-[var(--green)]" />
                      <span>Waiting for Telegram /start confirmation…</span>
                    </div>
                  )}

                  {(setupStatus === 'conflict' || setupStatus === 'expired') && (
                    <button
                      type="button"
                      onClick={() => submitCredentials()}
                      disabled={loading}
                      className="w-full py-2.5 px-4 rounded-lg bg-[var(--green)] hover:bg-[var(--green-dim)] text-[#030507] font-semibold text-sm cursor-pointer disabled:opacity-60"
                    >
                      Generate Fresh Pairing Link
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={backToCredentials}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--muted)] hover:text-white transition-colors cursor-pointer self-start"
                  >
                    <ArrowLeft size={13} />
                    <span>Back to credentials</span>
                  </button>
                </>
              ) : (
                <form onSubmit={submitSetupConfirm} className="flex flex-col gap-4">
                  <div className="rounded-xl border border-[rgba(0,255,136,0.25)] bg-[rgba(0,255,136,0.06)] p-3.5 text-xs text-slate-200">
                    <div className="font-mono text-[var(--green)] font-semibold mb-1">
                      STEP 2 OF 2 · CONFIRM SETUP CODE
                    </div>
                    <div>
                      Telegram paired ({setupHint || 'Telegram'}). Enter the 6-digit code we just sent you to lock in your 2FA binding and enter the Control Room.
                    </div>
                  </div>

                  <div>
                    <label className="admin-field-label" htmlFor="admin-setup-code">
                      6-Digit Setup Code
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[var(--muted)]">
                        <Lock size={16} />
                      </div>
                      <input
                        id="admin-setup-code"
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
                      <span>{setupHint ? `Sent to ${setupHint}` : 'Code sent to Telegram'}</span>
                      {countdown && (
                        <span className={codeExpired ? 'text-[var(--red)]' : undefined}>
                          {codeExpired ? 'Expired' : `Expires in ${countdown}`}
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[var(--green)] hover:bg-[var(--green-dim)] text-[#030507] font-semibold text-sm font-sans shadow-[0_0_16px_var(--green-glow-btn)] transition-all cursor-pointer disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Linking Telegram 2FA…</span>
                      </>
                    ) : (
                      <span>Complete Setup &amp; Sign In →</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={backToCredentials}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--muted)] hover:text-white transition-colors cursor-pointer self-start"
                  >
                    <ArrowLeft size={13} />
                    <span>Cancel setup</span>
                  </button>
                </form>
              )}
            </div>
          ) : step === 'code' ? (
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
              {sessionEndedNotice && !error && (
                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-[rgba(255,189,46,0.08)] border border-[rgba(255,189,46,0.3)] text-[#ffbd2e] text-xs font-mono">
                  <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                  <span>Your admin session ended (signed out, expired, revoked, or replaced by a sign-in on another device). Please authenticate again.</span>
                </div>
              )}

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
              TELEGRAM 2FA PROTECTED
            </span>
            <span>
              {step === 'setup-2fa'
                ? '2FA ENROLLMENT'
                : step === 'code'
                  ? 'TWO-FACTOR'
                  : 'RESTRICTED'}
            </span>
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
