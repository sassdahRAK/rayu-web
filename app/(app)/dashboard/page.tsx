'use client'
export const dynamic = 'force-dynamic'

/**
 * Overview is the landing surface of the console.
 *
 * Replaces the old tabbed dashboard: the horizontal tab bar is gone, every
 * former tab lives at its own route now (usage, credits, plan, api-keys,
 * models, referrals, team). This page is a focused overview: the current
 * plan, plan credits with one usage meter, extra credits (pay as you go and
 * add-ons), quick links, and the last ten activity rows.
 *
 * Data (the same reads the old page already performed, no new endpoints):
 *  - GET /me/entitlements: plan fallback, credit config, daily-turn cap
 *  - GET /billing/overview: subscription status, period, credit balances
 *  - gateway GET /v1/credits: live counters and reset ETA
 *  - GET /usage/v2/summary: request count for the KPI row
 *  - GET /me/credit-history?limit=10: the recent-activity rows
 *
 * Pacing (the credit pacing switch): the mode and its lock come from the
 * BACKEND via /me/entitlements (which owns `users.limit_mode`), and the live
 * window counters come from the GATEWAY via /v1/credits (the same source the
 * CLI's /usage reads). Both are read in the same `loadAll` batch, so the
 * switch can never disagree with the write path.
 *
 * Every section stands on its own: a failed fetch hides that section, never
 * the page. Auth is a valid `rayu_session` in localStorage (see
 * lib/useRayuToken): an email/password user has one but no NextAuth cookie,
 * so NextAuth's `unauthenticated` status must NOT gate this page. Only
 * `!token` does.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowRight,
  Cpu,
  Gift,
  KeyRound,
  RefreshCw,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { apiUrl, gatewayUrl } from '@/lib/config'
import { useCustomer } from '@/lib/useCustomer'
import {
  activeAddonSubscriptionsOf,
  billingApi,
  usageApi,
  type BillingOverview,
  type LimitMode,
  type UsageSummaryV2,
} from '@/lib/billingApi'
import { isPremiumPlan, overviewPhase, periodProgress, type LedgerRow } from '@/lib/dashboard'
import PacingSwitch from '@/components/billing/PacingSwitch'
import TeamFeatureNotice from '@/components/TeamFeatureNotice'
import ReferralClaimPrompt from './ReferralClaimPrompt'
import ReferralInvitePrompt, { type ReferralProgram } from './ReferralInvitePrompt'
import {
  actionClass,
  Button,
  DataTable,
  EmptyState,
  fmtDate,
  fmtDateTime,
  PageHeader,
  Pill,
  Skeleton,
  Surface,
} from '@/components/app/ui'

/** GET /me/entitlements: only the fields this page surfaces. */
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
   * Pacing mode and lock, owned by the BACKEND (`users.limit_mode`). The live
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

/** gateway GET /v1/credits: the counters the hero, KPIs, and pacing bars read. */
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
  addonPools?: Array<{
    subscriptionId: number
    slotKey: string
    plan: string
    planName: string
    creditsPerPeriod: number | null
    usedCredits: number
    remainingCredits: number | null
    periodEnd: string | null
    termEnd?: string | null
  }>
}

const QUICK_LINKS: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: '/dashboard/api-keys', label: 'API Keys', icon: KeyRound },
  { href: '/dashboard/models', label: 'Models', icon: Cpu },
  { href: '/dashboard/team', label: 'Team', icon: Users },
  { href: '/dashboard/referrals', label: 'Referrals', icon: Gift },
  { href: '/dashboard/usage', label: 'Usage', icon: Activity },
]

function fmtReset(seconds: number): string {
  if (!seconds || seconds <= 0) return ''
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

/**
 * One compact meter for the plan's monthly credits: remaining figure, percent,
 * a single bar, and the used/total + reset line. Replaces the old meter's
 * duplicated progress bar and three-stop stepper.
 */
function PlanCreditMeter({
  used,
  total,
  remaining,
  resetLabel,
}: {
  used: number
  total: number
  remaining: number
  resetLabel: string | null
}) {
  const pct = total > 0 ? Math.min(100, Math.max(0, (used / total) * 100)) : 0
  const tone = pct >= 90 ? 'var(--danger)' : pct >= 75 ? 'var(--warn)' : 'var(--primary)'
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-[22px] font-semibold leading-7 tabular-nums tracking-[-0.02em] text-[var(--ink-strong)]">
            {remaining.toLocaleString()}
          </span>
          <span className="text-[12.5px] text-[var(--body)]">credits left</span>
        </div>
        <span className="font-mono text-[12px] font-semibold tabular-nums" style={{ color: tone }}>
          {pct.toFixed(0)}%
        </span>
      </div>
      <div
        className="mt-2.5 h-2 overflow-hidden rounded-full bg-[var(--canvas-3)]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-label="Monthly plan credits used"
      >
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${pct}%`, background: tone }}
        />
      </div>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 font-mono text-[11px] tabular-nums text-[var(--mute)]">
        <span>
          {used.toLocaleString()} used of {total.toLocaleString()}
        </span>
        <span>{resetLabel ? `Resets in ${resetLabel}` : 'Resets soon'}</span>
      </div>
    </div>
  )
}

export default function DashboardOverviewPage() {
  // Single shared session instance (CustomerProvider). The one-shot
  // referral-claim flag is consumed exactly once per load here.
  const { token, authError, status, referralClaimable, me } = useCustomer()
  const firstName = me?.displayName?.trim().split(/\s+/)[0] || me?.email?.split('@')[0] || null
  const greeting = firstName ? `Welcome back, ${firstName}` : 'Welcome back'

  // Each section owns its own state. `null` means "not loaded" (never fetched
  // yet, or the fetch failed), and an un-loaded section renders nothing. A
  // gateway outage must not blank the plan banner, and vice versa.
  const [ent, setEnt] = useState<Entitlements | null>(null)
  const [overview, setOverview] = useState<BillingOverview | null>(null)
  const [usage, setUsage] = useState<GatewayCredits | null>(null)
  const [summary, setSummary] = useState<UsageSummaryV2 | null>(null)
  const [history, setHistory] = useState<LedgerRow[] | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  /**
   * True once the first batch has settled, whether or not anything came back.
   * It separates "still loading" from "loaded with every read missing", which
   * is what a rejected token looks like: all five reads fail, every section
   * hides, and without this flag the page is an empty shell of "None" stats
   * with no error surface at all. Set in `loadAll`'s `finally`.
   */
  const [loaded, setLoaded] = useState(false)
  /**
   * Which token the state above belongs to. Signing out and back in (or a
   * token refresh landing on another account) reuses this mounted page, so
   * without this the previous account's numbers would render, and its settled
   * batch would be read as this account's, while the new reads are in flight.
   */
  const stateTokenRef = useRef<string | null>(null)

  // Referral program data, fetched ONCE per dashboard load and shared by the
  // two first-run modals. Sharing matters: GET /me/referrals is what mints the
  // user's code, so a second caller could consume the one-shot `isNewCode`.
  const [referral, setReferral] = useState<ReferralProgram | null>(null)
  const [claimVisible, setClaimVisible] = useState(false)
  const [inviteVisible, setInviteVisible] = useState(false)

  const loadAll = useCallback(async () => {
    if (!token) return
    if (stateTokenRef.current !== token) {
      // Different account (or first run): the previous batch is not this one's,
      // so drop it and go back to the loading phase instead of showing someone
      // else's plan and credits for a frame.
      stateTokenRef.current = token
      setEnt(null)
      setOverview(null)
      setUsage(null)
      setSummary(null)
      setHistory(null)
      setLoaded(false)
    }
    setRefreshing(true)
    const auth = { headers: { Authorization: `Bearer ${token}` } }
    try {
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
    } finally {
      // The batch has settled. Every read above already swallowed its own
      // failure, so this only records that it is over, never that it succeeded.
      setRefreshing(false)
      setLoaded(true)
    }
  }, [token])

  useEffect(() => {
    void loadAll()
  }, [loadAll])

  // First-run referral state. GET /me/referrals lazily mints the user's code and
  // answers `isNewCode: true` exactly on the call that minted it. A
  // server-authoritative one-time marker that needs no extra column and works
  // across browsers. Fetching it here (not inside each modal) also guarantees
  // the claim prompt and the invite modal cannot race to consume that flag.
  useEffect(() => {
    if (referralClaimable) setClaimVisible(true)
  }, [referralClaimable])

  // Exactly one request per access token, and its response is NEVER discarded.
  // The server consumes the one-shot `isNewCode` when it mints the code, so a
  // dropped response (which is what the usual `cancelled` cleanup does, since
  // App Router runs effects twice in development, and an unmount mid-flight
  // also triggers it) would burn the signal and the modal would never appear.
  // The ref stops the second StrictMode run from firing a second request, and
  // is cleared on failure so a later token change can retry.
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
        // The invite link is a nicety. The referral page still works.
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

  // Prefer the gateway's live figures; fall back to the v2 billing overview's
  // TEAM block (a team buyer's personal subscription is Free by design), then
  // the personal subscription, then entitlements' effective plan.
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
  const activeAddons = activeAddonSubscriptionsOf(overview)
  const hasActiveAddons = activeAddons.length > 0
  const addonOnly = !premium && hasActiveAddons
  const hasBaseMonthlyCredits = creditsPerPeriod != null && creditsPerPeriod > 0
  const addonLiveMap = new Map(
    (usage?.addonPools ?? []).map((p) => [p.subscriptionId, p]),
  )
  const addonTotals = activeAddons.reduce(
    (acc, addon) => {
      const live = addonLiveMap.get(addon.id)
      acc.allocated += live?.creditsPerPeriod ?? addon.credits.allocated
      acc.used += live?.usedCredits ?? addon.credits.used
      acc.remaining += live?.remainingCredits ?? addon.credits.remaining
      return acc
    },
    { allocated: 0, used: 0, remaining: 0 },
  )
  const usedTokens = usedCredits * tokensPerCredit

  // The gateway's live reset ETA (the TTL of the period counter) is authoritative,
  // but it reads 0 whenever there is no counter: a plan with no period end, or a
  // period the counter has not been seeded for yet. A 0 must not SUPPRESS the
  // period-end fallback, or a paid plan renders "Resets soon" while `periodEnd`
  // sits right there in the same payload.
  const period = periodProgress(periodEnd)
  const resetLabel =
    usage && usage.resetSeconds > 0
      ? fmtReset(usage.resetSeconds)
      : period
        ? `${period.daysLeft}d`
        : null

  const heroLoaded = ent != null || overview != null || usage != null

  // A rejected token fails EVERY read, and each one swallows its own error, so
  // the batch leaves every value null whether it failed or has not run yet.
  // `overviewPhase` is the one place that distinguishes those two from a real
  // (if partly missing) result set; see its comment in lib/dashboard.ts.
  const phase = overviewPhase({ settled: loaded, results: [ent, overview, usage, summary, history] })
  // First batch still in flight: hold the KPI row with the skeletons the
  // auth-resolution branch uses. Rendering it here is what printed four
  // "None" stats for data nobody had read.
  const firstLoading = phase === 'loading'
  // Every read failed. The surface stays up across a retry (the phase is still
  // "failed" while the second batch runs) with its button showing the in-flight
  // label, rather than dropping back to empty stats and flashing.
  const showLoadFailure = phase === 'failed'
  // The KPI numbers are only meaningful once the batch produced something. A
  // PARTIAL failure is still "ready", so its cells keep their own per-read
  // fallbacks and only the failed section hides.
  const dataReady = phase === 'ready'

  // Auth here is a valid `rayu_session` in localStorage (see lib/useRayuToken):
  // an email/password user has one but no NextAuth cookie, so NextAuth's
  // `unauthenticated` status must NOT gate this page. Wait for the session
  // lookup to resolve, then only gate on the actual Rayu token.
  if (status === 'loading' && !token) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Dashboard"
          title="Overview"
          description="Plan, credits, and recent activity at a glance."
        />
        <Skeleton h={260} />
        <Skeleton h={120} />
        <Skeleton h={180} />
      </div>
    )
  }

  if (authError) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Dashboard" title="Overview" />
        <Surface>
          <p className="text-[13px] leading-[1.5] text-[var(--danger)]">{authError}</p>
          <Link href="/sign-in" className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--primary-text)] hover:underline">
            Try signing in again
            <ArrowRight size={14} aria-hidden />
          </Link>
        </Surface>
      </div>
    )
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Dashboard" title="Overview" />
        <Surface>
          <p className="text-[13px] leading-[1.5] text-[var(--body)]">
            Please sign in to view your plan, credits, and activity.
          </p>
          <Link href="/sign-in" className={`mt-4 ${actionClass('primary', 'md')}`}>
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
        eyebrow="Dashboard"
        title={greeting}
        description="Your plan, credits, and recent activity at a glance."
        actions={
          <>
            {/* Only while the program is live. Otherwise this leads to a page
                that just says referrals are currently unavailable. */}
            {referral?.enabled && (
              <Link href="/dashboard/referrals" aria-label="Invite friends" className={actionClass('outline', 'md')}>
                <UserPlus size={14} aria-hidden />
                <span className="hidden sm:inline">Invite friends</span>
              </Link>
            )}
            <Button
              variant="outline"
              onClick={() => void loadAll()}
              disabled={refreshing}
              aria-label="Refresh"
            >
              <RefreshCw
                size={14}
                aria-hidden
                className={refreshing ? 'animate-spin' : undefined}
              />
              <span className="hidden sm:inline">{refreshing ? 'Syncing…' : 'Refresh'}</span>
            </Button>
          </>
        }
      />

      {/* The batch has not settled yet. Hold the KPI row with the same
          skeletons the auth-resolution branch uses; rendering it here is what
          produced four "None" stats for data nobody had read. */}
      {firstLoading && (
        <>
          <Skeleton h={260} />
          <Skeleton h={120} />
          <Skeleton h={180} />
        </>
      )}

      {/* Every read came back empty: the session is almost certainly rejected.
          Say so instead of four "None" stats. */}
      {showLoadFailure && (
        <Surface>
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
            We could not load your dashboard
          </h2>
          <p className="mt-1.5 text-[13px] leading-[1.5] text-[var(--body)]">
            Your plan, credits, and recent activity did not come back. This usually means
            your session expired.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => void loadAll()} disabled={refreshing}>
              {refreshing ? 'Trying again…' : 'Try again'}
            </Button>
            <Link href="/sign-in" className={actionClass('primary', 'md')}>
              Sign in again
              <ArrowRight size={14} aria-hidden />
            </Link>
          </div>
        </Surface>
      )}

      {/* The plan a team member actually gets (it can outrank their own). */}
      <TeamFeatureNotice token={token} />

      {/* ------------------------------------------------------ plan + credits hero */}
      {heroLoaded && (
        <Surface className="p-5 sm:p-6">
          {/* Current plan */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
                Current plan
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[var(--ink-strong)]">
                  {addonOnly
                    ? activeAddons.length === 1
                      ? activeAddons[0].planName
                      : `${activeAddons.length} Active Add-ons`
                    : planName}
                </h2>
                <Pill tone={premium || hasActiveAddons ? 'positive' : 'default'} dot>
                  {premium
                    ? 'Paid plan'
                    : hasActiveAddons
                      ? 'Standalone add-on'
                      : 'Free plan'}
                </Pill>
              </div>
              <p className="mt-1.5 text-[12.5px] leading-[1.5] text-[var(--mute)]">
                {addonOnly
                  ? 'Running on standalone add-on subscription(s) with no paid base plan required. You can also add a base plan any time for standard models.'
                  : periodEnd
                    ? `Current period ends ${fmtDate(periodEnd)}${
                        period ? `, ${period.daysLeft} day${period.daysLeft === 1 ? '' : 's'} left` : ''
                      }`
                    : premium
                      ? 'Active paid plan with monthly credits.'
                      : 'Free community plan. Add pay as you go credits or explore paid plans.'}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {topUpEnabled && (
                <Link href="/dashboard/credits" className={actionClass('outline', 'md')}>
                  Buy credits
                </Link>
              )}
              <Link href="/dashboard/plan" className={actionClass('primary', 'md')}>
                {premium || hasActiveAddons ? 'Manage plans' : 'Upgrade'}
                <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
          </div>

          <div className="mt-5 grid gap-5 border-t border-[var(--hairline)] pt-5 md:grid-cols-2">
            {/* Plan credits */}
            <div className="min-w-0">
              <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
                {hasBaseMonthlyCredits && hasActiveAddons ? 'Plan credits (base)' : 'Plan credits'}
              </div>
              {creditsPerPeriod != null && (!addonOnly || hasBaseMonthlyCredits) ? (
                <div className="mt-2.5">
                  <PlanCreditMeter
                    used={usedCredits}
                    total={creditsPerPeriod}
                    remaining={remainingCredits ?? 0}
                    resetLabel={resetLabel}
                  />
                  {tokensPerCredit > 0 && usedCredits > 0 && (
                    <p className="mt-2 font-mono text-[11px] tabular-nums text-[var(--mute)]">
                      About {compact(usedTokens)} tokens used this period
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-[13px] leading-[1.55] text-[var(--body)]">
                  {addonOnly
                    ? 'Standalone add-ons carry their own credit pools in Extra credits.'
                    : 'No monthly credits on this plan.'}
                </p>
              )}
            </div>

            {/* Extra credits */}
            <div className="min-w-0 border-t border-[var(--hairline)] pt-5 md:border-l md:border-t-0 md:pl-5 md:pt-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
                  Extra credits
                </span>
                <Link
                  href="/dashboard/credits"
                  className="text-[12px] font-medium text-[var(--primary-text)] hover:underline"
                >
                  Top up
                </Link>
              </div>
              <div className="mt-2 flex flex-wrap items-baseline gap-x-2">
                <span className="font-mono text-[22px] font-semibold leading-7 tabular-nums tracking-[-0.02em] text-[var(--ink-strong)]">
                  {topupBalance.toLocaleString()}
                </span>
                <span className="text-[12.5px] leading-[1.5] text-[var(--body)]">
                  pay as you go credits, never expire
                </span>
              </div>

              {activeAddons.length > 0 && (
                <div className="mt-4 space-y-2.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span className="text-[12px] font-medium text-[var(--ink)]">
                      Active add-ons ({activeAddons.length})
                      <span className="ml-1.5 font-mono text-[11px] font-normal tabular-nums text-[var(--mute)]">
                        {addonTotals.remaining.toLocaleString()} of{' '}
                        {addonTotals.allocated.toLocaleString()} cr left
                      </span>
                    </span>
                    <Link
                      href="/dashboard/plan"
                      className="text-[12px] font-medium text-[var(--primary-text)] hover:underline"
                    >
                      Manage add-ons
                    </Link>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
                    {activeAddons.map((addon) => {
                      const live = addonLiveMap.get(addon.id)
                      const allocated = live?.creditsPerPeriod ?? addon.credits.allocated
                      const remaining = live?.remainingCredits ?? addon.credits.remaining
                      const used = live?.usedCredits ?? addon.credits.used
                      const pct = allocated > 0 ? Math.min(100, (used / allocated) * 100) : 0
                      const endIso = live?.termEnd ?? addon.termEnd ?? addon.periodEnd
                      return (
                        <div
                          key={addon.id}
                          className="rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[12.5px] font-semibold text-[var(--ink-strong)]">
                              {addon.planName}
                            </span>
                            <Pill tone="info">Add-on</Pill>
                          </div>
                          <div className="mt-1.5 flex items-baseline justify-between gap-2 font-mono text-[11px] tabular-nums">
                            <span className="font-semibold text-[var(--primary-text)]">
                              {remaining.toLocaleString()} left
                            </span>
                            <span className="text-[var(--mute)]">
                              of {allocated.toLocaleString()} cr
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--canvas-3)]">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${pct}%`,
                                background: pct >= 90 ? 'var(--danger)' : 'var(--primary)',
                              }}
                            />
                          </div>
                          {endIso && (
                            <div className="mt-1.5 font-mono text-[10.5px] text-[var(--mute)]">
                              Ends {fmtDate(endIso)}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </Surface>
      )}

      {/* ------------------------------------------------------- credit pacing */}
      {/* First thing below the hero, matching the old tabbed dashboard: pacing
          decides how the credits above can be spent. Renders nothing when
          the plan sets no window. */}
      <PacingSwitch
        token={token}
        limitMode={overview?.limitMode ?? ent?.pacing?.limitMode ?? usage?.limitMode}
        lockedUntil={overview?.limitModeLockedUntil ?? ent?.pacing?.limitModeLockedUntil ?? null}
        periodEnd={periodEnd}
        canDisable={ent?.pacing?.canDisable}
        preview={overview?.pacing?.fullCreditsPreview ?? null}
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

      {/* ----------------------------------------------------------- usage strip */}
      {/* The one usage figure that is not already in the plan surface above.
          Skipped while the batch is in flight or after it failed outright: those
          numbers would be zeros for reads that never happened. A PARTIAL failure
          still renders it, with the failed read showing its own fallback. */}
      {dataReady && (
        <Surface className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3">
            {cappedTurns && !addonOnly ? (
              <div className="min-w-0">
                <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
                  Turns left today
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
                  <span className="font-mono text-[18px] font-semibold leading-6 tabular-nums tracking-[-0.02em] text-[var(--ink-strong)]">
                    {(turnsRemaining ?? 0).toLocaleString()}
                  </span>
                  <span className="text-[12px] leading-[1.45] text-[var(--mute)]">
                    of {maxDailyTurns?.toLocaleString()} turns a day
                  </span>
                </div>
              </div>
            ) : (
              <div className="min-w-0">
                <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
                  Requests, 30 days
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
                  <span className="font-mono text-[18px] font-semibold leading-6 tabular-nums tracking-[-0.02em] text-[var(--ink-strong)]">
                    {summary ? summary.requests.toLocaleString() : 'None'}
                  </span>
                  <span className="text-[12px] leading-[1.45] text-[var(--mute)]">
                    {summary ? `${summary.failures.toLocaleString()} failed in 30 days` : 'Usage summary unavailable'}
                  </span>
                </div>
              </div>
            )}
            <Link
              href="/dashboard/usage"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-1.5 text-[12.5px] font-medium text-[var(--primary-text)] hover:underline"
            >
              Usage details
              <ArrowRight size={12} aria-hidden />
            </Link>
          </div>
        </Surface>
      )}

      {/* ------------------------------------------------------------ quick links */}
      <Surface>
        <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
          Quick links
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_LINKS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3.5 text-[13px] font-medium text-[var(--ink)] no-underline transition-colors hover:border-[var(--primary-line)] hover:bg-[var(--primary-tint)] hover:text-[var(--primary-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
              <Icon size={15} aria-hidden className="text-[var(--primary-text)]" />
              {label}
            </Link>
          ))}
        </div>
      </Surface>

      {/* --------------------------------------------------------- recent activity */}
      {history != null && (
        <Surface>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
              Recent activity
            </h2>
            <Link
              href="/dashboard/usage"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-1.5 text-[12.5px] font-medium text-[var(--primary-text)] hover:underline"
            >
              Full usage report
              <ArrowRight size={12} aria-hidden />
            </Link>
          </div>
          {history.length === 0 ? (
            <EmptyState
              title="No requests yet"
              description="Requests through the Rayu gateway appear here as they happen."
            />
          ) : (
            <DataTable
              head={['When', 'Model', 'Credits', 'Source']}
              columnClass={[undefined, undefined, undefined, 'hidden sm:table-cell']}
            >
              {history.slice(0, 10).map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap font-mono text-[12px] text-[var(--mute)]">
                    {fmtDateTime(r.createdAt)}
                  </td>
                  <td className="font-mono font-medium text-[var(--ink)]">{r.modelCode}</td>
                  <td className="text-right font-mono tabular-nums text-[var(--primary-text)]">
                    {r.credits.toLocaleString()} cr
                  </td>
                  <td className="hidden sm:table-cell">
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
