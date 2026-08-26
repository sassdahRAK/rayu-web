'use client'

import { signIn, useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { apiUrl } from '../../../../../packages/shared/src/lib/config'
import { RAYU_SESSION_KEY } from '../../../../../packages/shared/src/lib/useRayuToken'

// Persists the ?ref= invite code across navigation and the Google OAuth
// round-trip (the code must survive leaving the site and coming back).
const REFERRAL_CODE_KEY = 'rayu_referral_code'

interface ReferralPreview {
  valid?: boolean
  referrerName?: string | null
}

function SignUpInner() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const search = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  // Invite actually applied (validated via the public preview endpoint):
  // the code is sent with registration, the name feeds the banner.
  const [referral, setReferral] = useState<{ code: string; name: string | null } | null>(null)
  // True once the preview lookup settled — the OAuth exchange waits for it so
  // the referral code is never raced.
  const [refReady, setRefReady] = useState(false)

  // Pick up ?ref= (URL wins over a previously stored code), persist it, then
  // validate it publicly. A dead code is discarded so it is never sent along
  // with the signup — an invalid referral must never block signing up.
  useEffect(() => {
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
  }, [search])

  useEffect(() => {
    if (!refReady) return
    if (status !== 'authenticated' || !session?.idToken) return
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
        router.push('/dashboard')
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false))
  }, [status, session, router, refReady, referral])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(apiUrl('/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          displayName: displayName || undefined,
          referralCode: referral?.code,
        }),
      })
      if (!res.ok) {
        const msg = await res.json().catch(() => ({ message: 'Registration failed' }))
        throw new Error((msg as { message?: string }).message ?? 'Registration failed')
      }
      const data = (await res.json()) as { accessToken: string; refreshToken: string; expiresAt: number; user: { id: number; email: string | null; displayName: string | null; role: string } }
      localStorage.setItem(RAYU_SESSION_KEY, JSON.stringify(data))
      localStorage.removeItem(REFERRAL_CODE_KEY)
      router.push('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16 !max-w-[420px] mt-16">
      <div className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
        <h1 className="mb-6">Create your Rayu account</h1>

        {referral && (
          <div className="mb-6 px-[0.9rem] py-[0.7rem] border border-[var(--border-bright)] rounded-md bg-[var(--green-glow)] text-[0.88rem]">
            {referral.name ? (
              <>
                Invited by <strong>{referral.name}</strong> — you&apos;ll get free credits when you
                sign up.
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
          Sign up with Google
        </button>

        <div className="text-center mb-6 text-[var(--muted)] text-[0.85rem]">
          or with email
        </div>

        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            type="text"
            placeholder="Display name (optional)"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="px-[0.9rem] py-[0.7rem]"
          />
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
            {loading ? 'Creating account…' : 'Sign up'}
          </button>
        </form>

        <p className="mt-4 text-[0.9rem] opacity-70">
          Already have an account? <Link href="/sign-in">Sign in</Link>.
        </p>
      </div>
    </main>
  )
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<main className="container">Loading…</main>}>
      <SignUpInner />
    </Suspense>
  )
}
