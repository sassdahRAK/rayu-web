'use client'

/**
 * "Pro features via team Acme": the plan a team member actually gets.
 *
 * `/me/entitlements` already resolves the EFFECTIVE features (personal union
 * team plan) and reports `teamPlanCode`, but it does not carry the team's NAME.
 * This reads `GET /organizations/mine` for that, and only renders when the team
 * plan outranks the member's own plan. A Pro member on a Team team does not
 * need to be told their Free seat is irrelevant.
 *
 * Best-effort throughout: any failed read renders nothing rather than guessing
 * which plan is in force.
 */
import { useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { normalizePlan, tierOfCode, type Plan } from '@/lib/plans'

interface Entitlements {
  plan?: { code?: string | null; tier?: number | null } | null
  effectivePlan?: { viaTeam?: boolean; code?: string | null; name?: string | null } | null
  teamPlanCode?: string | null
}

interface Membership {
  organization?: {
    name?: string
    plan?: { code?: string; name?: string } | null
  } | null
}

const auth = (token: string): RequestInit => ({
  headers: { Authorization: `Bearer ${token}` },
})

async function planNameFor(code: string): Promise<string | null> {
  try {
    const res = await fetch(apiUrl('/plans'))
    if (res.ok) {
      const raw = (await res.json()) as unknown
      if (Array.isArray(raw)) {
        const plan = raw
          .map((row) => normalizePlan(row))
          .find((p): p is Plan => p != null && p.code === code)
        if (plan) return plan.name
      }
    }
  } catch {
    // Fall through to the team endpoint / the code itself.
  }
  try {
    const res = await fetch(apiUrl('/plans/team'))
    if (res.ok) {
      const raw = (await res.json()) as unknown
      if (Array.isArray(raw)) {
        const plan = raw
          .map((row) => normalizePlan(row, true))
          .find((p): p is Plan => p != null && p.code === code)
        if (plan) return plan.name
      }
    }
  } catch {
    // The code is still readable, and it is the contract's stable identifier.
  }
  return null
}

export default function TeamFeatureNotice({
  token,
  className,
}: {
  token: string | null | undefined
  className?: string
}) {
  const [notice, setNotice] = useState<{ planName: string; teamName: string } | null>(null)

  useEffect(() => {
    if (!token) {
      setNotice(null)
      return
    }
    let cancelled = false
    void (async () => {
      try {
        const [entRes, mineRes] = await Promise.all([
          fetch(apiUrl('/me/entitlements'), auth(token)),
          fetch(apiUrl('/organizations/mine'), auth(token)),
        ])
        if (!entRes.ok || !mineRes.ok) return
        const ent = (await entRes.json()) as Entitlements
        const teamCode = ent.teamPlanCode
        if (!teamCode) return
        // Prefer the backend's live DB-tier `effectivePlan.viaTeam` flag so
        // admin-created and private dynamic team plans work without static codes.
        if (typeof ent.effectivePlan?.viaTeam === 'boolean') {
          if (!ent.effectivePlan.viaTeam) return
        } else if ((tierOfCode(teamCode) ?? 0) <= (tierOfCode(ent.plan?.code) ?? 0)) {
          return
        }

        const memberships = (await mineRes.json()) as Membership[]
        if (!Array.isArray(memberships)) return
        const membership =
          memberships.find((m) => m.organization?.plan?.code === teamCode) ?? memberships[0]
        const teamName = membership?.organization?.name?.trim()
        if (!teamName) return

        const name =
          membership?.organization?.plan?.name?.trim() ||
          (await planNameFor(teamCode)) ||
          teamCode
        if (!cancelled) setNotice({ planName: name, teamName })
      } catch {
        // Nothing to show; the page's own plan display stands.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token])

  if (!notice || !token) return null

  return (
    <div
      className={
        className ??
        'rounded-lg border border-[var(--primary-line)] bg-[var(--primary-tint)] p-4 text-[13px] leading-[1.5] sm:p-5'
      }
      role="status"
    >
      <p className="font-sans font-semibold text-[var(--primary-text)]">
        You get {notice.planName} features through team {notice.teamName}.
      </p>
    </div>
  )
}
