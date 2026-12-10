'use client'
export const dynamic = 'force-dynamic'

import { signIn, useSession } from 'next-auth/react'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { apiUrl } from '@/lib/config'
import { buildLoopbackRedirect, clientDisplayName, exchangePathFor, parseCliLoginParams } from '@/lib/cliLogin'
import { consumeAutoReauthAttempt, exchangeDeviceLoginCode } from '@/lib/loginExchange'
import AuthShell, { AuthLoading, ClientCard, Status, Steps, authStyles as s, type StepState } from '../_auth/AuthShell'
import { SquareTerminal } from 'lucide-react'

type Phase = 'loading' | 'invalid' | 'signin' | 'exchanging' | 'done' | 'error'

function CliLoginInner() {
  const search = useSearchParams()
  const { data: session, status } = useSession()
  const [phase, setPhase] = useState<Phase>('loading')
  const [message, setMessage] = useState<string>('')
  const [redirectUrl, setRedirectUrl] = useState<string>('')
  const started = useRef(false)
  const reauthDispatched = useRef(false)

  const params = useMemo(() => parseCliLoginParams(search), [search])

  useEffect(() => {
    if (status === 'loading') return
    if (reauthDispatched.current) return
    if (!params) {
      setPhase('invalid')
      return
    }
    if (status !== 'authenticated') {
      setPhase('signin')
      return
    }
    if (!session?.idToken || session?.tokenError) {
      if (consumeAutoReauthAttempt(params.state)) {
        reauthDispatched.current = true
        setPhase('loading')
        void signIn('google', { callbackUrl: window.location.href })
      } else {
        setPhase('signin')
      }
      return
    }
    if (started.current) return
    started.current = true
    setPhase('exchanging')
    void (async () => {
      const result = await exchangeDeviceLoginCode({
        url: apiUrl(exchangePathFor(params.client)),
        idToken: session.idToken,
        state: params.state,
      })
      if (!result.ok) {
        if (result.reauthRequired) {
          if (consumeAutoReauthAttempt(params.state)) {
            reauthDispatched.current = true
            setPhase('loading')
            void signIn('google', { callbackUrl: window.location.href })
          } else {
            started.current = false
            setPhase('signin')
          }
          return
        }
        setMessage(result.message)
        setPhase('error')
        return
      }
      const redirect = buildLoopbackRedirect(params.port, result.code, params.state)
      setRedirectUrl(redirect)
      setPhase('done')
      // Hand the code back to the waiting app on 127.0.0.1.
      window.location.href = redirect
    })()
  }, [status, session, params])

  // Presentation only: map the existing phase to the progress list.
  const productName = clientDisplayName(params?.client ?? 'cli')
  const appLabel =
    params?.client === 'desktop'
      ? 'RayuCode Desktop'
      : params?.client === 'vscode'
        ? 'VS Code'
        : 'your terminal'

  const steps = (p: Phase): { label: string; state: StepState }[] => {
    const at = p === 'signin' ? 0 : p === 'exchanging' ? 1 : p === 'done' ? 3 : -1
    return [
      { label: 'Sign in with Google', state: at > 0 ? 'done' : at === 0 ? 'current' : 'todo' },
      { label: `Authorize ${productName}`, state: at > 1 ? 'done' : at === 1 ? 'current' : 'todo' },
      { label: `Return to ${appLabel}`, state: at > 2 ? 'done' : 'todo' },
    ]
  }

  return (
    <AuthShell
      eyebrow="Device sign-in"
      title={`Connect ${productName}`}
      intro={`${productName} opened this page to sign in. Approving gives that app on this computer access to your account. Your other RayuCode apps keep their own sign-in.`}
    >
      <ClientCard
        icon={TERM_ICON}
        name={productName}
        meta={params ? <>app on this computer · port {params.port}</> : 'app on this computer'}
      />

      {phase !== 'invalid' && phase !== 'error' && <Steps items={steps(phase)} />}

      {phase === 'loading' && <Status tone="loading" title="Loading…" />}
      {phase === 'invalid' && (
        <Status tone="error" title="This link can't be used">
          This page must be opened by {productName}. Missing or invalid login
          parameters. Start sign-in again from {appLabel}.
        </Status>
      )}
      {phase === 'signin' && (
        <>
          <p className={s.intro}>Sign in to connect {productName}:</p>
          <button
            type="button"
            className={`hbtn hbtn-primary ${s.primary}`}
            onClick={() => void signIn('google', { callbackUrl: window.location.href })}
          >
            Sign in to continue
          </button>
        </>
      )}
      {phase === 'exchanging' && <Status tone="loading" title={`Authorizing ${productName}…`} />}
      {phase === 'done' && (
        <>
          <Status tone="ok" title={`Success! You can return to ${appLabel}.`}>
            If it doesn&apos;t continue automatically, you may close this tab.
          </Status>
          {redirectUrl !== '' && (
            <a className={`hbtn hbtn-primary ${s.primary}`} href={redirectUrl}>
              Return to {productName}
            </a>
          )}
        </>
      )}
      {phase === 'error' && (
        <>
          <Status tone="error" title="Login failed" detail={message}>
            The sign-in request could not be completed. Try signing in with Google
            again, or start a fresh sign-in from {appLabel}.
          </Status>
          <button
            type="button"
            className={`hbtn hbtn-primary ${s.primary}`}
            onClick={() => void signIn('google', { callbackUrl: window.location.href })}
          >
            Sign in with Google again
          </button>
        </>
      )}
    </AuthShell>
  )
}

const TERM_ICON = <SquareTerminal size={20} strokeWidth={1.6} aria-hidden="true" />

export default function CliLoginPage() {
  return (
    <Suspense fallback={<AuthLoading title="Connect Rayu CLI" />}>
      <CliLoginInner />
    </Suspense>
  )
}
