'use client'

import { useEffect, useState, useMemo } from 'react'
import { apiUrl } from '../../../../packages/shared/src/lib/config'
import { Plan, sortPlans } from '../../../../packages/shared/src/lib/plans'

/* ─────────────────────────────────────────
   Plan metadata (static content, not prices)
───────────────────────────────────────── */
interface PricingFeature {
  text: string
  included: boolean
}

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

/* ─────────────────────────────────────────
   Helpers
───────────────────────────────────────── */
function formatPrice(priceCents: number): string {
  if (priceCents === 0) return 'Free'
  const d = priceCents / 100
  return d % 1 === 0 ? `$${d}` : `$${d.toFixed(2)}`
}

/* ─────────────────────────────────────────
   PricingCard
───────────────────────────────────────── */
function PricingCard({ plan, isPopular }: { plan: Plan; isPopular?: boolean }) {
  const isFree = plan.code === 'free'
  const isEnterprise = plan.code === 'enterprise'
  const isAvailable = plan.availability === 'active'
  const priceLabel = isEnterprise ? 'Custom' : formatPrice(plan.priceCents)

  let ctaLabel = 'Coming soon'
  let ctaHref: string | null = null
  if (isAvailable) {
    if (isFree)            { ctaLabel = 'Get started free'; ctaHref = '/dashboard' }
    else if (isEnterprise) { ctaLabel = 'Contact sales'; ctaHref = 'mailto:sales@rayu.dev?subject=Enterprise%20Plan%20Inquiry' }
    else                   { ctaLabel = 'Get started'; ctaHref = `/billing?plan=${plan.code}` }
  } else if (isEnterprise) { ctaLabel = 'Contact sales'; ctaHref = 'mailto:sales@rayu.dev?subject=Enterprise%20Plan%20Inquiry' }

  const features = PLAN_FEATURES[plan.code] ?? []
  const desc = PLAN_DESCRIPTIONS[plan.code] ?? ''

  return (
    <div className={isPopular ? 'pricing-card pricing-card--popular' : 'pricing-card'}>
      {isPopular && <span className="pricing-badge">★ Most Popular</span>}

      <h3 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: '0.4rem' }}>{plan.name}</h3>
      <p style={{ fontSize: '0.9rem', color: 'var(--muted)', marginBottom: '1.25rem', minHeight: '2.5rem' }}>{desc}</p>

      <div style={{ marginBottom: '1.5rem' }}>
        <span style={{ fontSize: '2.5rem', fontWeight: 900, color: '#fff' }}>{priceLabel}</span>
        {!isFree && !isEnterprise && (
          <span style={{ fontSize: '0.9rem', color: 'var(--muted)', marginLeft: '4px' }}>/mo</span>
        )}
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        {ctaHref ? (
          <a
            href={ctaHref}
            className={isPopular ? 'btn-primary' : 'btn-ghost'}
            style={{ width: '100%', textAlign: 'center', padding: '0.7rem 1rem' }}
          >
            {ctaLabel} →
          </a>
        ) : (
          <button className="btn-ghost" disabled style={{ width: '100%', opacity: 0.4 }}>
            {ctaLabel}
          </button>
        )}
      </div>

      <div style={{ height: '1px', background: 'var(--border)', marginBottom: '1.25rem' }} />

      <ul className="pricing-features">
        {features.map((f) => (
          <li key={f.text} className={f.included ? '' : 'excluded'}>
            <span className={f.included ? 'check' : 'cross'}>{f.included ? '✓' : '✗'}</span>
            <span>{f.text}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ─────────────────────────────────────────
   Section label
───────────────────────────────────────── */
function SectionLabel({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem', marginBottom: '2rem' }}>
      <div style={{ height: '1px', flex: 1, maxWidth: '80px', background: 'var(--border)' }} />
      <span className="section-eyebrow" style={{ marginBottom: 0 }}>
        {icon} {children}
      </span>
      <div style={{ height: '1px', flex: 1, maxWidth: '80px', background: 'var(--border)' }} />
    </div>
  )
}

/* ─────────────────────────────────────────
   Page
───────────────────────────────────────── */
export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [retryCount, setRetry] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(false)
    setPlans([])

    async function load() {
      try {
        const res = await fetch(apiUrl('/plans'), { cache: 'no-store' })
        if (!res.ok) { if (!cancelled) setError(true); return }
        const data = (await res.json()) as Plan[]
        if (!data.length) { if (!cancelled) setError(true); return }
        if (!cancelled) setPlans(sortPlans(data))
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
      <div className="container" style={{ textAlign: 'center', paddingTop: '6rem' }}>
        <p style={{ color: 'var(--green)', fontSize: '1rem' }}>Loading plans...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container" style={{ textAlign: 'center', paddingTop: '6rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>Could not load pricing</h2>
        <p style={{ color: 'var(--muted)', marginBottom: '1.5rem' }}>
          Our pricing information is unavailable right now. Please try again shortly.
        </p>
        <button onClick={() => setRetry(c => c + 1)} className="btn-ghost">Retry</button>
      </div>
    )
  }

  return (
    <main className="container" style={{ maxWidth: '1100px' }}>
      {/* Header */}
      <div className="reveal" style={{ textAlign: 'center', marginBottom: '4rem' }}>
        <span className="section-eyebrow">Pricing</span>
        <h1 style={{ marginTop: '0.5rem', marginBottom: '1rem' }}>Simple, transparent pricing</h1>
        <p style={{ color: 'var(--muted)', fontSize: '1.1rem', maxWidth: '480px', margin: '0 auto' }}>
          No hidden fees. No surprises. Cancel anytime.
        </p>
      </div>

      {/* BYOK Tiers */}
      <section style={{ marginBottom: '5rem' }}>
        <SectionLabel icon="🔑">Bring Your Own Key (BYOK)</SectionLabel>
        <div className="pricing-grid">
          {byokPlans.map((plan) => (
            <PricingCard key={plan.code} plan={plan} isPopular={plan.code === 'basic'} />
          ))}
        </div>
      </section>

      {/* Hosted Tiers */}
      <section style={{ marginBottom: '4rem' }}>
        <SectionLabel icon="🖥">Rayu Hosted — No API Key Required</SectionLabel>
        <div className="pricing-grid">
          {hostedPlans.map((plan) => (
            <PricingCard key={plan.code} plan={plan} isPopular={plan.code === 'pro_plus'} />
          ))}
        </div>
      </section>

      {/* Footer note */}
      <p style={{ textAlign: 'center', fontSize: '0.9rem', color: 'var(--muted)', marginTop: '3rem' }}>
        All plans include access to the Rayu CLI. Credits are consumed when using hosted Rayu proxy models.{' '}
        <a href="/docs" style={{ color: 'var(--green)', textDecoration: 'underline' }}>Learn more</a>
      </p>
    </main>
  )
}
