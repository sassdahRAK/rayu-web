'use client'
export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { joinBlockedReason, type JoinLinkPreview } from '@/lib/team'
import { useCustomer } from '@/lib/useCustomer'
import { PageHeader } from '@/components/app/ui'

const cardClass = 'rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5'
const primaryBtnClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)] disabled:cursor-not-allowed disabled:opacity-50'
const ghostBtnClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)] disabled:cursor-not-allowed disabled:opacity-50'
const inputClass =
  'h-9 w-full rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3 text-[13px] text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--mute)] focus:border-[var(--primary)]'

/**
 * Request-to-join landing page (/dashboard/team/<slug>/join/<token>).
 *
 * This is the shareable half of team onboarding, and it is deliberately NOT the
 * accept-invite page: an email invite grants a seat (open it and you are in),
 * while a join link is meant to be forwarded, so holding it only lets someone
 * ASK. Nothing here creates a seat. It files a request, and a team admin
 * approves it.
 *
 * The visitor must be signed in first, so the request carries a real account
 * rather than a typed-in address. That is what makes the admin's approve click
 * unambiguous about who they are letting in.
 */
export default function RequestToJoinPage() {
  const routeParams = useParams<{ slug: string; token: string }>()
  const slug = routeParams.slug
  const joinToken = routeParams.token
  const router = useRouter()
  const { token, status } = useCustomer()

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

  return (
    <div className="mx-auto max-w-[620px] space-y-6">
      <PageHeader
        eyebrow="Organization"
        title={`Join ${teamName}`}
        description={
          preview
            ? `/${preview.team.slug} · ${preview.team.memberCount} member${
                preview.team.memberCount === 1 ? '' : 's'
              }${preview.team.ssoDomain ? ` · ${preview.team.ssoDomain}` : ''}`
            : 'Join a team'
        }
      />

      {/* This pair is correct here, not the B-1 defect: the gate is
          `status === 'unauthenticated' AND !token`, so a Rayu-token holder (an
          email/password user) is never told to sign in. */}
      {status === 'unauthenticated' && !token && (
        <div className={cardClass}>
          <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]">
            Sign in first. Your request is sent to the team admin from your own account, so they
            know exactly who they are approving.
          </p>
          <button className={`${primaryBtnClass} mt-4`} onClick={() => void signIn('google')}>
            Sign in to continue
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4">
          <p className="m-0 mb-4 text-[13px] leading-[1.5] text-[var(--danger)]">{error}</p>
          <Link href="/dashboard/team" className={ghostBtnClass}>
            Back to teams
          </Link>
        </div>
      )}

      {notice && !error && (
        <div className="rounded-lg border border-[var(--primary-line)] bg-[var(--primary-tint)] p-4 text-[13px] text-[var(--primary-text)]">
          {notice}
        </div>
      )}

      {preview && !error && (
        <div className={cardClass}>
          {isMember ? (
            <>
              <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]">
                You are already on this team.
              </p>
              <button
                className={`${primaryBtnClass} mt-4`}
                onClick={() => router.push(`/dashboard/team/${preview.team.slug}`)}
              >
                Go to the team
              </button>
            </>
          ) : pending ? (
            <>
              <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]">
                Your request is in. A team admin has to approve it before you get a seat. You will
                see the team on your dashboard once they do.
              </p>
              <p className="mt-2 text-[12px] text-[var(--mute)]">
                Asked {new Date(preview.request!.createdAt).toLocaleString()}
              </p>
              <button
                className={`${ghostBtnClass} mt-4`}
                disabled={busy}
                onClick={() => void send('cancel', 'Request withdrawn')}
              >
                Withdraw my request
              </button>
            </>
          ) : blocked ? (
            <>
              <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]">{blocked}</p>
              <Link href="/dashboard/team" className={`${ghostBtnClass} mt-4`}>
                Back to teams
              </Link>
            </>
          ) : (
            <>
              <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]">
                This link lets you ask to join. A team admin approves requests, so you are not a
                member and cannot spend the team&apos;s credits until they do.
              </p>
              {preview.request?.status === 'rejected' && (
                <p className="mt-3 text-[13px] text-[var(--warn)]">
                  A previous request of yours was declined. You can ask again, and the admin will
                  see that this is a second ask.
                </p>
              )}
              <label
                htmlFor="join-message"
                className="mb-1.5 mt-4 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]"
              >
                Add a note for the admin (optional)
              </label>
              <input
                id="join-message"
                className={inputClass}
                maxLength={280}
                placeholder="e.g. I'm the new backend contractor"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
              <button
                className={`${primaryBtnClass} mt-4`}
                disabled={busy}
                onClick={() => void send('request', 'Request sent. Waiting for an admin.')}
              >
                {busy ? 'Sending…' : 'Ask to join'}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
