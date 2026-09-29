'use client'
export const dynamic = 'force-dynamic'

import { signIn, useSession } from 'next-auth/react'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'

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

  return (
    <main className="container">
      <h1>Connect Rayu Studio</h1>
      <div className="card mt-6">
        {phase === 'loading' && <p>Checking your Rayu account…</p>}
        {phase === 'invalid' && <p className="text-[var(--muted)]">This sign-in link is invalid or expired. Start again from Rayu Studio.</p>}
        {phase === 'signin' && (
          <>
            <p>Sign in to RayuCode to continue to Studio. Your Google credentials stay on rayucode.com.</p>
            <button className="btn mt-4" onClick={() => void signIn('google', { callbackUrl: window.location.href })}>
              Sign in with Google
            </button>
          </>
        )}
        {phase === 'authorizing' && <p>Authorizing Rayu Studio…</p>}
        {phase === 'done' && (
          <>
            <p>Returning to Rayu Studio…</p>
            {redirectUrl && <a className="btn mt-4" href={redirectUrl}>Open Rayu Studio</a>}
          </>
        )}
        {phase === 'error' && <p className="text-[#ff6b6b]">Sign-in failed: {error}</p>}
      </div>
    </main>
  )
}

export default function StudioLoginPage() {
  return <Suspense fallback={<main className="container">Loading…</main>}><StudioLoginInner /></Suspense>
}
