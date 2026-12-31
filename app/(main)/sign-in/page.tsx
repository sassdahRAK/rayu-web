'use client'

import { signIn, useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { authPageHref, resolveAuthNext } from '@/lib/authNext'
import { persistRayuSession, type RayuSession, type TransientExchangeFields } from '@/lib/useRayuToken'
import { stashReferralClaimable } from '@/lib/referralClaimFlag'
import AuthShell, { AuthLoading, Icon, authStyles as s } from '../_auth/AuthShell'
import BrandMark from '../components/BrandMark'
import { useRelayLang } from '../components/relayLang'

const REFERRAL_CODE_KEY = 'rayu_referral_code'

const COPY = {
  en: {
    title: 'Sign in to Rayu Code',
    intro: 'Use your Google account. The same account works in the CLI, VS Code and Rayu Studio.',
    referralApplied: 'Referral code applied',
    signingIn: 'Signing you in…',
    continueGoogle: 'Continue with Google',
    noAccount: "Don't have an account?",
    createOne: 'Create one',
  },
  km: {
    title: 'ចូលគណនី Rayu Code',
    intro: 'ប្រើគណនី Google របស់អ្នក។ គណនីដដែលនេះប្រើបានក្នុង CLI, VS Code និង Rayu Studio។',
    referralApplied: 'បានប្រើកូដណែនាំ',
    signingIn: 'កំពុងចូលគណនី…',
    continueGoogle: 'បន្តជាមួយ Google',
    noAccount: 'មិនទាន់មានគណនីមែនទេ?',
    createOne: 'បង្កើតគណនី',
  },
} as const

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
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const t = COPY[lang]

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

  // Where to land after signing in: a safe same-site ?next= (path, query and
  // hash preserved), otherwise the dashboard. Off-site, malformed and auth-loop
  // targets are dropped so the query can never redirect away or spin.
  const nextParam = search.get('next')
  const nextTarget = resolveAuthNext(nextParam)
  const switchHref = authPageHref('/sign-up', nextParam)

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
        router.push(nextTarget)
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false))
  }, [status, session, router, refReady, referral, nextTarget])

  return (
    <AuthShell
      title={t.title}
      intro={t.intro}
    >
      {referral && (
        <div className={s.note}>
          <Icon name="gift" />
          <div>
            {referral.name ? (
              km ? (
                <>
                  អ្នកត្រូវបានអញ្ជើញដោយ <strong>{referral.name}</strong>។ បង្កើតគណនីដើម្បីទទួលបានឥណទានឥតគិតថ្លៃ។
                </>
              ) : (
                <>
                  Invited by <strong>{referral.name}</strong>. Create an account to get your free
                  credits.
                </>
              )
            ) : (
              t.referralApplied
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        className={s.primary}
        onClick={() => void signIn('google', { callbackUrl: authPageHref('/sign-in', nextParam) })}
        disabled={loading}
        aria-busy={loading}
      >
        <span className={s.providerMark} aria-hidden="true">
          <BrandMark of="gemini-login" size={18} />
        </span>
        <span>{loading ? t.signingIn : t.continueGoogle}</span>
      </button>

      {error && (
        <p className={s.errorLine} role="alert">
          <Icon name="alert" size={16} />
          <span>{error}</span>
        </p>
      )}

      <p className={s.alt}>
        {t.noAccount} <Link href={switchHref}>{t.createOne}</Link>
      </p>
    </AuthShell>
  )
}

export default function SignInPage() {
  const [lang] = useRelayLang()
  return (
    <Suspense fallback={<AuthLoading title={COPY[lang].title} />}>
      <SignInInner />
    </Suspense>
  )
}
