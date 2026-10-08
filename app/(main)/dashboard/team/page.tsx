'use client'
export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'
import {
  billingStatusLabel,
  poolUsedPct,
  type TeamMembership,
} from '@/lib/team'
import { useRayuToken } from '@/lib/useRayuToken'

/**
 * "Your team" landing page: the memberships this account holds (0 or 1 in this
 * version) plus the create-a-team call to action.
 *
 * It talks to the backend DIRECTLY with the Rayu bearer token, which is the
 * pattern every other authenticated page here uses (see useRayuToken). There is
 * deliberately no Next.js API pass-through: adding one would mean a second place
 * that has to know about auth, and the browser already holds a token scoped to
 * exactly these endpoints.
 */
export default function TeamPage() {
  const { token, authError, status } = useRayuToken()
  const [teams, setTeams] = useState<TeamMembership[] | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!token) return
    try {
      const res = await fetch(apiUrl('/organizations/mine'), {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        setError(`Could not load your teams (${res.status})`)
        return
      }
      setTeams((await res.json()) as TeamMembership[])
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const cardClass =
    "relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]"

  // Auth here is a valid `rayu_session` in localStorage (see lib/useRayuToken):
  // an email/password user has one but no NextAuth cookie, so NextAuth's
  // `unauthenticated` status must NOT gate this page. Wait for the session
  // lookup to resolve, then only gate on the actual Rayu token.
  if (status === 'loading') {
    return (
      <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
        <span className="font-['Times_New_Roman',monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">TEAM</span>
        <h1 className="mt-2">Teams</h1>
        <p className="opacity-60">Loading…</p>
      </main>
    )
  }

  if (!token) {
    return (
      <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
        <span className="font-['Times_New_Roman',monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">TEAM</span>
        <h1 className="mt-2">Teams</h1>
        <p className="opacity-60">Please sign in to manage a team.</p>
      </main>
    )
  }

  return (
    <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
      <div className="mb-6">
        <span className="font-['Times_New_Roman',monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">TEAM</span>
        <h1 className="mt-2 mb-[0.35rem]">Teams</h1>
        <p className="opacity-60 m-0">
          One payment, many people: a team buys a single plan and shares its credit pool.
          Members sign in with their company Google account and join automatically.
        </p>
      </div>

      {(error || authError) && (
        <div className={`${cardClass} mb-6 !border-[var(--red)] !bg-[rgba(255,51,102,0.05)]`}>
          <p className="text-[var(--red)] m-0">{error || authError}</p>
        </div>
      )}

      {teams == null ? (
        <p className="opacity-50">Loading…</p>
      ) : teams.length === 0 ? (
        <div className={`${cardClass} !border-[var(--border-bright)]`}>
          <h2 className="font-['Orbitron',sans-serif] text-[1.1rem] mt-0">
            Create a team
          </h2>
          <ul className="opacity-70 text-[0.9rem] leading-[1.9] pl-5">
            <li>You pay once for a team plan and become its admin</li>
            <li>Invite as many people as you like — the credit pool is the only limit</li>
            <li>Set a per-person credit quota, or let the pool split equally</li>
            <li>
              With Google Workspace, anyone signing in with your company domain joins
              automatically — no invite needed
            </li>
          </ul>
          <Link
            href="/dashboard/team/new"
            className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none px-[22px] py-2.5 text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-block shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out]"
          >
            Create a team
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {teams.map((m) => {
            const org = m.organization
            const pool = org.creditPool
            const pct = poolUsedPct(pool)
            return (
              <Link
                key={org.id}
                href={`/dashboard/team/${org.slug}`}
                className={`${cardClass} block no-underline text-inherit`}
              >
                <div className="flex justify-between items-start gap-3 flex-wrap">
                  <div>
                    <div className="flex items-center gap-[0.6rem]">
                      <span className="font-['Orbitron',sans-serif] text-[1.2rem] font-bold">
                        {org.name}
                      </span>
                      <span className="inline-flex items-center font-['Times_New_Roman',monospace] text-[0.9rem] px-3 py-1 rounded bg-[rgba(255,255,255,0.04)] text-[var(--text)] border border-[var(--border)] font-medium">{m.role}</span>
                    </div>
                    <div className="opacity-55 text-[0.82rem] mt-[5px]">
                      /{org.slug}
                      {org.ssoDomain ? ` · auto-join ${org.ssoDomain}` : ' · invite only'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-['DM_Mono',monospace] text-[0.95rem]">
                      {pool ? `${pool.remainingCredits.toLocaleString()} / ${pool.totalCredits.toLocaleString()}` : '—'}
                    </div>
                    <div className="opacity-50 text-[0.75rem]">team credits left</div>
                  </div>
                </div>
                {pool && pool.totalCredits > 0 && (
                  <div className="mt-[0.9rem] h-1.5 bg-[var(--bg3)] rounded-[3px] overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${pct}%`,
                        background: pct >= 90 ? 'var(--red)' : pct >= 75 ? '#f5a623' : 'var(--green)',
                      }}
                    />
                  </div>
                )}
                <div className="text-[0.78rem] opacity-55 mt-2">
                  {billingStatusLabel(org)}
                </div>
              </Link>
            )
          })}
          <p className="opacity-45 text-[0.78rem] m-0">
            One team per account in this version. Leave your current team before creating another.
          </p>
        </div>
      )}
    </main>
  )
}
