'use client'

import { signIn, useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { RAYU_SESSION_KEY } from '@/lib/useRayuToken'

const REFERRAL_CODE_KEY = 'rayu_referral_code'

interface ReferralPreview {
  valid?: boolean
  referrerName?: string | null
}

function SignInInner() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const search = useSearchParams()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  // Invite actually applied (validated via the public preview endpoint):
  // sent along with the Google exchange in case it creates a new account.
  const [referral, setReferral] = useState<{ code: string; name: string | null } | null>(null)
  // True once the preview lookup settled — the OAuth exchange waits for it so
  // the referral code is never raced.
  const [refReady, setRefReady] = useState(false)

  // Referral code capture — only relevant when Google creates a new account.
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

  const getRedirectTarget = (defaultTarget: string) => {
    const next = search.get('next')
    if (next && next.startsWith('/') && !next.startsWith('//')) {
      return next
    }
    return defaultTarget
  }

  // If already signed in via Google, exchange for a Rayu session.
  useEffect(() => {
    if (!refReady || status !== 'authenticated' || !session?.idToken) return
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
  }, [status, session, router, refReady, referral, search])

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

        {error && <p className="text-[var(--red)] text-[0.9rem] mb-3">{error}</p>}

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
