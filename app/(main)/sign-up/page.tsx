'use client'

import { signIn, useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { authPageHref, resolveAuthNext } from '@/lib/authNext'
import { persistRayuSession, type RayuSession, type TransientExchangeFields } from '@/lib/useRayuToken'
import { stashReferralClaimable } from '@/lib/referralClaimFlag'
import { useReferralPreview } from '@/lib/useReferralPreview'
import AuthShell, { AuthLoading, Icon, authStyles as s } from '../_auth/AuthShell'
import BrandMark from '../components/BrandMark'
import { useRelayLang } from '../components/relayLang'
import { X } from 'lucide-react'

// Persists the ?ref= invite code across navigation and the Google OAuth
// round-trip (the code must survive leaving the site and coming back).
const REFERRAL_CODE_KEY = 'rayu_referral_code'

const COPY = {
  en: {
    title: 'Create your Rayu Code account',
    intro:
      'Sign up with Google. Free credits are added to your balance, and the account works in the CLI, VS Code and Rayu Studio.',
    inviteTicket: 'Invite ticket',
    optional: 'Optional',
    referralCode: 'Referral code',
    placeholder: 'Paste an invite code',
    clear: 'Clear referral code',
    applied: 'Referral code applied',
    invalid: 'Code not recognized',
    hint: 'Paste a friend’s invite code if you have one.',
    creating: 'Creating your account…',
    signUpGoogle: 'Sign up with Google',
    haveAccount: 'Already have an account?',
    signIn: 'Sign in',
  },
  km: {
    title: 'បង្កើតគណនី Rayu Code របស់អ្នក',
    intro:
      'ចុះឈ្មោះដោយ Google។ ឥណទានឥតគិតថ្លៃត្រូវបានបន្ថែមទៅសមតុល្យរបស់អ្នក ហើយគណនីនេះប្រើបានក្នុង CLI, VS Code និង Rayu Studio។',
    inviteTicket: 'សំបុត្រអញ្ជើញ',
    optional: 'ស្រេចចិត្ត',
    referralCode: 'កូដណែនាំ',
    placeholder: 'បញ្ចូលកូដអញ្ជើញ',
    clear: 'សម្អាតកូដណែនាំ',
    applied: 'បានប្រើកូដណែនាំ',
    invalid: 'មិនស្គាល់កូដនេះទេ',
    hint: 'បញ្ចូលកូដអញ្ជើញពីមិត្តភក្តិ ប្រសិនបើអ្នកមាន។',
    creating: 'កំពុងបង្កើតគណនីរបស់អ្នក…',
    signUpGoogle: 'ចុះឈ្មោះដោយ Google',
    haveAccount: 'មានគណនីរួចហើយមែនទេ?',
    signIn: 'ចូលគណនី',
  },
} as const

function SignUpInner() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const search = useSearchParams()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  // Manual "Referral code" field — pre-filled from a ?ref link / stored code,
  // then freely editable so a user can also type a code by hand.
  const [refInput, setRefInput] = useState('')
  // Inline feedback for the field. An unrecognized code is still submitted
  // (the backend is fail-open) but flagged so the user can correct it.
  const { status: refStatus, referrerName } = useReferralPreview(refInput)
  // Latest code to submit — the typed value is the most recent intent, so it
  // wins over any ?ref/stored code. Held in a ref so typing never re-fires the
  // one-shot OAuth exchange below.
  const referralCode = refInput.trim().toUpperCase()
  const referralCodeRef = useRef('')
  // True once the ?ref/stored code has been loaded — the OAuth exchange waits
  // for it so a link-borne code is never raced.
  const [refReady, setRefReady] = useState(false)
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const t = COPY[lang]
  // Preserve a safe same-site ?next= (path, query and hash) through the OAuth
  // round-trip and the link to sign-in; invalid targets fall back to /dashboard.
  const nextParam = search.get('next')
  const nextTarget = resolveAuthNext(nextParam)
  const switchHref = authPageHref('/sign-in', nextParam)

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
        const data = (await res.json()) as RayuSession & TransientExchangeFields
        persistRayuSession(data)
        // Navigation follows immediately, so the dashboard cannot see the
        // exchange response — hand the one-shot flag across the redirect.
        if (data.referralClaimable) stashReferralClaimable()
        localStorage.removeItem(REFERRAL_CODE_KEY)
        router.push(nextTarget)
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false))
  }, [status, session, router, refReady, nextTarget])

  return (
    <AuthShell
      title={t.title}
      intro={t.intro}
    >
      {/* Counterfoil: the invite field is a detachable ticket stub. The status
          lives inline beneath the field and is announced politely. */}
      <div className={s.stub}>
        <div className={s.stubHead}>
          <span>{t.inviteTicket}</span>
          <span>{t.optional}</span>
        </div>
        <div className={s.field}>
          <label className={s.fieldLabel} htmlFor="referral-code">
            {t.referralCode}
          </label>
          <div className={s.inputRow}>
            <input
              id="referral-code"
              type="text"
              placeholder={t.placeholder}
              aria-describedby="referral-hint"
              aria-invalid={refStatus === 'invalid'}
              value={refInput}
              onChange={(e) => setRefInput(e.target.value.toUpperCase())}
              autoComplete="off"
              spellCheck={false}
              className={s.input}
            />
            {refInput && (
              <button
                type="button"
                className={s.clear}
                onClick={() => setRefInput('')}
                aria-label={t.clear}
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          <p
            id="referral-hint"
            className={`${s.hint}${refStatus === 'valid' ? ` ${s.ok}` : refStatus === 'invalid' ? ` ${s.invalid}` : ''}`}
            aria-live="polite"
          >
            {refStatus === 'valid' && (
              <>
                <Icon name="check" size={16} />
                {referrerName ? (
                  km ? (
                    <>
                      អញ្ជើញដោយ <strong>{referrerName}</strong>
                    </>
                  ) : (
                    <>
                      Invited by <strong>{referrerName}</strong>
                    </>
                  )
                ) : (
                  t.applied
                )}
              </>
            )}
            {refStatus === 'invalid' && (
              <>
                <Icon name="alert" size={16} />
                {t.invalid}
              </>
            )}
            {refStatus === 'idle' && !refInput && t.hint}
          </p>
        </div>
      </div>

      <button
        type="button"
        className={s.primary}
        onClick={() => void signIn('google', { callbackUrl: authPageHref('/sign-up', nextParam) })}
        disabled={loading}
        aria-busy={loading}
      >
        <span className={s.providerMark} aria-hidden="true">
          <BrandMark of="gemini-login" size={18} />
        </span>
        <span>{loading ? t.creating : t.signUpGoogle}</span>
      </button>

      {error && (
        <p className={s.errorLine} role="alert">
          <Icon name="alert" size={16} />
          <span>{error}</span>
        </p>
      )}

      <p className={s.alt}>
        {t.haveAccount} <Link href={switchHref}>{t.signIn}</Link>
      </p>
    </AuthShell>
  )
}

export default function SignUpPage() {
  const [lang] = useRelayLang()
  return (
    <Suspense fallback={<AuthLoading title={COPY[lang].title} />}>
      <SignUpInner />
    </Suspense>
  )
}
