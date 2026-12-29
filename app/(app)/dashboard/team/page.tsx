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
import { ArrowRight, Plus } from 'lucide-react'
import { apiUrl } from '@/lib/config'
import {
  billingStatusLabel,
  poolUsedPct,
  teamAllowance,
  type TeamMembership,
} from '@/lib/team'
import { useCustomer } from '@/lib/useCustomer'
import { actionClass, Button, PageHeader, Pill, Skeleton, Surface } from '@/components/app/ui'

const cardClass = 'rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5'

const BENEFITS = [
  'You pay once for a team plan and become its admin.',
  'Invite as many people as you like. The shared credits are the only limit.',
  'Set a credit limit per person, or let everyone split the credits equally.',
  'With Google Workspace, anyone who signs in with your company domain joins automatically, with no invite needed.',
]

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
      setError('')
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
        <Surface>
          <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]">
            Please sign in to manage a team.
          </p>
        </Surface>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Organization"
        title="Team"
        description="One plan, shared credits, and automatic joins through your company domain."
        actions={
          <Link href="/dashboard/team/new" className={actionClass('primary', 'md')}>
            <Plus size={15} aria-hidden />
            Create a team
          </Link>
        }
      />

      {(error || authError) && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--danger-line)] bg-[var(--danger-tint)] px-4 py-3 text-[13px] text-[var(--danger)]"
        >
          <span>{error || authError}</span>
          {error && (
            <Button variant="outline" size="sm" onClick={() => void load()}>
              Try again
            </Button>
          )}
        </div>
      )}

      {teams == null ? (
        <Skeleton h={140} />
      ) : teams.length === 0 ? (
        <section className={cardClass}>
          <h2 className="m-0 text-[16px] font-semibold tracking-[-0.015em] text-[var(--ink-strong)]">
            Create a team
          </h2>
          <p className="m-0 mt-1.5 text-[13px] leading-[1.55] text-[var(--body)]">
            Share one credit pool and one bill across everyone you invite.
          </p>
          <ol className="m-0 mt-4 list-none space-y-3 p-0">
            {BENEFITS.map((item, i) => (
              <li key={item} className="flex gap-3 text-[13px] leading-[1.55] text-[var(--body)]">
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] font-mono text-[10.5px] font-semibold text-[var(--mute)]"
                >
                  {i + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ol>
          <Link href="/dashboard/team/new" className={`${actionClass('primary', 'md')} mt-5`}>
            Create a team
            <ArrowRight size={14} aria-hidden />
          </Link>
        </section>
      ) : (
        <div className="grid gap-4">
          {teams.map((m) => {
            const org = m.organization
            const pool = org.creditPool
            const pct = poolUsedPct(pool)
            const allowance = pool ? teamAllowance(pool) : 0
            return (
              <Link
                key={org.id}
                href={`/dashboard/team/${org.slug}`}
                className={`${cardClass} group block text-inherit no-underline transition-colors hover:border-[var(--hairline-strong)]`}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[16px] font-semibold tracking-[-0.015em] text-[var(--ink-strong)]">
                        {org.name}
                      </span>
                      <Pill tone="info">{m.role}</Pill>
                    </div>
                    <div className="mt-1 break-words font-mono text-[11px] text-[var(--mute)]">
                      /{org.slug}
                      {org.ssoDomain
                        ? ` · automatic join for ${org.ssoDomain}`
                        : ' · invite only'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-[15px] font-semibold tabular-nums text-[var(--ink-strong)]">
                      {/* Denominator is the whole allowance (plan plus purchased
                          credits): against the plan alone a topped-up team would
                          read e.g. "12,000 / 10,000". */}
                      {pool
                        ? `${pool.remainingCredits.toLocaleString()} / ${allowance.toLocaleString()}`
                        : 'None'}
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
                      Team credits left
                    </div>
                  </div>
                </div>

                {pool && allowance > 0 && (
                  <div
                    className="mt-3.5 h-1.5 overflow-hidden rounded-full bg-[var(--canvas-3)]"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(pct)}
                    aria-label={`${org.name} team credits used`}
                  >
                    <div
                      className="h-full rounded-full transition-[width] duration-500"
                      style={{
                        width: `${pct}%`,
                        background:
                          pct >= 90 ? 'var(--danger)' : pct >= 75 ? 'var(--warn)' : 'var(--primary)',
                      }}
                    />
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-3">
                  <span className="text-[12px] text-[var(--mute)]">{billingStatusLabel(org)}</span>
                  <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--primary-text)]">
                    Open team
                    <ArrowRight
                      size={13}
                      aria-hidden
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </div>
              </Link>
            )
          })}
          <p className="m-0 text-[12px] leading-[1.5] text-[var(--mute)]">
            One team per account in this version. Leave your current team before creating another.
          </p>
        </div>
      )}
    </div>
  )
}
