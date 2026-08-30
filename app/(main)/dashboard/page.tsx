'use client'
export const dynamic = 'force-dynamic'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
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
  providerBreakdown,
  totals,
} from '@/lib/dashboard'
import { poolUsedPct, type TeamMembership } from '@/lib/team'
import ApiKeysManager from '@/components/ApiKeysManager'
import UsageDashboardSection from './UsageDashboardSection'

interface AllowedModel {
  code: string
  label: string
  provider: string
  creditMultiplier: number
}

interface Entitlements {
  plan: { code: string; name: string; priceCents: number; currentPeriodEnd: string | null }
  creditAllowance: { creditsPerPeriod: number | null; topUpEnabled: boolean }
  creditConfig: { baselineCreditsPer1M: number; tokensPerCredit: number }
  maxDailyTurns: number | null
  topupBalance: number
  allowedModels?: AllowedModel[]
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
  /** Credits one dollar buys (0 = top-up unavailable) — set by the admin. */
  creditsPerDollar: number
  /** Smallest purchase, in cents. */
  minTopupCents: number
  maxDailyTurns: number | null
  turnsUsedToday: number
  turnsRemaining: number | null
  turnsResetSeconds: number
}

interface TopupKhqr {
  paymentId: number
  credits: number
  amountCents: number
  currency: string
  qr: string
  md5: string
}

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

const CARD =
  "relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]"

const BTN_PRIMARY =
  "relative overflow-hidden bg-[var(--green)] text-[#030507] rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out]"

const BTN_GHOST =
  "bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white"

const BADGE =
  "inline-flex items-center font-[Times_New_Roman,monospace] text-[0.9rem] px-3 py-1 rounded bg-[rgba(255,255,255,0.04)] text-[var(--text)] border border-[var(--border)] font-medium"

const GRID2 = "grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-6 mb-6"

function Bar({ used, cap }: { used: number; cap: number | null }) {
  if (cap == null) {
    return <div className="opacity-60 font-[DM_Mono,monospace]">{used.toLocaleString()} used · no allowance</div>
  }
  const p = pct(used, cap)
  const danger = p >= 90
  const warn = p >= 75
  return (
    <div>
      <div className="flex justify-between font-[DM_Mono,monospace] text-[0.85rem] mb-1">
        <span>{used.toLocaleString()} / {cap.toLocaleString()}</span>
        <span className="opacity-60">{p.toFixed(0)}%</span>
      </div>
      <div className="h-2 bg-[var(--bg3)] rounded overflow-hidden">
        <div
          className={`h-full [transition:width_0.3s_ease] ${danger ? 'bg-[var(--red)]' : warn ? 'bg-[#f5a623]' : 'bg-[var(--green)]'}`}
          style={{ width: `${p}%` }}
        />
      </div>
    </div>
  )
}

function StatCard({ label, value, sub, accent }: { label: string; value: ReactNode; sub?: ReactNode; accent?: boolean }) {
  return (
    <div className={`${CARD} !px-5 !py-[1.1rem]`}>
      <div className="text-[0.72rem] tracking-[0.08em] uppercase opacity-55 mb-2">{label}</div>
      <div className={`font-[DM_Mono,monospace] text-[1.7rem] font-bold leading-[1.1] ${accent ? 'text-[var(--green)]' : 'text-[var(--text)]'}`}>{value}</div>
      {sub != null && <div className="text-[0.78rem] opacity-55 mt-1.5">{sub}</div>}
    </div>
  )
}

function SectionTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 mb-[0.9rem]">
      <span className="font-[Orbitron,sans-serif] text-[0.95rem] tracking-[0.04em]">{children}</span>
      {hint && <span className="text-[0.72rem] opacity-40">{hint}</span>}
    </div>
  )
}

function DefRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-3 py-[0.45rem] border-b border-[var(--border)] text-[0.85rem]">
      <span className="opacity-60">{label}</span>
      <span className="font-[DM_Mono,monospace]">{value}</span>
    </div>
  )
}

export default function DashboardPage() {
  const { token, authError, status } = useRayuToken()
  const [ent, setEnt] = useState<Entitlements | null>(null)
  const [usage, setUsage] = useState<GatewayCredits | null>(null)
  const [gatewayDown, setGatewayDown] = useState(false)
  const [history, setHistory] = useState<LedgerRow[]>([])
  const [teams, setTeams] = useState<TeamMembership[]>([])
  const [loading, setLoading] = useState(true)
  // Card rail availability + return-poll for a Stripe Checkout in flight.
  const stripeEnabled = useStripeEnabled(status === 'authenticated' ? token : null)
  const stripeReturn = useStripeReturnPoll(status === 'authenticated' ? token : null)
  // Top-up is priced in DOLLARS here (the rate and minimum are the admin's, read
  // from the gateway) and converted to credits when the QR is requested. The
  // previous fixed credit options were hardcoded against one particular rate and
  // silently became wrong the moment the admin changed it.
  const [dollars, setDollars] = useState(1)
  const [khqr, setKhqr] = useState<TopupKhqr | null>(null)
  const [paid, setPaid] = useState(false)
  const [error, setError] = useState('')
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const loadAll = useCallback(async () => {
    if (!token) return
    const auth = { headers: { Authorization: `Bearer ${token}` } }
    const [entRes, histRes, teamRes] = await Promise.all([
      fetch(apiUrl('/me/entitlements'), auth),
      fetch(apiUrl('/me/credit-history?limit=200'), auth),
      // Team membership (0 or 1). A failure here must never break the dashboard —
      // it only decides whether the Team card renders.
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
  }, [token])

  useEffect(() => { void loadAll() }, [loadAll])

  function stopPolling() {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
  }
  useEffect(() => () => stopPolling(), [])

  async function buyCredits() {
    if (!token) return
    setError(''); setKhqr(null); setPaid(false); stopPolling()
    try {
      const res = await fetch(apiUrl('/payments/topup-khqr'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ credits: topupCredits }),
      })
      if (!res.ok) {
        const e = (await res.json()) as { message?: string }
        setError(e.message ?? `Error ${res.status}`)
        return
      }
      const data = (await res.json()) as TopupKhqr
      setKhqr(data)
      pollRef.current = setInterval(async () => {
        const sres = await fetch(apiUrl(`/payments/${data.paymentId}/status`), { headers: { Authorization: `Bearer ${token}` } })
        if (!sres.ok) return
        const s = (await sres.json()) as { status: string }
        if (s.status === 'paid') { stopPolling(); setPaid(true); setKhqr(null); void loadAll() }
      }, 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  // Card rail: POST /payments/topup-khqr with method:'stripe' and redirect to
  // the hosted Checkout page. useStripeReturnPoll resumes polling the status
  // endpoint on return — a redirect is not proof of payment.
  async function buyCreditsCard() {
    if (!token) return
    setError(''); setKhqr(null); setPaid(false); stopPolling()
    try {
      await payWithCard('/payments/topup-khqr', { credits: topupCredits }, token)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  if (status === 'unauthenticated') {
    return (
      <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
        <span className="font-[Times_New_Roman,monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">DASHBOARD</span>
        <h1 className="mt-2">Your Dashboard</h1>
        <p className="opacity-60">Please sign in to view your usage.</p>
      </main>
    )
  }
  if (authError) {
    return (
      <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
        <span className="font-[Times_New_Roman,monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">DASHBOARD</span>
        <h1 className="mt-2">Your Dashboard</h1>
        <p className="text-[var(--red)]">{authError}</p>
      </main>
    )
  }

  // Prefer the gateway's live (period-accurate) figures; fall back to entitlements.
  const planCode = usage?.plan ?? ent?.plan.code
  const planName = usage?.planName ?? ent?.plan.name ?? '—'
  const priceCents = usage?.priceCents ?? ent?.plan.priceCents ?? 0
  const periodEnd = usage?.periodEnd ?? ent?.plan.currentPeriodEnd ?? null
  const creditsPerPeriod = usage?.creditsPerPeriod ?? ent?.creditAllowance.creditsPerPeriod ?? null
  const usedCredits = usage?.usedCredits ?? 0
  const remainingCredits = usage?.remainingCredits ?? (creditsPerPeriod != null ? Math.max(0, creditsPerPeriod - usedCredits) : null)
  const tokensPerCredit = usage?.tokensPerCredit ?? ent?.creditConfig.tokensPerCredit ?? 0
  const allowanceTokens = usage?.allowanceTokens ?? (creditsPerPeriod != null ? creditsPerPeriod * tokensPerCredit : null)
  const usedTokens = usage?.usedTokens ?? usedCredits * tokensPerCredit
  const remainingTokens = usage?.remainingTokens ?? (allowanceTokens != null ? Math.max(0, allowanceTokens - usedTokens) : null)
  const topUpEnabled = usage?.topUpEnabled ?? ent?.creditAllowance.topUpEnabled ?? false
  const topupBalance = usage?.topupBalance ?? ent?.topupBalance ?? 0
  const creditsPerDollar = usage?.creditsPerDollar ?? 0
  const minTopupCents = usage?.minTopupCents ?? 100
  const minDollars = Math.max(0.01, minTopupCents / 100)
  const topupCredits = Math.floor(dollars * creditsPerDollar)
  const maxDailyTurns = usage?.maxDailyTurns ?? ent?.maxDailyTurns ?? null
  const turnsUsedToday = usage?.turnsUsedToday ?? 0
  const turnsRemaining = usage?.turnsRemaining ?? (maxDailyTurns != null ? Math.max(0, maxDailyTurns - turnsUsedToday) : null)

  const premium = isPremiumPlan(creditsPerPeriod, planCode)
  const period = periodProgress(periodEnd)
  const projection = projectPeriodUsage(usedCredits, period?.fractionElapsed ?? 0, creditsPerPeriod)
  const allowedModels = ent?.allowedModels ?? []
  const resetLabel = usage ? fmtReset(usage.resetSeconds) : period ? `${period.daysLeft}d` : '—'
  const cappedTurns = maxDailyTurns != null && maxDailyTurns > 0

  // History-derived analytics (recent activity; window = last up-to-200 events).
  const hist = history
  const hasUsage = usedCredits > 0 || hist.length > 0
  const series = dailyCreditSeries(hist, 14)
  const tot = totals(hist)
  const avgCr = avgCreditsPerRequest(hist)
  const byModel = aggregateByModel(hist)
  const codeToProvider: Record<string, string> = Object.fromEntries(allowedModels.map((m) => [m.code, m.provider]))
  const byProvider = providerBreakdown(hist, codeToProvider)
  const busiest = busiestDay(series)
  const lastActiveAt = hist[0]?.createdAt ?? null

  return (
    <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
      <div className="mb-6">
        <span className="font-[Times_New_Roman,monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">DASHBOARD</span>
        <h1 className="mt-2 mb-0">Your Dashboard</h1>
      </div>

      {error && (
        <div className={`${CARD} !mb-6 !bg-[rgba(255,51,102,0.05)] !border-[var(--red)]`}>
          <p className="text-[var(--red)] m-0">{error}</p>
        </div>
      )}
      {paid && (
        <div className={`${CARD} !mb-6 !bg-[var(--green-glow)] !border-[var(--green)]`}>
          <p className="text-[var(--green)] m-0">Top-up confirmed — your balance has been updated.</p>
        </div>
      )}

      {/*
        The v2 usage dashboard, fed by server-side rollups.
        Everything below this point still reads the legacy client-aggregated data; both
        render during the migration so the numbers can be compared side by side before
        the old panels are removed in the cutover.
      */}
      <div className="mb-8">
        <UsageDashboardSection token={token} />
      </div>

      {/* PLAN HERO */}
      <div className={`${CARD} mb-6`}>
        <div className="flex justify-between items-start flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-[0.6rem] flex-wrap">
              <span className="font-[Orbitron,sans-serif] text-[1.5rem] font-bold">{planName}</span>
              {premium && (
                <span className="font-[Orbitron,sans-serif] text-[0.6rem] tracking-[0.14em] px-[9px] py-1 rounded-[5px] text-[var(--green)] border border-[var(--border-bright)] bg-[var(--green-glow)]">
                  PREMIUM
                </span>
              )}
              {priceCents > 0 && <span className="opacity-50 text-[0.9rem]">{usd(priceCents)}/mo</span>}
            </div>
            <div className="opacity-60 text-[0.85rem] mt-1.5">
              {periodEnd
                ? `Renews ${new Date(periodEnd).toLocaleDateString()}${period ? ` · ${period.daysLeft} day${period.daysLeft === 1 ? '' : 's'} left` : ''}`
                : premium ? 'Active hosted plan' : 'No active paid period'}
            </div>
          </div>
          <div className="flex gap-[0.6rem]">
            <button className={`${BTN_GHOST} px-3.5 py-1.5 text-[0.85rem]`} onClick={() => void loadAll()}>Refresh</button>
            <a href="/billing" className={`${BTN_PRIMARY} px-4 py-1.5 text-[0.85rem]`}>{premium ? 'Manage plan' : 'Upgrade'}</a>
          </div>
        </div>
        {premium && period && (
          <div className="mt-4">
            <div className="h-[6px] bg-[var(--bg3)] rounded-[3px] overflow-hidden">
              <div className="h-full bg-[var(--green-dim)]" style={{ width: `${Math.min(100, period.fractionElapsed * 100)}%` }} />
            </div>
            <div className="text-[0.72rem] opacity-45 mt-[5px]">Day {period.daysElapsed} of {period.periodDays} in this billing period</div>
          </div>
        )}
      </div>

      {loading && !ent && !usage && <p className="opacity-50">Loading your usage…</p>}

      {/* TEAM — shown when this account holds a seat. A team member's hosted usage
          is billed to the team's shared pool, not to the personal allowance shown
          above, so the pool is what actually limits them. */}
      {teams.length > 0 ? (
        teams.map((m) => {
          const org = m.organization
          const pool = org.creditPool
          const p = poolUsedPct(pool)
          return (
            <div key={org.id} className={`${CARD} mb-6`}>
              <div className="flex justify-between items-start gap-3 flex-wrap">
                <div>
                  <div className="flex items-center gap-[0.6rem]">
                    <span className="font-[Orbitron,sans-serif] text-[1.05rem] font-bold">{org.name}</span>
                    <span className={BADGE}>team · {m.role}</span>
                  </div>
                  <div className="opacity-55 text-[0.8rem] mt-[5px]">
                    Your quota: {m.bucketCredits.toLocaleString()} of {m.bucketQuota.toLocaleString()} credits left
                    {pool ? ` · team pool ${pool.remainingCredits.toLocaleString()} left` : ''}
                  </div>
                </div>
                <a href={`/dashboard/team/${org.slug}`} className={`${BTN_GHOST} px-3.5 py-1.5 text-[0.85rem]`}>
                  Manage team
                </a>
              </div>
              {pool && pool.totalCredits > 0 && (
                <div className="mt-[0.9rem] h-[6px] bg-[var(--bg3)] rounded-[3px] overflow-hidden">
                  <div
                    className={`h-full ${p >= 90 ? 'bg-[var(--red)]' : p >= 75 ? 'bg-[#f5a623]' : 'bg-[var(--green)]'}`}
                    style={{ width: `${p}%` }}
                  />
                </div>
              )}
            </div>
          )
        })
      ) : (
        <div className={`${CARD} mb-6 flex justify-between items-center gap-3 flex-wrap`}>
          <div>
            <div className="font-[Orbitron,sans-serif] text-[0.95rem]">Working with a team?</div>
            <div className="opacity-55 text-[0.82rem] mt-1">
              Pay once, share one credit pool, and let colleagues join automatically with your company
              Google account.
            </div>
          </div>
          <a href="/dashboard/team" className={`${BTN_GHOST} px-3.5 py-1.5 text-[0.85rem]`}>
            Set up a team
          </a>
        </div>
      )}

      {/* REFERRALS — invite friends, earn credits */}
      <div className={`${CARD} mb-6 flex justify-between items-center gap-3 flex-wrap`}>
        <div>
          <div className="font-[Orbitron,sans-serif] text-[0.95rem]">Invite friends, earn credits</div>
          <div className="opacity-55 text-[0.82rem] mt-1">
            Share your personal link — your friend gets free credits on signup, you earn credits on
            their first purchase.
          </div>
        </div>
        <a href="/dashboard/referrals" className={`${BTN_GHOST} px-3.5 py-1.5 text-[0.85rem]`}>
          Invite friends
        </a>
      </div>

      {premium ? (
        <>
          {/* AT-A-GLANCE STAT CARDS */}
          <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4 mb-6">
            <StatCard accent label="Credits left" value={(remainingCredits ?? 0).toLocaleString()} sub={`of ${(creditsPerPeriod ?? 0).toLocaleString()} · resets in ${resetLabel}`} />
            <StatCard label="Used this period" value={usedCredits.toLocaleString()} sub={`${remainingTokens != null ? compact(remainingTokens) : '—'} tokens left`} />
            <StatCard label="Requests (recent)" value={tot.requests.toLocaleString()} sub={`avg ${avgCr.toFixed(2)} cr / request`} />
            {topUpEnabled ? (
              <StatCard label="Top-up balance" value={topupBalance.toLocaleString()} sub="pay-as-you-go credits" />
            ) : cappedTurns ? (
              <StatCard label="Turns left today" value={(turnsRemaining ?? 0).toLocaleString()} sub={`of ${maxDailyTurns}`} />
            ) : (
              <StatCard label="Models available" value={allowedModels.length || '—'} sub="on your plan" />
            )}
          </div>

          {/* DAILY USAGE TREND */}
          {hasUsage && (
            <div className={`${CARD} mb-6`}>
              <SectionTitle hint="last 14 days">Daily credit usage</SectionTitle>
              <LineChart data={series} />
              <div className="text-[0.78rem] opacity-50 mt-2">
                {tot.credits.toLocaleString()} credits across {tot.requests.toLocaleString()} requests in recent activity
                {busiest ? ` · busiest day ${busiest.label.slice(5)} (${busiest.value.toLocaleString()} cr)` : ''}
              </div>
            </div>
          )}

          {/* USAGE BARS + INSIGHTS */}
          <div className={GRID2}>
            <div className={CARD}>
              <SectionTitle>Credit usage</SectionTitle>
              <div className="mb-5">
                <div className="text-[0.8rem] opacity-60 mb-1.5">Credits{usage ? ` · resets in ${fmtReset(usage.resetSeconds)}` : ''}</div>
                <Bar used={usedCredits} cap={creditsPerPeriod} />
                <div className="text-[0.8rem] opacity-60 mt-1.5">{(remainingCredits ?? 0).toLocaleString()} credits left</div>
              </div>
              <div>
                <div className="text-[0.8rem] opacity-60 mb-1.5">Tokens (1 credit = {compact(tokensPerCredit)})</div>
                <Bar used={usedTokens} cap={allowanceTokens} />
              </div>
              {projection && (
                <p className={`text-[0.82rem] mt-4 mb-0 ${projection.willExceed ? 'text-[var(--red)] opacity-100' : 'opacity-60'}`}>
                  At your current pace you&apos;ll use about <strong>{projection.projectedCredits.toLocaleString()}</strong> credits by renewal
                  {projection.willExceed ? ` — above your ${(creditsPerPeriod ?? 0).toLocaleString()}-credit allowance. Consider a top-up.` : ' — within your allowance.'}
                </p>
              )}
              {cappedTurns && (
                <div className="mt-4">
                  <div className="text-[0.8rem] opacity-60 mb-1.5">Daily turns{usage ? ` · resets in ${fmtReset(usage.turnsResetSeconds)}` : ''}</div>
                  <Bar used={turnsUsedToday} cap={maxDailyTurns} />
                </div>
              )}
              {gatewayDown && <p className="opacity-45 text-[0.8rem] mt-4 mb-0">Live usage temporarily unavailable; showing your allowance only.</p>}
            </div>

            <div className={CARD}>
              <SectionTitle hint="recent">At a glance</SectionTitle>
              <DefRow label="Tokens in" value={compact(tot.inTokens)} />
              <DefRow label="Tokens out" value={compact(tot.outTokens)} />
              <DefRow label="Avg credits / request" value={avgCr.toFixed(2)} />
              <DefRow label="Busiest day" value={busiest ? `${busiest.label.slice(5)} · ${busiest.value.toLocaleString()} cr` : '—'} />
              <DefRow label="Last activity" value={lastActiveAt ? new Date(lastActiveAt).toLocaleString() : '—'} />
              <div className="mt-[0.9rem]">
                <div className="text-[0.75rem] opacity-50 mb-2">Token split (recent)</div>
                <HBar
                  data={[{ label: 'Input', value: tot.inTokens }, { label: 'Output', value: tot.outTokens }]}
                  valueFormat={(n) => compact(n)}
                />
              </div>
            </div>
          </div>

          {/* BREAKDOWNS BY MODEL + PROVIDER */}
          {hasUsage && (
            <div className={GRID2}>
              <div className={CARD}>
                <SectionTitle hint="recent">Credits by model</SectionTitle>
                <HBar
                  data={byModel.slice(0, 8).map((m) => ({ label: m.modelCode, value: m.credits }))}
                  valueFormat={(n) => `${n.toLocaleString()} cr`}
                />
              </div>
              <div className={CARD}>
                <SectionTitle hint="recent">Credits by provider</SectionTitle>
                <HBar
                  data={byProvider.map((p) => ({ label: p.label, value: p.value }))}
                  color="var(--green-dim)"
                  valueFormat={(n) => `${n.toLocaleString()} cr`}
                />
              </div>
            </div>
          )}

          {/* GET STARTED (no usage yet) */}
          {!hasUsage && (
            <div className={`${CARD} !mb-6 !border-[var(--border-bright)]`}>
              <SectionTitle>Get started with {planName}</SectionTitle>
              <p className="opacity-60 text-[0.88rem] mt-0">You haven&apos;t used any credits yet. Connect the CLI to start using Rayu-hosted models — no API key needed.</p>
              <ol className="mt-2 mb-0 pl-[1.2rem] leading-loose text-[0.9rem]">
                <li>Install / update the CLI: <code className="bg-[var(--bg3)] px-1.5 py-0.5 rounded">npm i -g @rayu-dev/rayu-cli</code></li>
                <li>Start with hosted access: <code className="bg-[var(--bg3)] px-1.5 py-0.5 rounded">Type: rayu</code>, then <code className="bg-[var(--bg3)] px-1.5 py-0.5 rounded">/login</code></li>
                <li>Pick a hosted model with <code className="bg-[var(--bg3)] px-1.5 py-0.5 rounded">/model</code> and start chatting</li>
              </ol>
            </div>
          )}

          {/* MODELS ON PLAN */}
          <div className={`${CARD} mb-6`}>
            <SectionTitle>Models on your plan</SectionTitle>
            {allowedModels.length === 0 ? (
              <p className="opacity-50 text-[0.88rem] m-0">Your plan&apos;s hosted models will appear here.</p>
            ) : (
              <>
                <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-[0.5rem_1.5rem]">
                  {allowedModels.map((m) => (
                    <div key={m.code} className="flex justify-between items-center gap-3 py-2 border-b border-[var(--border)]">
                      <div>
                        <div className="font-semibold text-[0.9rem]">{m.label}</div>
                        <div className="opacity-45 text-[0.75rem]">{m.provider}</div>
                      </div>
                      <span className={`${BADGE} !font-[DM_Mono,monospace]`}>{m.creditMultiplier}× credits</span>
                    </div>
                  ))}
                </div>
                <p className="opacity-45 text-[0.76rem] mt-3 mb-0">
                  1 credit ≈ {compact(tokensPerCredit)} tokens at 1×. Cheaper models spend credits more slowly.
                </p>
              </>
            )}
          </div>

          {/* TOP-UP */}
          {topUpEnabled && (
            <div className={`${CARD} mb-6`}>
              <SectionTitle>Pay-as-you-go top-up</SectionTitle>
              <p className="font-[DM_Mono,monospace] mt-0 mb-4">Balance: {topupBalance.toLocaleString()} credits</p>
              {khqr ? (
                <div className="max-w-[400px] mx-auto">
                  <KhqrCard
                    merchant="CHOENG RAYU"
                    amount={(khqr.amountCents / 100).toFixed(2)}
                    currency={khqr.currency}
                    qrValue={khqr.qr}
                    onCancel={() => { setKhqr(null); stopPolling() }}
                    status="pending"
                  />
                </div>
              ) : stripeReturn.pendingPaymentId != null && stripeReturn.status !== 'paid' ? (
                <div className="text-center py-4">
                  <p className="font-semibold">
                    {stripeReturn.status === 'expired' || stripeReturn.status === 'canceled'
                      ? 'Card payment was not completed.'
                      : 'Confirming your card payment…'}
                  </p>
                  <p className="opacity-60 text-[0.9rem]">
                    {stripeReturn.status === 'expired' || stripeReturn.status === 'canceled'
                      ? 'The checkout expired or was canceled. Try again to start a new one.'
                      : 'Waiting for Stripe to confirm the charge — this usually takes a few seconds.'}
                  </p>
                </div>
              ) : (
                <div className="flex gap-3 items-center flex-wrap">
                  <label className="flex items-center gap-2">
                    <span className="opacity-60 text-[0.85rem]">Amount ($)</span>
                    <input
                      type="number"
                      className="bg-[var(--bg3)] border border-[var(--border)] text-[var(--text)] rounded-lg px-[0.8rem] py-[0.6rem] font-['Times_New_Roman',serif] text-[1.08rem] [transition:border-color_0.15s_ease,box-shadow_0.15s_ease] outline-none focus:border-[var(--green)] focus:shadow-[0_0_0_3px_var(--green-glow)] w-[110px]"
                      min={minDollars}
                      step={1}
                      value={dollars}
                      onChange={(e) => setDollars(Math.max(minDollars, Number(e.target.value)))}
                    />
                  </label>
                  <span className="font-[DM_Mono,monospace] text-[0.85rem] opacity-75">
                    = {topupCredits.toLocaleString()} credits
                    {tokensPerCredit > 0 && ` (≈ ${compact(topupCredits * tokensPerCredit)} tokens)`}
                  </span>
                  <button
                    className={`${BTN_PRIMARY} py-2.5 px-[22px]`}
                    disabled={creditsPerDollar <= 0 || topupCredits <= 0}
                    onClick={() => void buyCredits()}
                  >
                    Buy with Bakong KHQR
                  </button>
                  {stripeEnabled && (
                    <button
                      className={`${BTN_GHOST} py-2.5 px-[22px]`}
                      disabled={creditsPerDollar <= 0 || topupCredits <= 0}
                      onClick={() => void buyCreditsCard()}
                    >
                      Buy with card
                    </button>
                  )}
                  <span className="opacity-45 text-[0.76rem] w-full">
                    {creditsPerDollar > 0
                      ? `$1 = ${creditsPerDollar.toLocaleString()} credits · minimum $${minDollars.toFixed(2)}`
                      : 'Top-ups are currently unavailable.'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* USAGE HISTORY */}
          <div>
            <SectionTitle hint={hist.length ? `${hist.length} recent` : undefined}>Usage history</SectionTitle>
            {hist.length === 0 ? (
              <p className="opacity-50">No hosted usage yet.</p>
            ) : (
              <table>
                <thead>
                  <tr><th>Date</th><th>Model</th><th>In</th><th>Out</th><th>Credits</th><th>Source</th></tr>
                </thead>
                <tbody>
                  {hist.slice(0, 50).map((r) => (
                    <tr key={r.id}>
                      <td className="font-[DM_Mono,monospace] text-[0.8rem]">{new Date(r.createdAt).toLocaleString()}</td>
                      <td>{r.modelCode}</td>
                      <td className="font-[DM_Mono,monospace]">{r.inTokens.toLocaleString()}</td>
                      <td className="font-[DM_Mono,monospace]">{r.outTokens.toLocaleString()}</td>
                      <td className="font-[DM_Mono,monospace]">{r.credits.toLocaleString()}</td>
                      <td><span className={BADGE}>{r.source}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* API KEYS — generate a key to call hosted models from your own code */}
          <div>
            <SectionTitle hint="create a key to call hosted models from your own code">API keys</SectionTitle>
            <ApiKeysManager token={token} status={status} />
          </div>
        </>
      ) : (
        /* FREE / non-hosted plan — upgrade prompt */
        <div className={`${CARD} !border-[var(--border-bright)]`}>
          <SectionTitle>Unlock Rayu-hosted models</SectionTitle>
          <p className="opacity-70 mt-0">
            Your current plan has no hosted credit allowance. Upgrade to a premium plan to use Rayu-hosted
            models with a monthly credit allowance — no API key required.
          </p>
          <ul className="opacity-70 text-[0.9rem] leading-[1.9] mt-2 mb-5 pl-[1.2rem]">
            <li>A monthly credit allowance for hosted models</li>
            <li>Pay-as-you-go top-ups when you need more</li>
            <li>Daily usage trends, per-model and per-provider breakdowns</li>
          </ul>
          <a href="/billing" className={`${BTN_PRIMARY} !inline-block py-2.5 px-[22px]`}>View plans</a>
        </div>
      )}
    </main>
  )
}
