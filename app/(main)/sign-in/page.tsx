'use client'

import { signIn, useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useCallback, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { persistRayuSession, type RayuSession, type TransientExchangeFields } from '@/lib/useRayuToken'
import { stashReferralClaimable } from '@/lib/referralClaimFlag'
import AuthShell, { AuthLoading, Icon, authStyles as s } from '../_auth/AuthShell'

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

  // Where to land after signing in, honouring a same-site ?next= and rejecting
  // protocol-relative or absolute targets so the query cannot redirect off-site.
  const getRedirectTarget = useCallback(
    (defaultTarget: string) => {
      const next = search.get('next')
      if (next && next.startsWith('/') && !next.startsWith('//')) {
        return next
      }
      return defaultTarget
    },
    [search],
  )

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
        const data = (await res.json()) as RayuSession & TransientExchangeFields
        persistRayuSession(data)
        if (data.referralClaimable) stashReferralClaimable()
        localStorage.removeItem(REFERRAL_CODE_KEY)
        router.push(getRedirectTarget('/dashboard'))
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false))
  }, [status, session, router, refReady, referral, getRedirectTarget])

  return (
    <AuthShell
      title="Sign in to Rayu Code"
      intro="Use your Google account. The same account works in the CLI, VS Code and Rayu Studio."
    >
      {referral && (
        <div className={s.note}>
          <Icon name="gift" />
          <div>
            {referral.name ? (
              <>
                Invited by <strong>{referral.name}</strong>. Create an account to get your free
                credits.
              </>
            ) : (
              'Referral code applied'
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        className={`hbtn hbtn-primary ${s.primary}`}
        onClick={() => void signIn('google', { callbackUrl: getRedirectTarget('/dashboard') })}
        disabled={loading}
        aria-busy={loading}
      >
        {loading ? 'Signing you in…' : 'Continue with Google'}
      </button>

      {error && <p className={s.errorLine} role="alert">{error}</p>}

      <p className={s.alt}>
        Don&apos;t have an account? <Link href="/sign-up">Create one</Link>
      </p>
    </AuthShell>
  )
}

export default function SignInPage() {
  return (
    <Suspense fallback={<AuthLoading title="Sign in to Rayu Code" />}>
      <SignInInner />
    </Suspense>
  )
}
