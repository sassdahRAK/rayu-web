'use client'
export const dynamic = 'force-dynamic'

import { signIn, useSession } from 'next-auth/react'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { apiUrl } from '@/lib/config'
import { buildVscodeRedirect, parseVscodeLoginParams } from '@/lib/vscodeLogin'
import { consumeAutoReauthAttempt, exchangeDeviceLoginCode } from '@/lib/loginExchange'
import AuthShell, { AuthLoading, ClientCard, Status, Steps, authStyles as s, type StepState } from '../_auth/AuthShell'
import { CodeXml } from 'lucide-react'

/**
 * The VS Code login bridge — sibling of /cli-login.
 *
 * Same three hops as the CLI: sign in with Google, exchange the ID token for a
 * one-time code, hand the code back to the client. Two differences:
 *
 *   - the exchange goes to `/vscode/exchange`, so the backend binds the code to
 *     the `vscode` client and it cannot be redeemed at `/cli/token`;
 *   - the hand-back is a `vscode://rayu-dev.rayucode/auth` deep link rather than
 *     a `http://127.0.0.1:<port>/callback` redirect, so the extension needs no
 *     loopback server and there is no port in the query.
 *
 * The redirect target is built from a hardcoded extension id in
 * lib/vscodeLogin.ts — never from the query string — so this page cannot be
 * turned into an open redirect carrying a valid one-time code.
 */
type Phase = 'loading' | 'invalid' | 'signin' | 'exchanging' | 'done' | 'error'

function VscodeLoginInner() {
  const search = useSearchParams()
  const { data: session, status } = useSession()
  const [phase, setPhase] = useState<Phase>('loading')
  const [message, setMessage] = useState<string>('')
  const [redirect, setRedirect] = useState<string>('')
  const started = useRef(false)
  const reauthDispatched = useRef(false)

  const params = useMemo(() => parseVscodeLoginParams(search), [search])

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
        url: apiUrl('/vscode/exchange'),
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
      const target = buildVscodeRedirect(result.code, params.state)
      setRedirect(target)
      setPhase('done')
      // Hand the code back to the waiting extension. Some browsers require a
      // user gesture before following a custom scheme, which is why the manual
      // link below is rendered rather than relying on this alone.
      window.location.href = target
    })()
  }, [status, session, params])

  // Presentation only: map the existing phase to the progress list.
  const steps = (p: Phase): { label: string; state: StepState }[] => {
    const at = p === 'signin' ? 0 : p === 'exchanging' ? 1 : p === 'done' ? 2 : -1
    return [
      { label: 'Sign in with Google', state: at > 0 ? 'done' : at === 0 ? 'current' : 'todo' },
      { label: 'Authorize VS Code', state: at > 1 ? 'done' : at === 1 ? 'current' : 'todo' },
      { label: 'Open VS Code', state: at === 2 ? 'current' : 'todo' },
    ]
  }

  return (
    <AuthShell
      eyebrow="Device sign-in"
      title="Connect Rayucode for VS Code"
      intro="The Rayucode extension opened this page to sign in. Approving gives the extension access to your account."
    >
      <ClientCard icon={VSCODE_ICON} name="Rayucode for VS Code" meta="VS Code extension · rayucode.rayucode" />

      {phase !== 'invalid' && phase !== 'error' && <Steps items={steps(phase)} />}

      {phase === 'loading' && <Status tone="loading" title="Loading…" />}
      {phase === 'invalid' && (
        <Status tone="error" title="This link can't be used">
          This page must be opened by the Rayucode extension. Missing or
          invalid login parameters. Start sign-in again from VS Code.
        </Status>
      )}
      {phase === 'signin' && (
        <>
          <p className={s.intro}>Sign in to connect VS Code:</p>
          <button
            type="button"
            className={`hbtn hbtn-primary ${s.primary}`}
            onClick={() => void signIn('google', { callbackUrl: window.location.href })}
          >
            Sign in to continue
          </button>
        </>
      )}
      {phase === 'exchanging' && <Status tone="loading" title="Authorizing VS Code…" />}
      {phase === 'done' && (
        <>
          <Status tone="ok" title="Success! VS Code should come to the front.">
            If it doesn&apos;t, use the button below. Some browsers need a click
            before opening an application link.
          </Status>
          {redirect !== '' && (
            <a className={`hbtn hbtn-primary ${s.primary}`} href={redirect}>
              Open VS Code
            </a>
          )}
        </>
      )}
      {phase === 'error' && (
        <>
          <Status tone="error" title="Login failed" detail={message}>
            The sign-in request could not be completed. Try signing in with Google
            again, or start sign-in again from VS Code.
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

const VSCODE_ICON = <CodeXml size={20} strokeWidth={1.6} aria-hidden="true" />

export default function VscodeLoginPage() {
  return (
    <Suspense fallback={<AuthLoading title="Connect Rayucode for VS Code" />}>
      <VscodeLoginInner />
    </Suspense>
  )
}
