'use client'
export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from '../../../../../../../../../packages/shared/src/lib/config'
import { joinBlockedReason, type JoinLinkPreview } from '../../../../../../../../../packages/shared/src/lib/team'
import { useRayuToken } from '../../../../../../../../../packages/shared/src/lib/useRayuToken'

/**
 * Request-to-join landing page (/dashboard/team/<slug>/join/<token>).
 *
 * This is the shareable half of team onboarding, and it is deliberately NOT the
 * accept-invite page: an email invite is an entitlement (open it and you are in),
 * while a join link is meant to be forwarded, so holding it only lets someone ASK.
 * Nothing here creates a seat — it files a request, and a team admin approves it.
 *
 * The visitor must be signed in first, so the request carries a real account
 * rather than a typed-in address: that is what makes the admin's "approve" click
 * unambiguous about who they are letting in.
 */
export default function RequestToJoinPage() {
  const routeParams = useParams<{ slug: string; token: string }>()
  const slug = routeParams.slug
  const joinToken = routeParams.token
  const router = useRouter()
  const { token, status } = useRayuToken()

  const [preview, setPreview] = useState<JoinLinkPreview | null>(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!token) return
    try {
      const res = await fetch(apiUrl(`/organizations/join/${joinToken}`), {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = (await res.json().catch(() => ({}))) as JoinLinkPreview & {
        message?: string | string[]
      }
      if (!res.ok) {
        const m = Array.isArray(data.message) ? data.message.join(', ') : data.message
        setError(m ?? `This join link is not valid (${res.status})`)
        return
      }
      setError('')
      setPreview(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [token, joinToken])

  useEffect(() => {
    void load()
  }, [load])

  async function send(path: string, okMessage: string) {
    if (!token) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const res = await fetch(apiUrl(`/organizations/join/${joinToken}/${path}`), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message.trim() || undefined }),
      })
      const data = (await res.json().catch(() => ({}))) as { message?: string | string[] }
      if (!res.ok) {
        const m = Array.isArray(data.message) ? data.message.join(', ') : data.message
        setError(m ?? `Request failed (${res.status})`)
        return
      }
      setNotice(okMessage)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const teamName = preview?.team.name ?? slug
  const blocked = preview ? joinBlockedReason(preview) : null
  const pending = preview?.request?.status === 'pending'
  const isMember = preview?.membership === 'member'

  const cardClass =
    "relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]"
  const ghostBtnClass =
    "bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] text-[1.08rem] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)]"
  const primaryBtnClass =
    "relative overflow-hidden bg-[var(--green)] text-[#030507] border-none text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out]"

  return (
    <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16 !max-w-[620px]">
      <span className="font-['Times_New_Roman',monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">JOIN A TEAM</span>
      <h1 className="mt-2">Join {teamName}</h1>
      {preview && (
        <p className="opacity-55 mb-5 mt-0 text-[0.85rem]">
          /{preview.team.slug} · {preview.team.memberCount}{' '}
          member{preview.team.memberCount === 1 ? '' : 's'}
          {preview.team.ssoDomain ? ` · ${preview.team.ssoDomain}` : ''}
        </p>
      )}

      {status === 'unauthenticated' && !token && (
        <div className={cardClass}>
          <p className="mt-0 opacity-70">
            Sign in first — your request is sent to the team admin from your account, so they
            know exactly who they are approving.
          </p>
          <button
            className={`${primaryBtnClass} px-[22px] py-2.5`}
            onClick={() => void signIn('google')}
          >
            Sign in to continue
          </button>
        </div>
      )}

      {error && (
        <div className={`${cardClass} !border-[var(--red)] !bg-[rgba(255,51,102,0.05)]`}>
          <p className="text-[var(--red)] mt-0">{error}</p>
          <Link href="/dashboard/team" className={`${ghostBtnClass} px-4 py-2`}>
            Back to teams
          </Link>
        </div>
      )}

      {notice && !error && (
        <div className={`${cardClass} mb-4 !border-[var(--green)] !bg-[var(--green-glow)]`}>
          <p className="text-[var(--green)] m-0">{notice}</p>
        </div>
      )}

      {preview && !error && (
        <div className={cardClass}>
          {isMember ? (
            <>
              <p className="mt-0 opacity-70">You&apos;re already on this team.</p>
              <button
                className={`${primaryBtnClass} px-5 py-[9px]`}
                onClick={() => router.push(`/dashboard/team/${preview.team.slug}`)}
              >
                Go to the team
              </button>
            </>
          ) : pending ? (
            <>
              <p className="mt-0 opacity-75">
                Your request is in. A team admin has to approve it before you get a seat —
                you&apos;ll see the team on your dashboard once they do.
              </p>
              <p className="opacity-50 text-[0.8rem]">
                Asked {new Date(preview.request!.createdAt).toLocaleString()}
              </p>
              <button
                className={`${ghostBtnClass} px-4 py-2 text-[0.82rem]`}
                disabled={busy}
                onClick={() => void send('cancel', 'Request withdrawn')}
              >
                Withdraw my request
              </button>
            </>
          ) : blocked ? (
            <>
              <p className="mt-0 opacity-75">{blocked}</p>
              <Link href="/dashboard/team" className={`${ghostBtnClass} px-4 py-2`}>
                Back to teams
              </Link>
            </>
          ) : (
            <>
              <p className="mt-0 opacity-70">
                This link lets you ask to join. A team admin approves requests, so you are not a
                member — and cannot spend the team&apos;s credits — until they do.
              </p>
              {preview.request?.status === 'rejected' && (
                <p className="text-[#f5a623] text-[0.82rem]">
                  A previous request of yours was declined. You can ask again, and the admin will
                  see that this is a second ask.
                </p>
              )}
              <label
                htmlFor="join-message"
                className="block text-[0.8rem] opacity-60 mb-1"
              >
                Add a note for the admin (optional)
              </label>
              <input
                id="join-message"
                className="bg-[var(--bg3)] border border-[var(--border)] text-[var(--text)] rounded-lg px-[0.8rem] py-[0.6rem] font-['Times_New_Roman',serif] text-[1.08rem] [transition:border-color_0.15s_ease,box-shadow_0.15s_ease] focus:outline-none focus:border-[var(--green)] focus:shadow-[0_0_0_3px_var(--green-glow)] w-full"
                maxLength={280}
                placeholder="e.g. I'm the new backend contractor"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <button
                className={`${primaryBtnClass} px-[22px] py-2.5 mt-[0.9rem]`}
                disabled={busy}
                onClick={() => void send('request', 'Request sent — waiting for an admin')}
              >
                {busy ? 'Sending…' : 'Ask to join'}
              </button>
            </>
          )}
        </div>
      )}
    </main>
  )
}
