'use client'
export const dynamic = 'force-dynamic'

import { signIn, useSession } from 'next-auth/react'
import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { apiUrl } from '@/lib/config'
import { buildVscodeRedirect, parseVscodeLoginParams } from '@/lib/vscodeLogin'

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

  return (
    <main className="container">
      <h1>Connect Rayucode for VS Code</h1>
      <div className="card mt-6">
        {phase === 'loading' && <p>Loading…</p>}
        {phase === 'invalid' && (
          <p className="text-[var(--muted)]">
            This page must be opened by the Rayucode extension. Missing or
            invalid login parameters.
          </p>
        )}
        {phase === 'signin' && (
          <>
            <p>Sign in to connect VS Code:</p>
            <button
              className="btn"
              onClick={() => void signIn('google', { callbackUrl: window.location.href })}
            >
              Sign in to continue
            </button>
          </>
        )}
        {phase === 'exchanging' && <p>Authorizing VS Code…</p>}
        {phase === 'done' && (
          <>
            <p>
              Success! VS Code should come to the front. If it doesn&apos;t, use
              the button below — some browsers need a click before opening an
              application link.
            </p>
            {redirect !== '' && (
              <a className="btn mt-4" href={redirect}>
                Open VS Code
              </a>
            )}
          </>
        )}
        {phase === 'error' && (
          <p className="text-[#ff6b6b]">Login failed: {message}</p>
        )}
      </div>
    </main>
  )
}

export default function VscodeLoginPage() {
  return (
    <Suspense fallback={<main className="container">Loading…</main>}>
      <VscodeLoginInner />
    </Suspense>
  )
}
