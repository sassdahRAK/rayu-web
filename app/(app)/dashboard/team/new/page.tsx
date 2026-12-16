'use client'
export const dynamic = 'force-dynamic'

/**
 * Create-a-team form.
 *
 * Two ways in, both ending at the same place:
 *
 *  1. **From a team plan on the pricing page** (`?plan=<code>`): the plan is
 *     shown, and the team is only created AFTER it is paid. The payment is made
 *     from here through the pay-first rail (`POST /payments/team-plan`), which
 *     records a paid-but-unclaimed purchase; creating the team then claims it and
 *     seeds the shared pool in one step. Nothing is charged until the buyer
 *     confirms, and nothing is created until the money lands.
 *  2. **Straight to a free, owner-funded team**: no plan, no charge. The team
 *     spends its creator's own plan and pay as you go credits, and can buy a
 *     team plan later.
 *
 * The team address is derived from the name but stays editable, and both the
 * team address and the SSO domain are validated with the SAME rules the
 * backend enforces (lib/team) so a mistake is caught before a round trip.
 */
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import KhqrCard from '@/components/KhqrCard'
import { apiUrl } from '@/lib/config'
import { billingApi } from '@/lib/billingApi'
import {
  isValidSlug,
  normalizeDomainInput,
  slugify,
  teamTransferNotice,
  type TeamMembership,
} from '@/lib/team'
import {
  BILLING_INTERVAL_META,
  fetchTeamTiers,
  intervalSavingsPercent,
  normalizeBillingInterval,
  resolvePlanBillingOption,
  type BillingInterval,
  type Plan,
} from '@/lib/plans'
import BillingIntervalSwitcher from '@/components/BillingIntervalSwitcher'
import { cardTaxCents, formatBpsPercent } from '@/lib/cardTax'
import {
  payWithCard,
  useCardRailsEnabled,
  useCardReturnPoll,
  type CardRail,
} from '@/lib/stripeCheckout'
import { useCustomer } from '@/lib/useCustomer'
import { usePromoPreview } from '@/lib/usePromoPreview'
import { Button, Field, PageHeader, Skeleton } from '@/components/app/ui'

const cardClass = 'rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5'
const cardTitle = 'text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]'
const overline =
  'font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]'
const ghostLinkClass =
  'inline-flex h-9 items-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]'

const inputClass =
  'h-9 w-full rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3 text-[13px] text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--mute)] focus:border-[var(--primary)]'

/**
 * Where the half-filled form is kept across a CARD payment.
 *
 * A hosted card checkout (Stripe or Dodo) is a full browser redirect, so React
 * state is gone when the buyer comes back: without this the page would return
 * blank and the team would never be created even though the money had been taken.
 */
const DRAFT_KEY = 'rayu_team_draft'

interface TeamPlanCheckout {
  paymentId: number
  amountCents: number
  currency: string
  qr?: string
  md5?: string
  checkoutUrl?: string
}

/** GET /teams/:slug/billing-transfer/preview: what a team-plan purchase would move. */
interface SlugTransferPreview {
  /** Null when no plan credit moves, e.g. a Free owner with purchased credits only. */
  plan: { code: string; name: string } | null
  planTransferred: number
  paygTransferred: number
}

/** Normalized notice: how much moves, and out of which plan (null = pay as you go only). */
interface TransferNotice {
  planName: string | null
  total: number
}

function usd(cents: number): string {
  return `$${(cents / 100).toFixed(cents % 100 === 0 ? 0 : 2)}`
}

/** The plan allowance a tier carries, in credits. */
function planCredits(plan: Plan | null): number | null {
  const credits = plan?.limits?.creditsPerPeriod
  return typeof credits === 'number' && credits > 0 ? credits : null
}

export default function NewTeamPage() {
  const router = useRouter()
  const { token, status } = useCustomer()

  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [domain, setDomain] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // The tier chosen on the pricing page (`?plan=<code>`), read from the URL the
  // same way the pricing page reads `?promo=`: `useSearchParams()` would force
  // this whole page into a Suspense boundary.
  const [requestedPlan, setRequestedPlan] = useState('')
  const [billingInterval, setBillingInterval] = useState<BillingInterval>('monthly')
  // Whether this account already belongs to a team. A team plan can only be paid
  // from a team that exists, so a buyer who already has one is handed off to
  // their team's checkout before the pay buttons can appear. Otherwise they
  // would pay and then be refused the second team creation.
  const [membershipCheck, setMembershipCheck] = useState<
    'idle' | 'checking' | 'none' | 'has_team'
  >('idle')
  const [teamPlan, setTeamPlan] = useState<Plan | null>(null)
  // Optional existing-team slug (`?slug=`) so the purchase step can show the
  // same transfer preview the team detail page shows. A brand-new team has no
  // slug, so the user-scoped preview endpoint supplies the same notice.
  const [previewSlug, setPreviewSlug] = useState('')
  const [preview, setPreview] = useState<TransferNotice | null>(null)
  const [checkout, setCheckout] = useState<TeamPlanCheckout | null>(null)
  // The tier is PAID and only the team is missing. Tracked separately from the
  // payment row so the pay buttons can never be shown again: a second payment
  // would charge the buyer twice for one team.
  const [planPaid, setPlanPaid] = useState(false)
  // Optional discount for the team purchase. The SAME preview endpoint prices
  // personal and team tiers, so this is the shared hook, not a team copy.
  const resolvedBilling = teamPlan
    ? resolvePlanBillingOption(teamPlan, billingInterval)
    : null
  const activeInterval: BillingInterval = resolvedBilling?.option.interval ?? 'monthly'
  const [promoInput, setPromoInput] = useState('')
  const {
    preview: promo,
    error: promoError,
    checking: promoChecking,
    revalidate: revalidatePromo,
  } = usePromoPreview({
    token,
    planCode: teamPlan?.code ?? '',
    code: promoInput,
    billingInterval: activeInterval,
  })
  const rails = useCardRailsEnabled(token)
  // A card payment redirects away and comes back, so the return has to be
  // detected here or the team would never be created. Same helper the personal
  // checkout uses.
  const cardReturn = useCardReturnPoll(token)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const effectiveSlug = slugEdited ? slug : slugify(name)
  const slugOk = effectiveSlug === '' || isValidSlug(effectiveSlug)
  // The name+slug must be valid before a card buyer is sent to Stripe, and again
  // when they return, because the team is created on the way back.
  const canCreate = !!token && name.trim().length > 0 && isValidSlug(effectiveSlug)
  const canSubmit = canCreate && !busy

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    setRequestedPlan(params.get('plan')?.trim() ?? '')
    const rawInterval = params.get('interval')?.trim()
    if (rawInterval) setBillingInterval(normalizeBillingInterval(rawInterval))
    // An existing team's checkout can pass its slug so the purchase step can
    // show the transfer preview; a brand-new team has none.
    setPreviewSlug(params.get('slug')?.trim() ?? '')
    // A `/plans?promo=CODE` share link stores the code here (same key the plans
    // page and personal checkout use), so the visitor does not have to retype it
    // after choosing a team tier.
    try {
      const stored = window.localStorage.getItem('rayu_promo_code')?.trim()
      if (stored) setPromoInput(stored)
    } catch {
      // Storage unavailable: the field simply starts empty.
    }
  }, [])

  // A chosen team plan needs a team, and an account can only hold one. So before
  // any pay button is shown: if a team already exists, hand the buyer over to
  // that team's page, where the plan is bought for the team that is really
  // there. Creating a new team first would charge for a purchase that then
  // cannot be claimed.
  useEffect(() => {
    if (!token || !requestedPlan) {
      setMembershipCheck('idle')
      return
    }
    let cancelled = false
    setMembershipCheck('checking')
    void fetch(apiUrl('/organizations/mine'), {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => (res.ok ? ((await res.json()) as TeamMembership[]) : []))
      .then((list) => {
        if (cancelled) return
        const existing = list[0]
        if (existing) {
          setMembershipCheck('has_team')
          const intervalParam =
            billingInterval !== 'monthly'
              ? `&interval=${encodeURIComponent(billingInterval)}`
              : ''
          router.replace(
            `/dashboard/team/${existing.organization.slug}?plan=${encodeURIComponent(requestedPlan)}${intervalParam}`,
          )
          return
        }
        setMembershipCheck('none')
      })
      .catch(() => {
        // Read failed (offline, aborted): fall back to the create flow. The
        // backend still refuses a second team, so the buyer cannot end up
        // charged for a team that cannot exist.
        if (!cancelled) setMembershipCheck('none')
      })
    return () => {
      cancelled = true
    }
  }, [token, requestedPlan, billingInterval, router])

  // Restore the draft a card payment interrupted, so the team can still be
  // created on the way back. Never overwrite fresh `?plan=` / `?interval=` URL
  // parameters when the user intentionally started a new team-tier checkout.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const urlHasPlan = Boolean(params.get('plan')?.trim())
      const urlHasInterval = Boolean(params.get('interval')?.trim())
      const raw = sessionStorage.getItem(DRAFT_KEY)
      if (!raw) return
      const d = JSON.parse(raw) as {
        name?: string
        slug?: string
        domain?: string
        plan?: string
        interval?: string
      }
      if (d.name) setName(d.name)
      if (d.slug) {
        setSlug(d.slug)
        setSlugEdited(true)
      }
      if (d.domain) setDomain(d.domain)
      if (d.plan && !urlHasPlan) setRequestedPlan(d.plan)
      if (d.interval && !urlHasInterval) setBillingInterval(normalizeBillingInterval(d.interval))
    } catch {
      // Storage unavailable or a malformed draft: the form just starts empty.
    }
  }, [])

  // Load the chosen tier (best-effort: an unknown code just behaves like "no plan").
  useEffect(() => {
    if (!requestedPlan) return
    let cancelled = false
    void fetchTeamTiers(token)
      .then((tiers) => {
        if (!cancelled) setTeamPlan(tiers.find((p) => p.code === requestedPlan) ?? null)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [requestedPlan, token])

  // What a purchase would move out of the owner's personal balance: best-effort,
  // and shown for BOTH paths: an existing team through its slug, and a brand-new
  // team through the user-scoped preview (the normal pricing flow has no slug).
  // A failed or empty answer simply hides the notice.
  useEffect(() => {
    if (!token) return
    let cancelled = false
    void (async () => {
      try {
        if (previewSlug) {
          const res = await fetch(apiUrl(`/teams/${previewSlug}/billing-transfer/preview`), {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (!res.ok) return
          const data = (await res.json()) as SlugTransferPreview
          if (!cancelled) {
            const total = (data.planTransferred ?? 0) + (data.paygTransferred ?? 0)
            // Only plan credit (not pay as you go credit) can lose the plan name:
            // if a plan name is absent the sentence names that balance instead.
            const planName =
              (data.planTransferred ?? 0) > 0 ? (data.plan?.name ?? null) : null
            setPreview(total > 0 ? { planName, total } : null)
          }
          return
        }
        // No team address yet: the same figures, scoped to the signed-in user.
        // planName is null when only pay as you go credit moves, which the notice
        // handles.
        const data = await billingApi.teamTransferPreview(token)
        if (cancelled) return
        const total = (data.planTransferred ?? 0) + (data.paygTransferred ?? 0)
        setPreview(total > 0 ? { planName: data.planName ?? null, total } : null)
      } catch {
        // No preview: the generic purchase copy stands.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token, previewSlug])

  // Card checkout returned paid: the purchase is paid-but-unclaimed, so creating
  // the team is what claims it. Guarded on `requestedPlan` so a personal card
  // payment made earlier in the session can never silently create a team.
  useEffect(() => {
    if (cardReturn.status !== 'paid' || !requestedPlan) return
    setPlanPaid(true)
  }, [cardReturn.status, requestedPlan])

  // Once the plan is paid, create the team as soon as the form is valid.
  const autoCreatedRef = useRef(false)
  useEffect(() => {
    if (!planPaid || autoCreatedRef.current || !canCreate) return
    autoCreatedRef.current = true
    void createTeam()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planPaid, canCreate])

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }, [])
  useEffect(() => () => stopPolling(), [stopPolling])

  /** POST /organizations: the claim happens server-side when a plan was paid. */
  async function createTeam(): Promise<void> {
    if (!token) return
    setBusy(true)
    setError('')
    try {
      const body: Record<string, string> = { name: name.trim(), slug: effectiveSlug }
      const normalized = normalizeDomainInput(domain)
      if (normalized) body.ssoDomain = normalized
      const res = await fetch(apiUrl('/organizations'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const e = (await res.json().catch(() => ({}))) as { message?: string | string[] }
        const msg = Array.isArray(e.message) ? e.message.join(', ') : e.message
        setError(msg ?? `Could not create the team (${res.status})`)
        return
      }
      const team = (await res.json()) as { slug: string }
      stopPolling()
      try {
        sessionStorage.removeItem(DRAFT_KEY)
      } catch {
        // Non-fatal: a stale draft would only prefill a future form.
      }
      router.push(`/dashboard/team/${team.slug}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  /** Start (or resume) the pay-first checkout for the chosen tier. */
  async function payForPlan(rail?: CardRail): Promise<void> {
    if (!token || !teamPlan) return
    setError('')
    setBusy(true)
    try {
      if (rail === 'stripe' || rail === 'dodo') {
        // Persist FIRST: the hosted card checkout redirects the whole page, so
        // this is the only way the name/slug survive the round trip and the team
        // can be created after the charge lands.
        try {
          sessionStorage.setItem(
            DRAFT_KEY,
            JSON.stringify({
              name: name.trim(),
              slug: effectiveSlug,
              domain,
              plan: teamPlan.code,
              interval: activeInterval,
            }),
          )
        } catch {
          // Storage unavailable: the buyer still pays, and can create the team
          // from the dashboard afterwards (the purchase stays claimed-pending).
        }
        await payWithCard(
          '/payments/team-plan',
          {
            teamPlanCode: teamPlan.code,
            billingInterval: activeInterval,
            ...(promo ? { promoCode: promo.code } : {}),
          },
          token,
          rail,
        )
        return
      }
      const res = await fetch(apiUrl('/payments/team-plan'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          teamPlanCode: teamPlan.code,
          billingInterval: activeInterval,
          ...(promo ? { promoCode: promo.code } : {}),
        }),
      })
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
      if (!res.ok) {
        const m = data.message
        setError((Array.isArray(m) ? m.join(', ') : (m as string)) ?? `Checkout failed (${res.status})`)
        return
      }
      const c = data as unknown as TeamPlanCheckout
      setCheckout(c)
      pollRef.current = setInterval(() => {
        void (async () => {
          const sres = await fetch(apiUrl(`/payments/${c.paymentId}/status`), {
            headers: { Authorization: `Bearer ${token}` },
          })
          if (!sres.ok) return
          const s = (await sres.json()) as { status: string }
          if (s.status === 'paid') {
            stopPolling()
            setCheckout(null)
            // Paid: creating the team is what claims this purchase.
            setPlanPaid(true)
          } else if (s.status === 'expired' || s.status === 'canceled') {
            stopPolling()
            setCheckout(null)
            setError('That QR expired before it was paid. Start again.')
          }
        })()
      }, 3000)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  if (status === 'loading' && !token) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Organization" title="Create a team" />
        <Skeleton h={280} />
      </div>
    )
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Organization" title="Create a team" />
        <div className={cardClass}>
          <p className="text-[13px] leading-[1.5] text-[var(--body)]">Please sign in first.</p>
        </div>
      </div>
    )
  }

  // Still checking for an existing team, or found one and redirecting: keep the
  // form off screen so no pay button can be pressed. Only a confirmed
  // "no team yet" view reaches the checkout below.
  if (requestedPlan && membershipCheck !== 'none') {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Organization"
          title="Team plan"
          description={
            membershipCheck === 'has_team'
              ? 'Opening your team…'
              : 'Checking whether you already have a team…'
          }
        />
        <Skeleton h={280} />
      </div>
    )
  }

  const planSelected = Boolean(teamPlan)
  const basePriceCents = resolvedBilling?.option.priceCents ?? teamPlan?.priceCents ?? 0
  const cycleSavings =
    teamPlan && resolvedBilling
      ? intervalSavingsPercent(teamPlan, resolvedBilling.option)
      : 0
  // Discounted total to charge. The preview is only ever shown while it matches
  // the selected tier, so this cannot drift from the code being submitted.
  const payCents = promo?.finalCents ?? basePriceCents
  const promoIsFree = promo?.isFree === true
  const credits = planCredits(teamPlan)
  // Admin-set card tax (Dodo/Visa only) from the tier's catalog row. Display
  // mirror of the server's charge math. KHQR keeps the pre-tax amount.
  const taxBps = teamPlan?.cardTaxBps ?? 0
  const taxCents = cardTaxCents(payCents, taxBps)
  const totalCents = payCents + taxCents
  const showCardTax = rails.dodo === true && taxBps > 0 && !promoIsFree

  return (
    <div className="mx-auto max-w-[680px] space-y-6">
      <PageHeader
        eyebrow="Organization"
        title="Create a team"
        description={
          planSelected
            ? `Pay for ${teamPlan!.name}, then its credits go into the team's shared credits.`
            : 'Free to create. It starts spending once a team plan moves your credits into it.'
        }
      />

      {error && (
        <div className="rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-[13px] text-[var(--danger)]">
          {error}
        </div>
      )}

      {planSelected && (
        <div className={`${cardClass} space-y-4`}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <div className={cardTitle}>{teamPlan!.name}</div>
              <div className="mt-0.5 text-[12px] text-[var(--mute)]">
                {credits ? `${credits.toLocaleString()} credits every 30 days, ` : ''}shared by every
                member, with unlimited seats
                {activeInterval !== 'monthly'
                  ? ` · ${BILLING_INTERVAL_META[activeInterval].termDays}-day term`
                  : ''}
              </div>
            </div>
            <div className="text-right">
              {promo && (
                <div className="font-mono text-[12px] text-[var(--mute)] line-through">
                  {usd(basePriceCents)}
                </div>
              )}
              <div className="font-mono text-[18px] font-semibold text-[var(--ink-strong)]">
                {usd(payCents)}
                <span className="ml-1 text-[12px] font-normal text-[var(--mute)]">
                  {BILLING_INTERVAL_META[activeInterval].suffix}
                </span>
              </div>
              {cycleSavings > 0 && (
                <div className="font-mono text-[11px] text-[var(--primary-text)]">
                  Save {cycleSavings}% vs monthly
                </div>
              )}
            </div>
          </div>

          {!planPaid && !checkout && (
            <BillingIntervalSwitcher
              plans={[teamPlan!]}
              value={activeInterval}
              onChange={setBillingInterval}
              variant="app"
            />
          )}

          {preview && teamTransferNotice(preview.total, preview.planName) && (
            <p className="m-0 rounded-[10px] border border-[var(--primary-line)] bg-[var(--primary-tint)] p-3 text-[13px] leading-[1.5] text-[var(--primary-text)]">
              {teamTransferNotice(preview.total, preview.planName)}
            </p>
          )}

          {!planPaid && !checkout && (
            <div className="space-y-1.5">
              <label className={overline} htmlFor="team-promo">
                Promo code (optional)
              </label>
              <div className="flex gap-2">
                <input
                  id="team-promo"
                  className={inputClass}
                  placeholder="Enter a code"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  aria-busy={promoChecking}
                />
                <Button
                  variant="outline"
                  disabled={!promoInput.trim() || promoChecking}
                  onClick={revalidatePromo}
                >
                  {promoChecking ? 'Checking…' : 'Apply'}
                </Button>
              </div>
              {promoError && (
                <p className="m-0 text-[12px] text-[var(--danger)]" role="alert">
                  {promoError}
                </p>
              )}
              {promo && !promoIsFree && (
                <p className="m-0 text-[12px] leading-[1.45] text-[var(--body)]">
                  <strong>{promo.code}</strong> saves {usd(promo.discountCents)}. You pay{' '}
                  {usd(promo.finalCents)}.
                </p>
              )}
              {promoIsFree && (
                <p className="m-0 text-[12px] leading-[1.45] text-[var(--danger)]" role="alert">
                  This code makes the team plan free. Team plans need a paid checkout, so choose a
                  code that leaves a balance.
                </p>
              )}
            </div>
          )}

          {planPaid ? (
            // Already paid, team missing. NEVER offer to pay again, because that
            // would charge the buyer twice for one team. This is also the retry
            // path if the automatic creation failed (for example, the address was
            // taken).
            <div className="space-y-3">
              <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]">
                Payment received. Your team plan is held until the team exists. Create it below and
                its credits are added right away.
              </p>
              <Button disabled={busy || !canCreate} onClick={() => void createTeam()}>
                {busy ? 'Creating…' : 'Create team and claim plan'}
              </Button>
            </div>
          ) : checkout?.qr ? (
            <div>
              <KhqrCard
                merchant="CHOENG RAYU"
                amount={(checkout.amountCents / 100).toFixed(2)}
                currency={checkout.currency}
                qrValue={checkout.qr}
                status="pending"
                onCancel={() => {
                  stopPolling()
                  setCheckout(null)
                }}
              />
              <p className="mt-3 text-center text-[12px] text-[var(--mute)]">
                Waiting for payment. The team is created automatically once it lands.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {showCardTax && (
                <div className="max-w-[320px] space-y-1 text-[13px]">
                  <div className="flex justify-between">
                    <span className="text-[var(--mute)]">Subtotal</span>
                    <span className="font-mono text-[var(--body)]">{usd(payCents)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--mute)]">Tax ({formatBpsPercent(taxBps)}%)</span>
                    <span className="font-mono text-[var(--body)]">{usd(taxCents)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[var(--hairline)] pt-1.5 font-semibold text-[var(--ink-strong)]">
                    <span>Total (card)</span>
                    <span className="font-mono">{usd(totalCents)}</span>
                  </div>
                  <p className="text-[12px] leading-[1.45] text-[var(--mute)]">
                    Visa and Mastercard include tax. KHQR is charged the pre-tax amount.
                  </p>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={busy || !canSubmit || promoIsFree}
                  onClick={() => void payForPlan()}
                >
                  {busy ? 'Starting…' : `Pay ${usd(payCents)} with KHQR`}
                </Button>
                {rails.stripe && (
                  <Button
                    variant="outline"
                    disabled={busy || !canSubmit || promoIsFree}
                    onClick={() => void payForPlan('stripe')}
                  >
                    Pay with card
                  </Button>
                )}
                {rails.dodo === true && (
                  <Button
                    variant="outline"
                    disabled={busy || !canSubmit || promoIsFree}
                    onClick={() => void payForPlan('dodo')}
                  >
                    {showCardTax
                      ? `Pay ${usd(totalCents)} by card${rails.stripe ? ' (Dodo)' : ''}`
                      : rails.stripe
                        ? 'Pay with card (Dodo)'
                        : 'Pay with card'}
                  </Button>
                )}
              </div>
            </div>
          )}
          {!canSubmit && !checkout && !planPaid && (
            <p className="text-[12px] leading-[1.45] text-[var(--mute)]">
              Fill in the team name and team address below first. The team is created the moment the
              payment lands.
            </p>
          )}
        </div>
      )}

      <div className={`${cardClass} space-y-5`}>
        <Field label="Team name">
          <input
            className={inputClass}
            placeholder="Acme Corp"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>

        <Field
          label="Team address"
          hint={
            slugOk
              ? `rayucode.com/dashboard/team/${effectiveSlug || '…'}`
              : '3 to 64 characters: lowercase letters, digits and dashes, and it cannot start or end with a dash'
          }
        >
          <input
            className={inputClass}
            placeholder="acme-corp"
            value={effectiveSlug}
            onChange={(e) => {
              setSlugEdited(true)
              setSlug(e.target.value)
            }}
            aria-invalid={!slugOk}
          />
        </Field>

        <Field
          label="Google Workspace domain (optional)"
          hint={
            <>
              Anyone who signs in with a <strong>{normalizeDomainInput(domain) || '@company.com'}</strong>{' '}
              Google Workspace account joins this team automatically. Leave empty to invite people
              with a shareable join link instead. Consumer domains (gmail.com and similar) cannot
              be used.
            </>
          }
        >
          <input
            className={inputClass}
            placeholder="company.com"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
          />
        </Field>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {/* Without a chosen plan this is the whole action. With one, the buyer
              must pay first, because `payForPlan` creates the team after the
              payment. */}
          {!planSelected && (
            <Button onClick={() => void createTeam()} disabled={!canSubmit}>
              {busy ? 'Creating…' : 'Create team'}
            </Button>
          )}
          {planSelected && !planPaid && canSubmit && !checkout && (
            <span className="hidden text-[12px] text-[var(--mute)] sm:inline">
              Pay above to create the team and add its credits.
            </span>
          )}
          <Link href="/dashboard/team" className={ghostLinkClass}>
            Cancel
          </Link>
        </div>
      </div>
    </div>
  )
}
