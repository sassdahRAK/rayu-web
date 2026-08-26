'use client'
export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from '../../../../../../../../../packages/shared/src/lib/config'
import { useRayuToken } from '../../../../../../../../../packages/shared/src/lib/useRayuToken'

type State = 'idle' | 'accepting' | 'joined' | 'failed'

/**
 * Accept-invite landing page (/dashboard/team/<slug>/invite/<token>).
 *
 * The token is the authorization, but the backend still requires the signed-in
 * account's email to match the invited address — so a forwarded or leaked link
 * cannot buy someone a free seat on a paid team. A visitor who is not signed in
 * is sent through Google first and returns here.
 */
export default function AcceptInvitePage() {
  const routeParams = useParams<{ slug: string; token: string }>()
  const slug = routeParams.slug
  const inviteToken = routeParams.token
  const router = useRouter()
  const { token, status } = useRayuToken()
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
      // A fresh sign-in is what puts the team claims on the token; the team page
      // works immediately either way, so just go there.
      setTimeout(() => router.push(`/dashboard/team/${slug}`), 1200)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setState('failed')
    }
  }, [token, inviteToken, slug, router])

  // Auto-accept as soon as a session is available: the user already clicked the
  // link, so making them click a second button adds nothing.
  useEffect(() => {
    if (token && state === 'idle') void accept()
  }, [token, state, accept])

  const cardClass =
    "relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]"

  return (
    <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16 !max-w-[620px]">
      <span className="font-['Times_New_Roman',monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">TEAM INVITE</span>
      <h1 className="mt-2">Join {slug}</h1>

      {status === 'unauthenticated' && !token && (
        <div className={cardClass}>
          <p className="mt-0 opacity-70">
            Sign in with the Google account this invite was sent to, and you&apos;ll join the
            team automatically.
          </p>
          <button
            className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-[22px] py-2.5 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out]"
            onClick={() => void signIn('google')}
          >
            Sign in to accept
          </button>
        </div>
      )}

      {state === 'accepting' && <p className="opacity-60">Accepting your invite…</p>}

      {state === 'joined' && (
        <div className={`${cardClass} !border-[var(--green)] !bg-[var(--green-glow)]`}>
          <p className="text-[var(--green)] m-0">
            You&apos;re in. Taking you to the team…
          </p>
        </div>
      )}

      {state === 'failed' && (
        <div className={`${cardClass} !border-[var(--red)] !bg-[rgba(255,51,102,0.05)]`}>
          <p className="text-[var(--red)] mt-0">{error}</p>
          <p className="opacity-60 text-[0.85rem] mb-4">
            Invites expire after 7 days and only work for the address they were sent to. Ask the
            team admin to send a new one if this link is stale.
          </p>
          <Link
            href="/dashboard/team"
            className="bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] px-4 py-2 text-[1.08rem] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)]"
          >
            Back to teams
          </Link>
        </div>
      )}
    </main>
  )
}
