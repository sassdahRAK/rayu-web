'use client'

import { signIn, useSession } from 'next-auth/react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { persistRayuSession, type RayuSession, type TransientExchangeFields } from '@/lib/useRayuToken'
import { stashReferralClaimable } from '@/lib/referralClaimFlag'
import { useReferralPreview } from '@/lib/useReferralPreview'
import AuthShell, { AuthLoading, Icon, authStyles as s } from '../_auth/AuthShell'

// Persists the ?ref= invite code across navigation and the Google OAuth
// round-trip (the code must survive leaving the site and coming back).
const REFERRAL_CODE_KEY = 'rayu_referral_code'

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
        router.push('/dashboard')
      })
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
      .finally(() => setLoading(false))
  }, [status, session, router, refReady])

  return (
    <AuthShell
      title="Create your Rayu Code account"
      intro="Sign up with Google. Free credits are added to your balance, and the account works in the CLI, VS Code and Rayu Studio."
    >
      {refStatus === 'valid' && (
        <div className={s.note}>
          <Icon name="gift" />
          <div>
            {referrerName ? (
              <>
                Invited by <strong>{referrerName}</strong>. You&apos;ll get free credits when you
                sign up.
              </>
            ) : (
              'Referral code applied'
            )}
          </div>
        </div>
      )}

      <div className={s.field}>
        <label className={s.fieldLabel} htmlFor="referral-code">
          Referral code <span>(optional)</span>
        </label>
        <input
          id="referral-code"
          type="text"
          placeholder="Paste an invite code"
          aria-label="Referral code (optional)"
          aria-describedby="referral-hint"
          value={refInput}
          onChange={(e) => setRefInput(e.target.value.toUpperCase())}
          autoComplete="off"
          spellCheck={false}
          className={s.input}
        />
        <p id="referral-hint" className={`${s.hint}${refStatus === 'valid' ? ` ${s.ok}` : ''}`} aria-live="polite">
          {refStatus === 'valid' && (
            <>
              <Icon name="check" size={14} />
              {referrerName ? (
                <>
                  Invited by <strong>{referrerName}</strong>
                </>
              ) : (
                'Referral code applied'
              )}
            </>
          )}
          {refStatus === 'invalid' && 'Code not recognized'}
        </p>
      </div>

      <button
        type="button"
        className={`hbtn hbtn-primary ${s.primary}`}
        onClick={() => void signIn('google', { callbackUrl: '/dashboard' })}
        disabled={loading}
        aria-busy={loading}
      >
        {loading ? 'Creating your account…' : 'Sign up with Google'}
      </button>

      {error && <p className={s.errorLine} role="alert">{error}</p>}

      <p className={s.alt}>
        Already have an account? <Link href="/sign-in">Sign in</Link>
      </p>
    </AuthShell>
  )
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<AuthLoading title="Create your Rayu Code account" />}>
      <SignUpInner />
    </Suspense>
  )
}
