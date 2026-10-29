'use client'
export const dynamic = 'force-dynamic'

import { signIn, useSession } from 'next-auth/react'
import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { apiUrl } from '@/lib/config'
import { buildLoopbackRedirect, parseCliLoginParams } from '@/lib/cliLogin'
import AuthShell, { AuthLoading, ClientCard, Status, Steps, authStyles as s, type StepState } from '../_auth/AuthShell'

type Phase = 'loading' | 'invalid' | 'signin' | 'exchanging' | 'done' | 'error'

function CliLoginInner() {
  const search = useSearchParams()
  const { data: session, status } = useSession()
  const [phase, setPhase] = useState<Phase>('loading')
  const [message, setMessage] = useState<string>('')
  const started = useRef(false)

  const params = parseCliLoginParams(search)

  useEffect(() => {
    if (status === 'loading') return
    if (!params) {
      setPhase('invalid')
      return
    }
    if (status !== 'authenticated') {
      setPhase('signin')
      return
    }
    if (started.current) return
    started.current = true
    setPhase('exchanging')
    void (async () => {
      try {
        const idToken = session?.idToken
        if (!idToken) throw new Error('Could not get a Google ID token')
        const res = await fetch(apiUrl('/cli/exchange'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ state: params.state }),
        })
        if (!res.ok) {
          throw new Error(`Exchange failed (${res.status})`)
        }
        const { code } = (await res.json()) as { code: string }
        const redirect = buildLoopbackRedirect(params.port, code, params.state)
        setPhase('done')
        // Hand the code back to the waiting CLI on 127.0.0.1.
        window.location.href = redirect
      } catch (err) {
        setMessage(err instanceof Error ? err.message : String(err))
        setPhase('error')
      }
    })()
  }, [status, session, params])

  // Presentation only: map the existing phase to the progress list.
  const steps = (p: Phase): { label: string; state: StepState }[] => {
    const at = p === 'signin' ? 0 : p === 'exchanging' ? 1 : p === 'done' ? 3 : -1
    return [
      { label: 'Sign in with Google', state: at > 0 ? 'done' : at === 0 ? 'current' : 'todo' },
      { label: 'Authorize this terminal', state: at > 1 ? 'done' : at === 1 ? 'current' : 'todo' },
      { label: 'Return to your terminal', state: at > 2 ? 'done' : 'todo' },
    ]
  }

  return (
    <AuthShell
      eyebrow="Device sign-in"
      title="Connect Rayu CLI"
      intro="Your terminal opened this page to sign in. Approving gives that rayu session access to your account."
    >
      <ClientCard
        icon={TERM_ICON}
        name="Rayu CLI"
        meta={params ? <>terminal on this computer · port {params.port}</> : 'terminal'}
      />

      {phase !== 'invalid' && phase !== 'error' && <Steps items={steps(phase)} />}

      {phase === 'loading' && <Status tone="loading" title="Loading…" />}
      {phase === 'invalid' && (
        <Status tone="error" title="This link can't be used">
          This page must be opened by the Rayu CLI. Missing or invalid login
          parameters. Run <code>/login</code> in your terminal to get a fresh link.
        </Status>
      )}
      {phase === 'signin' && (
        <>
          <p className={s.intro}>Sign in to connect your terminal:</p>
          <button
            type="button"
            className={`hbtn hbtn-primary ${s.primary}`}
            onClick={() => void signIn('google', { callbackUrl: window.location.href })}
          >
            Sign in to continue
          </button>
        </>
      )}
      {phase === 'exchanging' && <Status tone="loading" title="Authorizing your terminal…" />}
      {phase === 'done' && (
        <Status tone="ok" title="Success! You can return to your terminal.">
          If it doesn&apos;t continue automatically, you may close this tab.
        </Status>
      )}
      {phase === 'error' && (
        <Status tone="error" title="Login failed" detail={message}>
          The sign-in request may have expired or already been used. Run{' '}
          <code>/login</code> in your terminal to start again.
        </Status>
      )}
    </AuthShell>
  )
}

const TERM_ICON = (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2.5" y="3.5" width="15" height="13" rx="2.5" /><path d="m6 8 2.5 2L6 12" /><path d="M10.5 12.5h3.5" /></svg>
)

export default function CliLoginPage() {
  return (
    <Suspense fallback={<AuthLoading title="Connect Rayu CLI" />}>
      <CliLoginInner />
    </Suspense>
  )
}
