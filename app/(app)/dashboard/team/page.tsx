'use client'
export const dynamic = 'force-dynamic'

/**
 * "Your team" landing page: the memberships this account holds (0 or 1 in this
 * version) plus the create-a-team call to action.
 *
 * It talks to the backend DIRECTLY with the Rayu bearer token, which is the
 * pattern every other authenticated page here uses (see useRayuToken). There is
 * deliberately no Next.js API pass-through: adding one would mean a second place
 * that has to know about auth, and the browser already holds a token scoped to
 * exactly these endpoints.
 *
 * Only the chrome uses the console's hairline primitives here. The fetch, the
 * auth gating, and every link are unchanged.
 */
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'
import {
  billingStatusLabel,
  poolUsedPct,
  teamAllowance,
  type TeamMembership,
} from '@/lib/team'
import { useCustomer } from '@/lib/useCustomer'
import { PageHeader, Pill, Skeleton } from '@/components/app/ui'

const cardClass = 'rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5'
const cardTitle = 'text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]'
const overline =
  'font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]'

export default function TeamPage() {
  const { token, authError, status } = useCustomer()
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

  // Auth here is a valid `rayu_session` in localStorage (see lib/useRayuToken):
  // an email/password user has one but no NextAuth cookie, so NextAuth's
  // `unauthenticated` status must NOT gate this page. Wait for the session
  // lookup to resolve, then only gate on the actual Rayu token.
  if (status === 'loading' && !token) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Organization"
          title="Team"
          description="One plan, shared credits, and automatic joins through your company domain."
        />
        <Skeleton h={140} />
      </div>
    )
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Organization" title="Team" />
        <div className={cardClass}>
          <p className="text-[13px] leading-[1.5] text-[var(--body)]">
            Please sign in to manage a team.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Organization"
        title="Team"
        description="One plan, shared credits, and automatic joins through your company domain."
        actions={
          <Link
            href="/dashboard/team/new"
            className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
          >
            Create a team
          </Link>
        }
      />

      {(error || authError) && (
        <div className="rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-[13px] text-[var(--danger)]">
          {error || authError}
        </div>
      )}

      {teams == null ? (
        <Skeleton h={140} />
      ) : teams.length === 0 ? (
        <section className={cardClass}>
          <h2 className={cardTitle}>Create a team</h2>
          <ul className="mb-0 mt-3 list-disc space-y-1.5 pl-5 text-[13px] leading-[1.5] text-[var(--body)]">
            <li>You pay once for a team plan and become its admin.</li>
            <li>Invite as many people as you like. The shared credits are the only limit.</li>
            <li>Set a credit limit per person, or let everyone split the credits equally.</li>
            <li>
              With Google Workspace, anyone who signs in with your company domain joins
              automatically, with no invite needed.
            </li>
          </ul>
          <Link
            href="/dashboard/team/new"
            className="mt-5 inline-flex h-9 items-center gap-2 rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
          >
            Create a team
          </Link>
        </section>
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
                className={`${cardClass} block text-inherit no-underline transition-colors hover:border-[var(--hairline-soft)]`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
                        {org.name}
                      </span>
                      <Pill tone="info">{m.role}</Pill>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-[var(--mute)]">
                      /{org.slug}
                      {org.ssoDomain
                        ? ` · automatic join for ${org.ssoDomain}`
                        : ' · invite only'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-[13px] text-[var(--ink)]">
                      {/* Denominator is the whole allowance (plan plus purchased
                          credits): against the plan alone a topped-up team would
                          read e.g. "12,000 / 10,000". */}
                      {pool
                        ? `${pool.remainingCredits.toLocaleString()} / ${teamAllowance(pool).toLocaleString()}`
                        : 'None'}
                    </div>
                    <div className={overline}>Team credits left</div>
                  </div>
                </div>
                {pool && teamAllowance(pool) > 0 && (
                  <div className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-[var(--canvas-3)]">
                    <div
                      className="h-full"
                      style={{
                        width: `${pct}%`,
                        background:
                          pct >= 90 ? 'var(--danger)' : pct >= 75 ? 'var(--warn)' : 'var(--primary)',
                      }}
                    />
                  </div>
                )}
                <div className="mt-2 text-[12px] text-[var(--mute)]">{billingStatusLabel(org)}</div>
              </Link>
            )
          })}
          <p className="m-0 text-[12px] text-[var(--mute)]">
            One team per account in this version. Leave your current team before creating another.
          </p>
        </div>
      )}
    </div>
  )
}
