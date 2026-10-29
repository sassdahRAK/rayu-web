'use client'
export const dynamic = 'force-dynamic'

import { signIn, useSession } from 'next-auth/react'
import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { apiUrl } from '@/lib/config'
import { buildVscodeRedirect, parseVscodeLoginParams } from '@/lib/vscodeLogin'
import AuthShell, { AuthLoading, ClientCard, Status, Steps, authStyles as s, type StepState } from '../_auth/AuthShell'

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

  const params = parseVscodeLoginParams(search)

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
        const res = await fetch(apiUrl('/vscode/exchange'), {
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
        const target = buildVscodeRedirect(code, params.state)
        setRedirect(target)
        setPhase('done')
        // Hand the code back to the waiting extension. Some browsers require a
        // user gesture before following a custom scheme, which is why the manual
        // link below is rendered rather than relying on this alone.
        window.location.href = target
      } catch (err) {
        setMessage(err instanceof Error ? err.message : String(err))
        setPhase('error')
      }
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
        <Status tone="error" title="Login failed" detail={message}>
          The sign-in request may have expired or already been used. Start
          sign-in again from VS Code.
        </Status>
      )}
    </AuthShell>
  )
}

const VSCODE_ICON = (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 2.8 17 4.3v11.4L14 17.2 6.2 10 14 2.8Z" /><path d="M14 2.8v14.4" /><path d="M6.2 10 3 7.4 3 12.6 6.2 10" /></svg>
)

export default function VscodeLoginPage() {
  return (
    <Suspense fallback={<AuthLoading title="Connect Rayucode for VS Code" />}>
      <VscodeLoginInner />
    </Suspense>
  )
}
