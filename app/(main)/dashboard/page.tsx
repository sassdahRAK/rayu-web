'use client'
export const dynamic = 'force-dynamic'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { apiUrl, gatewayUrl } from '@/lib/config'
import { useRayuToken } from '@/lib/useRayuToken'
import { HBar, LineChart } from '@/components/Charts'
import KhqrCard from '@/components/KhqrCard'
import { payWithCard, useStripeEnabled, useStripeReturnPoll } from '@/lib/stripeCheckout'
import {
  aggregateByModel,
  avgCreditsPerRequest,
  busiestDay,
  dailyCreditSeries,
  isPremiumPlan,
  type LedgerRow,
  pct,
  periodProgress,
  projectPeriodUsage,
  totals,
} from '@/lib/dashboard'
import { poolUsedPct, type TeamMembership } from '@/lib/team'
import type { LimitMode } from '@/lib/billingApi'
import ApiKeysManager from '@/components/ApiKeysManager'
import PacingSwitch from '@/components/billing/PacingSwitch'
import UsageDashboardSection from './UsageDashboardSection'
import ReferralClaimPrompt from './ReferralClaimPrompt'
import ReferralInvitePrompt, { type ReferralProgram } from './ReferralInvitePrompt'
import {
  LayoutDashboard,
  Coins,
  Cpu,
  Key,
  Users,
  Activity,
  CreditCard,
  Sparkles,
  ArrowRight,
  RefreshCw,
  TrendingUp,
  Shield,
  Clock,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Search,
  ExternalLink,
  Gift,
  Building2,
  Terminal,
  Zap,
  ChevronRight,
} from 'lucide-react'

interface AllowedModel {
  code: string
  label: string
  description: string | null
  creditMultiplier: number
  creditPricePer1M: {
    input: number
    output: number
    cacheRead: number
    cacheWrite: number
  }
  contextWindow: number | null
  supportsReasoning: boolean
  supportsImage: boolean
  supportsTools: boolean
}

interface Entitlements {
  plan: { code: string; name: string; priceCents: number; currentPeriodEnd: string | null }
  creditAllowance: { creditsPerPeriod: number | null; topUpEnabled: boolean }
  creditConfig: { baselineCreditsPer1M: number; tokensPerCredit: number }
  maxDailyTurns: number | null
  topupBalance: number
  allowedModels?: AllowedModel[]
  /**
   * The pacing switch and its one-way lock, from the backend — the service that
   * owns both. The gateway response below carries the live window COUNTERS and a
   * `limitMode` of its own; that one is the gateway's cached view, so the switch's
   * state is read here instead and the two cannot disagree in the UI.
   */
  pacing?: { limitMode: LimitMode; limitModeLockedUntil: string | null }
}

interface GatewayCredits {
  plan: string
  planName: string
  priceCents: number
  creditsPerPeriod: number | null
  usedCredits: number
  remainingCredits: number | null
  tokensPerCredit: number
  allowanceTokens: number | null
  usedTokens: number | null
  remainingTokens: number | null
  resetSeconds: number
  periodEnd: string | null
  topupBalance: number
  topUpEnabled: boolean
  creditsPerDollar: number
  minTopupCents: number
  maxDailyTurns: number | null
  turnsUsedToday: number
  turnsRemaining: number | null
  turnsResetSeconds: number
  /**
   * PACING windows, from the gateway. `null` on a window means the PLAN does not
   * set one (ungated), not capped at zero. All optional so a gateway that predates
   * pacing still parses — the same convention the neighboring fields use.
   */
  creditsPerWeek?: number | null
  weekUsedCredits?: number
  weekRemainingCredits?: number | null
  weekResetSeconds?: number
  creditsPer5h?: number | null
  windowUsedCredits?: number
  windowRemainingCredits?: number | null
  windowResetSeconds?: number
  sessionWindowMinutes?: number
  limitMode?: LimitMode | null
}

interface TopupKhqr {
  paymentId: number
  credits: number
  amountCents: number
  currency: string
  qr: string
  md5: string
}

type TabType = 'overview' | 'telemetry' | 'topup' | 'models' | 'keys' | 'team' | 'ledger'

function fmtReset(seconds: number): string {
  if (!seconds || seconds <= 0) return '—'
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

function usd(cents: number): string {
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`
}

function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}k`
  return n.toLocaleString()
}

export default function DashboardPage() {
  const { token, authError, status, referralClaimable } = useRayuToken()
  const [ent, setEnt] = useState<Entitlements | null>(null)
  const [usage, setUsage] = useState<GatewayCredits | null>(null)
  const [gatewayDown, setGatewayDown] = useState(false)
  const [history, setHistory] = useState<LedgerRow[]>([])
  const [teams, setTeams] = useState<TeamMembership[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [modelSearch, setModelSearch] = useState('')
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null)
  // Referral program data, fetched ONCE per dashboard load and shared by the
  // two first-run modals. Sharing matters: GET /me/referrals is what mints the
  // user's code, so a second caller could consume the one-shot `isNewCode`.
  const [referral, setReferral] = useState<ReferralProgram | null>(null)
  const [claimVisible, setClaimVisible] = useState(false)
  const [inviteVisible, setInviteVisible] = useState(false)

  const stripeEnabled = useStripeEnabled(status === 'authenticated' ? token : null)
  const stripeReturn = useStripeReturnPoll(status === 'authenticated' ? token : null)

  const [dollars, setDollars] = useState(5)
  const [khqr, setKhqr] = useState<TopupKhqr | null>(null)
  const [paid, setPaid] = useState(false)
  const [error, setError] = useState('')
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const loadAll = useCallback(
    async (isManual = false) => {
      if (!token) return
      if (isManual) setRefreshing(true)
      else setLoading(true)
      const auth = { headers: { Authorization: `Bearer ${token}` } }
      const [entRes, histRes, teamRes] = await Promise.all([
        fetch(apiUrl('/me/entitlements'), auth),
        fetch(apiUrl('/me/credit-history?limit=200'), auth),
        fetch(apiUrl('/organizations/mine'), auth).catch(() => null),
      ])
      if (entRes.ok) setEnt((await entRes.json()) as Entitlements)
      if (histRes.ok) setHistory((await histRes.json()) as LedgerRow[])
      if (teamRes?.ok) setTeams((await teamRes.json()) as TeamMembership[])
      try {
        const cr = await fetch(gatewayUrl('/v1/credits'), auth)
        if (cr.ok) {
          setUsage((await cr.json()) as GatewayCredits)
          setGatewayDown(false)
        } else setGatewayDown(true)
      } catch {
        setGatewayDown(true)
      }
      setLoading(false)
      setRefreshing(false)
    },
    [token],
  )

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

  useEffect(() => {
    if (stripeReturn.status === 'paid') {
      setPaid(true)
      void loadAll()
    } else if (
      stripeReturn.status &&
      ['failed', 'expired', 'canceled', 'refunded'].includes(stripeReturn.status)
    ) {
      setError(`Card payment ${stripeReturn.status}. Please start a new payment.`)
    }
  }, [loadAll, stripeReturn.status])

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }
  useEffect(() => () => stopPolling(), [])

  function copyText(cmd: string) {
    void navigator.clipboard.writeText(cmd)
    setCopiedCmd(cmd)
    setTimeout(() => setCopiedCmd(null), 2000)
  }

  async function buyCredits(amountDollars = dollars) {
    if (!token) return
    setError('')
    setKhqr(null)
    setPaid(false)
    stopPolling()
    const targetCredits = Math.floor(amountDollars * creditsPerDollar)
    try {
      const res = await fetch(apiUrl('/payments/topup-khqr'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ credits: targetCredits, method: 'aba' }),
      })
      if (!res.ok) {
        const e = (await res.json()) as { message?: string }
        setError(e.message ?? `Error ${res.status}`)
        return
      }
      const data = (await res.json()) as TopupKhqr
      setKhqr(data)
      pollRef.current = setInterval(async () => {
        const sres = await fetch(apiUrl(`/payments/${data.paymentId}/status`), {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!sres.ok) return
        const s = (await sres.json()) as { status: string }
        if (s.status === 'paid') {
          stopPolling()
          setPaid(true)
          setKhqr(null)
          void loadAll()
        } else if (['failed', 'expired', 'canceled', 'refunded'].includes(s.status)) {
          stopPolling()
          setKhqr(null)
          setError(`Payment ${s.status}. Please start a new ABA payment.`)
        }
      }, 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  async function buyCreditsCard(amountDollars = dollars) {
    if (!token) return
    setError('')
    setKhqr(null)
    setPaid(false)
    stopPolling()
    const targetCredits = Math.floor(amountDollars * creditsPerDollar)
    try {
      await payWithCard('/payments/topup-khqr', { credits: targetCredits }, token)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  // Auth here is a valid `rayu_session` in localStorage (see lib/useRayuToken):
  // an email/password user has one but no NextAuth cookie, so NextAuth's
  // `unauthenticated` status must NOT gate this page. Wait for the session
  // lookup to resolve, then only gate on the actual Rayu token.
  if (status === 'loading') {
    return (
      <main className="relative z-[2] mx-auto max-w-4xl px-6 py-20">
        <p className="text-center text-[var(--muted)] font-mono text-sm">Loading…</p>
      </main>
    )
  }

  if (authError) {
    return (
      <main className="relative z-[2] mx-auto max-w-4xl px-6 py-20">
        <div className="rounded-2xl border border-[rgba(255,51,102,0.3)] bg-[rgba(255,51,102,0.05)] p-8 text-center shadow-2xl">
          <div className="w-12 h-12 rounded-xl bg-[rgba(255,51,102,0.1)] border border-[rgba(255,51,102,0.3)] flex items-center justify-center text-[var(--red)] mx-auto mb-4">
            <AlertCircle size={24} />
          </div>
          <h1 className="text-xl font-bold text-white mb-2 font-sans">Authentication Error</h1>
          <p className="text-sm font-mono text-[var(--red)] mb-6">{authError}</p>
          <Link
            href="/sign-in"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-xs font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/10 transition-colors"
          >
            <span>Try signing in again</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </main>
    )
  }

  if (!token) {
    return (
      <main className="relative z-[2] mx-auto max-w-4xl px-6 py-20">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg2)] p-8 sm:p-12 text-center shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[rgba(0,255,136,0.15)] to-transparent border border-[rgba(0,255,136,0.3)] flex items-center justify-center text-[var(--green)] mx-auto mb-5 shadow-[0_0_20px_rgba(0,255,136,0.15)]">
            <LayoutDashboard size={26} />
          </div>
          <span className="text-xs font-mono font-semibold tracking-wider text-[var(--green)] uppercase">
            AUTHENTICATION REQUIRED
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-2 mb-3 font-sans">
            Access Developer Dashboard
          </h1>
          <p className="text-sm text-[var(--muted)] max-w-md mx-auto mb-6 font-sans">
            Please sign in to view your token execution telemetry, active subscription, and manage hosted credits.
          </p>
          <Link
            href="/sign-in"
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg font-mono text-xs sm:text-sm font-semibold bg-[var(--green)] text-[#030507] shadow-[0_0_15px_var(--green-glow)] hover:bg-[var(--green-dim)] transition-all"
          >
            <span>Sign In to Continue</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </main>
    )
  }

  // Prefer the gateway's live (period-accurate) figures; fall back to entitlements.
  const planCode = usage?.plan ?? ent?.plan.code
  const planName = usage?.planName ?? ent?.plan.name ?? 'Free Tier'
  const priceCents = usage?.priceCents ?? ent?.plan.priceCents ?? 0
  const periodEnd = usage?.periodEnd ?? ent?.plan.currentPeriodEnd ?? null
  const creditsPerPeriod = usage?.creditsPerPeriod ?? ent?.creditAllowance.creditsPerPeriod ?? null
  const usedCredits = usage?.usedCredits ?? 0
  const remainingCredits =
    usage?.remainingCredits ?? (creditsPerPeriod != null ? Math.max(0, creditsPerPeriod - usedCredits) : null)
  const tokensPerCredit = usage?.tokensPerCredit ?? ent?.creditConfig.tokensPerCredit ?? 0
  const allowanceTokens =
    usage?.allowanceTokens ?? (creditsPerPeriod != null ? creditsPerPeriod * tokensPerCredit : null)
  const usedTokens = usage?.usedTokens ?? usedCredits * tokensPerCredit
  const remainingTokens =
    usage?.remainingTokens ?? (allowanceTokens != null ? Math.max(0, allowanceTokens - usedTokens) : null)
  const topUpEnabled = usage?.topUpEnabled ?? ent?.creditAllowance.topUpEnabled ?? false
  const topupBalance = usage?.topupBalance ?? ent?.topupBalance ?? 0
  const creditsPerDollar = usage?.creditsPerDollar ?? 0
  const minTopupCents = usage?.minTopupCents ?? 100
  const minDollars = Math.max(0.01, minTopupCents / 100)
  const topupCredits = Math.floor(dollars * creditsPerDollar)
  const maxDailyTurns = usage?.maxDailyTurns ?? ent?.maxDailyTurns ?? null
  const turnsUsedToday = usage?.turnsUsedToday ?? 0
  const turnsRemaining =
    usage?.turnsRemaining ?? (maxDailyTurns != null ? Math.max(0, maxDailyTurns - turnsUsedToday) : null)

  const premium = isPremiumPlan(creditsPerPeriod, planCode)
  // A paid plan with a price is renewable; free/premium-without-price is not.
  const canRenew = priceCents > 0 && !!planCode
  const period = periodProgress(periodEnd)
  const projection = projectPeriodUsage(usedCredits, period?.fractionElapsed ?? 0, creditsPerPeriod)
  const allowedModels = ent?.allowedModels ?? []
  // The gateway's live reset ETA (the TTL of the period counter) is authoritative,
  // but it reads 0 whenever there is no counter — a plan with no period end, or a
  // period the counter has not been seeded for yet. A 0 must not SUPPRESS the
  // period-end fallback the page already resolved, or a paid plan renders
  // "Resets in —" while `periodEnd` sits right there in the same payload.
  const resetLabel =
    usage && usage.resetSeconds > 0
      ? fmtReset(usage.resetSeconds)
      : period
        ? `${period.daysLeft}d`
        : '—'
  const cappedTurns = maxDailyTurns != null && maxDailyTurns > 0

  // History analytics (last up to 200 events)
  const hist = history
  const hasUsage = usedCredits > 0 || hist.length > 0
  const series = dailyCreditSeries(hist, 14)
  const tot = totals(hist)
  const avgCr = avgCreditsPerRequest(hist)
  const byModel = aggregateByModel(hist)
  const busiest = busiestDay(series)
  const lastActiveAt = hist[0]?.createdAt ?? null

  const usedPct = creditsPerPeriod ? pct(usedCredits, creditsPerPeriod) : 0
  const isDanger = usedPct >= 90
  const isWarn = usedPct >= 75

  const filteredModels = allowedModels.filter((m) => {
    return (
      m.label.toLowerCase().includes(modelSearch.toLowerCase()) ||
      m.code.toLowerCase().includes(modelSearch.toLowerCase()) ||
      (m.description ?? '').toLowerCase().includes(modelSearch.toLowerCase())
    )
  })

  return (
    <main className="relative z-[2] mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* First-run dialogs: invited new users answer the claim prompt first,
          then see their own invite link; everyone else sees the link once. */}
      {referralClaimable && token && referral && claimVisible && (
        <ReferralClaimPrompt
          token={token}
          program={referral}
          onClaimed={() => void loadAll(true)}
          onFinished={closeClaimPrompt}
        />
      )}
      {token && referral && inviteVisible && (
        <ReferralInvitePrompt data={referral} onClose={closeInvite} />
      )}

      {/* 1. Header & Live Indicator Ribbon */}
      <div className="flex items-start sm:items-center justify-between gap-4 flex-wrap pb-4 border-b border-[var(--border)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--green)]">
              // DEVELOPER CONSOLE
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono font-medium border ${
                premium
                  ? 'bg-[rgba(0,255,136,0.1)] text-[var(--green)] border-[rgba(0,255,136,0.25)]'
                  : 'bg-white/5 text-slate-300 border-white/10'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${premium ? 'bg-[var(--green)] animate-pulse' : 'bg-slate-400'}`} />
              {premium ? 'PRO SUBSCRIBER' : 'FREE TIER'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-sans m-0">
            Your Workspace & Usage
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] font-sans m-0">
            Real-time inference telemetry, credit quotas, and pay-as-you-go capacity
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg2)] border border-[var(--border)] text-xs font-mono">
            <span className={`w-2 h-2 rounded-full ${gatewayDown ? 'bg-[var(--red)]' : 'bg-[var(--green)] animate-pulse'}`} />
            <span className="text-[var(--muted)]">Gateway:</span>
            <span className={gatewayDown ? 'text-[var(--red)] font-semibold' : 'text-white font-semibold'}>
              {gatewayDown ? 'Degraded' : '100% Online'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => void loadAll(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium text-[var(--text)] bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin text-[var(--green)]' : 'text-[var(--muted)]'} />
            <span>{refreshing ? 'Syncing…' : 'Refresh'}</span>
          </button>

          {/* Only while the program is live — otherwise this leads to a page
              that just says "referrals are currently unavailable". */}
          {referral?.enabled && (
            <Link
              href="/dashboard/referrals"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium text-[#ffbd2e] bg-[rgba(255,189,46,0.08)] hover:bg-[rgba(255,189,46,0.14)] border border-[rgba(255,189,46,0.25)] transition-colors"
            >
              <Gift size={13} />
              <span>Invite friends</span>
            </Link>
          )}

          <Link
            href="/billing"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-mono text-xs font-semibold bg-[var(--green)] text-[#030507] shadow-[0_0_12px_var(--green-glow-btn)] hover:bg-[var(--green-dim)] transition-all"
          >
            <span>{premium ? 'Manage Plan' : 'Upgrade'}</span>
            <ArrowRight size={13} />
          </Link>
        </div>
      </div>

      {/* Credit pacing: the "use all credits" switch + live window usage. Reads
          live counters from the gateway (same source as the CLI's /usage) and
          writes through the backend, which owns the column. Rendered above every
          other panel (and outside the tab panels) so pacing is the first thing a
          user sees on the dashboard. Renders nothing on plans with no window. */}
      <PacingSwitch
        token={token}
        limitMode={ent?.pacing?.limitMode ?? usage?.limitMode}
        lockedUntil={ent?.pacing?.limitModeLockedUntil ?? null}
        windows={{
          creditsPerWeek: usage?.creditsPerWeek,
          weekUsedCredits: usage?.weekUsedCredits,
          weekResetSeconds: usage?.weekResetSeconds,
          creditsPer5h: usage?.creditsPer5h,
          windowUsedCredits: usage?.windowUsedCredits,
          windowResetSeconds: usage?.windowResetSeconds,
          sessionWindowMinutes: usage?.sessionWindowMinutes,
        }}
        onChanged={() => loadAll(true)}
      />

      {/* Alerts */}
      {error && (
        <div className="rounded-xl border border-[rgba(255,51,102,0.3)] bg-[rgba(255,51,102,0.08)] p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-[var(--red)] font-mono text-xs">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => setError('')}
            className="text-xs font-mono text-slate-400 hover:text-white cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {paid && (
        <div className="rounded-xl border border-[rgba(0,255,136,0.3)] bg-[rgba(0,255,136,0.08)] p-4 flex items-center justify-between gap-3 shadow-[0_0_20px_rgba(0,255,136,0.1)]">
          <div className="flex items-center gap-2.5 text-[var(--green)] font-mono text-xs">
            <CheckCircle2 size={16} className="shrink-0" />
            <span className="font-semibold">Top-up confirmed! Your credit reservoir has been updated.</span>
          </div>
          <button
            onClick={() => setPaid(false)}
            className="text-xs font-mono text-slate-400 hover:text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      )}

      {/* 2. Hero Plan & Credit Allowance Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[var(--bg2)] via-[var(--bg2)] to-[rgba(0,255,136,0.03)] p-6 sm:p-7 shadow-lg">
        <div className="flex items-start justify-between gap-6 flex-wrap pb-6 border-b border-[var(--border)]">
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-xl sm:text-2xl font-bold font-sans text-white">{planName}</span>
              {premium && (
                <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--green)] bg-[rgba(0,255,136,0.1)] border border-[rgba(0,255,136,0.25)]">
                  ACTIVE TIER
                </span>
              )}
              {priceCents > 0 && (
                <span className="text-xs font-mono text-[var(--muted)]">
                  {usd(priceCents)}/month
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-[var(--muted)] font-sans m-0">
              {periodEnd
                ? `Current period ends ${new Date(periodEnd).toLocaleDateString()}${period ? ` · ${period.daysLeft} day${period.daysLeft === 1 ? '' : 's'} remaining in billing cycle` : ''}`
                : premium
                ? 'Active monthly hosted plan with rollover compute capacity'
                : 'Free community plan. Connect external API keys or upgrade for hosted credits.'}
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {topUpEnabled && (
              <button
                type="button"
                onClick={() => setActiveTab('topup')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-mono font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/15 transition-all cursor-pointer"
              >
                <Coins size={14} className="text-[#ffbd2e]" />
                <span>Buy Credits</span>
              </button>
            )}
            {canRenew && (
              <Link
                href={`/billing?plan=${encodeURIComponent(planCode)}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-mono font-semibold bg-transparent text-[var(--green)] border border-[rgba(0,255,136,0.4)] hover:bg-[rgba(0,255,136,0.08)] hover:border-[var(--green)] transition-all"
              >
                <RefreshCw size={14} />
                <span>Renew Plan</span>
              </Link>
            )}
            <Link
              href="/billing"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-mono font-semibold bg-[var(--green)] text-[#030507] hover:bg-[var(--green-dim)] transition-all shadow-[0_0_12px_var(--green-glow-btn)]"
            >
              <span>{premium ? 'Manage Plan' : 'Upgrade to Pro'}</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {/* Credit Allowance Progress Meter */}
        {creditsPerPeriod != null && (
          <div className="pt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Primary Credits Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[var(--muted)]">Credit Allowance Cycle:</span>
                  <span className="text-white font-semibold">
                    {usedCredits.toLocaleString()} / {creditsPerPeriod.toLocaleString()} cr ({usedPct.toFixed(0)}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--bg3)] overflow-hidden border border-white/5">
                  <div
                    style={{ width: `${Math.min(100, usedPct)}%` }}
                    className={`h-full transition-all duration-500 rounded-full ${
                      isDanger ? 'bg-[var(--red)]' : isWarn ? 'bg-[#ffbd2e]' : 'bg-[var(--green)]'
                    }`}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--muted)]">
                  <span className="text-[var(--green)] font-semibold">
                    {(remainingCredits ?? 0).toLocaleString()} credits left
                  </span>
                  <span>Resets in {resetLabel}</span>
                </div>
              </div>

              {/* Tokens Equivalent Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[var(--muted)]">Tokens Burned Equivalent:</span>
                  <span className="text-white font-semibold">
                    {compact(usedTokens)} / {allowanceTokens != null ? compact(allowanceTokens) : '—'}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--bg3)] overflow-hidden border border-white/5">
                  <div
                    style={{
                      width: `${Math.min(100, allowanceTokens ? (usedTokens / allowanceTokens) * 100 : 0)}%`,
                    }}
                    className="h-full bg-gradient-to-r from-[#36c5ff] to-[#9b8cff] transition-all duration-500 rounded-full"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-[var(--muted)]">
                  <span>1 credit ≈ {compact(tokensPerCredit)} tokens</span>
                  <span>{remainingTokens != null ? `${compact(remainingTokens)} tokens left` : '—'}</span>
                </div>
              </div>
            </div>

            {/* Projection & Billing Timeline */}
            <div className="flex items-center justify-between gap-4 flex-wrap pt-3 border-t border-[var(--border)] text-xs font-mono text-[var(--muted)]">
              {projection ? (
                <div className="flex items-center gap-2">
                  <TrendingUp size={14} className={projection.willExceed ? 'text-[var(--red)]' : 'text-[var(--green)]'} />
                  <span>
                    At your current pace: ~
                    <strong className="text-white">{projection.projectedCredits.toLocaleString()}</strong> credits by cycle end
                    {projection.willExceed ? (
                      <span className="text-[var(--red)] font-semibold"> (Exceeds allowance · Top-up recommended)</span>
                    ) : (
                      <span className="text-[var(--green)]"> (Within quota)</span>
                    )}
                  </span>
                </div>
              ) : (
                <span>No projection data yet for this cycle.</span>
              )}

              {period && (
                <span className="text-slate-400">
                  Day {period.daysElapsed} of {period.periodDays} in billing period ({((period.fractionElapsed) * 100).toFixed(0)}% elapsed)
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. Executive KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Credits Left */}
        <div className="rounded-xl border border-[rgba(0,255,136,0.2)] bg-[var(--bg2)] p-5 shadow-sm hover:border-[var(--green)] transition-all">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[var(--muted)] mb-2">
            <span>Credits Remaining</span>
            <div className="w-7 h-7 rounded-lg bg-[rgba(0,255,136,0.1)] text-[var(--green)] flex items-center justify-center">
              <Sparkles size={14} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono text-white tabular-nums">
            {(remainingCredits ?? 0).toLocaleString()}
          </div>
          <div className="text-xs text-[var(--green)] font-mono mt-1.5 flex items-center gap-1.5">
            <span>of {(creditsPerPeriod ?? 0).toLocaleString()} allowance</span>
            <span className="text-[var(--muted)]">· {resetLabel} left</span>
          </div>
        </div>

        {/* Card 2: Used This Period */}
        <div className="rounded-xl border border-[rgba(54,197,255,0.2)] bg-[var(--bg2)] p-5 shadow-sm hover:border-[#36c5ff] transition-all">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[var(--muted)] mb-2">
            <span>Credits Used</span>
            <div className="w-7 h-7 rounded-lg bg-[rgba(54,197,255,0.1)] text-[#36c5ff] flex items-center justify-center">
              <Activity size={14} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono text-white tabular-nums">
            {usedCredits.toLocaleString()}
          </div>
          <div className="text-xs text-[#36c5ff] font-mono mt-1.5">
            {compact(usedTokens)} tokens burned ({usedPct.toFixed(0)}% quota)
          </div>
        </div>

        {/* Card 3: Top-up Reservoir */}
        <div className="rounded-xl border border-[rgba(255,189,46,0.2)] bg-[var(--bg2)] p-5 shadow-sm hover:border-[#ffbd2e] transition-all">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[var(--muted)] mb-2">
            <span>Top-up Reservoir</span>
            <div className="w-7 h-7 rounded-lg bg-[rgba(255,189,46,0.1)] text-[#ffbd2e] flex items-center justify-center">
              <Coins size={14} />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono text-white tabular-nums">
            {topupBalance.toLocaleString()}
          </div>
          <div className="text-xs text-[#ffbd2e] font-mono mt-1.5 flex items-center justify-between">
            <span>Pay-as-you-go balance</span>
            {topUpEnabled && (
              <button
                type="button"
                onClick={() => setActiveTab('topup')}
                className="underline hover:text-white cursor-pointer"
              >
                + Add
              </button>
            )}
          </div>
        </div>

        {/* Card 4: Compute Turns or Allowed Models */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-5 shadow-sm hover:border-white/20 transition-all">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[var(--muted)] mb-2">
            <span>{cappedTurns ? 'Daily Turns' : 'Allowed Models'}</span>
            <div className="w-7 h-7 rounded-lg bg-white/5 text-slate-300 flex items-center justify-center">
              {cappedTurns ? <Clock size={14} /> : <Cpu size={14} />}
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-bold font-mono text-white tabular-nums">
            {cappedTurns ? (turnsRemaining ?? 0).toLocaleString() : allowedModels.length || '—'}
          </div>
          <div className="text-xs text-[var(--muted)] font-mono mt-1.5">
            {cappedTurns ? `of ${maxDailyTurns} daily quota` : 'Available on your tier'}
          </div>
        </div>
      </div>

      {/* 4. Navigation Tab Bar */}
      <div className="border-b border-[var(--border)] flex items-center gap-1 sm:gap-2 overflow-x-auto pb-0">
        {[
          { id: 'overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'telemetry', label: 'AI Telemetry', icon: Activity },
          { id: 'topup', label: 'Top-Up Credits', icon: Coins },
          { id: 'models', label: 'Hosted Models', icon: Cpu, count: allowedModels.length },
          { id: 'keys', label: 'API Keys', icon: Key },
          { id: 'team', label: 'Team & Referrals', icon: Users, count: teams.length || undefined },
          { id: 'ledger', label: 'Activity Ledger', icon: Clock, count: hist.length || undefined },
        ].map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-3 text-xs font-mono font-semibold transition-all border-b-2 -mb-[1px] cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'border-[var(--green)] text-[var(--green)] bg-[rgba(0,255,136,0.06)] shadow-[inset_0_-2px_0_var(--green)]'
                  : 'border-transparent text-[var(--muted)] hover:text-white hover:border-white/20'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
              {tab.count != null && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
                    isActive ? 'bg-[var(--green)] text-[#030507]' : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* 5. TAB CONTENT PANELS */}

      {/* TAB: OVERVIEW (Unified High-Impact Highlights) */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Telemetry Snapshot (Rollup V2) */}
          <UsageDashboardSection token={token} />

          {/* Quick Pay-as-you-go Top-up Card */}
          {topUpEnabled && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg2)] p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4 flex-wrap mb-4 pb-3 border-b border-[var(--border)]">
                <div>
                  <div className="flex items-center gap-2">
                    <Coins size={16} className="text-[#ffbd2e]" />
                    <h3 className="text-base font-bold font-sans text-white m-0">Quick Pay-As-You-Go Top-Up</h3>
                  </div>
                  <p className="text-xs text-[var(--muted)] font-sans m-0 mt-0.5">
                    Deposit compute credits with instant KHQR or Card checkout. No subscription changes.
                  </p>
                </div>
                <span className="text-xs font-mono text-[var(--muted)]">
                  $1 = {creditsPerDollar.toLocaleString()} credits · min ${minDollars.toFixed(2)}
                </span>
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                {/* Preset Dollar Pills */}
                <div className="flex items-center gap-1.5 p-1 rounded-lg bg-[var(--bg3)] border border-[var(--border)]">
                  {[5, 10, 25, 50].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDollars(val)}
                      className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-all cursor-pointer ${
                        dollars === val
                          ? 'bg-[var(--green)] text-[#030507] font-bold shadow-sm'
                          : 'text-[var(--muted)] hover:text-white hover:bg-white/5'
                      }`}
                    >
                      ${val}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-[var(--muted)]">Custom:</span>
                  <div className="relative">
                    <span className="absolute left-2.5 top-1.5 text-xs font-mono text-[var(--muted)]">$</span>
                    <input
                      type="number"
                      min={minDollars}
                      step={1}
                      value={dollars}
                      onChange={(e) => setDollars(Math.max(minDollars, Number(e.target.value)))}
                      className="w-24 pl-6 pr-2 py-1.5 text-xs font-mono bg-[var(--bg3)] border border-[var(--border)] rounded-lg text-white outline-none focus:border-[var(--green)]"
                    />
                  </div>
                </div>

                <span className="text-xs font-mono font-semibold text-white px-2">
                  = {topupCredits.toLocaleString()} credits
                  {tokensPerCredit > 0 && (
                    <span className="text-[var(--muted)] font-normal"> (≈ {compact(topupCredits * tokensPerCredit)} tokens)</span>
                  )}
                </span>

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => void buyCredits()}
                    disabled={creditsPerDollar <= 0 || topupCredits <= 0}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-semibold bg-[var(--green)] text-[#030507] hover:bg-[var(--green-dim)] transition-all cursor-pointer shadow-[0_0_10px_var(--green-glow)]"
                  >
                    <span>Pay with ABA</span>
                  </button>
                  {stripeEnabled && (
                    <button
                      type="button"
                      onClick={() => void buyCreditsCard()}
                      disabled={creditsPerDollar <= 0 || topupCredits <= 0}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/15 transition-colors cursor-pointer"
                    >
                      <CreditCard size={13} />
                      <span>Card Checkout</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Active KHQR Card display */}
              {khqr && (
                <div className="mt-6 pt-6 border-t border-[var(--border)] max-w-sm mx-auto">
                  <KhqrCard
                    merchant="CHOENG RAYU"
                    amount={(khqr.amountCents / 100).toFixed(2)}
                    currency={khqr.currency}
                    qrValue={khqr.qr}
                    onCancel={() => {
                      setKhqr(null)
                      stopPolling()
                    }}
                    status="pending"
                  />
                </div>
              )}
            </div>
          )}

          {/* Quickstart CLI guide (for developers) */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg2)] p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
              <div className="flex items-center gap-2">
                <Terminal size={16} className="text-[var(--green)]" />
                <h3 className="text-base font-bold font-sans text-white m-0">Quickstart CLI Connection</h3>
              </div>
              <span className="text-xs font-mono text-[var(--muted)]">Rayu Agentic Engine</span>
            </div>

            <p className="text-xs text-[var(--muted)] font-sans m-0">
              Run Rayu directly inside your terminal or IDE with hosted models — zero external API keys needed:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  step: '1. Install CLI',
                  cmd: 'curl -fsSL https://rayucode.com/install | bash',
                  desc: 'Downloads binary to /usr/local/bin',
                },
                {
                  step: '2. Authenticate',
                  cmd: '/login',
                  desc: 'Inside a rayu session — syncs OAuth session and credit balance',
                },
                {
                  step: '3. Start Chatting',
                  cmd: 'rayu',
                  desc: 'Select hosted models and begin',
                },
              ].map((s) => (
                <div key={s.step} className="p-3.5 rounded-xl bg-[var(--bg3)] border border-[var(--border)] space-y-2">
                  <div className="text-xs font-mono font-semibold text-white">{s.step}</div>
                  <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-black/40 border border-white/5 font-mono text-[11px] text-[var(--green)] overflow-hidden">
                    <code className="truncate">{s.cmd}</code>
                    <button
                      type="button"
                      onClick={() => copyText(s.cmd)}
                      className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
                      title="Copy command"
                    >
                      {copiedCmd === s.cmd ? <Check size={12} className="text-[var(--green)]" /> : <Copy size={12} />}
                    </button>
                  </div>
                  <div className="text-[11px] text-[var(--muted)]">{s.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB: TELEMETRY (Full Server-Side Aggregations) */}
      {activeTab === 'telemetry' && (
        <div className="space-y-6">
          <UsageDashboardSection token={token} />
        </div>
      )}

      {/* TAB: TOP-UP CREDITS (Dedicated Top-Up Terminal) */}
      {activeTab === 'topup' && (
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg2)] p-6 sm:p-8 shadow-xl space-y-6">
            <div className="text-center space-y-2 pb-6 border-b border-[var(--border)]">
              <div className="w-12 h-12 rounded-xl bg-[rgba(255,189,46,0.1)] border border-[rgba(255,189,46,0.25)] flex items-center justify-center text-[#ffbd2e] mx-auto shadow-sm">
                <Coins size={22} />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white font-sans m-0">
                Pay-As-You-Go Credit Deposit
              </h2>
              <p className="text-xs sm:text-sm text-[var(--muted)] font-sans max-w-md mx-auto">
                PAYG credits never expire and do not change your subscription. Use them on enabled hosted models with Free, Basic, or any paid plan.
              </p>
            </div>

            {/* Current Balance Pill */}
            <div className="p-4 rounded-xl bg-[var(--bg3)] border border-[var(--border)] flex items-center justify-between text-xs font-mono">
              <span className="text-[var(--muted)]">Current Reservoir Balance:</span>
              <span className="text-lg font-bold text-[#ffbd2e]">{topupBalance.toLocaleString()} credits</span>
            </div>

            {/* Preset Amount Grid */}
            <div>
              <label className="text-xs font-mono uppercase tracking-wider text-[var(--muted)] block mb-2">
                Select Deposit Amount ($)
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-3">
                {[5, 10, 25, 50].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setDollars(v)}
                    className={`py-3 rounded-xl border text-center font-mono transition-all cursor-pointer ${
                      dollars === v
                        ? 'border-[var(--green)] bg-[rgba(0,255,136,0.1)] text-white shadow-sm'
                        : 'border-[var(--border)] bg-[var(--bg3)] text-slate-300 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    <div className="text-base font-bold">${v}</div>
                    <div className="text-[10px] text-[var(--muted)]">
                      {(v * creditsPerDollar).toLocaleString()} cr
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-[var(--muted)]">Custom amount ($):</span>
                <input
                  type="number"
                  min={minDollars}
                  step={1}
                  value={dollars}
                  onChange={(e) => setDollars(Math.max(minDollars, Number(e.target.value)))}
                  className="w-32 px-3 py-2 text-sm font-mono bg-[var(--bg3)] border border-[var(--border)] rounded-lg text-white outline-none focus:border-[var(--green)]"
                />
                <span className="text-xs font-mono font-semibold text-white ml-auto">
                  = {topupCredits.toLocaleString()} credits
                </span>
              </div>
            </div>

            {/* Payment Buttons */}
            <div className="pt-4 border-t border-[var(--border)] space-y-3">
              <button
                type="button"
                onClick={() => void buyCredits()}
                disabled={creditsPerDollar <= 0 || topupCredits <= 0}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-mono text-sm font-semibold bg-[var(--green)] text-[#030507] hover:bg-[var(--green-dim)] shadow-[0_0_15px_var(--green-glow)] transition-all cursor-pointer disabled:opacity-50"
              >
                <span>Generate ABA QR (${dollars.toFixed(2)})</span>
              </button>

              {stripeEnabled && (
                <button
                  type="button"
                  onClick={() => void buyCreditsCard()}
                  disabled={creditsPerDollar <= 0 || topupCredits <= 0}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-mono text-sm font-medium bg-white/5 hover:bg-white/10 text-white border border-[var(--border)] hover:border-white/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  <CreditCard size={15} />
                  <span>Pay with International Card (Stripe)</span>
                </button>
              )}
            </div>

            {/* Active KHQR Card Modal Display */}
            {khqr && (
              <div className="pt-6 border-t border-[var(--border)]">
                <KhqrCard
                  merchant="CHOENG RAYU"
                  amount={(khqr.amountCents / 100).toFixed(2)}
                  currency={khqr.currency}
                  qrValue={khqr.qr}
                  onCancel={() => {
                    setKhqr(null)
                    stopPolling()
                  }}
                  status="pending"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: HOSTED MODELS (Model Grid with Multipliers) */}
      {activeTab === 'models' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4 flex-wrap pb-3 border-b border-[var(--border)]">
            <div>
              <h2 className="text-lg font-bold font-sans text-white m-0">Models On Your Plan</h2>
              <p className="text-xs text-[var(--muted)] font-sans m-0 mt-0.5">
                Upstream foundation models ready to invoke. 1 credit ≈ {compact(tokensPerCredit)} tokens at 1.0×.
              </p>
            </div>

            {/* Search */}
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search size={13} className="absolute left-2.5 top-2.5 text-[var(--muted)]" />
                <input
                  type="text"
                  placeholder="Search model code..."
                  value={modelSearch}
                  onChange={(e) => setModelSearch(e.target.value)}
                  className="pl-7 pr-3 py-1.5 text-xs font-mono bg-[var(--bg3)] border border-[var(--border)] rounded-lg text-white outline-none focus:border-[var(--green)] w-44 sm:w-56"
                />
              </div>

            </div>
          </div>

          {filteredModels.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-8 text-center">
              <p className="text-sm font-mono text-[var(--muted)] m-0">No models match your search criteria.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredModels.map((m) => {
                return (
                  <div
                    key={m.code}
                    className="p-4 rounded-xl border border-[var(--border)] bg-[var(--bg2)] hover:border-[var(--border-bright)] transition-all shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className="text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-[rgba(0,255,136,0.1)] text-[var(--green)] border border-[rgba(0,255,136,0.25)]"
                        >
                          Available
                        </span>
                      </div>
                      <div className="text-sm font-bold font-sans text-white">{m.label}</div>
                      <button
                        type="button"
                        onClick={() => copyText(m.code)}
                        className="mt-1 flex w-full items-center justify-between gap-2 text-left text-xs font-mono text-[var(--muted)] hover:text-white cursor-pointer"
                        aria-label={`Copy model ID ${m.code}`}
                      >
                        <code className="truncate">{m.code}</code>
                        {copiedCmd === m.code ? <Check size={12} className="shrink-0 text-[var(--green)]" /> : <Copy size={12} className="shrink-0" />}
                      </button>
                      <p className="mt-3 min-h-10 text-xs leading-5 text-[var(--muted)]">
                        {m.description ?? 'No model description has been published yet.'}
                      </p>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[var(--border)] pt-3 font-mono text-[10px]">
                      {([
                        ['Input', m.creditPricePer1M.input],
                        ['Output', m.creditPricePer1M.output],
                        ['Cache read', m.creditPricePer1M.cacheRead],
                        ['Cache write', m.creditPricePer1M.cacheWrite],
                      ] as const).map(([label, value]) => (
                        <div key={label} className="rounded bg-white/[0.03] px-2 py-1.5">
                          <div className="text-[var(--muted)]">{label}</div>
                          <div className="mt-0.5 font-semibold text-white">{compact(value)} cr / 1M</div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-[10px] text-[var(--muted)]">
                      {m.contextWindow != null && <span className="rounded border border-[var(--border)] px-2 py-1">{compact(m.contextWindow)} context</span>}
                      {m.supportsReasoning && <span className="rounded border border-[var(--border)] px-2 py-1">Reasoning</span>}
                      {m.supportsImage && <span className="rounded border border-[var(--border)] px-2 py-1">Vision</span>}
                      {m.supportsTools && <span className="rounded border border-[var(--border)] px-2 py-1">Tools</span>}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB: API KEYS (Developer Integration) */}
      {activeTab === 'keys' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4 flex-wrap pb-3 border-b border-[var(--border)]">
            <div>
              <h2 className="text-lg font-bold font-sans text-white m-0">API Keys & Authentication</h2>
              <p className="text-xs text-[var(--muted)] font-sans m-0 mt-0.5">
                Generate programmatic secret tokens to call Rayu-hosted models from scripts, CI/CD, and custom apps.
              </p>
            </div>
            <Link
              href="/docs"
              className="text-xs font-mono text-[var(--green)] hover:underline inline-flex items-center gap-1"
            >
              <span>API Reference</span>
              <ExternalLink size={12} />
            </Link>
          </div>

          <ApiKeysManager token={token} status={status} />
        </div>
      )}

      {/* TAB: TEAM & REFERRALS */}
      {activeTab === 'team' && (
        <div className="space-y-6">
          {/* Team Memberships */}
          {teams.length > 0 ? (
            teams.map((m) => {
              const org = m.organization
              const pool = org.creditPool
              const p = poolUsedPct(pool)
              return (
                <div key={org.id} className="rounded-2xl border border-[var(--border)] bg-[var(--bg2)] p-6 shadow-sm space-y-4">
                  <div className="flex justify-between items-start gap-4 flex-wrap pb-4 border-b border-[var(--border)]">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <Building2 size={18} className="text-[#9b8cff]" />
                        <h3 className="text-lg font-bold font-sans text-white m-0">{org.name}</h3>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-[rgba(155,140,255,0.1)] text-[#9b8cff] border border-[rgba(155,140,255,0.25)]">
                          {m.role}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--muted)] font-sans m-0 mt-1">
                        Your allocation: {m.bucketCredits.toLocaleString()} of {m.bucketQuota.toLocaleString()} credits remaining
                        {pool ? ` · Team collective pool: ${pool.remainingCredits.toLocaleString()} credits left` : ''}
                      </p>
                    </div>

                    <Link
                      href={`/dashboard/team/${org.slug}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium text-slate-200 bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors"
                    >
                      <span>Manage Workspace</span>
                      <ArrowRight size={13} />
                    </Link>
                  </div>

                  {pool && pool.totalCredits > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs font-mono text-[var(--muted)]">
                        <span>Shared Pool Burn</span>
                        <span className="text-white font-semibold">{p.toFixed(0)}% utilized</span>
                      </div>
                      <div className="h-2 bg-[var(--bg3)] rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 rounded-full ${
                            p >= 90 ? 'bg-[var(--red)]' : p >= 75 ? 'bg-[#ffbd2e]' : 'bg-[var(--green)]'
                          }`}
                          style={{ width: `${p}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )
            })
          ) : (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg2)] p-6 sm:p-8 flex items-center justify-between gap-6 flex-wrap shadow-sm">
              <div className="space-y-2 max-w-lg">
                <div className="flex items-center gap-2 text-[#9b8cff]">
                  <Building2 size={20} />
                  <h3 className="text-base font-bold font-sans text-white m-0">Collaborate with an Organization</h3>
                </div>
                <p className="text-xs sm:text-sm text-[var(--muted)] font-sans m-0">
                  Pool credits across your engineering team, centralize billing, and automatically grant seats to colleagues with company Google accounts.
                </p>
              </div>
              <Link
                href="/dashboard/team"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-mono font-semibold bg-[var(--green)] text-[#030507] hover:bg-[var(--green-dim)] transition-all shadow-[0_0_12px_var(--green-glow-btn)]"
              >
                <span>Set Up Team Workspace</span>
                <ArrowRight size={13} />
              </Link>
            </div>
          )}

          {/* Referrals Callout */}
          <div className="rounded-2xl border border-[rgba(255,189,46,0.25)] bg-gradient-to-r from-[var(--bg2)] to-[rgba(255,189,46,0.03)] p-6 flex items-center justify-between gap-6 flex-wrap shadow-sm">
            <div className="space-y-1.5 max-w-lg">
              <div className="flex items-center gap-2 text-[#ffbd2e]">
                <Gift size={18} />
                <h3 className="text-base font-bold font-sans text-white m-0">Invite Colleagues & Earn Credits</h3>
              </div>
              <p className="text-xs sm:text-sm text-[var(--muted)] font-sans m-0">
                Share your personal link — invited developers get starter credits on registration, and you receive compute bonuses after their first paid plan purchase.
              </p>
            </div>
            <Link
              href="/dashboard/referrals"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-mono font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/15 transition-colors"
            >
              <span>Referral Portal</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      )}

      {/* TAB: ACTIVITY LEDGER (Raw Event Stream) */}
      {activeTab === 'ledger' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4 flex-wrap pb-3 border-b border-[var(--border)]">
            <div>
              <h2 className="text-lg font-bold font-sans text-white m-0">Inference Request Ledger</h2>
              <p className="text-xs text-[var(--muted)] font-sans m-0 mt-0.5">
                Audit trail of recent requests executed through Rayu Gateway
              </p>
            </div>
            <span className="text-xs font-mono text-[var(--muted)]">
              Showing recent {Math.min(50, hist.length)} entries
            </span>
          </div>

          {hist.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg2)] p-8 text-center">
              <p className="text-sm font-mono text-[var(--muted)] m-0">No inference requests logged yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[rgba(3,5,7,0.4)]">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-white/[0.03]">
                    <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                      Timestamp
                    </th>
                    <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                      Model
                    </th>
                    <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider text-right">
                      In Tokens
                    </th>
                    <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider text-right">
                      Out Tokens
                    </th>
                    <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider text-right">
                      Credits
                    </th>
                    <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                      Source
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {hist.slice(0, 50).map((r) => (
                    <tr key={r.id} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-[var(--muted)] whitespace-nowrap">
                        {new Date(r.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-white font-medium">
                        {r.modelCode}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-300 tabular-nums">
                        {r.inTokens.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-300 tabular-nums">
                        {r.outTokens.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[var(--green)] font-semibold tabular-nums">
                        {r.credits.toLocaleString()} cr
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-white/5 text-[var(--muted)] border border-white/5 uppercase">
                          {r.source}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </main>
  )
}
