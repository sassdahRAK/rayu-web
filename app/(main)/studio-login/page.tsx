'use client'
export const dynamic = 'force-dynamic'

import { signIn, useSession } from 'next-auth/react'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import AuthShell, { AuthLoading, ClientCard, Status, Steps, authStyles as s, type StepState } from '../_auth/AuthShell'

type Phase = 'loading' | 'invalid' | 'signin' | 'authorizing' | 'done' | 'error'

function StudioLoginInner() {
  const search = useSearchParams()
  const { status } = useSession()
  const [phase, setPhase] = useState<Phase>('loading')
  const [error, setError] = useState('')
  const [redirectUrl, setRedirectUrl] = useState('')
  const started = useRef(false)
  const state = search.get('state') ?? ''
  const redirectUri = search.get('redirect_uri') ?? ''
  const valid = useMemo(
    () => /^[A-Za-z0-9_-]{32,128}$/.test(state) && !!redirectUri,
    [state, redirectUri],
  )

  useEffect(() => {
    if (status === 'loading') return
    if (!valid) {
      setPhase('invalid')
      return
    }
    if (status !== 'authenticated') {
      setPhase('signin')
      return
    }
    if (started.current) return
    started.current = true
    setPhase('authorizing')
    void (async () => {
      try {
        const response = await fetch('/api/studio-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ state, redirectUri }),
          cache: 'no-store',
        })
        const result = (await response.json()) as { redirectUrl?: string; error?: string }
        if (!response.ok || !result.redirectUrl) throw new Error(result.error || 'Studio sign-in failed.')
        setRedirectUrl(result.redirectUrl)
        setPhase('done')
        window.location.assign(result.redirectUrl)
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : String(cause))
        setPhase('error')
      }
    })()
  }, [status, valid, state, redirectUri])

  // Presentation only: map the existing phase to the progress list.
  const steps = (p: Phase): { label: string; state: StepState }[] => {
    const at = p === 'signin' ? 0 : p === 'authorizing' ? 1 : p === 'done' ? 2 : -1
    return [
      { label: 'Sign in with Google', state: at > 0 ? 'done' : at === 0 ? 'current' : 'todo' },
      { label: 'Authorize Rayu Studio', state: at > 1 ? 'done' : at === 1 ? 'current' : 'todo' },
      { label: 'Return to Rayu Studio', state: at === 2 ? 'current' : 'todo' },
    ]
  }

  return (
    <AuthShell
      eyebrow="Studio sign-in"
      title="Connect Rayu Studio"
      intro="Sign in to RayuCode to continue to Studio. Your Google credentials stay on rayucode.com."
    >
      <ClientCard icon={STUDIO_ICON} name="Rayu Studio" meta="studio.rayucode.com" />

      {phase !== 'invalid' && phase !== 'error' && <Steps items={steps(phase)} />}

      {phase === 'loading' && <Status tone="loading" title="Checking your Rayu account…" />}
      {phase === 'invalid' && (
        <Status tone="error" title="This sign-in link is invalid or expired">
          Start again from Rayu Studio.
        </Status>
      )}
      {phase === 'signin' && (
        <button
          type="button"
          className={`hbtn hbtn-primary ${s.primary}`}
          onClick={() => void signIn('google', { callbackUrl: window.location.href })}
        >
          Sign in with Google
        </button>
      )}
      {phase === 'authorizing' && <Status tone="loading" title="Authorizing Rayu Studio…" />}
      {phase === 'done' && (
        <>
          <Status tone="ok" title="Returning to Rayu Studio…" />
          {redirectUrl && <a className={`hbtn hbtn-primary ${s.primary}`} href={redirectUrl}>Open Rayu Studio</a>}
        </>
      )}
      {phase === 'error' && (
        <Status tone="error" title="Sign-in failed" detail={error}>
          Start again from Rayu Studio.
        </Status>
      )}
    </AuthShell>
  )
}

const STUDIO_ICON = (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5" /><path d="M2.5 7h15" /><path d="M8 7v9.5" /></svg>
)

export default function StudioLoginPage() {
  return <Suspense fallback={<AuthLoading title="Connect Rayu Studio" />}><StudioLoginInner /></Suspense>
}
