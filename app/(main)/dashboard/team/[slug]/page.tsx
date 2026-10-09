'use client'
export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import KhqrCard from '@/components/KhqrCard'
import { apiUrl } from '@/lib/config'
import {
  allocatedCredits,
  allowanceSplit,
  billingStatusLabel,
  bucketUsedPct,
  creditExpiryLabel,
  equalSplit,
  isOverAllocated,
  isTeamBillable,
  joinLinkLabel,
  poolUsedPct,
  purchaseWarning,
  teamAllowance,
  type TeamDetail,
  type TeamTopupCheckout,
  type TeamTopupQuote,
} from '@/lib/team'
import { isPacingEnforced } from '@/lib/billingApi'
import { useRayuToken } from '@/lib/useRayuToken'
import { payWithCard, useStripeEnabled, useStripeReturnPoll } from '@/lib/stripeCheckout'

interface PlanRow {
  code: string
  name: string
  priceCents: number
  availability: string
  isTeamPlan?: boolean
  limits: { creditsPerPeriod?: number | null } | null
}

interface TeamKhqr {
  paymentId: number
  amountCents: number
  currency: string
  qr: string
  md5: string
}

interface BillingTransferPreview {
  previewVersion: string
  plan: { code: string; name: string }
  periodEnd: string
  planTransferred: number
  paygTransferred: number
  scheduledChange: boolean
}

function usd(cents: number): string {
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`
}

function memberLabel(m: TeamDetail['members'][number]): string {
  return m.displayName || m.email || `User ${m.userId}`
}

/**
 * Team detail: roster, invites, per-member quotas, the shared credit pool, and
 * team checkout.
 *
 * Every mutating action is admin-only server-side (OrgAdminGuard checks the
 * database, not the JWT claim), so this page hides those controls for a plain
 * member purely as UX — it is not the security boundary.
 */
export default function TeamDetailPage() {
  const routeParams = useParams<{ slug: string }>()
  const slug = routeParams.slug
  const { token, authError, status } = useRayuToken()
  const [team, setTeam] = useState<TeamDetail | null>(null)
  const [plans, setPlans] = useState<PlanRow[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteUrl, setInviteUrl] = useState('')
  // Which way the admin is inviting right now. Email is first because it is the
  // stricter of the two (the link produces requests someone has to review).
  const [inviteMode, setInviteMode] = useState<'email' | 'link'>('email')
  const [linkCopied, setLinkCopied] = useState(false)
  const [quotaDraft, setQuotaDraft] = useState<Record<number, string>>({})
  const [khqr, setKhqr] = useState<TeamKhqr | null>(null)
  // Card rail availability + return-poll for a Stripe Checkout in flight.
  const stripeEnabled = useStripeEnabled(status === 'authenticated' ? token : null)
  const stripeReturn = useStripeReturnPoll(status === 'authenticated' ? token : null)
  // Buying credits: the amount the admin typed, the live quote for it, and who it
  // is for ('' = the shared pool).
  const [creditAmount, setCreditAmount] = useState('')
  const [creditTarget, setCreditTarget] = useState('')
  const [quote, setQuote] = useState<TeamTopupQuote | null>(null)
  const [creditKhqr, setCreditKhqr] = useState<TeamTopupCheckout | null>(null)
  const [busy, setBusy] = useState(false)
  const [transferPreview, setTransferPreview] = useState<BillingTransferPreview | null>(null)
  const [transferUnavailable, setTransferUnavailable] = useState(false)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const authHeaders = useCallback(
    (json = false): HeadersInit => ({
      Authorization: `Bearer ${token ?? ''}`,
      ...(json ? { 'Content-Type': 'application/json' } : {}),
    }),
    [token],
  )

  const load = useCallback(async () => {
    if (!token) return
    try {
      const [teamRes, plansRes] = await Promise.all([
        fetch(apiUrl(`/organizations/${slug}`), { headers: authHeaders() }),
        fetch(apiUrl('/plans')),
      ])
      if (!teamRes.ok) {
        setError(
          teamRes.status === 403
            ? 'You are not a member of this team.'
            : teamRes.status === 404
              ? 'Team not found.'
              : `Could not load the team (${teamRes.status})`,
        )
        return
      }
      setError('')
      setTeam((await teamRes.json()) as TeamDetail)
      if (plansRes.ok) setPlans((await plansRes.json()) as PlanRow[])
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [token, slug, authHeaders])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const activeDestinationPlan = team?.subscription?.status === 'active' &&
      (!team.subscription.currentPeriodEnd || new Date(team.subscription.currentPeriodEnd).getTime() > Date.now())
    if (!token || !team || team.viewer.role !== 'admin' || activeDestinationPlan || transferUnavailable) return
    void fetch(apiUrl(`/teams/${slug}/billing-transfer/preview`), { headers: authHeaders() })
      .then(async (res) => {
        if (!res.ok) { setTransferUnavailable(true); return }
        setTransferPreview((await res.json()) as BillingTransferPreview)
      })
      .catch(() => setTransferUnavailable(true))
  }, [token, team, slug, authHeaders, transferUnavailable])

  async function transferPersonalBilling() {
    if (!token || !transferPreview) return
    setBusy(true); setError(''); setNotice('')
    try {
      const res = await fetch(apiUrl(`/teams/${slug}/billing-transfer`), {
        method: 'POST', headers: authHeaders(true),
        body: JSON.stringify({
          previewVersion: transferPreview.previewVersion,
          idempotencyKey: crypto.randomUUID(),
        }),
      })
      const body = (await res.json().catch(() => ({}))) as { message?: string }
      if (!res.ok) throw new Error(body.message ?? `Transfer failed (${res.status})`)
      setNotice('Your remaining plan and PAYG credits are now shared with this team. The inherited plan keeps its original expiry; PAYG never expires.')
      setTransferPreview(null)
      await load()
      window.setTimeout(() => window.location.reload(), 800)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setTransferUnavailable(false)
    } finally { setBusy(false) }
  }

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }, [])
  useEffect(() => () => stopPolling(), [stopPolling])

  /**
   * Price the purchase from the SERVER on every change, debounced.
   *
   * The rate, the minimum and the expiry all live in the admin's settings and in
   * the team's period — so the page never computes a price itself. It asks, and
   * shows exactly what the purchase will cost and when the credits lapse.
   */
  const isAdminViewer = team?.viewer.role === 'admin'
  useEffect(() => {
    if (!token || !isAdminViewer) return
    const credits = Number(creditAmount)
    const query = Number.isFinite(credits) && credits > 0 ? `?credits=${Math.trunc(credits)}` : ''
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const res = await fetch(apiUrl(`/payments/team/${slug}/topup/quote${query}`), {
            headers: authHeaders(),
          })
          if (!res.ok) {
            setQuote(null)
            return
          }
          setQuote((await res.json()) as TeamTopupQuote)
        } catch {
          // A failed quote must not break the page; the card just stays quiet
          // rather than showing a price nobody confirmed.
          setQuote(null)
        }
      })()
    }, 350)
    return () => clearTimeout(timer)
  }, [token, isAdminViewer, slug, creditAmount, authHeaders])

  /** Buy credits: same KHQR + polling flow as the team plan purchase. */
  async function buyCredits() {
    if (!token || !quote?.enabled) return
    setError('')
    setNotice('')
    stopPolling()
    const credits = Math.trunc(Number(creditAmount) || quote.credits)
    try {
      const res = await fetch(apiUrl(`/payments/team/${slug}/topup`), {
        method: 'POST',
        headers: authHeaders(true),
        body: JSON.stringify({
          credits,
          ...(creditTarget ? { targetUserId: Number(creditTarget) } : {}),
        }),
      })
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
      if (!res.ok) {
        const msg = data.message
        setError(
          (Array.isArray(msg) ? msg.join(', ') : (msg as string)) ??
            `Could not start the purchase (${res.status})`,
        )
        return
      }
      const checkout = data as unknown as TeamTopupCheckout
      setCreditKhqr(checkout)
      pollRef.current = setInterval(() => {
        void (async () => {
          const sres = await fetch(apiUrl(`/payments/${checkout.paymentId}/status`), {
            headers: authHeaders(),
          })
          if (!sres.ok) return
          const s = (await sres.json()) as { status: string }
          if (s.status === 'paid') {
            stopPolling()
            setCreditKhqr(null)
            setCreditAmount('')
            setNotice(
              `Payment confirmed — ${checkout.credits.toLocaleString()} credits added to the team.`,
            )
            await load()
          } else if (s.status === 'expired' || s.status === 'canceled') {
            stopPolling()
            setCreditKhqr(null)
            setError('That QR expired before it was paid. Start the purchase again.')
          }
        })()
      }, 3000)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  async function act(
    path: string,
    init: RequestInit,
    okMessage: string,
  ): Promise<Record<string, unknown> | null> {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const res = await fetch(apiUrl(path), {
        ...init,
        headers: authHeaders(init.body != null),
      })
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
      if (!res.ok) {
        const msg = data.message
        setError(
          (Array.isArray(msg) ? msg.join(', ') : (msg as string)) ??
            `Request failed (${res.status})`,
        )
        return null
      }
      setNotice(okMessage)
      await load()
      return data
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return null
    } finally {
      setBusy(false)
    }
  }

  async function invite() {
    const data = await act(
      `/organizations/${slug}/invite`,
      { method: 'POST', body: JSON.stringify({ email: inviteEmail.trim() }) },
      `Invite created for ${inviteEmail.trim()}`,
    )
    if (data?.acceptUrl) {
      // No mailer is wired into the backend yet, so the admin copies the link.
      setInviteUrl(String(data.acceptUrl))
      setInviteEmail('')
    }
  }

  /**
   * Create or regenerate the shareable join link. Regenerating is deliberately
   * the same call: replacing the token is the only way to stop a link that has
   * already been shared, so the button says so rather than hiding it.
   */
  async function createJoinLink() {
    setLinkCopied(false)
    await act(
      `/organizations/${slug}/join-link`,
      { method: 'POST', body: JSON.stringify({}) },
      team?.joinLink
        ? 'New join link created — the previous one no longer works'
        : 'Join link created — anyone who opens it can ask to join',
    )
  }

  async function copyJoinLink(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setLinkCopied(true)
      setTimeout(() => setLinkCopied(false), 2500)
    } catch {
      // Clipboard access can be denied (insecure origin, permission); the URL is
      // on screen and selectable, so this is not worth an error banner.
      setLinkCopied(false)
    }
  }

  async function buyTeamPlan(planCode: string) {
    if (!token) return
    setError('')
    setNotice('')
    stopPolling()
    try {
      const res = await fetch(apiUrl('/payments/team-khqr'), {
        method: 'POST',
        headers: authHeaders(true),
        body: JSON.stringify({ slug, planCode }),
      })
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
      if (!res.ok) {
        const msg = data.message
        setError((Array.isArray(msg) ? msg.join(', ') : (msg as string)) ?? `Checkout failed (${res.status})`)
        return
      }
      const payment = data as unknown as TeamKhqr
      setKhqr(payment)
      pollRef.current = setInterval(() => {
        void (async () => {
          const sres = await fetch(apiUrl(`/payments/${payment.paymentId}/status`), {
            headers: authHeaders(),
          })
          if (!sres.ok) return
          const s = (await sres.json()) as { status: string }
          if (s.status === 'paid') {
            stopPolling()
            setKhqr(null)
            setNotice('Payment confirmed — the team credit pool has been funded.')
            await load()
          } else if (s.status === 'expired' || s.status === 'canceled') {
            stopPolling()
            setKhqr(null)
            setError('That QR expired before it was paid. Start the purchase again.')
          }
        })()
      }, 3000)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  // Card rail: POST /payments/team/:slug/topup with method:'stripe' and
  // redirect to the hosted Checkout page. useStripeReturnPoll resumes polling
  // on return — a redirect is not proof of payment.
  async function buyCreditsCard() {
    if (!token || !quote?.enabled) return
    setError(''); setNotice(''); stopPolling()
    const credits = Math.trunc(Number(creditAmount) || quote.credits)
    try {
      await payWithCard(
        `/payments/team/${slug}/topup`,
        { credits, ...(creditTarget ? { targetUserId: Number(creditTarget) } : {}) },
        token,
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  // Card rail for team plan checkout: POST /payments/team-khqr with
  // method:'stripe' and redirect to the hosted Checkout page.
  async function buyTeamPlanCard(planCode: string) {
    if (!token) return
    setError(''); setNotice(''); stopPolling()
    try {
      await payWithCard('/payments/team-khqr', { slug, planCode }, token)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  // When a Stripe Checkout completes (return-poll flips to paid), reload so the
  // team's pool / subscription reflects the grant. Runs once per paid flip.
  useEffect(() => {
    if (stripeReturn.status === 'paid') void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stripeReturn.status])

  // Auth here is a valid `rayu_session` in localStorage (see lib/useRayuToken):
  // an email/password user has one but no NextAuth cookie, so NextAuth's
  // `unauthenticated` status must NOT gate this page. Wait for the session
  // lookup to resolve, then only gate on the actual Rayu token.
  if (status === 'loading') {
    return (
      <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
        <span className="font-[Times_New_Roman,monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">
          TEAM
        </span>
        <h1 className="mt-2">Team</h1>
        <p className="opacity-60">Loading…</p>
      </main>
    )
  }

  if (!token) {
    return (
      <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
        <span className="font-[Times_New_Roman,monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">
          TEAM
        </span>
        <h1 className="mt-2">Team</h1>
        <p className="opacity-60">Please sign in to view this team.</p>
      </main>
    )
  }

  const isAdmin = team?.viewer.role === 'admin'
  const teamPacingOn = isPacingEnforced(team?.limitMode)
  const pool = team?.creditPool ?? null
  const split = allowanceSplit(pool)
  const activeMembers = (team?.members ?? []).filter((m) => m.status === 'active')
  const teamPlans = plans.filter(
    (p) => p.isTeamPlan && p.availability === 'active' && p.priceCents > 0,
  )
  const pct = poolUsedPct(pool)

  return (
    <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
      <div className="mb-5">
        <Link href="/dashboard/team" className="text-[0.8rem] opacity-60">
          ← All teams
        </Link>
        <h1 className="mt-[0.6rem] mb-[0.3rem]">{team?.name ?? slug}</h1>
        <p className="opacity-55 m-0 text-[0.85rem]">
          /{slug}
          {team?.ssoDomain ? ` · auto-join ${team.ssoDomain}` : ' · invite only'}
          {team ? ` · ${billingStatusLabel(team)}` : ''}
        </p>
      </div>

      {(error || authError) && (
        <div className="relative overflow-hidden border border-[var(--red)] bg-[rgba(255,51,102,0.05)] rounded-xl p-6 mb-5 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
          <p className="text-[var(--red)] m-0">{error || authError}</p>
        </div>
      )}
      {notice && (
        <div className="relative overflow-hidden border border-[var(--green)] bg-[var(--green-glow)] rounded-xl p-6 mb-5 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
          <p className="text-[var(--green)] m-0">{notice}</p>
        </div>
      )}

      {!team ? (
        <p className="opacity-50">Loading…</p>
      ) : (
        <>
          {/* CREDIT POOL */}
          <div className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 mb-5 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
            <div className="flex justify-between items-baseline flex-wrap gap-2">
              <span className="font-[Orbitron,sans-serif] text-[0.95rem]">Shared credit pool</span>
              <span className="text-[0.78rem] opacity-50">
                {team.plan ? `${team.plan.name} · ${usd(team.plan.priceCents)}/mo` : 'no plan yet'}
              </span>
            </div>
            <div className="mt-[0.9rem]">
              <div className="flex justify-between font-['DM_Mono',monospace] text-[0.85rem] mb-1">
                <span>
                  {(pool?.usedCredits ?? 0).toLocaleString()} / {teamAllowance(pool).toLocaleString()} credits used
                </span>
                <span className="opacity-60">{pct.toFixed(0)}%</span>
              </div>
              <div className="h-2 bg-[var(--bg3)] rounded overflow-hidden">
                <div
                  className="h-full [transition:width_0.3s_ease]"
                  style={{
                    width: `${pct}%`,
                    background: pct >= 90 ? 'var(--red)' : pct >= 75 ? '#f5a623' : 'var(--green)',
                  }}
                />
              </div>
              <div className="text-[0.78rem] opacity-[0.55] mt-2">
                {split.total.toLocaleString()} credits left for the whole team
                {pool?.periodEnd ? ` · period ends ${new Date(pool.periodEnd).toLocaleDateString()}` : ''}
                {' · '}
                {allocatedCredits(team.members).toLocaleString()} allocated across {activeMembers.length}{' '}
                member{activeMembers.length === 1 ? '' : 's'}
              </div>
              {/* Plan allowance expires; purchased PAYG does not. */}
              {(pool?.extraCredits ?? 0) > 0 && (
                <div className="text-[0.78rem] opacity-70 mt-1.5">
                  {split.plan.toLocaleString()} from the {team.plan?.name ?? 'team'} plan ·{' '}
                  <strong>{split.purchased.toLocaleString()} purchased</strong>
                  {' (PAYG never expires)'}
                </div>
              )}
              {isOverAllocated(team.members, pool) && (
                <div className="text-[0.78rem] text-[#f5a623] mt-1.5">
                  Member quotas add up to more than the pool holds. That is allowed — the pool is the
                  real limit — but the last people to spend may find it empty.
                </div>
              )}
              {!isTeamBillable(team) && (
                <div className="text-[0.8rem] text-[var(--red)] mt-2">
                  {billingStatusLabel(team)}
                </div>
              )}
            </div>
          </div>

          {/* CREDIT PACING (admin only) — the team-wide switch. Hidden entirely
              when the team's plan sets no per-seat windows, because then pacing
              cannot apply and an admin would be toggling nothing. */}
          {isAdmin && (team.plan?.creditsPerWeek != null || team.plan?.creditsPer5h != null) && (
            <div className="bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 mb-5">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="font-[Orbitron,sans-serif] text-[0.95rem]">Credit pacing</div>
                  <p className="text-[0.82rem] opacity-75 mt-2 max-w-2xl">
                    {teamPacingOn
                      ? `Each member is released roughly ${
                          team.plan.creditsPer5h?.toLocaleString() ?? '—'
                        } credits per session window and ${
                          team.plan.creditsPerWeek?.toLocaleString() ?? '—'
                        } a week. Reaching either pauses that member until it rolls.`
                      : 'Pacing is off: every member can spend their share of the pool at once, with no session or weekly window.'}
                  </p>
                  <p className="text-[0.78rem] opacity-55 mt-1.5 max-w-2xl">
                    {/* Stated because it is the reasonable misreading, and because
                        the pool is the number that actually limits the team. */}
                    This only changes how fast a member can spend — the team&apos;s pool is
                    unchanged, and it is still the hard limit.
                  </p>
                </div>
                <label className="flex items-center gap-2.5 cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label="Turn off credit pacing for the team"
                    className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20 disabled:opacity-50"
                    // Checked means "no pacing", i.e. NOT gated. Inverted here so the
                    // control's own semantics stay obvious, like the personal switch.
                    checked={!teamPacingOn}
                    disabled={busy}
                    onChange={(e) =>
                      void act(
                        `/organizations/${slug}/limit-mode`,
                        {
                          method: 'PUT',
                          body: JSON.stringify({
                            mode: e.target.checked ? 'full_credits' : 'gated',
                          }),
                        },
                        e.target.checked
                          ? 'Credit pacing is off for the team.'
                          : 'Credit pacing is on for the team.',
                      )
                    }
                  />
                  <span className="text-[0.8rem] opacity-80">No pacing</span>
                </label>
              </div>
              <p className="text-[0.78rem] opacity-55 mt-3">
                Members cannot change this themselves — only a team admin can.
              </p>
            </div>
          )}

          {/* CHECKOUT (admin only) */}
          {isAdmin && transferPreview && !(
            team.subscription?.status === 'active' &&
            (!team.subscription.currentPeriodEnd || new Date(team.subscription.currentPeriodEnd).getTime() > Date.now())
          ) && (
            <section className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--green)] rounded-xl p-6 mb-5">
              <span className="font-[Orbitron,sans-serif] text-[0.95rem]">Use your current plan with this team</span>
              <p className="mt-3 text-[0.85rem] opacity-75">
                Transfer <strong>{transferPreview.plan.name}</strong> with{' '}
                <strong>{transferPreview.planTransferred.toLocaleString()} unused plan credits</strong>{' '}
                and <strong>{transferPreview.paygTransferred.toLocaleString()} permanent PAYG credits</strong>.
                The plan expires on {new Date(transferPreview.periodEnd).toLocaleDateString()} and will not renew as a team plan.
              </p>
              {transferPreview.scheduledChange && <p className="text-[0.8rem] text-[#f5a623]">Your scheduled personal plan change will be canceled.</p>}
              <button className="btn-primary mt-3" disabled={busy} onClick={() => void transferPersonalBilling()}>
                {busy ? 'Transferring…' : 'Confirm transfer to team'}
              </button>
            </section>
          )}

          {isAdmin && (
            <div className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 mb-5 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
              <span className="font-[Orbitron,sans-serif] text-[0.95rem]">
                {team.subscription ? 'Renew or change the team plan' : 'Buy a team plan'}
              </span>
              {khqr ? (
                <div className="mt-4">
                  <KhqrCard
                    merchant="CHOENG RAYU"
                    amount={(khqr.amountCents / 100).toFixed(2)}
                    currency={khqr.currency}
                    qrValue={khqr.qr}
                    status="pending"
                    onCancel={() => {
                      stopPolling()
                      setKhqr(null)
                    }}
                  />
                  <p className="text-center opacity-[0.55] text-[0.78rem]">
                    Waiting for payment… the pool is funded automatically once it lands.
                  </p>
                </div>
              ) : teamPlans.length === 0 ? (
                <p className="opacity-[0.55] text-[0.85rem] mb-0">
                  No team plans are on sale right now. Ask support to enable one for your account.
                </p>
              ) : (
                <div className="grid gap-[0.6rem] mt-[0.9rem]">
                  {teamPlans.map((p) => (
                    <div
                      key={p.code}
                      className="flex justify-between items-center gap-3 py-[0.6rem] px-0 border-b border-[var(--border)]"
                    >
                      <div>
                        <div className="font-semibold">{p.name}</div>
                        <div className="opacity-50 text-[0.78rem]">
                          {(p.limits?.creditsPerPeriod ?? 0).toLocaleString()} credits per month, shared by
                          every member
                        </div>
                      </div>
                      <div className="flex gap-[0.4rem] items-center">
                        <button
                          className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out] py-2 px-[18px] whitespace-nowrap"
                          disabled={busy}
                          onClick={() => void buyTeamPlan(p.code)}
                        >
                          {usd(p.priceCents)}/mo · KHQR
                        </button>
                        {stripeEnabled && (
                          <button
                            className="bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white py-2 px-[18px] whitespace-nowrap"
                            disabled={busy}
                            onClick={() => void buyTeamPlanCard(p.code)}
                          >
                            {usd(p.priceCents)}/mo · card
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Stripe Checkout return — confirming a card payment that just
              redirected away and back. A redirect is not proof of payment. */}
          {stripeReturn.pendingPaymentId != null && stripeReturn.status !== 'paid' && (
            <div className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-5 mb-5 text-center [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
              <p className="font-semibold mb-1">
                {stripeReturn.status === 'expired' || stripeReturn.status === 'canceled'
                  ? 'Card payment was not completed.'
                  : 'Confirming your card payment…'}
              </p>
              <p className="opacity-60 text-[0.85rem]">
                {stripeReturn.status === 'expired' || stripeReturn.status === 'canceled'
                  ? 'The checkout expired or was canceled. Start the purchase again.'
                  : 'Waiting for Stripe to confirm the charge — this usually takes a few seconds.'}
              </p>
            </div>
          )}

          {/* BUY CREDITS (admin only) — pay-as-you-go on top of the plan */}
          {isAdmin && (
            <div className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 mb-5 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
              <span className="font-[Orbitron,sans-serif] text-[0.95rem]">
                Buy credits
              </span>
              <p className="opacity-[0.55] text-[0.82rem] mt-1.5">
                Top up the shared pool without changing the plan. Credits go in immediately once
                paid, are spent only after the plan&apos;s monthly allowance runs out, and last until
                the current period ends.
              </p>

              {creditKhqr ? (
                <div className="mt-4">
                  <KhqrCard
                    merchant="CHOENG RAYU"
                    amount={(creditKhqr.amountCents / 100).toFixed(2)}
                    currency={creditKhqr.currency}
                    qrValue={creditKhqr.qr}
                    status="pending"
                    onCancel={() => {
                      stopPolling()
                      setCreditKhqr(null)
                    }}
                  />
                  <p className="text-center opacity-[0.55] text-[0.78rem]">
                    Waiting for payment… {creditKhqr.credits.toLocaleString()} credits are added
                    automatically once it lands.
                  </p>
                </div>
              ) : quote && !quote.enabled ? (
                // Every blocked case has its own actionable sentence from the
                // backend (no plan, lapsed period, top-up disabled, rate unset), so
                // the admin is never left guessing which knob to turn.
                <p className="opacity-70 text-[0.85rem] mb-0">
                  {quote.message ?? 'Credit purchases are not available for this team right now.'}
                </p>
              ) : (
                <>
                  <div className="flex gap-[0.6rem] flex-wrap items-end mt-[0.9rem]">
                    <label className="text-[0.78rem] opacity-60">
                      Credits
                      <input
                        className="bg-[var(--bg3)] border border-[var(--border)] text-[var(--text)] rounded-lg px-[0.8rem] py-[0.6rem] font-['Times_New_Roman',serif] text-[1.08rem] [transition:border-color_0.15s_ease,box-shadow_0.15s_ease] focus:outline-none focus:border-[var(--green)] focus:shadow-[0_0_0_3px_var(--green-glow)] block w-40 mt-1"
                        type="number"
                        min={quote?.minCredits ?? 1}
                        step={1}
                        placeholder={String(quote?.minCredits ?? 100)}
                        value={creditAmount}
                        onChange={(e) => setCreditAmount(e.target.value)}
                      />
                    </label>
                    <label className="text-[0.78rem] opacity-60">
                      For
                      <select
                        className="bg-[var(--bg3)] border border-[var(--border)] text-[var(--text)] rounded-lg px-[0.8rem] py-[0.6rem] font-['Times_New_Roman',serif] text-[1.08rem] [transition:border-color_0.15s_ease,box-shadow_0.15s_ease] focus:outline-none focus:border-[var(--green)] focus:shadow-[0_0_0_3px_var(--green-glow)] block min-w-[200px] mt-1"
                        value={creditTarget}
                        onChange={(e) => setCreditTarget(e.target.value)}
                      >
                        <option value="">The whole team (shared pool)</option>
                        {activeMembers.map((m) => (
                          <option key={m.userId} value={String(m.userId)}>
                            {memberLabel(m)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out] py-[9px] px-5"
                      disabled={busy || !quote?.enabled}
                      onClick={() => void buyCredits()}
                    >
                      {quote?.enabled
                        ? `${usd(quote.amountCents)} · Pay with KHQR`
                        : 'Buy credits'}
                    </button>
                    {stripeEnabled && (
                      <button
                        className="bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white py-[9px] px-5"
                        disabled={busy || !quote?.enabled}
                        onClick={() => void buyCreditsCard()}
                      >
                        {quote?.enabled ? `${usd(quote.amountCents)} · Pay with card` : 'Buy with card'}
                      </button>
                    )}
                  </div>

                  {quote?.enabled && (
                    <div className="text-[0.78rem] opacity-60 mt-2">
                      {quote.credits.toLocaleString()} credits ·{' '}
                      {quote.rateCreditsPerDollar.toLocaleString()} credits per $1 · minimum{' '}
                      {quote.minCredits.toLocaleString()}
                      {quote.expiresAt
                        ? ` · ${creditExpiryLabel(quote.expiresAt, quote.daysLeft)}`
                        : ''}
                    </div>
                  )}
                  {!quote?.meetsMinimum && creditAmount !== '' && quote?.enabled && (
                    <div className="text-[0.78rem] text-[#f5a623] mt-1.5">
                      Raised to the {quote.minCredits.toLocaleString()}-credit minimum (
                      {usd(quote.minTopupCents)}).
                    </div>
                  )}
                  {/* Shown BEFORE the pay button does anything: buying two days
                      before renewal buys two days. */}
                  {purchaseWarning(quote) && (
                    <div className="text-[0.8rem] text-[#f5a623] mt-2 border-l-2 border-l-[#f5a623] pl-2">
                      {purchaseWarning(quote)}
                    </div>
                  )}
                  {creditTarget && (
                    <div className="text-[0.75rem] opacity-50 mt-1.5">
                      Their personal quota goes up by this amount, and so does the shared pool —
                      the pool is the team&apos;s real limit, so both have to move.
                    </div>
                  )}
                </>
              )}

              {team.creditPurchases.length > 0 && (
                <table className="mt-5">
                  <thead>
                    <tr>
                      <th>Purchase</th>
                      <th>For</th>
                      <th>Paid</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {team.creditPurchases.map((p) => (
                      <tr key={p.id}>
                        <td className="font-['DM_Mono',monospace] text-[0.8rem]">
                          {p.credits.toLocaleString()} credits
                          <div className="opacity-[0.45] text-[0.72rem]">
                            {new Date(p.createdAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="text-[0.8rem]">{p.targetName ?? 'Shared pool'}</td>
                        <td className="font-['DM_Mono',monospace] text-[0.8rem]">
                          {usd(p.amountCents)}
                        </td>
                        <td>
                          <span
                            className={`inline-flex items-center font-[Times_New_Roman,monospace] text-[0.9rem] px-3 py-1 rounded bg-[rgba(255,255,255,0.04)] border border-[var(--border)] font-medium ${
                              p.status === 'paid'
                                ? 'text-[var(--green)]'
                                : p.status === 'pending'
                                  ? 'text-[#f5a623]'
                                  : 'text-[var(--red)]'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* MEMBERS */}
          <div className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 mb-5 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
            <div className="flex justify-between items-baseline gap-2 flex-wrap">
              <span className="font-[Orbitron,sans-serif] text-[0.95rem]">
                Members ({activeMembers.length})
              </span>
              {isAdmin && pool && pool.totalCredits > 0 && (
                <span className="text-[0.75rem] opacity-[0.45]">
                  equal split would be {equalSplit(pool, activeMembers.length).toLocaleString()} credits each
                </span>
              )}
            </div>
            <table className="mt-[0.9rem]">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Role</th>
                  <th>Quota</th>
                  <th>Left</th>
                  {isAdmin && <th />}
                </tr>
              </thead>
              <tbody>
                {activeMembers.map((m) => (
                  <tr key={m.userId}>
                    <td>
                      <div className="font-semibold text-[0.9rem]">{memberLabel(m)}</div>
                      {m.email && <div className="opacity-[0.45] text-[0.75rem]">{m.email}</div>}
                    </td>
                    <td>
                      <span className="inline-flex items-center font-[Times_New_Roman,monospace] text-[0.9rem] px-3 py-1 rounded bg-[rgba(255,255,255,0.04)] text-[var(--text)] border border-[var(--border)] font-medium">
                        {m.role}
                      </span>
                    </td>
                    <td className="font-['DM_Mono',monospace]">
                      {isAdmin ? (
                        <input
                          className="bg-[var(--bg3)] border border-[var(--border)] text-[var(--text)] rounded-lg px-[0.8rem] py-[0.6rem] font-['Times_New_Roman',serif] text-[1.08rem] [transition:border-color_0.15s_ease,box-shadow_0.15s_ease] focus:outline-none focus:border-[var(--green)] focus:shadow-[0_0_0_3px_var(--green-glow)] w-[110px]"
                          type="number"
                          min={0}
                          value={quotaDraft[m.userId] ?? String(m.bucketQuota)}
                          onChange={(e) =>
                            setQuotaDraft((d) => ({ ...d, [m.userId]: e.target.value }))
                          }
                        />
                      ) : (
                        m.bucketQuota.toLocaleString()
                      )}
                    </td>
                    <td className="font-['DM_Mono',monospace]">
                      {m.bucketCredits.toLocaleString()}
                      <span className="opacity-40 text-[0.72rem]">
                        {' '}
                        ({bucketUsedPct(m).toFixed(0)}% used)
                      </span>
                    </td>
                    {isAdmin && (
                      <td className="whitespace-nowrap">
                        <button
                          className="bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white py-1 px-2.5 text-[0.78rem]"
                          disabled={busy || (quotaDraft[m.userId] ?? String(m.bucketQuota)) === String(m.bucketQuota)}
                          onClick={() =>
                            void act(
                              `/organizations/${slug}/members/${m.userId}/quota`,
                              {
                                method: 'PATCH',
                                body: JSON.stringify({
                                  bucketQuota: Math.max(0, Number(quotaDraft[m.userId] ?? m.bucketQuota)),
                                }),
                              },
                              `Quota updated for ${memberLabel(m)}`,
                            )
                          }
                        >
                          Save
                        </button>
                        {m.userId !== team.adminId && (
                          <button
                            className="bg-transparent border border-[rgba(255,255,255,0.12)] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] py-1 px-2.5 text-[0.78rem] text-[var(--red)]"
                            disabled={busy}
                            onClick={() =>
                              void act(
                                `/organizations/${slug}/members/${m.userId}`,
                                { method: 'DELETE' },
                                `${memberLabel(m)} removed from the team`,
                              )
                            }
                          >
                            Remove
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {!isAdmin && team.viewer.userId !== team.adminId && (
              <button
                className="bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white py-1.5 px-3.5 text-[0.82rem] mt-4"
                disabled={busy}
                onClick={() => void act(`/organizations/${slug}/leave`, { method: 'POST' }, 'You left the team')}
              >
                Leave this team
              </button>
            )}
          </div>

          {/* JOIN REQUESTS (admin only) — the approval queue for link joiners */}
          {isAdmin && team.joinRequests.length > 0 && (
            <div className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--purple,#7c3aed)] rounded-xl p-6 mb-5 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
              <span className="font-[Orbitron,sans-serif] text-[0.95rem]">
                Requests to join ({team.joinRequests.length})
              </span>
              <p className="opacity-[0.55] text-[0.82rem] mt-1.5">
                These people opened your join link. They are not members and cannot spend a
                single credit until you approve them.
              </p>
              <table className="mt-[0.9rem]">
                <thead>
                  <tr>
                    <th>Person</th>
                    <th>Asked</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {team.joinRequests.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="font-semibold text-[0.9rem]">
                          {r.displayName || r.email || `User ${r.userId}`}
                        </div>
                        {r.email && (
                          <div className="opacity-[0.45] text-[0.75rem]">{r.email}</div>
                        )}
                        {r.message && (
                          <div className="opacity-70 text-[0.78rem] mt-1">
                            “{r.message}”
                          </div>
                        )}
                      </td>
                      <td className="font-['DM_Mono',monospace] text-[0.8rem]">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                      <td className="whitespace-nowrap">
                        <button
                          className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out] py-1 px-3 text-[0.78rem]"
                          disabled={busy}
                          onClick={() =>
                            void act(
                              `/organizations/${slug}/join-requests/${r.id}/approve`,
                              { method: 'POST' },
                              `${r.displayName || r.email || 'They'} joined the team`,
                            )
                          }
                        >
                          Approve
                        </button>
                        <button
                          className="bg-transparent border border-[rgba(255,255,255,0.12)] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] py-1 px-2.5 text-[0.78rem] text-[var(--red)] ml-1.5"
                          disabled={busy}
                          onClick={() =>
                            void act(
                              `/organizations/${slug}/join-requests/${r.id}/reject`,
                              { method: 'POST' },
                              'Request rejected',
                            )
                          }
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* INVITES (admin only) */}
          {isAdmin && (
            <div className="relative overflow-hidden bg-[var(--bg2)] border border-[var(--border)] rounded-xl p-6 [transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1),border-color_0.3s_ease,box-shadow_0.3s_ease] hover:-translate-y-[3px] hover:border-[var(--border-bright)] hover:shadow-[0_10px_30px_rgba(0,255,136,0.05)] before:content-[''] before:absolute before:top-0 before:left-0 before:right-0 before:h-0.5 before:bg-[var(--green)] before:origin-center before:[transform:scaleX(0)] before:[transition:transform_0.3s_cubic-bezier(0.16,1,0.3,1)] hover:before:[transform:scaleX(1)]">
              <span className="font-[Orbitron,sans-serif] text-[0.95rem]">Invite people</span>
              <p className="opacity-[0.55] text-[0.82rem] mt-1.5">
                {team.ssoDomain
                  ? `Anyone signing in with a ${team.ssoDomain} Google Workspace account joins automatically — invites are only needed for people outside that domain.`
                  : 'Invites are how people join this team.'}
              </p>

              {/* Two ways in, with the difference stated up front: an email invite
                  is a seat waiting for one address; a link is a queue you review. */}
              <div className="flex gap-[0.4rem] mt-[0.9rem]">
                {(
                  [
                    ['email', 'By email'],
                    ['link', 'Shareable link'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    className={
                      (inviteMode === mode
                        ? "relative overflow-hidden bg-[var(--green)] text-[#030507] border-none text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out]"
                        : "bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white") +
                      ' py-1.5 px-3.5 text-[0.8rem]'
                    }
                    onClick={() => setInviteMode(mode)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {inviteMode === 'email' ? (
                <>
                  <p className="opacity-50 text-[0.78rem] mt-[0.8rem]">
                    The link is valid for 7 days and only works for the address it was issued
                    to, so the invitee joins the moment they open it — no approval needed.
                  </p>
                  <div className="flex gap-[0.6rem] flex-wrap mt-2">
                    <input
                      className="bg-[var(--bg3)] border border-[var(--border)] text-[var(--text)] rounded-lg px-[0.8rem] py-[0.6rem] font-['Times_New_Roman',serif] text-[1.08rem] [transition:border-color_0.15s_ease,box-shadow_0.15s_ease] focus:outline-none focus:border-[var(--green)] focus:shadow-[0_0_0_3px_var(--green-glow)] flex-1 min-w-[240px]"
                      type="email"
                      placeholder="teammate@company.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                    />
                    <button
                      className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out] py-[9px] px-5"
                      disabled={busy || !inviteEmail.includes('@')}
                      onClick={() => void invite()}
                    >
                      Send invite
                    </button>
                  </div>
                  {inviteUrl && (
                    <div className="mt-[0.9rem] text-[0.8rem]">
                      <div className="opacity-60 mb-1">
                        Email delivery isn&apos;t configured yet — copy this link to your teammate:
                      </div>
                      <code className="block bg-[var(--bg3)] py-2 px-2.5 rounded-md [word-break:break-all]">
                        {inviteUrl}
                      </code>
                    </div>
                  )}
                  {team.invites.length > 0 && (
                    <table className="mt-4">
                      <thead>
                        <tr>
                          <th>Pending invite</th>
                          <th>Expires</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {team.invites.map((i) => (
                          <tr key={i.id}>
                            <td>{i.email}</td>
                            <td className="font-['DM_Mono',monospace] text-[0.8rem]">
                              {new Date(i.expiresAt).toLocaleDateString()}
                            </td>
                            <td>
                              <button
                                className="bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white py-1 px-2.5 text-[0.78rem]"
                                disabled={busy}
                                onClick={() =>
                                  void act(
                                    `/organizations/${slug}/invite/${i.id}`,
                                    { method: 'DELETE' },
                                    `Invite for ${i.email} revoked`,
                                  )
                                }
                              >
                                Revoke
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </>
              ) : (
                <>
                  <p className="opacity-50 text-[0.78rem] mt-[0.8rem]">
                    Share this link anywhere — a group chat, a doc, a message. Anyone who opens
                    it can <strong>ask</strong> to join, and you decide: nobody gets a seat, or
                    spends any of the team&apos;s credits, until you approve them.
                  </p>
                  {team.joinLink && team.joinLink.state === 'active' ? (
                    <>
                      <code className="block bg-[var(--bg3)] py-2 px-2.5 rounded-md [word-break:break-all] text-[0.8rem] mt-[0.6rem]">
                        {team.joinLink.url}
                      </code>
                      <div className="text-[0.75rem] opacity-[0.55] mt-1.5">
                        {joinLinkLabel(team.joinLink)}
                      </div>
                      <div className="flex gap-2 flex-wrap mt-[0.8rem]">
                        <button
                          className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out] py-2 px-[18px] text-[0.82rem]"
                          onClick={() => void copyJoinLink(team.joinLink!.url)}
                        >
                          {linkCopied ? 'Copied' : 'Copy link'}
                        </button>
                        <button
                          className="bg-transparent border border-[rgba(255,255,255,0.12)] text-[var(--text)] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] hover:text-white py-2 px-4 text-[0.82rem]"
                          disabled={busy}
                          onClick={() => void createJoinLink()}
                        >
                          Regenerate
                        </button>
                        <button
                          className="bg-transparent border border-[rgba(255,255,255,0.12)] font-medium rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center hover:border-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.05)] py-2 px-4 text-[0.82rem] text-[var(--red)]"
                          disabled={busy}
                          onClick={() =>
                            void act(
                              `/organizations/${slug}/join-link`,
                              { method: 'DELETE' },
                              'Join link turned off',
                            )
                          }
                        >
                          Turn off
                        </button>
                      </div>
                      <div className="text-[0.72rem] opacity-40 mt-2">
                        Regenerating issues a new URL and stops the old one working — that is how
                        you take back a link that spread too far.
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-[0.78rem] opacity-[0.55] mt-[0.6rem]">
                        {joinLinkLabel(team.joinLink)}
                      </div>
                      <button
                        className="relative overflow-hidden bg-[var(--green)] text-[#030507] border-none text-[1.08rem] font-semibold rounded-md cursor-pointer [transition:all_0.2s_ease] inline-flex items-center justify-center shadow-[0_0_12px_var(--green-glow-btn)] hover:-translate-y-px hover:bg-[var(--green-dim)] hover:shadow-[0_0_18px_rgba(0,255,136,0.5)] before:content-[''] before:absolute before:top-0 before:left-[-100%] before:w-1/2 before:h-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.4),transparent)] before:[transform:skewX(-25deg)] hover:before:left-[150%] hover:before:[transition:left_0.6s_ease-in-out] py-[9px] px-5 mt-[0.7rem]"
                        disabled={busy}
                        onClick={() => void createJoinLink()}
                      >
                        Create join link
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </>
      )}
    </main>
  )
}
