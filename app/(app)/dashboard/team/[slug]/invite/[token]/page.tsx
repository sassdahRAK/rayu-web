'use client'
export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { useCustomer } from '@/lib/useCustomer'
import { actionClass, PageHeader } from '@/components/app/ui'

type State = 'idle' | 'accepting' | 'joined' | 'failed'

const cardClass = 'rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5'
const primaryBtnClass = actionClass('primary', 'md')
const ghostBtnClass = actionClass('outline', 'md')

/**
 * Accept-invite landing page (/dashboard/team/<slug>/invite/<token>).
 *
 * The token is the authorization, but the backend still requires the signed-in
 * account's email to match the invited address, so a forwarded or leaked link
 * cannot buy someone a free seat on a paid team. A visitor who is not signed in
 * is sent through Google first and returns here.
 */
export default function AcceptInvitePage() {
  const routeParams = useParams<{ slug: string; token: string }>()
  const slug = routeParams.slug
  const inviteToken = routeParams.token
  const router = useRouter()
  const { token, status } = useCustomer()
  const [state, setState] = useState<State>('idle')
  const [error, setError] = useState('')

  const accept = useCallback(async () => {
    if (!token) return
    setState('accepting')
    setError('')
    try {
      const res = await fetch(apiUrl(`/organizations/invites/${inviteToken}/accept`), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = (await res.json().catch(() => ({}))) as { message?: string | string[] }
      if (!res.ok) {
        const msg = Array.isArray(data.message) ? data.message.join(', ') : data.message
        setError(msg ?? `Could not accept the invite (${res.status})`)
        setState('failed')
        return
      }
      setState('joined')
      // A fresh sign-in is what puts the team claims on the token. The team page
      // works immediately either way, so just go there.
      setTimeout(() => router.push(`/dashboard/team/${slug}`), 1200)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setState('failed')
    }
  }, [token, inviteToken, slug, router])

  // Auto-accept as soon as a session is available. The user already clicked the
  // link, so making them click a second button adds nothing.
  useEffect(() => {
    if (token && state === 'idle') void accept()
  }, [token, state, accept])

  return (
    <div className="mx-auto max-w-[620px] space-y-5">
      <PageHeader eyebrow="Organization" title={`Join ${slug}`} description="Team invite" />

      {/* This pair is correct here, not the B-1 defect: the gate is
          `status === 'unauthenticated' AND !token`, so a Rayu-token holder (an
          email/password user) is never told to sign in. */}
      {status === 'unauthenticated' && !token && (
        <div className={cardClass}>
          <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]">
            Sign in with the Google account this invite was sent to, and you will join the team
            automatically.
          </p>
          <button className={`${primaryBtnClass} mt-4`} onClick={() => void signIn('google')}>
            Sign in to accept
          </button>
        </div>
      )}

      {state === 'accepting' && (
        <p role="status" className="m-0 text-[13px] text-[var(--mute)]">
          Accepting your invite…
        </p>
      )}

      {state === 'joined' && (
        <div
          role="status"
          className="rounded-[12px] border border-[var(--success-line)] bg-[var(--success-tint)] p-4 text-[13px] text-[var(--success)]"
        >
          You are in. Taking you to the team…
        </div>
      )}

      {state === 'failed' && (
        <div role="alert" className="rounded-[12px] border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4">
          <p className="m-0 text-[13px] leading-[1.5] text-[var(--danger)]">{error}</p>
          <p className="mt-2 mb-4 text-[12px] leading-[1.45] text-[var(--body)]">
            Invites expire after 7 days and only work for the address they were sent to. Ask the
            team admin to send a new one if this link is stale.
          </p>
          <Link href="/dashboard/team" className={ghostBtnClass}>
            Back to teams
          </Link>
        </div>
      )}
    </div>
  )
}
