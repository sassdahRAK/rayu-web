'use client'
export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import KhqrCard from '@/components/KhqrCard'
import { apiUrl } from '@/lib/config'
import {
  allocatedCredits,
  allowanceSplit,
  billingSourceLabel,
  billingStatusLabel,
  bucketUsedPct,
  creditExpiryLabel,
  equalSplit,
  fundingLabel,
  isOverAllocated,
  isTeamBillable,
  joinLinkLabel,
  poolUsedPct,
  purchaseWarning,
  teamAllowance,
  teamCreditNotice,
  teamTransferNotice,
  type BillingSource,
  type TeamDetail,
  type TeamTopupCheckout,
  type TeamTopupQuote,
} from '@/lib/team'
import { isPacingEnforced } from '@/lib/billingApi'
import { FullCreditsPreviewBreakdown } from '@/components/billing/PacingSwitch'
import {
  BILLING_INTERVAL_META,
  fetchTeamTiers,
  intervalSavingsPercent,
  isPrivatePlan,
  normalizeBillingInterval,
  resolvePlanBillingOption,
  type BillingInterval,
  type Plan,
} from '@/lib/plans'
import BillingIntervalSwitcher from '@/components/BillingIntervalSwitcher'
import { cardTaxCents, formatBpsPercent } from '@/lib/cardTax'
import { useCustomer } from '@/lib/useCustomer'
import { usePromoPreview } from '@/lib/usePromoPreview'
import {
  payWithCard,
  useCardRailsEnabled,
  useCardReturnPoll,
  type CardRail,
} from '@/lib/stripeCheckout'
import { Button, Dialog, PageHeader, Skeleton } from '@/components/app/ui'

/**
 * The organization payload still carries the gateway's derived per-seat windows
 * beside the plan. They are a view of `limits`, not a second catalog, so this is
 * only a reading aid. The catalog type stays `Plan` everywhere.
 */
type PlanWithPacing = Plan & {
  creditsPerWeek?: number | null
  creditsPer5h?: number | null
}

/**
 * The team top-up quote plus the admin card-tax rate (bps) the backend echoes
 * on GET /payments/team/:slug/topup/quote. Optional so a backend that predates
 * the field still parses. Display code reads it with `?? 0`.
 */
type TeamTopupQuoteWithTax = TeamTopupQuote & { cardTaxBps?: number }

function pacingOf(plan: Plan | null): { weekly: number | null; session: number | null } {
  if (!plan) return { weekly: null, session: null }
  const extra = plan as PlanWithPacing
  const limits = (plan.limits ?? {}) as { creditsPerWeek?: number | null }
  return {
    weekly: extra.creditsPerWeek ?? limits.creditsPerWeek ?? null,
    session: extra.creditsPer5h ?? null,
  }
}

/** The plan allowance a team tier carries, rendered for a purchase row. */
function planCredits(plan: Plan): number | null {
  const credits = (plan.limits ?? {}).creditsPerPeriod
  return typeof credits === 'number' && credits > 0 ? credits : null
}

interface TeamKhqr {
  paymentId: number
  amountCents: number
  currency: string
  qr: string
  md5: string
}

/** GET /me/entitlements: only the fields the "personal billing" warning reads. */
interface PersonalEntitlements {
  plan: { code: string } | null
  topupBalance: number
}

interface BillingTransferPreview {
  previewVersion: string
  /** Null when no plan credit moves, e.g. a Free owner with purchased credits only. */
  plan: { code: string; name: string } | null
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

/* Console language (same vocabulary as the shell's hairline forms/tables):
   section titles, bare inputs/selects, borderless status tags, ghost buttons. */
const sectionTitle = 'text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]'
const overline = 'font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]'
const cardClass = 'rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5'
const inputClass =
  'h-9 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3 text-[13px] text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--mute)] focus:border-[var(--primary)]'
const ghostBtn =
  'inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)] disabled:cursor-not-allowed disabled:opacity-50'
const ghostBtnSm =
  'inline-flex h-8 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-2.5 text-[12px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)] disabled:cursor-not-allowed disabled:opacity-50'
const dangerBtnSm =
  'inline-flex h-8 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--danger-line)] bg-[var(--danger-tint)] px-2.5 text-[12px] font-medium text-[var(--danger)] transition-colors disabled:cursor-not-allowed disabled:opacity-50'
const tagBase =
  'inline-flex items-center rounded border border-[var(--hairline)] bg-[var(--canvas-3)] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em]'

/**
 * One purchasable team tier, with its OWN promo input.
 *
 * The discount is per selected tier, and `usePromoPreview` is keyed by
 * (plan, code), so a code validated for Team cannot leak into a Team Plus
 * checkout. Each row owning its state is what makes that true without a shared
 * "selected plan" step.
 */
function TeamPlanPurchaseRow({
  plan,
  billingInterval,
  token,
  busy,
  stripeEnabled,
  dodoEnabled,
  onBuy,
  onBuyCard,
}: {
  plan: Plan
  billingInterval: BillingInterval
  token: string | null
  busy: boolean
  stripeEnabled: boolean | null
  dodoEnabled: boolean | null
  onBuy: (code: string, interval: BillingInterval, promoCode?: string) => void
  onBuyCard: (
    code: string,
    interval: BillingInterval,
    promoCode: string | undefined,
    rail: CardRail,
  ) => void
}) {
  const { option: billingOption, fallbackToMonthly } = resolvePlanBillingOption(
    plan,
    billingInterval,
  )
  const activeInterval = billingOption.interval
  const intervalMeta = BILLING_INTERVAL_META[activeInterval]
  const savedPct = intervalSavingsPercent(plan, billingOption)

  const [promoInput, setPromoInput] = useState('')
  const {
    preview: promo,
    error: promoError,
    checking,
    revalidate,
  } = usePromoPreview({
    token,
    planCode: plan.code,
    code: promoInput,
    billingInterval: activeInterval,
  })

  const baseCents = billingOption.priceCents
  const payCents = promo?.finalCents ?? baseCents
  const isFree = promo?.isFree === true
  const credits = planCredits(plan)
  // Admin-set card tax (Dodo/Visa only) from the tier's catalog row. Display
  // mirror of the server's charge math. KHQR/Stripe keep the pre-tax amount.
  const taxBps = plan.cardTaxBps ?? 0
  const taxCents = cardTaxCents(payCents, taxBps)
  const totalCents = payCents + taxCents
  const showCardTax = dodoEnabled === true && taxBps > 0 && !isFree

  return (
    <div className="border-b border-[var(--hairline)] pb-3 pt-1 last:border-b-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[13.5px] font-medium text-[var(--ink-strong)]">
            <span>{plan.name}</span>
            {isPrivatePlan(plan) && (
              <span className="rounded-full bg-[var(--primary-tint)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--primary-text)]">
                Custom
              </span>
            )}
            {savedPct > 0 && (
              <span className="rounded-full bg-[var(--primary-tint)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--primary-text)]">
                Save {savedPct}%
              </span>
            )}
          </div>
          <div className="mt-0.5 text-[12px] leading-[1.45] text-[var(--mute)]">
            {credits ? `${credits.toLocaleString()} credits every 30 days, ` : ''}shared by every
            member, with unlimited seats
            {activeInterval !== 'monthly' ? ` · ${intervalMeta.termDays}-day term` : ''}
            {fallbackToMonthly ? ' · monthly billing only' : ''}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {promo && (
            <span className="font-mono text-[12px] text-[var(--mute)] line-through">
              {usd(baseCents)}
            </span>
          )}
          <Button
            size="sm"
            disabled={busy || isFree}
            onClick={() => onBuy(plan.code, activeInterval, promo?.code)}
          >
            {usd(payCents)}/{intervalMeta.shortLabel} with KHQR
          </Button>
          {stripeEnabled && (
            <Button
              variant="outline"
              size="sm"
              disabled={busy || isFree}
              onClick={() => onBuyCard(plan.code, activeInterval, promo?.code, 'stripe')}
            >
              {usd(payCents)}/{intervalMeta.shortLabel} by card
            </Button>
          )}
          {dodoEnabled === true && (
            <Button
              variant="outline"
              size="sm"
              disabled={busy || isFree}
              onClick={() => onBuyCard(plan.code, activeInterval, promo?.code, 'dodo')}
            >
              {usd(showCardTax ? totalCents : payCents)}/{intervalMeta.shortLabel} by card
              {stripeEnabled ? ' (Dodo)' : ''}
            </Button>
          )}
        </div>
      </div>

      {showCardTax && (
        <div className="mt-1 hidden text-right text-[12px] leading-[1.45] text-[var(--mute)] sm:block">
          Card total includes {usd(taxCents)} tax ({formatBpsPercent(taxBps)}%) on a{' '}
          {usd(payCents)} subtotal. KHQR is charged the pre-tax amount.
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input
          className={`${inputClass} h-8 min-w-[180px] flex-1 text-[12px]`}
          placeholder="Promo code (optional)"
          aria-label={`Promo code for ${plan.name}`}
          value={promoInput}
          onChange={(e) => setPromoInput(e.target.value)}
          aria-busy={checking}
        />
        <button
          type="button"
          className={ghostBtnSm}
          disabled={!promoInput.trim() || checking}
          onClick={revalidate}
        >
          {checking ? 'Checking…' : 'Apply'}
        </button>
        {promo && !isFree && (
          <span className="text-[12px] text-[var(--body)]">
            {promo.code}: saves {usd(promo.discountCents)}
          </span>
        )}
        {promoError && (
          <span className="text-[12px] text-[var(--danger)]" role="alert">
            {promoError}
          </span>
        )}
        {isFree && (
          <span className="text-[12px] text-[var(--danger)]" role="alert">
            Team plans need a paid checkout. This code makes it free.
          </span>
        )}
      </div>
    </div>
  )
}

/**
 * Team detail: roster, invites, per-member limits, the shared credits, and team
 * checkout.
 *
 * Every mutating action is admin-only server-side (OrgAdminGuard checks the
 * database, not the JWT claim), so this page hides those controls for a plain
 * member purely as UX. It is not the security boundary.
 */
export default function TeamDetailPage() {
  const routeParams = useParams<{ slug: string }>()
  const slug = routeParams.slug
  const router = useRouter()
  const { token, authError, status } = useCustomer()
  const [team, setTeam] = useState<TeamDetail | null>(null)
  // The viewer's OWN plan and pay as you go credits, read only to warn when
  // "personal" is chosen with nothing behind it. null until fetched (or if the
  // read failed), so the warning is never shown on a guess.
  const [personalEntitlements, setPersonalEntitlements] = useState<PersonalEntitlements | null>(null)
  const [plans, setPlans] = useState<Plan[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  // Invites go out through the team's ONE shareable join link: the link only
  // files a request, and the admin approves it, so nobody spends a credit before
  // a seat exists. Email delivery is not wired yet and is shown as "coming soon".
  const [linkCopied, setLinkCopied] = useState(false)
  const [quotaDraft, setQuotaDraft] = useState<Record<number, string>>({})
  const [khqr, setKhqr] = useState<TeamKhqr | null>(null)
  // Card rail availability (Stripe + Dodo) + return-poll for a hosted card
  // checkout in flight. Pass the Rayu token directly: gating on NextAuth
  // `authenticated` would null it for email/password users (no NextAuth
  // cookie), disabling the card rail for accounts that hold a perfectly
  // valid session.
  const rails = useCardRailsEnabled(token)
  const cardReturn = useCardReturnPoll(token)
  // Buying credits: the amount the admin typed, the live quote for it, and who
  // it is for ('' = the team's shared credits).
  const [creditAmount, setCreditAmount] = useState('')
  const [creditTarget, setCreditTarget] = useState('')
  const [quote, setQuote] = useState<TeamTopupQuoteWithTax | null>(null)
  const [creditKhqr, setCreditKhqr] = useState<TeamTopupCheckout | null>(null)
  const [busy, setBusy] = useState(false)
  const [transferPreview, setTransferPreview] = useState<BillingTransferPreview | null>(null)
  const [transferUnavailable, setTransferUnavailable] = useState(false)
  // Soft-delete team: the typed slug is the confirmation, not a browser confirm().
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState('')
  // Confirmation dialog before turning team pacing OFF (locked until next renewal).
  const [pacingConfirmOpen, setPacingConfirmOpen] = useState(false)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  // `?plan=<code>` set by a pricing-page team card. The buyer already has this
  // team, so the plan is bought HERE rather than by creating another team.
  const [requestedPlan, setRequestedPlan] = useState('')
  const [billingInterval, setBillingInterval] = useState<BillingInterval>('monthly')
  const planSectionRef = useRef<HTMLDivElement | null>(null)
  const scrolledToPlanRef = useRef(false)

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
      const [teamRes, tiers] = await Promise.all([
        fetch(apiUrl(`/organizations/${slug}`), { headers: authHeaders() }),
        fetchTeamTiers(token),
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
      setPlans(tiers)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [token, slug, authHeaders])

  useEffect(() => {
    void load()
  }, [load])

  // Read `?plan=` the same way the pricing page reads `?promo=` (no
  // `useSearchParams()`, which would force a Suspense boundary): a team card
  // clicked by someone who already has a team lands here with the tier to buy.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setRequestedPlan(params.get('plan')?.trim() ?? '')
    const rawInterval = params.get('interval')?.trim()
    if (rawInterval) setBillingInterval(normalizeBillingInterval(rawInterval))
  }, [])

  // Bring an admin straight to the plan checkout. Once only, because `load()` re-creates
  // the team object after every action, and re-scrolling on each of those would
  // fight the user.
  useEffect(() => {
    if (!requestedPlan || !team || team.viewer.role !== 'admin' || scrolledToPlanRef.current) return
    scrolledToPlanRef.current = true
    planSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [requestedPlan, team])

  // Only needed once the viewer is (or switches to) "personal": fetch their own
  // plan and pay as you go credits so the page can warn about an empty balance
  // BEFORE a request is refused. Best-effort: a failed read leaves the warning
  // hidden rather than claiming there are no credits.
  useEffect(() => {
    if (!token || (team?.viewer.billingSource ?? 'team') !== 'personal' || personalEntitlements) return
    let cancelled = false
    void fetch(apiUrl('/me/entitlements'), { headers: authHeaders() })
      .then(async (res) => {
        if (!res.ok) return
        const data = (await res.json()) as PersonalEntitlements
        if (!cancelled) setPersonalEntitlements(data)
      })
      .catch(() => {
        // Nothing to show; the choice itself already saved.
      })
    return () => {
      cancelled = true
    }
  }, [token, team?.viewer.billingSource, authHeaders, personalEntitlements])

  useEffect(() => {
    const activeDestinationPlan = team?.subscription?.status === 'active' &&
      (!team.subscription.currentPeriodEnd || new Date(team.subscription.currentPeriodEnd).getTime() > Date.now())
    // Owner-funded teams have nothing to transfer: the API already reports the
    // owner's personal plan, so asking for a transfer preview is a pointless call.
    if (!token || !team || team.viewer.role !== 'admin' || team.funding === 'owner' || activeDestinationPlan || transferUnavailable) return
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
      setNotice('Your remaining plan and pay as you go credits are now shared with this team. The plan keeps its original end date, and pay as you go credits never expire.')
      setTransferPreview(null)
      await load()
      window.setTimeout(() => window.location.reload(), 800)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setTransferUnavailable(false)
    } finally { setBusy(false) }
  }

  /**
   * Soft-delete the team. The backend never hard-deletes: it marks the org
   * `deleted` and returns a team-funded balance to the owner as pay as you go
   * credit. On success the team is gone for the viewer, so leave the detail page
   * for the list.
   */
  async function deleteTeam() {
    if (!token) return
    setBusy(true); setError(''); setNotice('')
    try {
      const res = await fetch(apiUrl(`/teams/${slug}`), {
        method: 'DELETE',
        headers: authHeaders(),
      })
      const body = (await res.json().catch(() => ({}))) as { message?: string | string[] }
      if (!res.ok) {
        const msg = body.message
        setError(
          (Array.isArray(msg) ? msg.join(', ') : msg) ??
            `Could not delete the team (${res.status})`,
        )
        return
      }
      setDeleteOpen(false)
      router.push('/dashboard/team')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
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
   * the team's period, so the page never computes a price itself. It asks, and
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
          setQuote((await res.json()) as TeamTopupQuoteWithTax)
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
              `Payment confirmed. ${checkout.credits.toLocaleString()} credits added to the team.`,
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

  /**
   * Choose whose credits pay for THIS member's requests. Self-service: the
   * backend lets every member set their own and never an admin for someone
   * else, so this control is shown to everyone.
   */
  async function changeBillingSource(source: BillingSource) {
    if (!token || (team?.viewer.billingSource ?? 'team') === source) return
    await act(
      `/organizations/${slug}/billing-source`,
      { method: 'PUT', body: JSON.stringify({ source }) },
      source === 'personal'
        ? 'Your requests are now billed to your own plan and pay as you go credits.'
        : "Your requests are now billed to the team's credits.",
    )
  }

  /**
   * Create or replace the shareable join link. Creating a new link is
   * deliberately the same call: replacing the token is the only way to stop a
   * link that has already been shared, so the button says so rather than hiding
   * it.
   */
  async function createJoinLink() {
    setLinkCopied(false)
    await act(
      `/organizations/${slug}/join-link`,
      { method: 'POST', body: JSON.stringify({}) },
      team?.joinLink
        ? 'New join link created. The previous one no longer works.'
        : 'Join link created. Anyone who opens it can ask to join.',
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

  async function buyTeamPlan(
    planCode: string,
    interval: BillingInterval,
    promoCode?: string,
  ) {
    if (!token) return
    setError('')
    setNotice('')
    stopPolling()
    try {
      const res = await fetch(apiUrl('/payments/team-khqr'), {
        method: 'POST',
        headers: authHeaders(true),
        body: JSON.stringify({
          slug,
          planCode,
          billingInterval: interval,
          ...(promoCode ? { promoCode } : {}),
        }),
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
            setNotice('Payment confirmed. The team shared credits have been added.')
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

  // Card rail: POST /payments/team/:slug/topup with method:rail and redirect to
  // the hosted checkout page. useCardReturnPoll resumes polling on return, because a
  // redirect is not proof of payment.
  async function buyCreditsCard(rail: CardRail = 'stripe') {
    if (!token || !quote?.enabled) return
    setError(''); setNotice(''); stopPolling()
    const credits = Math.trunc(Number(creditAmount) || quote.credits)
    try {
      await payWithCard(
        `/payments/team/${slug}/topup`,
        { credits, ...(creditTarget ? { targetUserId: Number(creditTarget) } : {}) },
        token,
        rail,
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  // Card rail for team plan checkout: POST /payments/team-khqr with method:rail
  // and redirect to the hosted checkout page.
  async function buyTeamPlanCard(
    planCode: string,
    interval: BillingInterval,
    promoCode: string | undefined,
    rail: CardRail,
  ) {
    if (!token) return
    setError(''); setNotice(''); stopPolling()
    try {
      await payWithCard(
        '/payments/team-khqr',
        {
          slug,
          planCode,
          billingInterval: interval,
          ...(promoCode ? { promoCode } : {}),
        },
        token,
        rail,
      )
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  // When a card checkout completes (return-poll flips to paid), reload so the
  // team's credits and subscription reflect the grant. Runs once per paid flip.
  useEffect(() => {
    if (cardReturn.status === 'paid') void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardReturn.status])

  // Auth here is a valid `rayu_session` in localStorage (see lib/useRayuToken):
  // an email/password user has one but no NextAuth cookie, so NextAuth's
  // `unauthenticated` status must NOT gate this page. Wait for the session
  // lookup to resolve, then only gate on the actual Rayu token.
  if (status === 'loading' && !token) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Organization" title="Team" description="Loading…" />
        <Skeleton h={140} />
        <Skeleton h={220} />
      </div>
    )
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Organization" title="Team" />
        <p className="text-sm text-[var(--body)]">Please sign in to view this team.</p>
      </div>
    )
  }

  const isAdmin = team?.viewer.role === 'admin'
  const currentBillingSource: BillingSource = team?.viewer.billingSource ?? 'team'
  const billingCopy = billingSourceLabel(currentBillingSource, team?.funding)
  // "No personal credits" is only knowable once entitlements loaded; until then
  // the warning stays hidden rather than guessing.
  const noPersonalCredits =
    currentBillingSource === 'personal' &&
    personalEntitlements != null &&
    personalEntitlements.plan?.code === 'free' &&
    personalEntitlements.topupBalance <= 0
  const teamPacingOn = isPacingEnforced(team?.limitMode)
  const teamLockedUntil = team?.limitModeLockedUntil ?? null
  const teamPacingLocked =
    !teamPacingOn &&
    teamLockedUntil != null &&
    new Date(teamLockedUntil).getTime() > Date.now()
  const teamLockDate = teamPacingLocked
    ? new Date(teamLockedUntil).toISOString().slice(0, 10)
    : null
  const teamRenewalIso =
    team?.pacingPreview?.lockedUntil ??
    team?.subscription?.currentPeriodEnd ??
    teamLockedUntil
  const teamRenewalDate = teamRenewalIso
    ? new Date(teamRenewalIso).toISOString().slice(0, 10)
    : null
  const pool = team?.creditPool ?? null
  const split = allowanceSplit(pool)
  const activeMembers = (team?.members ?? []).filter((m) => m.status === 'active')
  // Already active, priced and in ladder order.
  const teamPlans = plans
  const pct = poolUsedPct(pool)
  const requestedPlanName =
    teamPlans.find((p) => p.code === requestedPlan)?.name ?? null
  const pacing = pacingOf(team?.plan ?? null)
  // A team with no live plan cannot spend: that is the new funding rule.
  const sub = team?.subscription ?? null
  const liveSubscription =
    !!sub &&
    sub.status === 'active' &&
    (!sub.currentPeriodEnd || new Date(sub.currentPeriodEnd).getTime() > Date.now())
  const planLive = Boolean(team?.plan) && liveSubscription
  // Null when the plan is live or the credits have not loaded. A team whose plan
  // ended but still holds purchased credit keeps spending, so it is not "no
  // credit". The helper picks the right sentence.
  const creditNotice = team ? teamCreditNotice(planLive, pool) : null
  const showNoCreditNotice = team?.funding !== 'owner' && creditNotice != null
  const transferTotal = (transferPreview?.planTransferred ?? 0) + (transferPreview?.paygTransferred ?? 0)
  // Null when nothing moves; names the pay as you go balance when only that moves.
  const transferNotice = teamTransferNotice(
    transferTotal,
    (transferPreview?.planTransferred ?? 0) > 0 ? (transferPreview?.plan?.name ?? null) : null,
  )
  // Card-tax display for the top-up quote: same formula the server charges on
  // the Dodo rail. KHQR/Stripe keep the pre-tax amount.
  const topupTaxBps = quote?.cardTaxBps ?? 0
  const topupTaxCents = quote?.enabled ? cardTaxCents(quote.amountCents, topupTaxBps) : 0
  const topupTotalCents = (quote?.amountCents ?? 0) + topupTaxCents
  const showTopupCardTax = rails.dodo === true && topupTaxBps > 0 && quote?.enabled === true

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Organization"
        title={team?.name ?? slug}
        description={`/${slug}${
          team?.ssoDomain ? ` · automatic join for ${team.ssoDomain}` : ' · invite only'
        }${team ? ` · ${billingStatusLabel(team)}` : ''}`}
        actions={
          <Link
            href="/dashboard/team"
            className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
          >
            All teams
          </Link>
        }
      />

      {(error || authError) && (
        <div className="rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-[13px] text-[var(--danger)]">
          {error || authError}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-[var(--primary-line)] bg-[var(--primary-tint)] p-4 text-[13px] text-[var(--primary-text)]">
          {notice}
        </div>
      )}
      {/* A team card clicked on the pricing page lands here. Say what the click
          meant, and who can act on it. Only an admin can pay. */}
      {requestedPlan && team &&
        (isAdmin ? (
          <div className="rounded-lg border border-[var(--primary-line)] bg-[var(--primary-tint)] p-4 text-[13px] text-[var(--primary-text)]">
            {requestedPlanName
              ? `${requestedPlanName} was selected on the pricing page. Finish the purchase in “Buy a team plan” below.`
              : 'Finish the team plan purchase below.'}
          </div>
        ) : (
          <div className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 text-[13px] text-[var(--body)]">
            Only a team admin can buy or change the team plan. Ask your team admin to finish this
            purchase.
          </div>
        ))}

      {!team ? (
        <Skeleton h={200} />
      ) : (
        <>
          {/* CREDIT POOL */}
          <div className={cardClass}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className={sectionTitle}>Shared credits</span>
                <span className={`${tagBase} text-[var(--mute)]`}>{fundingLabel(team)}</span>
              </div>
              <span className="font-mono text-[11px] text-[var(--mute)]">
                {team.plan
                  ? `${team.plan.name} · ${usd(team.plan.priceCents)}/mo${
                      (team.subscription?.billingMonths ?? 1) > 1
                        ? ` · ${BILLING_INTERVAL_META[normalizeBillingInterval(team.subscription?.billingInterval)].label}`
                        : ''
                    }`
                  : 'no plan yet'}
              </span>
            </div>
            <div className="mt-4">
              <div className="mb-1.5 flex justify-between font-mono text-[13px] text-[var(--ink)]">
                <span>
                  {(pool?.usedCredits ?? 0).toLocaleString()} / {teamAllowance(pool).toLocaleString()} credits used
                </span>
                <span className="text-[var(--mute)]">{pct.toFixed(0)}%</span>
              </div>
              <div
                className="h-2 bg-[var(--canvas-3)] rounded-full overflow-hidden"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(pct)}
                aria-label="Share of team credits used"
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${pct}%`,
                    background: pct >= 90 ? 'var(--danger)' : pct >= 75 ? 'var(--warn)' : 'var(--primary)',
                  }}
                />
              </div>
              <div className="mt-2 text-[12px] leading-[1.45] text-[var(--mute)]">
                {split.total.toLocaleString()} credits left for the whole team
                {(team.subscription?.billingMonths ?? 1) > 1 && team.subscription?.creditCycleEnd
                  ? ` · credits refresh ${new Date(team.subscription.creditCycleEnd).toLocaleDateString()}${
                      team.subscription.currentPeriodEnd
                        ? ` · plan ends ${new Date(team.subscription.currentPeriodEnd).toLocaleDateString()}`
                        : ''
                    }`
                  : pool?.periodEnd
                    ? ` · period ends ${new Date(pool.periodEnd).toLocaleDateString()}`
                    : ''}
                {' · '}
                {allocatedCredits(team.members).toLocaleString()} allocated across {activeMembers.length}{' '}
                member{activeMembers.length === 1 ? '' : 's'}
              </div>
              {team.funding === 'owner' && (
                <div className="mt-1.5 hidden text-[12px] leading-[1.45] text-[var(--mute)] sm:block">
                  These credits come from the owner&apos;s personal plan and pay as you go credits,
                  and are shared with the whole team. The plan keeps its own end date.
                </div>
              )}
              {/* No live plan: either nothing to spend, or purchased credit that
                  outlived the plan (the gateway still serves it). */}
              {showNoCreditNotice && (
                <div className="mt-2 rounded-[8px] border border-[var(--warn-line)] bg-[var(--warn-tint)] px-3 py-2 text-[12px] leading-[1.45] text-[var(--warn)]">
                  {creditNotice}
                </div>
              )}
              {/* Plan allowance expires. Purchased credits do not. */}
              {(pool?.extraCredits ?? 0) > 0 && (
                <div className="mt-1.5 text-[12px] leading-[1.45] text-[var(--body)]">
                  {split.plan.toLocaleString()} from the {team.plan?.name ?? 'team'} plan ·{' '}
                  <strong>{split.purchased.toLocaleString()} purchased</strong>
                  {' (purchased credits never expire)'}
                </div>
              )}
              {isOverAllocated(team.members, pool) && (
                <div className="mt-1.5 text-[12px] leading-[1.45] text-[var(--warn)]">
                  The member limits add up to more than the team holds. That is allowed, because the
                  shared credits are the real limit, but the last people to spend may find them
                  empty.
                </div>
              )}
              {!isTeamBillable(team) && (
                <div className="mt-2 text-[12px] leading-[1.45] text-[var(--danger)]">
                  {billingStatusLabel(team)}
                </div>
              )}
            </div>
          </div>

          {/* CREDIT PACING (admin only): the team-wide switch. Hidden entirely
              when the team's plan sets no per-seat windows, because then pacing
              cannot apply and an admin would be toggling nothing. */}
          {isAdmin && (pacing.weekly != null || pacing.session != null) && (
            <div className={cardClass}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className={sectionTitle}>Credit pacing</div>
                  <p className="mt-2 max-w-2xl text-[13px] leading-[1.5] text-[var(--body)]">
                    {teamPacingOn
                      ? `Weekly pacing is on. Each member gets up to ${
                          pacing.session?.toLocaleString() ?? 'None'
                        } credits per session and ${
                          pacing.weekly?.toLocaleString() ?? 'None'
                        } credits every 7-day week. Reaching either pauses that member until it resets.`
                      : 'Use all credits mode is on. Every member can draw from the remaining monthly team pool with no session or weekly limits.'}
                  </p>
                  <p className="mt-1.5 hidden max-w-2xl text-[12px] leading-[1.45] text-[var(--mute)] sm:block">
                    {teamPacingOn
                      ? 'Weekly mode resets every 7 days from the team billing start date. Turning pacing off moves the team onto its remaining monthly credits until renewal.'
                      : teamLockDate
                        ? `Weekly pacing is locked off until the team's next renewal on ${teamLockDate}.`
                        : 'Weekly pacing will resume automatically on the next renewal.'}
                  </p>
                </div>
                <label className="flex shrink-0 cursor-pointer items-center gap-2.5">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label="Turn off credit pacing for the team"
                    className="h-4 w-4 cursor-pointer accent-[var(--primary)] disabled:opacity-50"
                    checked={!teamPacingOn}
                    disabled={busy || teamPacingLocked}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setPacingConfirmOpen(true)
                        return
                      }
                      void act(
                        `/organizations/${slug}/limit-mode`,
                        {
                          method: 'PUT',
                          body: JSON.stringify({ mode: 'gated' }),
                        },
                        'Credit pacing is on for the team.',
                      )
                    }}
                  />
                  <span className="text-[13px] text-[var(--body)]">
                    {teamLockDate ? `Locked until ${teamLockDate}` : 'Use all credits'}
                  </span>
                </label>
              </div>
              <p className="mt-3 hidden text-[12px] leading-[1.45] text-[var(--mute)] sm:block">
                Members cannot change this themselves. Only a team admin can.
              </p>

              <Dialog
                open={pacingConfirmOpen}
                onClose={() => !busy && setPacingConfirmOpen(false)}
                title="Switch team to Use all credits?"
                footer={
                  <>
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => setPacingConfirmOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      disabled={busy}
                      onClick={async () => {
                        setPacingConfirmOpen(false)
                        await act(
                          `/organizations/${slug}/limit-mode`,
                          {
                            method: 'PUT',
                            body: JSON.stringify({ mode: 'full_credits' }),
                          },
                          'Use all credits mode is on for the team.',
                        )
                      }}
                    >
                      {busy ? 'Saving…' : 'Yes, use all credits'}
                    </Button>
                  </>
                }
              >
                <p className="m-0 text-[13px] leading-[1.5] text-[var(--mute)]">
                  Session and weekly limits will stop applying for all members, and the team
                  will spend its remaining monthly credits calculated from elapsed billing
                  weeks and current week usage.
                </p>
                {team?.pacingPreview && (
                  <FullCreditsPreviewBreakdown preview={team.pacingPreview} scope="team" />
                )}
                <p className="m-0 mt-3 text-[13px] leading-[1.5] text-[var(--warn)]">
                  Warning: you cannot switch the team back to weekly pacing until the next
                  renewal{teamRenewalDate ? ` (${teamRenewalDate})` : ''}. Renewing or
                  changing the team plan resets this immediately.
                </p>
              </Dialog>
            </div>
          )}

          {/* CHECKOUT (admin only). Owner-funded teams have nothing to transfer:
              their plan IS the owner's personal plan. */}
          {isAdmin && team.funding !== 'owner' && transferPreview && !(
            team.subscription?.status === 'active' &&
            (!team.subscription.currentPeriodEnd || new Date(team.subscription.currentPeriodEnd).getTime() > Date.now())
          ) && (
            <section className={`${cardClass} border-[var(--primary-line)]`}>
              <span className={sectionTitle}>Use your current plan with this team</span>
              <p className="mt-3 text-[13px] leading-[1.5] text-[var(--body)]">
                {transferPreview.planTransferred > 0 && transferPreview.plan ? (
                  <>
                    Transfer <strong>{transferPreview.plan.name}</strong> with{' '}
                    <strong>
                      {transferPreview.planTransferred.toLocaleString()} unused plan credits
                    </strong>{' '}
                    and{' '}
                    <strong>
                      {transferPreview.paygTransferred.toLocaleString()} permanent pay as you go
                      credits
                    </strong>
                    . The plan ends on {new Date(transferPreview.periodEnd).toLocaleDateString()} and
                    will not renew as a team plan.
                  </>
                ) : (
                  <>
                    Transfer{' '}
                    <strong>
                      {transferPreview.paygTransferred.toLocaleString()} permanent pay as you go
                      credits
                    </strong>{' '}
                    into this team. They never expire, and they come back if you remove the team
                    plan.
                  </>
                )}
              </p>
              {transferPreview.scheduledChange && (
                <p className="mt-2 text-[13px] text-[var(--warn)]">
                  Your scheduled personal plan change will be canceled.
                </p>
              )}
              <Button className="mt-4" disabled={busy} onClick={() => void transferPersonalBilling()}>
                {busy ? 'Transferring…' : 'Confirm transfer to team'}
              </Button>
            </section>
          )}

          {isAdmin && (
            <div ref={planSectionRef} className={`${cardClass} scroll-mt-24`}>
              <span className={sectionTitle}>
                {team.subscription ? 'Renew or change the team plan' : 'Buy a team plan'}
              </span>
              <p className="mt-1.5 text-[12px] leading-[1.45] text-[var(--mute)]">
                {transferNotice ?? (
                  <>
                    A team plan adds shared credits to this team. Members keep their personal plans,
                    and only the owner&apos;s credit moves.
                  </>
                )}
              </p>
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
                  <p className="mt-3 text-center text-[12px] text-[var(--mute)]">
                    Waiting for payment. The shared credits are added automatically once it lands.
                  </p>
                </div>
              ) : teamPlans.length === 0 ? (
                <p className="mb-0 mt-2 text-[13px] text-[var(--mute)]">
                  No team plans are on sale right now. Ask support to enable one for your account.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  <BillingIntervalSwitcher
                    plans={teamPlans}
                    value={billingInterval}
                    onChange={setBillingInterval}
                    variant="app"
                  />
                  <div className="grid gap-2.5">
                    {teamPlans.map((p) => (
                      <TeamPlanPurchaseRow
                        key={p.code}
                        plan={p}
                        billingInterval={billingInterval}
                        token={token}
                        busy={busy}
                        stripeEnabled={rails.stripe}
                        dodoEnabled={rails.dodo}
                        onBuy={(code, interval, promoCode) =>
                          void buyTeamPlan(code, interval, promoCode)
                        }
                        onBuyCard={(code, interval, promoCode, rail) =>
                          void buyTeamPlanCard(code, interval, promoCode, rail)
                        }
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Card checkout return (Stripe or Dodo): confirming a card payment
              that just redirected away and back. A redirect is not proof of
              payment. */}
          {cardReturn.pendingPaymentId != null && cardReturn.status !== 'paid' && (
            <div className={`${cardClass} text-center`}>
              <p className="mb-1 text-[13px] font-medium text-[var(--ink-strong)]">
                {cardReturn.status === 'expired' || cardReturn.status === 'canceled'
                  ? 'Card payment was not completed.'
                  : 'Confirming your card payment…'}
              </p>
              <p className="text-[12px] leading-[1.45] text-[var(--mute)]">
                {cardReturn.status === 'expired' || cardReturn.status === 'canceled'
                  ? 'The checkout expired or was canceled. Start the purchase again.'
                  : 'Waiting for the card payment to be confirmed. This usually takes a few seconds.'}
              </p>
            </div>
          )}

          {/* BUY CREDITS (admin only): pay as you go on top of the plan */}
          {isAdmin && (
            <div className={cardClass}>
              <span className={sectionTitle}>Buy credits</span>
              <p className="mt-1.5 hidden text-[13px] leading-[1.5] text-[var(--mute)] sm:block">
                Add shared credits without changing the plan. They are added right away once paid,
                are spent only after the plan&apos;s monthly credits run out, and last until the
                current period ends.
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
                  <p className="mt-3 text-center text-[12px] text-[var(--mute)]">
                    Waiting for payment. {creditKhqr.credits.toLocaleString()} credits are added
                    automatically once it lands.
                  </p>
                </div>
              ) : quote && !quote.enabled ? (
                // Every blocked case has its own actionable sentence from the
                // backend (no plan, lapsed period, top-up disabled, rate unset), so
                // the admin is never left guessing which knob to turn.
                <p className="mb-0 mt-2 text-[13px] leading-[1.5] text-[var(--body)]">
                  {quote.message ?? 'Credit purchases are not available for this team right now.'}
                </p>
              ) : (
                <>
                  <div className="mt-4 flex flex-wrap items-end gap-3">
                    <label className="text-[12px] text-[var(--mute)]">
                      Credits
                      <input
                        className={`${inputClass} mt-1 block w-40`}
                        type="number"
                        min={quote?.minCredits ?? 1}
                        step={1}
                        placeholder={String(quote?.minCredits ?? 100)}
                        value={creditAmount}
                        onChange={(e) => setCreditAmount(e.target.value)}
                      />
                    </label>
                    <label className="text-[12px] text-[var(--mute)]">
                      For
                      <select
                        className={`${inputClass} mt-1 block min-w-[200px]`}
                        value={creditTarget}
                        onChange={(e) => setCreditTarget(e.target.value)}
                      >
                        <option value="">The whole team (shared credits)</option>
                        {activeMembers.map((m) => (
                          <option key={m.userId} value={String(m.userId)}>
                            {memberLabel(m)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <Button disabled={busy || !quote?.enabled} onClick={() => void buyCredits()}>
                      {quote?.enabled ? `${usd(quote.amountCents)} with KHQR` : 'Buy credits'}
                    </Button>
                    {rails.stripe && (
                      <Button
                        variant="outline"
                        disabled={busy || !quote?.enabled}
                        onClick={() => void buyCreditsCard()}
                      >
                        {quote?.enabled ? `${usd(quote.amountCents)} by card` : 'Buy with card'}
                      </Button>
                    )}
                    {rails.dodo === true && (
                      <Button
                        variant="outline"
                        disabled={busy || !quote?.enabled}
                        onClick={() => void buyCreditsCard('dodo')}
                      >
                        {quote?.enabled
                          ? `${usd(topupTotalCents)} by card${rails.stripe ? ' (Dodo)' : ''}`
                          : rails.stripe
                            ? 'Buy with card (Dodo)'
                            : 'Buy with card'}
                      </Button>
                    )}
                  </div>

                  {showTopupCardTax && quote && (
                    <div className="mt-1.5 hidden text-[12px] leading-[1.45] text-[var(--mute)] sm:block">
                      Card total includes {usd(topupTaxCents)} tax ({formatBpsPercent(topupTaxBps)}%)
                      on {usd(quote.amountCents)}. KHQR is charged the pre-tax amount.
                    </div>
                  )}

                  {quote?.enabled && (
                    <div className="mt-2 text-[12px] leading-[1.45] text-[var(--mute)]">
                      {quote.credits.toLocaleString()} credits ·{' '}
                      {quote.rateCreditsPerDollar.toLocaleString()} credits per $1 · minimum{' '}
                      {quote.minCredits.toLocaleString()}
                      {quote.expiresAt
                        ? ` · ${creditExpiryLabel(quote.expiresAt, quote.daysLeft)}`
                        : ''}
                    </div>
                  )}
                  {!quote?.meetsMinimum && creditAmount !== '' && quote?.enabled && (
                    <div className="mt-1.5 text-[12px] leading-[1.45] text-[var(--warn)]">
                      Raised to the {quote.minCredits.toLocaleString()} credit minimum (
                      {usd(quote.minTopupCents)}).
                    </div>
                  )}
                  {/* Shown BEFORE the pay button does anything: buying two days
                      before renewal buys two days. */}
                  {purchaseWarning(quote) && (
                    <div className="mt-2 text-[13px] leading-[1.5] text-[var(--warn)]">
                      {purchaseWarning(quote)}
                    </div>
                  )}
                  {creditTarget && (
                    <div className="mt-1.5 text-[12px] leading-[1.45] text-[var(--mute)]">
                      Their personal limit goes up by this amount, and so do the shared credits.
                      The shared credits are the team&apos;s real limit, so both have to move.
                    </div>
                  )}
                </>
              )}

              {team.creditPurchases.length > 0 && (
                <div className="mt-5 overflow-x-auto rounded-lg border border-[var(--hairline)]">
                  <table className="w-full border-collapse text-left text-[13px]">
                    <thead>
                      <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
                        {['Purchase', 'For', 'Paid', 'Status'].map((col, i) => (
                          <th
                            key={col}
                            className={`px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)] ${
                              i === 2 ? 'hidden sm:table-cell' : ''
                            }`}
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="[&_tr]:border-b [&_tr]:border-[var(--hairline)] [&_tr:last-child]:border-b-0">
                      {team.creditPurchases.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-2.5 font-mono text-[12px]">
                            {p.credits.toLocaleString()} credits
                            <div className="mt-0.5 text-[var(--mute)]">
                              {new Date(p.createdAt).toLocaleDateString()}
                            </div>
                          </td>
                          <td className="px-4 py-2.5 text-[12px]">
                            {p.targetName ?? 'Shared credits'}
                          </td>
                          <td className="hidden px-4 py-2.5 font-mono text-[12px] sm:table-cell">
                            {usd(p.amountCents)}
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={
                                `${tagBase} ` +
                                (p.status === 'paid'
                                  ? 'text-[var(--primary-text)]'
                                  : p.status === 'pending'
                                    ? 'text-[var(--warn)]'
                                    : 'text-[var(--danger)]')
                              }
                            >
                              {p.status}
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

          {/* WHO PAYS FOR MY REQUESTS: every member's own choice. */}
          <div className={cardClass}>
            <span className={sectionTitle}>Who pays for my requests</span>
            <p className="mt-1.5 hidden max-w-2xl text-[13px] leading-[1.5] text-[var(--mute)] sm:block">
              Pick whose credits pay for your own requests. This is yours alone to change, and it
              never affects your seat on the team.
            </p>
            <div
              className="mt-4 flex flex-wrap gap-2"
              role="radiogroup"
              aria-label="Who pays for my requests"
            >
              {(['team', 'personal'] as const).map((source) => {
                const selected = currentBillingSource === source
                return (
                  <button
                    key={source}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    className={`${ghostBtnSm} ${
                      selected
                        ? 'border-[var(--primary-line)] bg-[var(--primary-tint)] text-[var(--primary-text)]'
                        : ''
                    }`}
                    disabled={busy}
                    onClick={() => void changeBillingSource(source)}
                  >
                    {billingSourceLabel(source, team.funding).title}
                  </button>
                )
              })}
            </div>
            <p className="mt-2 text-[12px] leading-[1.45] text-[var(--mute)]">{billingCopy.detail}</p>
            {noPersonalCredits && (
              <p className="mt-1.5 text-[12px] leading-[1.45] text-[var(--warn)]">
                You have no personal plan or pay as you go credits, so your own requests will be
                refused until you add some.
              </p>
            )}
          </div>

          {/* MEMBERS */}
          <div className={cardClass}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className={sectionTitle}>Members ({activeMembers.length})</span>
              {isAdmin && pool && teamAllowance(pool) > 0 && (
                <span className="font-mono text-[11px] text-[var(--mute)]">
                  an equal split would be{' '}
                  {equalSplit(pool, activeMembers.length).toLocaleString()} credits each
                </span>
              )}
            </div>
            <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--hairline)]">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
                    <th className="px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                      Member
                    </th>
                    <th className="hidden px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)] sm:table-cell">
                      Role
                    </th>
                    <th className="px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                      Limit
                    </th>
                    <th className="hidden px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)] sm:table-cell">
                      Left
                    </th>
                    {isAdmin && <th className="px-4 py-2.5" />}
                  </tr>
                </thead>
                <tbody className="[&_tr]:border-b [&_tr]:border-[var(--hairline)] [&_tr:last-child]:border-b-0">
                  {activeMembers.map((m) => (
                    <tr key={m.userId}>
                      <td className="px-4 py-2.5">
                        <div className="text-[13px] font-medium text-[var(--ink-strong)]">
                          {memberLabel(m)}
                        </div>
                        {m.email && (
                          <div className="mt-0.5 hidden text-[12px] text-[var(--mute)] sm:block">
                            {m.email}
                          </div>
                        )}
                      </td>
                      <td className="hidden px-4 py-2.5 sm:table-cell">
                        <span className={`${tagBase} text-[var(--body)]`}>{m.role}</span>
                        {/* Says whose credits pay, so an admin can explain a member
                            whose team usage is zero. */}
                        {m.billingSource === 'personal' && (
                          <span className={`${tagBase} ml-1.5 text-[var(--mute)]`}>
                            own credits
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[12px]">
                        {isAdmin ? (
                          <input
                            className={`${inputClass} w-[110px]`}
                            type="number"
                            min={0}
                            aria-label={`Limit for ${memberLabel(m)}`}
                            value={quotaDraft[m.userId] ?? String(m.bucketQuota)}
                            onChange={(e) =>
                              setQuotaDraft((d) => ({ ...d, [m.userId]: e.target.value }))
                            }
                          />
                        ) : (
                          // A limit of 0 is not "no credits". It means no personal
                          // ceiling, so the member draws on the shared credits.
                          m.bucketQuota > 0 ? m.bucketQuota.toLocaleString() : 'Shared credits'
                        )}
                      </td>
                      <td className="hidden px-4 py-2.5 font-mono text-[12px] sm:table-cell">
                        {m.bucketQuota > 0 ? (
                          <>
                            {m.bucketCredits.toLocaleString()}
                            <span className="text-[var(--mute)]">
                              {' '}
                              ({bucketUsedPct(m).toFixed(0)}% used)
                            </span>
                          </>
                        ) : (
                          <span className="text-[var(--mute)]">
                            {pool ? `${pool.remainingCredits.toLocaleString()} in the team` : 'None'}
                          </span>
                        )}
                      </td>
                      {isAdmin && (
                        <td className="whitespace-nowrap px-4 py-2.5">
                          <button
                            className={ghostBtnSm}
                            disabled={
                              busy ||
                              (quotaDraft[m.userId] ?? String(m.bucketQuota)) ===
                                String(m.bucketQuota)
                            }
                            onClick={() =>
                              void act(
                                `/organizations/${slug}/members/${m.userId}/quota`,
                                {
                                  method: 'PATCH',
                                  body: JSON.stringify({
                                    bucketQuota: Math.max(
                                      0,
                                      Number(quotaDraft[m.userId] ?? m.bucketQuota),
                                    ),
                                  }),
                                },
                                `Limit updated for ${memberLabel(m)}`,
                              )
                            }
                          >
                            Save
                          </button>
                          {m.userId !== team.adminId && (
                            <button
                              className={`${dangerBtnSm} ml-1.5`}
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
            </div>
            {!isAdmin && team.viewer.userId !== team.adminId && (
              <button
                className={`${ghostBtn} mt-4`}
                disabled={busy}
                onClick={() => void act(`/organizations/${slug}/leave`, { method: 'POST' }, 'You left the team')}
              >
                Leave this team
              </button>
            )}
          </div>

          {/* JOIN REQUESTS (admin only): the approval queue for link joiners */}
          {isAdmin && team.joinRequests.length > 0 && (
            <div className={cardClass}>
              <span className={sectionTitle}>Requests to join ({team.joinRequests.length})</span>
              <p className="mt-1.5 hidden text-[13px] leading-[1.5] text-[var(--mute)] sm:block">
                These people opened your join link. They are not members and cannot spend a single
                credit until you approve them.
              </p>
              <div className="mt-4 overflow-x-auto rounded-lg border border-[var(--hairline)]">
                <table className="w-full border-collapse text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
                      <th className="px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                        Person
                      </th>
                      <th className="hidden px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)] sm:table-cell">
                        Asked
                      </th>
                      <th className="px-4 py-2.5" />
                    </tr>
                  </thead>
                  <tbody className="[&_tr]:border-b [&_tr]:border-[var(--hairline)] [&_tr:last-child]:border-b-0">
                    {team.joinRequests.map((r) => (
                      <tr key={r.id}>
                        <td className="px-4 py-2.5">
                          <div className="text-[13px] font-medium text-[var(--ink-strong)]">
                            {r.displayName || r.email || `User ${r.userId}`}
                          </div>
                          {r.email && (
                            <div className="mt-0.5 hidden text-[12px] text-[var(--mute)] sm:block">
                              {r.email}
                            </div>
                          )}
                          {r.message && (
                            <div className="mt-1 text-[12px] leading-[1.45] text-[var(--body)]">
                              “{r.message}”
                            </div>
                          )}
                        </td>
                        <td className="hidden px-4 py-2.5 font-mono text-[12px] text-[var(--mute)] sm:table-cell">
                          {new Date(r.createdAt).toLocaleDateString()}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5">
                          <button
                            className={ghostBtnSm}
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
                            className={`${dangerBtnSm} ml-1.5`}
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
            </div>
          )}

          {/* INVITES (admin only): ONE way in, the shareable join link.
              An email invite hands out a seat. A link only files a request the
              admin still has to approve, so nobody spends the team's credits
              before a seat exists. Email delivery is not wired yet, so that
              option is present but disabled rather than hidden. */}
          {isAdmin && (
            <div className={cardClass}>
              <span className={sectionTitle}>Invite people</span>
              <p className="mt-1.5 text-[13px] leading-[1.5] text-[var(--mute)]">
                {team.ssoDomain
                  ? `Anyone who signs in with a ${team.ssoDomain} Google Workspace account joins automatically. For everyone else, share the join link below.`
                  : 'Share the join link with the people you want on this team. Only you can approve a request, and nobody spends a credit until you do.'}
              </p>

              <p className="mt-3 hidden text-[12px] leading-[1.45] text-[var(--mute)] sm:block">
                Share this link anywhere: a group chat, a doc, or a message. Anyone who opens it can{' '}
                <strong>ask</strong> to join, and you decide. Nobody gets a seat, or spends any of
                the team&apos;s credits, until you approve them.
              </p>
              {team.joinLink && team.joinLink.state === 'active' ? (
                <>
                  <code className="mt-2.5 block rounded-[8px] border border-[var(--hairline)] bg-[var(--canvas-3)] px-2.5 py-2 text-[12px] [word-break:break-all]">
                    {team.joinLink.url}
                  </code>
                  <div className="mt-1.5 text-[12px] text-[var(--mute)]">
                    {joinLinkLabel(team.joinLink)}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => void copyJoinLink(team.joinLink!.url)}>
                      {linkCopied ? 'Copied' : 'Copy link'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void createJoinLink()}
                    >
                      Create a new link
                    </Button>
                    <button
                      className={dangerBtnSm}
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
                  <div className="mt-2 hidden text-[12px] leading-[1.45] text-[var(--mute)] sm:block">
                    A new link replaces the old one, so a link that spread too far stops working.
                  </div>
                </>
              ) : (
                <>
                  <div className="mt-2.5 text-[12px] text-[var(--mute)]">
                    {joinLinkLabel(team.joinLink)}
                  </div>
                  <Button className="mt-3" disabled={busy} onClick={() => void createJoinLink()}>
                    Create join link
                  </Button>
                </>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4">
                <div>
                  <div className="text-[13px] font-medium text-[var(--body)]">Invite by email</div>
                  <p className="mt-1 hidden text-[12px] leading-[1.45] text-[var(--mute)] sm:block">
                    Coming soon. Email delivery is not set up yet, so use the join link above.
                  </p>
                </div>
                <Button variant="outline" size="sm" disabled>
                  Coming soon
                </Button>
              </div>

              {/* Invites created before the link-only flow are still listed so an
                  admin can revoke one that is already out in the world. */}
              {team.invites.length > 0 && (
                <>
                  <div className={`${overline} mt-5`}>Earlier email invites</div>
                  <div className="mt-2 overflow-x-auto rounded-lg border border-[var(--hairline)]">
                    <table className="w-full border-collapse text-left text-[13px]">
                      <thead>
                        <tr className="border-b border-[var(--hairline)] bg-[var(--canvas-3)]">
                          <th className="px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                            Pending invite
                          </th>
                          <th className="hidden px-4 py-2.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)] sm:table-cell">
                            Expires
                          </th>
                          <th className="px-4 py-2.5" />
                        </tr>
                      </thead>
                      <tbody className="[&_tr]:border-b [&_tr]:border-[var(--hairline)] [&_tr:last-child]:border-b-0">
                        {team.invites.map((i) => (
                          <tr key={i.id}>
                            <td className="px-4 py-2.5 text-[12px]">{i.email}</td>
                            <td className="hidden px-4 py-2.5 font-mono text-[12px] text-[var(--mute)] sm:table-cell">
                              {new Date(i.expiresAt).toLocaleDateString()}
                            </td>
                            <td className="px-4 py-2.5">
                              <button
                                className={ghostBtnSm}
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
                  </div>
                </>
              )}
            </div>
          )}

          {/* DANGER ZONE (admin and owner only). Soft delete: the backend marks
              the org deleted and returns any team-funded credits to the owner. */}
          {isAdmin && team.viewer.userId === team.adminId && team.status !== 'deleted' && (
            <div className="rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 sm:p-5">
              <span className={`${sectionTitle} text-[var(--danger)]`}>Delete team</span>
              <p className="mt-1.5 text-[13px] leading-[1.5] text-[var(--body)]">
                Delete this team permanently for everyone. Every seat is revoked and the team
                disappears from every member&apos;s dashboard.
                {team.funding === 'team'
                  ? ' Any credits left in the team return to you as permanent credits.'
                  : ''}
              </p>
              <Button
                variant="danger"
                className="mt-4"
                disabled={busy}
                onClick={() => {
                  setDeleteConfirm('')
                  setDeleteOpen(true)
                }}
              >
                Delete team
              </Button>
            </div>
          )}

          <Dialog
            open={deleteOpen}
            onClose={() => {
              if (!busy) setDeleteOpen(false)
            }}
            title="Delete team"
            footer={
              <>
                <Button variant="outline" disabled={busy} onClick={() => setDeleteOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  disabled={busy || deleteConfirm !== slug}
                  onClick={() => void deleteTeam()}
                >
                  {busy ? 'Deleting…' : 'Delete team'}
                </Button>
              </>
            }
          >
            <p>
              <strong>{team.name}</strong> disappears for everyone. Seats are revoked and no
              member can spend its credits again.
            </p>
            {team.funding === 'team' && (
              <p className="mt-2">
                The remaining team credits return to you as permanent credits.
              </p>
            )}
            <label className="mt-4 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Type <strong className="font-mono text-[var(--ink)]">{slug}</strong> to confirm
              <input
                className={`${inputClass} mt-1 block w-full`}
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                aria-label={`Type ${slug} to confirm deletion`}
                autoComplete="off"
                spellCheck={false}
              />
            </label>
          </Dialog>
        </>
      )}
    </div>
  )
}
