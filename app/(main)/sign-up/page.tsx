'use client'

import { signIn, useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { RAYU_SESSION_KEY } from '@/lib/useRayuToken'

// Persists the ?ref= invite code across navigation and the Google OAuth
// round-trip (the code must survive leaving the site and coming back).
const REFERRAL_CODE_KEY = 'rayu_referral_code'

interface ReferralPreview {
  valid?: boolean
  referrerName?: string | null
}

/**
 * Look a code up via the public preview endpoint. Returns null when the
 * endpoint is unavailable or the code is not recognized — callers treat a
 * null/invalid result as "no referral", never as a hard failure.
 */
async function previewReferral(code: string): Promise<ReferralPreview | null> {
  try {
    const res = await fetch(apiUrl(`/referrals/preview/${encodeURIComponent(code)}`))
    return res.ok ? ((await res.json()) as ReferralPreview) : null
  } catch {
    return null
  }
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
  // Manual "Referral code" field — pre-filled from a ?ref link / stored code,
  // then freely editable so a user can also type a code by hand.
  const [refInput, setRefInput] = useState('')
  // Inline feedback for the field. An unrecognized code is still submitted
  // (the backend is fail-open) but flagged so the user can correct it.
  const [refStatus, setRefStatus] = useState<'idle' | 'checking' | 'valid' | 'invalid'>('idle')
  const [referrerName, setReferrerName] = useState<string | null>(null)
  // Latest code to submit — the typed value is the most recent intent, so it
  // wins over any ?ref/stored code. Held in a ref so typing never re-fires the
  // one-shot OAuth exchange below.
  const referralCode = refInput.trim().toUpperCase()
  const referralCodeRef = useRef('')
  // True once the ?ref/stored code has been loaded — the OAuth exchange waits
  // for it so a link-borne code is never raced.
  const [refReady, setRefReady] = useState(false)

  // Keep the submit/OAuth code in a ref so the OAuth exchange below fires once
  // and is not re-run on every keystroke.
  useEffect(() => {
    referralCodeRef.current = referralCode
  }, [referralCode])

  // Pick up ?ref= (URL wins over a previously stored code) and hand it to the
  // field. The link-borne code is uppercased for storage so later comparisons
  // (and its inline validation) line up with the backend's normalization.
  useEffect(() => {
    const urlCode = search.get('ref')?.trim()
    if (urlCode) localStorage.setItem(REFERRAL_CODE_KEY, urlCode.toUpperCase())
    const code = (urlCode || localStorage.getItem(REFERRAL_CODE_KEY)?.trim() || '').toUpperCase()
    if (code) setRefInput(code)
    setRefReady(true)
  }, [search])

  // Persist the raw typed code on every change, decoupled from validation. The
  // store must reflect the user's latest intent immediately — it must NOT wait
  // for the 500ms preview below: a code typed and then used (e.g. the Google
  // button clicked before the debounce resolves) still survives the OAuth
  // round-trip, and a code typed after an earlier validated one replaces it
  // instead of being shadowed by that stale value. An unvalidated — even
  // invalid — code is stored on purpose; the backend is fail-open. Clearing the
  // field clears the stored code.
  useEffect(() => {
    const code = refInput.trim().toUpperCase()
    if (code) localStorage.setItem(REFERRAL_CODE_KEY, code)
    else localStorage.removeItem(REFERRAL_CODE_KEY)
  }, [refInput])

  // Validate the field's code (debounced) purely for inline feedback. This is
  // the single validation path for both link-borne and hand-typed codes; it no
  // longer reads or writes localStorage (persistence is handled above).
  useEffect(() => {
    const code = refInput.trim().toUpperCase()
    if (!code) {
      setRefStatus('idle')
      setReferrerName(null)
      return
    }
    setRefStatus('checking')
    let cancelled = false
    const timer = setTimeout(() => {
      void (async () => {
        const preview = await previewReferral(code)
        if (cancelled) return
        if (preview?.valid) {
          setReferrerName(preview.referrerName ?? null)
          setRefStatus('valid')
        } else {
          setReferrerName(null)
          setRefStatus('invalid')
        }
      })()
    }, 500)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [refInput])

  useEffect(() => {
    if (!refReady) return
    if (status !== 'authenticated' || !session?.idToken) return
    setLoading(true)
    fetch(apiUrl('/auth/oauth/google'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idToken: session.idToken,
        ...(referralCodeRef.current ? { referralCode: referralCodeRef.current } : {}),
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
  }, [status, session, router, refReady])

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
          referralCode: referralCode || undefined,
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

        {refStatus === 'valid' && (
          <div className="mb-6 px-[0.9rem] py-[0.7rem] border border-[var(--border-bright)] rounded-md bg-[var(--green-glow)] text-[0.88rem]">
            {referrerName ? (
              <>
                Invited by <strong>{referrerName}</strong> — you&apos;ll get free credits when you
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
          <input
            type="text"
            placeholder="Referral code (optional)"
            aria-label="Referral code (optional)"
            value={refInput}
            onChange={(e) => setRefInput(e.target.value.toUpperCase())}
            autoComplete="off"
            spellCheck={false}
            className="px-[0.9rem] py-[0.7rem]"
          />
          {refStatus === 'valid' && (
            <p className="text-[0.85rem] text-[var(--green)] -mt-2">
              {referrerName ? (
                <>
                  Invited by <strong>{referrerName}</strong>
                </>
              ) : (
                'Referral code applied'
              )}
            </p>
          )}
          {refStatus === 'invalid' && (
            <p className="text-[0.85rem] text-[var(--muted)] -mt-2">Code not recognized</p>
          )}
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
