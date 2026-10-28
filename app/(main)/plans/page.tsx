'use client'

import { useEffect, useState, useMemo } from 'react'
import { apiUrl } from '@/lib/config'
import { Plan, sortPlans, planPromo, formatPrice, PROMO_DISCOUNT_PERCENT } from '@/lib/plans'
import { billingApi } from '@/lib/billingApi'
import { useRayuToken } from '@/lib/useRayuToken'
import PlanCheckoutModal from './PlanCheckoutModal'

interface PricingFeature {
  text: string
  included: boolean
}

/** Public PAYG config from GET /plans/payg. */
interface PaygInfo {
  enabled: boolean
  creditsPerDollar: number
  minTopupCents: number
  description: string | null
}

/** Shown when the admin has not set a PAYG blurb. */
const PAYG_DEFAULT_DESC = 'Top up credits anytime — pay only for what you use.'

/**
 * Where a promo code shared as `/plans?promo=CODE` is remembered, so it still
 * pre-fills checkout after a reload or a hop through sign-in. Mirrored in
 * PlanCheckoutModal (which also persists what the user types).
 */
const PROMO_STORAGE_KEY = 'rayu_promo_code'

const PLAN_DESCRIPTIONS: Record<string, string> = {
  free:       'For individuals and side projects.',
  basic:      'Power up your CLI workflow. BYOK with full features.',
  pro:        'Hosted models. Ideal for keyless developer sessions.',
  pro_plus:   'Best value for active developer swarms.',
  max:        'Designed for heavy power users requiring max throughput.',
  enterprise: 'For organizations at scale.',
}

const PLAN_FEATURES: Record<string, PricingFeature[]> = {
  free: [
    { text: 'Bring Your Own API Keys (BYOK)',        included: true },
    { text: 'Unlimited daily turn usage limit',      included: true },
    { text: 'Complete CLI filesystem & shell tools', included: true },
    { text: 'Collaborator swarms & subagent models', included: false },
    { text: 'Native Image & Video generation tools', included: false },
    { text: 'Telegram bot remote control',           included: false },
    { text: 'P2P Direct Connect',                    included: false },
    { text: 'Absolute Privacy: No Training Data',    included: false },
  ],
  basic: [
    { text: 'Bring Your Own API Keys (BYOK)',        included: true },
    { text: 'Unlimited daily turns (no turn cap)',   included: true },
    { text: 'Complete CLI filesystem & shell tools', included: true },
    { text: 'Collaborator swarms & subagent models', included: true },
    { text: 'Native Image & Video generation tools', included: true },
    { text: 'Telegram bot remote control',           included: true },
    { text: 'P2P Direct Connect',                    included: true },
    { text: 'Absolute Privacy: No Training Data',    included: true },
  ],
  pro: [
    { text: 'Rayu Hosted Proxy (No keys needed)',    included: true },
    { text: '50,000 credits monthly allowance',      included: true },
    { text: 'Unlimited daily turns & features',      included: true },
    { text: 'Collaborator swarms & subagent models', included: true },
    { text: 'Native Image & Video generation tools', included: true },
    { text: 'Telegram bot remote control',           included: true },
  ],
  pro_plus: [
    { text: 'Rayu Hosted Proxy (No keys needed)',    included: true },
    { text: '115,000 credits monthly allowance',     included: true },
    { text: 'Unlimited daily turns & features',      included: true },
    { text: 'Collaborator swarms & subagent models', included: true },
    { text: 'Native Image & Video generation tools', included: true },
    { text: 'Telegram bot remote control',           included: true },
  ],
  max: [
    { text: 'Rayu Hosted Proxy (No keys needed)',    included: true },
    { text: '300,000 credits monthly allowance',     included: true },
    { text: 'Unlimited daily turns & features',      included: true },
    { text: 'Collaborator swarms & subagent models', included: true },
    { text: 'Native Image & Video generation tools', included: true },
    { text: 'Telegram bot remote control',           included: true },
  ],
  enterprise: [
    { text: 'Custom credit allowance for teams',     included: true },
    { text: 'Dedicated self-hosted / custom VPC',    included: true },
    { text: 'Single Sign-On (SSO) & SAML',          included: true },
    { text: 'Custom SLA & 24/7 dedicated support',   included: true },
  ],
}

type CardPosition = 'first' | 'middle' | 'last'

const CARD_POSITION_CLASSES: Record<CardPosition, string> = {
  first:  'rounded-xl border border-[color:var(--border)] md:rounded-r-none md:rounded-l-xl md:border-r-0',
  middle: 'rounded-xl border border-[color:var(--border)] shadow-[0_0_40px_rgba(0,255,136,0.06)] z-[2] md:rounded-xl md:border-[color:var(--border-bright)] md:border-r-0 md:-my-4 md:py-12',
  last:   'rounded-xl border border-[color:var(--border)] md:rounded-l-none md:rounded-r-xl md:border-l-0',
}

function PricingCard({
  plan,
  isPopular,
  position,
  onCheckout,
  currentPlanCode,
}: {
  plan: Plan
  isPopular?: boolean
  position: CardPosition
  /** Paid plans open the checkout modal in place instead of redirecting to /billing. */
  onCheckout?: (plan: Plan) => void
  /** The plan the signed-in visitor already holds, if any. */
  currentPlanCode?: string | null
}) {
  const isFree = plan.code === 'free'
  const isEnterprise = plan.code === 'enterprise'
  const isAvailable = plan.availability === 'active'
  const isCurrent = !!currentPlanCode && plan.code === currentPlanCode
  const priceLabel = isEnterprise ? 'Custom' : formatPrice(plan.priceCents)
  const promo = planPromo(plan)

  let ctaLabel = 'Coming soon'
  let ctaHref: string | null = null
  // Paid plans have no href — clicking opens the in-page checkout modal, where
  // the user signs in (if needed), applies a promo, and confirms to get a QR.
  let openCheckout = false
  if (isAvailable) {
    if (isFree)            { ctaLabel = 'Get started free'; ctaHref = '/dashboard' }
    else if (isEnterprise) { ctaLabel = 'Contact sales'; ctaHref = 'mailto:sales@rayu.dev?subject=Enterprise%20Plan%20Inquiry' }
    else                   { ctaLabel = 'Get started'; openCheckout = true }
  } else if (isEnterprise) { ctaLabel = 'Contact sales'; ctaHref = 'mailto:sales@rayu.dev?subject=Enterprise%20Plan%20Inquiry' }

  // The visitor already holds this plan: the same checkout is an early renewal
  // (a new 30-day period), so say so instead of offering a "new" purchase.
  if (isCurrent && openCheckout) ctaLabel = 'Renew early'

  // API-first with hardcoded fallback: an empty/missing DB value must never
  // blank the page mid-migration. Filter out malformed items (e.g. a benefit
  // with a blank/absent text) so they neither render a stray marker nor
  // suppress the fallback.
  const apiFeatures = (plan.benefits ?? []).filter(
    f => f && typeof f.text === 'string' && f.text.trim(),
  )
  const features = apiFeatures.length ? apiFeatures : (PLAN_FEATURES[plan.code] ?? [])
  const desc = plan.description?.trim() ? plan.description : (PLAN_DESCRIPTIONS[plan.code] ?? '')

  return (
    <div
      className={`pricing-card relative flex flex-col px-7 py-8 ${
        isPopular ? 'bg-[color:var(--bg3)]' : 'bg-[color:var(--bg2)]'
      } ${CARD_POSITION_CLASSES[position]}`}
    >
      {promo && (
        <span className="plan-discount-tag" aria-label={`${promo.percent}% off`}>
          −{promo.percent}%
        </span>
      )}

      {isPopular && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[color:var(--green)] px-3.5 py-1 text-[0.7rem] font-extrabold uppercase tracking-[0.12em] text-[#030507]">
          ★ Most Popular
        </span>
      )}

      <div className="mb-[0.4rem] flex flex-wrap items-center gap-2">
        <h3 className="m-0 text-[1.3rem] font-bold">{plan.name}</h3>
        {isCurrent && (
          <span className="rounded border border-[color:var(--green)] px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-[0.08em] text-[color:var(--green)]">
            Current plan
          </span>
        )}
      </div>
      <p className="mb-5 min-h-[2.5rem] text-[0.9rem] text-[color:var(--muted)]">{desc}</p>

      <div className="mb-6">
        {promo ? (
          <div className="flex flex-col gap-[0.35rem]">
            <div className="flex items-center gap-[0.5rem]">
              <span className="plan-price-was text-[1.05rem] font-semibold text-[color:var(--muted)]">
                {formatPrice(promo.anchorCents)}
              </span>
              <span className="plan-save-pill">Save {promo.percent}%</span>
            </div>
            <div>
              <span className="plan-price-now text-[2.5rem] font-black text-[color:var(--green)]">
                {formatPrice(promo.priceCents)}
              </span>
              <span className="ml-1 text-[0.9rem] text-[color:var(--muted)]">/mo</span>
            </div>
          </div>
        ) : (
          <div>
            <span className="text-[2.5rem] font-black text-white">{priceLabel}</span>
            {!isFree && !isEnterprise && (
              <span className="ml-1 text-[0.9rem] text-[color:var(--muted)]">/mo</span>
            )}
          </div>
        )}
      </div>

      <div className="mb-6">
        {openCheckout && onCheckout ? (
          <button
            onClick={() => onCheckout(plan)}
            className={`w-full py-[0.7rem] px-4 text-center ${isPopular ? 'btn-primary' : 'btn-ghost'}`}
          >
            {ctaLabel} →
          </button>
        ) : ctaHref ? (
          <a
            href={ctaHref}
            className={`w-full py-[0.7rem] px-4 text-center ${isPopular ? 'btn-primary' : 'btn-ghost'}`}
          >
            {ctaLabel} →
          </a>
        ) : (
          <button className="btn-ghost w-full opacity-40" disabled>
            {ctaLabel}
          </button>
        )}
      </div>

      <div className="mb-5 h-px bg-[color:var(--border)]" />

      <ul className="m-0 flex flex-1 list-none flex-col gap-[0.6rem] p-0">
        {features.map((f, i) => (
          <li
            key={i}
            className={`flex items-start gap-[0.6rem] text-[0.95rem] leading-[1.4] ${
              f.included ? '' : 'opacity-[0.35] line-through'
            }`}
          >
            <span
              className={`mt-0.5 shrink-0 ${
                f.included ? 'text-[color:var(--green)]' : 'text-[color:var(--muted)] opacity-40'
              }`}
            >
              {f.included ? '✓' : '✗'}
            </span>
            <span>{f.text}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-8 flex items-center justify-center gap-4">
      <div className="h-px max-w-[80px] flex-1 bg-[color:var(--border)]" />
      <span className="section-eyebrow !mb-0">
        {children}
      </span>
      <div className="h-px max-w-[80px] flex-1 bg-[color:var(--border)]" />
    </div>
  )
}

/**
 * Fetch the public PAYG config. This is fully fault-isolated: ANY failure —
 * network error, non-ok status, non-JSON body (proxy/captive portal), or a
 * payload missing the fields we render — resolves to null, so the PAYG
 * section is simply hidden and the plans fetch is never affected.
 */
async function fetchPaygInfo(): Promise<PaygInfo | null> {
  try {
    const res = await fetch(apiUrl('/plans/payg'), { cache: 'no-store' })
    if (!res.ok) return null
    const info = (await res.json()) as Partial<PaygInfo>
    const rate = info?.creditsPerDollar
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) return null
    return info as PaygInfo
  } catch {
    return null
  }
}

export default function PlansPage() {
  const { token } = useRayuToken()
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [retryCount, setRetry] = useState(0)
  // PAYG config; null = not loaded / endpoint unavailable → section hidden.
  const [payg, setPayg] = useState<PaygInfo | null>(null)
  // The plan whose checkout modal is open (null = closed).
  const [checkoutPlan, setCheckoutPlan] = useState<Plan | null>(null)
  // Promo code prefilled into checkout: captured from `?promo=` on a share link,
  // or the last code this browser entered.
  const [initialPromo, setInitialPromo] = useState('')
  // The plan this visitor already holds, so its card offers "Renew early".
  // Best-effort: the cards still work as new-plan purchases if this fails.
  const [currentPlanCode, setCurrentPlanCode] = useState<string | null>(null)

  useEffect(() => {
    if (!token) {
      setCurrentPlanCode(null)
      return
    }
    const ac = new AbortController()
    billingApi
      .overview(token, ac.signal)
      .then((o) => setCurrentPlanCode(o.subscription.planCode))
      .catch(() => {
        /* best-effort: no badge/label rather than a broken pricing page */
      })
    return () => ac.abort()
  }, [token])

  // Capture `?promo=` from a share link without useSearchParams() — that hook
  // would force this page's tree into a Suspense boundary. The code is stored
  // so it survives a reload; with no query parameter the stored one is used.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('promo')?.trim() ?? ''
    // The share link applies even when storage is unavailable, so the URL value
    // is taken first and only the persistence is best-effort.
    setInitialPromo(fromUrl)
    try {
      if (fromUrl) {
        localStorage.setItem(PROMO_STORAGE_KEY, fromUrl)
      } else {
        const stored = localStorage.getItem(PROMO_STORAGE_KEY)?.trim() ?? ''
        if (stored) setInitialPromo(stored)
      }
    } catch {
      // Storage unavailable (private mode / disabled cookies): checkout still
      // works, it just does not remember the code.
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(false)
    setPlans([])
    setPayg(null)

    async function load() {
      try {
        // PAYG is fetched alongside plans; a failure there only hides the
        // section — it must never error the whole pricing page.
        const [plansRes, paygInfo] = await Promise.all([
          fetch(apiUrl('/plans'), { cache: 'no-store' }),
          fetchPaygInfo(),
        ])
        if (!plansRes.ok) { if (!cancelled) setError(true); return }
        const data = (await plansRes.json()) as Plan[]
        if (!data.length) { if (!cancelled) setError(true); return }
        if (!cancelled) setPlans(sortPlans(data))
        if (!cancelled) setPayg(paygInfo)
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => { cancelled = true }
  }, [retryCount])

  const byokPlans = useMemo(() => ([
    plans.find(p => p.code === 'free'),
    plans.find(p => p.code === 'basic'),
    plans.find(p => p.code === 'enterprise'),
  ].filter(Boolean) as Plan[]), [plans])

  const hostedPlans = useMemo(() => ([
    plans.find(p => p.code === 'pro'),
    plans.find(p => p.code === 'pro_plus'),
    plans.find(p => p.code === 'max'),
  ].filter(Boolean) as Plan[]), [plans])

  if (loading) {
    return (
      <div className="container pt-24 text-center">
        <p className="text-base text-[color:var(--green)]">Loading plans...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container pt-24 text-center">
        <h2 className="mb-4">Could not load pricing</h2>
        <p className="mb-6 text-[color:var(--muted)]">
          Our pricing information is unavailable right now. Please try again shortly.
        </p>
        <button onClick={() => setRetry(c => c + 1)} className="btn-ghost">Retry</button>
      </div>
    )
  }

  return (
    <main className="container !max-w-[1100px]">
      {/* Header */}
      <div className="pricing-header reveal mb-16 text-center">
        <span className="section-eyebrow">Pricing</span>
        <h1 className="mb-4 mt-2">Simple, transparent pricing</h1>
        <p className="mx-auto max-w-[480px] text-[1.1rem] text-[color:var(--muted)]">
          No hidden fees. No surprises. Cancel anytime.
        </p>
        {PROMO_DISCOUNT_PERCENT > 0 && (
          <div className="mt-7 flex justify-center">
            <div className="promo-banner">
              <span className="promo-banner__tag">Limited time</span>
              <span className="promo-banner__text">
                <strong>{PROMO_DISCOUNT_PERCENT}% off</strong> every paid plan
              </span>
            </div>
          </div>
        )}
      </div>

      {/* BYOK Tiers */}
      <section className="reveal mb-20">
        <SectionLabel>Bring Your Own Key (BYOK)</SectionLabel>
        <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3 md:gap-0">
          {byokPlans.map((plan, i) => (
            <PricingCard
              key={plan.code}
              plan={plan}
              isPopular={plan.code === 'basic'}
              position={i === 0 ? 'first' : i === byokPlans.length - 1 ? 'last' : 'middle'}
              onCheckout={setCheckoutPlan}
              currentPlanCode={currentPlanCode}
            />
          ))}
        </div>
      </section>

      {/* Hosted Tiers */}
      <section className="reveal mb-16">
        <SectionLabel>Rayu Hosted — No API Key Required</SectionLabel>
        <div className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-3 md:gap-0">
          {hostedPlans.map((plan, i) => (
            <PricingCard
              key={plan.code}
              plan={plan}
              isPopular={plan.code === 'pro_plus'}
              position={i === 0 ? 'first' : i === hostedPlans.length - 1 ? 'last' : 'middle'}
              onCheckout={setCheckoutPlan}
              currentPlanCode={currentPlanCode}
            />
          ))}
        </div>
      </section>

      {/* Pay As You Go — hidden entirely when disabled or the endpoint is down. */}
      {payg?.enabled && (
        <section className="reveal mb-16">
          <SectionLabel>Pay As You Go</SectionLabel>
          <div className="mx-auto max-w-[720px] rounded-xl border border-[color:var(--border)] bg-[color:var(--bg2)] px-7 py-8">
            <h3 className="mb-[0.4rem] text-[1.3rem] font-bold">Top up on demand</h3>
            <p className="mb-6 text-[0.9rem] text-[color:var(--muted)]">
              {payg.description?.trim() || PAYG_DEFAULT_DESC}
            </p>
            <div className="flex flex-wrap items-baseline gap-x-10 gap-y-3">
              <div>
                <span className="text-[2rem] font-black text-white">$1</span>
                <span className="ml-2 text-[0.95rem] text-[color:var(--muted)]">
                  = {payg.creditsPerDollar.toLocaleString()} credits
                </span>
              </div>
              {payg.minTopupCents > 0 && (
                <div className="text-[0.9rem] text-[color:var(--muted)]">
                  Minimum purchase{' '}
                  <span className="font-bold text-white">{formatPrice(payg.minTopupCents)}</span>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* In-page checkout modal — sign-in prompt, promo code, KHQR QR,
          and a Telegram support line while the QR is showing. */}
      {checkoutPlan && (
        <PlanCheckoutModal
          plan={checkoutPlan}
          onClose={() => setCheckoutPlan(null)}
          initialPromo={initialPromo}
        />
      )}

      {/* Footer note */}
      <p className="reveal mt-12 text-center text-[0.9rem] text-[color:var(--muted)]">
        All plans include access to the Rayu CLI. Credits are consumed when using Rayu-hosted models.{' '}
        <a href="/models" className="text-[color:var(--green)] underline">Browse models</a>{' · '}
        <a href="/docs" className="text-[color:var(--green)] underline">Read the docs</a>
      </p>
    </main>
  )
}
