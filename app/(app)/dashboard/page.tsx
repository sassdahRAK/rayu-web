'use client'
export const dynamic = 'force-dynamic'

/**
 * Overview — the landing surface of the console.
 *
 * Replaces the old tabbed dashboard: the horizontal tab bar is gone, every
 * former tab lives at its own route now (usage, credits, plan, api-keys,
 * models, referrals, team). This page shows the plan/credit state at a glance,
 * four KPIs, quick actions, and the last ten ledger rows.
 *
 * Data (the same reads the old page already performed, no new endpoints):
 *  - GET /me/entitlements  — plan fallback, credit config, daily-turn cap
 *  - GET /billing/overview — subscription status, period, credit balances
 *  - gateway GET /v1/credits — live (period-accurate) counters and reset ETA
 *  - GET /usage/v2/summary   — request count for the KPI row
 *  - GET /me/credit-history?limit=10 — the recent-activity ledger rows
 *
 * Pacing (the Credit-pacing switch): the mode and its lock come from the
 * BACKEND via /me/entitlements (which owns `users.limit_mode`), and the live
 * window counters come from the GATEWAY via /v1/credits (the same source the
 * CLI's /usage reads). Both are read in the same `loadAll` batch, so the
 * switch can never disagree with the write path.
 *
 * Every section stands on its own: a failed fetch hides that section, never
 * the page. Auth is a valid `rayu_session` in localStorage (see
 * lib/useRayuToken): an email/password user has one but no NextAuth cookie,
 * so NextAuth's `unauthenticated` status must NOT gate this page — only
 * `!token` does.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, RefreshCw } from 'lucide-react'
import { apiUrl, gatewayUrl } from '@/lib/config'
import { useCustomer } from '@/lib/useCustomer'
import { billingApi, usageApi, type BillingOverview, type LimitMode, type UsageSummaryV2 } from '@/lib/billingApi'
import { isPremiumPlan, periodProgress, type LedgerRow } from '@/lib/dashboard'
import PacingSwitch from '@/components/billing/PacingSwitch'
import TeamFeatureNotice from '@/components/TeamFeatureNotice'
import ReferralClaimPrompt from './ReferralClaimPrompt'
import ReferralInvitePrompt, { type ReferralProgram } from './ReferralInvitePrompt'
import {
  Button,
  DataTable,
  EmptyState,
  fmtDate,
  fmtDateTime,
  PageHeader,
  Pill,
  Skeleton,
  Stat,
  StatRow,
  Surface,
} from '@/components/app/ui'

/** GET /me/entitlements — only the fields this page surfaces. */
interface Entitlements {
  plan: { code: string; name: string; priceCents: number; currentPeriodEnd: string | null }
  /**
   * The EFFECTIVE plan: the team's tier when it outranks the member's personal
   * one (`viaTeam: true`). Optional so an older backend payload still renders.
   */
  effectivePlan?: {
    code: string
    name: string
    priceCents: number
    tier: number
    viaTeam: boolean
    currentPeriodEnd: string | null
  }
  creditAllowance: { creditsPerPeriod: number | null; topUpEnabled: boolean }
  creditConfig: { baselineCreditsPer1M: number; tokensPerCredit: number }
  maxDailyTurns: number | null
  topupBalance: number
  /**
   * Pacing mode + lock, owned by the BACKEND (`users.limit_mode`). The live
   * window counters come from the GATEWAY below; both are read in the same
   * `loadAll` batch, so the switch can never disagree with the write path.
   */
  pacing?: {
    limitMode: LimitMode
    limitModeLockedUntil: string | null
    /**
     * Whether this account may switch pacing off; Free may not. Computed by the
     * backend from the same rule its write path enforces, so this page never
     * offers a switch `PUT /billing/limit-mode` would reject.
     */
    canDisable?: boolean
  }
}

/** gateway GET /v1/credits — the counters the hero, KPIs, and pacing bars read. */
interface GatewayCredits {
  plan: string
  planName: string
  creditsPerPeriod: number | null
  usedCredits: number
  remainingCredits: number | null
  tokensPerCredit: number
  resetSeconds: number
  periodEnd: string | null
  topupBalance: number
  topUpEnabled: boolean
  maxDailyTurns: number | null
  turnsUsedToday: number
  turnsRemaining: number | null
  // Pacing windows: caps + live Redis counters, the same source the CLI /usage reads.
  creditsPerWeek?: number | null
  weekUsedCredits?: number
  weekResetSeconds?: number
  creditsPer5h?: number | null
  windowUsedCredits?: number
  windowResetSeconds?: number
  sessionWindowMinutes?: number
  limitMode?: LimitMode | null
}

const QUICK_ACTIONS = [
  {
    href: '/dashboard/credits',
    title: 'Top up',
    description: 'Add pay-as-you-go credits with KHQR or card.',
  },
  {
    href: '/dashboard/plan',
    title: 'Manage plan',
    description: 'Change, renew, or cancel your subscription.',
  },
  {
    href: '/dashboard/api-keys',
    title: 'Create key',
    description: 'Issue a secret key for scripts, CI, and apps.',
  },
  {
    href: '/dashboard/usage',
    title: 'View usage',
    description: 'Telemetry by model, provider, and day.',
  },
]

function fmtReset(seconds: number): string {
  if (!seconds || seconds <= 0) return '—'
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}k`
  return n.toLocaleString()
}

export default function DashboardOverviewPage() {
  // Single shared session instance (CustomerProvider) — the one-shot
  // referral-claim flag is consumed exactly once per load here.
  const { token, authError, status, referralClaimable } = useCustomer()

  // Each section owns its own state. `null` means "not loaded" (never fetched
  // yet, or the fetch failed), and an un-loaded section renders nothing — a
  // gateway outage must not blank the plan banner, and vice versa.
  const [ent, setEnt] = useState<Entitlements | null>(null)
  const [overview, setOverview] = useState<BillingOverview | null>(null)
  const [usage, setUsage] = useState<GatewayCredits | null>(null)
  const [summary, setSummary] = useState<UsageSummaryV2 | null>(null)
  const [history, setHistory] = useState<LedgerRow[] | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  // Referral program data, fetched ONCE per dashboard load and shared by the
  // two first-run modals. Sharing matters: GET /me/referrals is what mints the
  // user's code, so a second caller could consume the one-shot `isNewCode`.
  const [referral, setReferral] = useState<ReferralProgram | null>(null)
  const [claimVisible, setClaimVisible] = useState(false)
  const [inviteVisible, setInviteVisible] = useState(false)

  const loadAll = useCallback(async () => {
    if (!token) return
    setRefreshing(true)
    const auth = { headers: { Authorization: `Bearer ${token}` } }
    // Independent best-effort reads: each swallows its own failure so one dead
    // endpoint hides one section and nothing else.
    await Promise.all([
      (async () => {
        try {
          const res = await fetch(apiUrl('/me/entitlements'), auth)
          setEnt(res.ok ? ((await res.json()) as Entitlements) : null)
        } catch {
          setEnt(null)
        }
      })(),
      (async () => {
        try {
          setOverview(await billingApi.overview(token))
        } catch {
          setOverview(null)
        }
      })(),
      (async () => {
        try {
          const cr = await fetch(gatewayUrl('/v1/credits'), auth)
          setUsage(cr.ok ? ((await cr.json()) as GatewayCredits) : null)
        } catch {
          setUsage(null)
        }
      })(),
      (async () => {
        try {
          // 30-day window, the same default the usage page reads.
          setSummary(await usageApi.summary(token, 30))
        } catch {
          setSummary(null)
        }
      })(),
      (async () => {
        try {
          const res = await fetch(apiUrl('/me/credit-history?limit=10'), auth)
          setHistory(res.ok ? ((await res.json()) as LedgerRow[]) : null)
        } catch {
          setHistory(null)
        }
      })(),
    ])
    setRefreshing(false)
  }, [token])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  // First-run referral state. GET /me/referrals lazily mints the user's code and
  // answers `isNewCode: true` exactly on the call that minted it — a
  // server-authoritative one-time marker that needs no extra column and works
  // across browsers. Fetching it here (not inside each modal) also guarantees
  // the claim prompt and the invite modal cannot race to consume that flag.
  useEffect(() => {
    if (referralClaimable) setClaimVisible(true)
  }, [referralClaimable])

  // Exactly one request per access token, and its response is NEVER discarded.
  // The server consumes the one-shot `isNewCode` when it mints the code, so a
  // dropped response (which is what the usual `cancelled` cleanup does — App
  // Router runs effects twice in development, and an unmount mid-flight also
  // triggers it) would burn the signal and the modal would never appear. The
  // ref stops the second StrictMode run from firing a second request, and is
  // cleared on failure so a later token change can retry.
  const referralFetchedFor = useRef<string | null>(null)
  useEffect(() => {
    if (!token || referralFetchedFor.current === token) return
    referralFetchedFor.current = token
    void (async () => {
      try {
        const res = await fetch(apiUrl('/me/referrals'), {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) {
          referralFetchedFor.current = null
          return
        }
        const data = (await res.json()) as ReferralProgram
        // Sticky on isNewCode: two responses can land out of order and only one
        // of them carries the one-shot flag, so a later `false` must not retract
        // a modal the user is about to see.
        setReferral((prev) =>
          prev?.isNewCode && !data.isNewCode ? { ...data, isNewCode: true } : data,
        )
      } catch {
        referralFetchedFor.current = null
        // The invite link is a nicety — the referral page still works.
      }
    })()
  }, [token])

  // Show the invite modal only after an invited new user has finished the claim
  // prompt, so the two first-run dialogs never stack.
  useEffect(() => {
    if (!referral?.enabled || !referral.isNewCode || claimVisible) return
    setInviteVisible(true)
  }, [referral, claimVisible])

  // Stable handlers: the claim prompt re-subscribes its Escape listener on every
  // change of `onFinished`, so an inline arrow would churn it on each render.
  const closeClaimPrompt = useCallback(() => setClaimVisible(false), [])
  const closeInvite = useCallback(() => setInviteVisible(false), [])

  // Prefer the gateway's live (period-accurate) figures; fall back to the v2
  // billing overview's TEAM block (a team buyer's personal subscription is Free
  // by design), then the personal subscription, then entitlements' effective plan.
  const planCode =
    usage?.plan ?? overview?.team?.planCode ?? overview?.subscription.planCode ?? ent?.effectivePlan?.code ?? ent?.plan.code
  const planName =
    usage?.planName ?? overview?.team?.planName ?? overview?.subscription.planName ?? ent?.effectivePlan?.name ?? ent?.plan.name ?? 'Free plan'
  const periodEnd =
    usage?.periodEnd ?? overview?.team?.periodEnd ?? overview?.subscription.periodEnd ?? ent?.effectivePlan?.currentPeriodEnd ?? ent?.plan.currentPeriodEnd ?? null
  const creditsPerPeriod =
    usage?.creditsPerPeriod ?? ent?.creditAllowance.creditsPerPeriod ?? overview?.credits.subscriptionAllocated ?? null
  const usedCredits = usage?.usedCredits ?? overview?.credits.subscriptionUsed ?? 0
  const remainingCredits =
    usage?.remainingCredits ??
    (creditsPerPeriod != null ? Math.max(0, creditsPerPeriod - usedCredits) : null)
  const tokensPerCredit = usage?.tokensPerCredit ?? ent?.creditConfig.tokensPerCredit ?? 0
  const topupBalance =
    usage?.topupBalance ?? ent?.topupBalance ?? overview?.credits.paygBalance ?? 0
  const topUpEnabled = usage?.topUpEnabled ?? ent?.creditAllowance.topUpEnabled ?? overview?.credits.paygEnabled ?? false
  const maxDailyTurns = usage?.maxDailyTurns ?? ent?.maxDailyTurns ?? null
  const turnsRemaining =
    usage?.turnsRemaining ??
    (maxDailyTurns != null ? Math.max(0, maxDailyTurns - (usage?.turnsUsedToday ?? 0)) : null)
  const cappedTurns = maxDailyTurns != null && maxDailyTurns > 0

  const premium = isPremiumPlan(planCode)
  const usedPct = creditsPerPeriod && creditsPerPeriod > 0 ? Math.min(100, (usedCredits / creditsPerPeriod) * 100) : 0
  const meterColor = usedPct >= 90 ? 'var(--danger)' : usedPct >= 75 ? 'var(--warn)' : 'var(--primary)'
  const usedTokens = usedCredits * tokensPerCredit

  // The gateway's live reset ETA (the TTL of the period counter) is authoritative,
  // but it reads 0 whenever there is no counter — a plan with no period end, or a
  // period the counter has not been seeded for yet. A 0 must not SUPPRESS the
  // period-end fallback, or a paid plan renders "Resets in —" while `periodEnd`
  // sits right there in the same payload.
  const period = periodProgress(periodEnd)
  const resetLabel =
    usage && usage.resetSeconds > 0
      ? fmtReset(usage.resetSeconds)
      : period
        ? `${period.daysLeft}d`
        : '—'

  const heroLoaded = ent != null || overview != null || usage != null

  // Auth here is a valid `rayu_session` in localStorage (see lib/useRayuToken):
  // an email/password user has one but no NextAuth cookie, so NextAuth's
  // `unauthenticated` status must NOT gate this page. Wait for the session
  // lookup to resolve, then only gate on the actual Rayu token.
  if (status === 'loading' && !token) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Workspace"
          title="Overview"
          description="Plan, credits, and recent activity at a glance."
        />
        <Skeleton h={140} />
        <Skeleton h={96} />
        <Skeleton h={200} />
      </div>
    )
  }

  if (authError) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Workspace" title="Overview" />
        <Surface>
          <p className="text-sm text-[var(--danger)]">{authError}</p>
          <Link
            href="/sign-in"
            className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[var(--primary)] hover:underline"
          >
            Try signing in again <ArrowRight size={14} aria-hidden />
          </Link>
        </Surface>
      </div>
    )
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Workspace" title="Overview" />
        <Surface>
          <p className="text-sm text-[var(--body)]">
            Please sign in to view your plan, credits, and activity.
          </p>
          <Link
            href="/sign-in"
            className="mt-4 inline-flex h-10 items-center gap-2 rounded-md bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--canvas)] transition-colors hover:bg-[var(--primary-soft)]"
          >
            Sign in <ArrowRight size={14} aria-hidden />
          </Link>
        </Surface>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* First-run dialogs: invited new users answer the claim prompt first,
          then see their own invite link; everyone else sees the link once. */}
      {referralClaimable && token && referral && claimVisible && (
        <ReferralClaimPrompt
          token={token}
          program={referral}
          onClaimed={() => void loadAll()}
          onFinished={closeClaimPrompt}
        />
      )}
      {token && referral && inviteVisible && (
        <ReferralInvitePrompt data={referral} onClose={closeInvite} />
      )}

      <PageHeader
        eyebrow="Workspace"
        title="Overview"
        description="Plan, credits, and recent activity at a glance."
        actions={
          <>
            {/* Only while the program is live — otherwise this leads to a page
                that just says "referrals are currently unavailable". */}
            {referral?.enabled && (
              <Link
                href="/dashboard/referrals"
                className="inline-flex h-10 items-center gap-2 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-4 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
              >
                Invite friends
              </Link>
            )}
            <Button variant="outline" onClick={() => void loadAll()} disabled={refreshing}>
              <RefreshCw
                size={14}
                aria-hidden
                className={refreshing ? 'animate-spin' : undefined}
              />
              {refreshing ? 'Syncing…' : 'Refresh'}
            </Button>
          </>
        }
      />

      {/* The plan a team member actually gets (it can outrank their own). */}
      <TeamFeatureNotice token={token} />

      {/* ------------------------------------------------------ plan + credits hero */}
      {heroLoaded && (
        <Surface>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="font-display text-lg font-bold text-[var(--ink-strong)]">
                  {planName}
                </h2>
                <Pill tone={premium ? 'positive' : 'default'} dot>
                  {premium ? 'Paid plan' : 'Free plan'}
                </Pill>
              </div>
              <p className="mt-1.5 text-sm leading-6 text-[var(--mute)]">
                {periodEnd
                  ? `Current period ends ${fmtDate(periodEnd)}${
                      period ? ` · ${period.daysLeft} day${period.daysLeft === 1 ? '' : 's'} remaining` : ''
                    }`
                  : premium
                    ? 'Active hosted plan with monthly credit allowance.'
                    : 'Free community plan. Add pay-as-you-go credits or explore paid plans.'}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {topUpEnabled && (
                <Link
                  href="/dashboard/credits"
                  className="inline-flex h-10 items-center gap-2 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-4 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
                >
                  Buy credits
                </Link>
              )}
              <Link
                href="/dashboard/plan"
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--canvas)] transition-colors hover:bg-[var(--primary-soft)]"
              >
                {premium ? 'Manage plan' : 'Upgrade'}
                <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
          </div>

          {creditsPerPeriod != null && (
            <div className="mt-6 space-y-2 border-t border-[var(--hairline)] pt-6">
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="uppercase tracking-[0.06em] text-[var(--mute)]">
                  Credit allowance this period
                </span>
                <span className="font-semibold text-[var(--ink-strong)]">
                  {usedCredits.toLocaleString()} / {creditsPerPeriod.toLocaleString()} cr (
                  {usedPct.toFixed(0)}%)
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-[var(--canvas-3)]"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(usedPct)}
                aria-label="Credit allowance used"
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${usedPct}%`, background: meterColor }}
                />
              </div>
              <div className="flex items-center justify-between font-mono text-[11px] text-[var(--mute)]">
                <span className="font-semibold text-[var(--primary)]">
                  {(remainingCredits ?? 0).toLocaleString()} credits left
                  {tokensPerCredit > 0 && usedCredits > 0
                    ? ` · ${compact(usedTokens)} tokens burned`
                    : ''}
                </span>
                <span>Resets in {resetLabel}</span>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-5 font-mono text-sm">
            <span className="text-[var(--mute)]">
              PAYG balance:{' '}
              <strong className="text-[var(--ink-strong)]">{topupBalance.toLocaleString()}</strong>{' '}
              credits
            </span>
            <Link href="/dashboard/credits" className="text-[var(--primary)] hover:underline">
              Top up →
            </Link>
          </div>
        </Surface>
      )}

      {/* ------------------------------------------------------- credit pacing */}
      {/* First thing below the hero, matching the old tabbed dashboard: pacing
          decides how the allowance above can be spent. Renders nothing when
          the plan sets no window. */}
      <PacingSwitch
        token={token}
        limitMode={ent?.pacing?.limitMode ?? usage?.limitMode}
        lockedUntil={ent?.pacing?.limitModeLockedUntil ?? null}
        canDisable={ent?.pacing?.canDisable}
        windows={{
          creditsPerWeek: usage?.creditsPerWeek,
          weekUsedCredits: usage?.weekUsedCredits,
          weekResetSeconds: usage?.weekResetSeconds,
          creditsPer5h: usage?.creditsPer5h,
          windowUsedCredits: usage?.windowUsedCredits,
          windowResetSeconds: usage?.windowResetSeconds,
          sessionWindowMinutes: usage?.sessionWindowMinutes,
        }}
        onChanged={() => loadAll()}
      />

      {/* --------------------------------------------------------------- KPI row */}
      <StatRow>
        <Stat
          label="Credits Remaining"
          value={remainingCredits != null ? remainingCredits.toLocaleString() : '—'}
          hint={
            creditsPerPeriod != null
              ? `of ${creditsPerPeriod.toLocaleString()} allowance · ${resetLabel} left`
              : 'no plan allowance on this tier'
          }
          tone="positive"
        />
        <Stat
          label="Used This Period"
          value={usedCredits.toLocaleString()}
          hint={
            tokensPerCredit > 0
              ? `credits ≈ ${compact(usedTokens)} tokens burned`
              : 'credits consumed this period'
          }
        />
        <Stat
          label="PAYG Balance"
          value={topupBalance.toLocaleString()}
          hint="credits · never expire"
        />
        {cappedTurns ? (
          <Stat
            label="Daily Turns Left"
            value={(turnsRemaining ?? 0).toLocaleString()}
            hint={`of ${maxDailyTurns?.toLocaleString()} daily quota`}
          />
        ) : (
          <Stat
            label="Requests (30 days)"
            value={summary ? summary.requests.toLocaleString() : '—'}
            hint={summary ? `${summary.failures.toLocaleString()} failed in the window` : 'usage summary unavailable'}
          />
        )}
      </StatRow>

      {/* ---------------------------------------------------------- quick actions */}
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
        {QUICK_ACTIONS.map((q) => (
          <Link
            key={q.href}
            href={q.href}
            className="group rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 no-underline transition-colors hover:border-[var(--hairline-soft)]"
          >
            <div className="text-sm font-semibold text-[var(--ink-strong)]">{q.title}</div>
            <div className="mt-1 text-xs leading-5 text-[var(--mute)]">{q.description}</div>
            <div className="mt-3 inline-flex items-center gap-1 font-mono text-xs text-[var(--primary-soft)]">
              Open <ArrowRight size={12} aria-hidden />
            </div>
          </Link>
        ))}
      </div>

      {/* --------------------------------------------------------- recent activity */}
      {history != null && (
        <Surface>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[var(--ink-strong)]">
              Recent activity
            </h2>
            <Link href="/dashboard/usage" className="text-xs text-[var(--primary)] hover:underline">
              Full usage report →
            </Link>
          </div>
          {history.length === 0 ? (
            <EmptyState
              title="No inference requests logged yet"
              description="Requests through the Rayu gateway appear here as they happen."
            />
          ) : (
            <DataTable head={['When', 'Model', 'Credits', 'Source']}>
              {history.slice(0, 10).map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap font-mono text-xs text-[var(--mute)]">
                    {fmtDateTime(r.createdAt)}
                  </td>
                  <td className="font-mono text-xs font-medium text-[var(--ink)]">{r.modelCode}</td>
                  <td className="text-right font-mono text-xs tabular-nums text-[var(--primary)]">
                    {r.credits.toLocaleString()} cr
                  </td>
                  <td>
                    <Pill tone="info">{r.source}</Pill>
                  </td>
                </tr>
              ))}
            </DataTable>
          )}
        </Surface>
      )}
    </div>
  )
}
