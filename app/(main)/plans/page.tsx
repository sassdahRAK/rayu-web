'use client'

import { useEffect, useState, useMemo, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { apiUrl } from '@/lib/config'
import { Plan, sortPlans, planPromo, formatPrice, PROMO_DISCOUNT_PERCENT } from '@/lib/plans'
import { purchasableTeamPlans, teamPlanCtaHref, type TeamPlan } from '@/lib/teamPlans'
import type { TeamMembership } from '@/lib/team'
import { isModelAvailable, type ModelAvailabilityFields } from '@/lib/modelAvailability'
import { billingApi } from '@/lib/billingApi'
import { useRayuToken } from '@/lib/useRayuToken'
import Glyph from '../_home/Glyph'
import PlanCheckoutModal from './PlanCheckoutModal'
import styles from './plans.module.css'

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
const PAYG_DEFAULT_DESC = 'Top up credits any time and pay only for what you use.'

/**
 * Hosted models each plan may use, from GET /plans/models. The availability
 * fields are optional: when the backend sends them, a disabled model is dropped
 * from this comparison table too (see `lib/modelAvailability`).
 */
type PlanModelRow = { id: string; name: string } & ModelAvailabilityFields
type PlanModels = Record<string, PlanModelRow[]>

/**
 * Where a promo code shared as `/plans?promo=CODE` is remembered, so it still
 * pre-fills checkout after a reload or a hop through sign-in. Mirrored in
 * PlanCheckoutModal (which also persists what the user types).
 */
const PROMO_STORAGE_KEY = 'rayu_promo_code'

const PLAN_DESCRIPTIONS: Record<string, string> = {
  free:       'Bring your own keys. The full agent, at no cost.',
  basic:      'Hosted models at the lowest price, plus every BYOK feature.',
  pro:        'Hosted models with no keys to manage, and API access.',
  pro_plus:   'More monthly credits for daily, heavier use.',
  max:        'The largest allowance, for running agents all day.',
  enterprise: 'Negotiated credits and limits for teams.',
}

// Fallback bullets, shown only when the API returns no benefits for a plan.
// Kept in line with public/docs/18-subscription-plans.md.
const PLAN_FEATURES: Record<string, PricingFeature[]> = {
  free: [
    { text: 'Your own API keys for 30+ providers',   included: true },
    { text: 'Full agent: files, shell, MCP, skills', included: true },
    { text: 'Rayu-hosted models',                    included: false },
    { text: 'Orchestrator and subagent models',      included: false },
    { text: 'Image and video generation',            included: false },
    { text: 'Telegram bot remote control',           included: false },
  ],
  basic: [
    { text: '15,000 hosted credits a month',         included: true },
    { text: 'No daily turn cap',                     included: true },
    { text: 'Your own API keys for 30+ providers',   included: true },
    { text: 'Orchestrator and subagent models',      included: true },
    { text: 'Image and video generation',            included: true },
    { text: 'Telegram bot remote control',           included: true },
    { text: 'API access',                            included: false },
  ],
  pro: [
    { text: '50,000 hosted credits a month',         included: true },
    { text: 'No daily turn cap',                     included: true },
    { text: 'API access for hosted models',          included: true },
    { text: 'Orchestrator and subagent models',      included: true },
    { text: 'Image and video generation',            included: true },
    { text: 'Telegram bot remote control',           included: true },
  ],
  pro_plus: [
    { text: '115,000 hosted credits a month',        included: true },
    { text: 'No daily turn cap',                     included: true },
    { text: 'API access for hosted models',          included: true },
    { text: 'Orchestrator and subagent models',      included: true },
    { text: 'Image and video generation',            included: true },
    { text: 'Telegram bot remote control',           included: true },
  ],
  max: [
    { text: '300,000 hosted credits a month',        included: true },
    { text: 'No daily turn cap',                     included: true },
    { text: 'API access for hosted models',          included: true },
    { text: 'Orchestrator and subagent models',      included: true },
    { text: 'Image and video generation',            included: true },
    { text: 'Telegram bot remote control',           included: true },
  ],
  enterprise: [
    { text: 'Negotiated credit allowance',           included: true },
    { text: 'Negotiated limits',                     included: true },
    { text: 'Every gated feature enabled',           included: true },
  ],
}

/** Typed view of the backend's free-form `limits` object. */
interface PlanLimits {
  creditsPerPeriod?: number | null
  creditsPerWeek?: number | null
  maxDailyTurns?: number | null
  topUpEnabled?: boolean
  bringYourOwnKey?: boolean
  features?: Record<string, { enabled?: boolean } | undefined> | null
}
function limitsOf(p: Plan): PlanLimits {
  return (p.limits ?? {}) as PlanLimits
}
function featureOn(p: Plan, key: string) {
  return !!limitsOf(p).features?.[key]?.enabled
}
function creditsLabel(n: number | null | undefined) {
  return typeof n === 'number' && n > 0 ? n.toLocaleString('en-US') : null
}

/**
 * Comparison table rows. Every cell is read from the live plan `limits`
 * returned by GET /plans, so admin edits show up without a deploy. The
 * 'Hosted models' row is the exception: it reads GET /plans/models and is
 * hidden entirely when that endpoint is unavailable.
 */
type Cell = boolean | string | ReactNode
interface CompareCtx { planModels: PlanModels | null }
interface CompareRow {
  label: string
  /** Row label links here when set. */
  href?: string
  /** Hide the row entirely until this data is loaded (undefined = always show). */
  requires?: keyof CompareCtx
  /** Extra class on the row, for rows that need their own spacing. */
  rowClass?: string
  cell: (p: Plan, ctx: CompareCtx) => Cell
}
const COMPARE: { group: string; rows: CompareRow[] }[] = [
  {
    group: 'Usage',
    rows: [
      { label: 'Hosted credits a month', cell: (p) => creditsLabel(limitsOf(p).creditsPerPeriod) ?? false },
      { label: 'Weekly budget', cell: (p) => creditsLabel(limitsOf(p).creditsPerWeek) ?? false },
      {
        label: 'Daily turns',
        cell: (p) => {
          const n = limitsOf(p).maxDailyTurns
          return n == null || n <= 0 ? 'No cap' : `${n.toLocaleString('en-US')} a day`
        },
      },
      { label: 'Top-up credits', cell: (p) => limitsOf(p).topUpEnabled === true },
      // Absent means the plan did not turn BYOK off (see public/docs/18-subscription-plans.md):
      // only an explicit false excludes it.
      { label: 'Your own API keys (BYOK)', cell: (p) => limitsOf(p).bringYourOwnKey !== false },
    ],
  },
  {
    group: 'Agent features',
    rows: [
      {
        label: 'Rayu-hosted models',
        // The allowed-model list is the source of truth once loaded; a credit
        // allowance is only a proxy, and a plan can hold credits without being
        // allowed any model. Falls back to credits when the catalog is missing,
        // because the row below (which carries the counts) is hidden then.
        cell: (p, { planModels }) => planModels
          ? (planModels[p.code]?.length ?? 0) > 0
          : creditsLabel(limitsOf(p).creditsPerPeriod) !== null,
      },
      {
        label: 'Hosted models',
        href: '/models',
        requires: 'planModels',
        rowClass: styles.modelsRow,
        // Names, not a count: which models a plan may use is the question this
        // row answers. Plans allowed no models get the em dash.
        cell: (p, { planModels }) => {
          const list = planModels?.[p.code] ?? []
          if (!list.length) return false
          return (
            <ul className={styles.modelList}>
              {list.map((m) => <li key={m.id}>{m.name}</li>)}
            </ul>
          )
        },
      },
      { label: 'Orchestrator mode', cell: (p) => featureOn(p, 'collaborator_swarm') },
      { label: 'Model per subagent', cell: (p) => featureOn(p, 'subagent_model') },
      { label: 'Image and video generation', cell: (p) => featureOn(p, 'image_generation') && featureOn(p, 'video_generation') },
      { label: 'Telegram bot', cell: (p) => featureOn(p, 'telegram') },
      { label: 'Multiple keys with failover', cell: (p) => featureOn(p, 'multi_api_keys') },
    ],
  },
  {
    group: 'Developer',
    rows: [
      { label: 'API access (OpenAI- and Anthropic-compatible)', cell: (p) => featureOn(p, 'api_access') },
      { label: 'OCR and audio endpoints', cell: (p) => featureOn(p, 'ocr_access') && featureOn(p, 'audio_access') },
    ],
  },
]

function CompareCell({ value }: { value: Cell | undefined }) {
  if (value === true) return <><Glyph kind="check" size={13} className={styles.yes} /><span className="sr-only">Included</span></>
  if (value === false || value === undefined) return <><span className={styles.no} aria-hidden="true">—</span><span className="sr-only">Not included</span></>
  // A rendered node (e.g. the model list) carries its own markup.
  if (typeof value !== 'string') return <>{value}</>
  return <span>{value}</span>
}

function CompareTable({ plans, featuredCode, planModels }: { plans: Plan[]; featuredCode: string; planModels: PlanModels | null }) {
  const ctx: CompareCtx = { planModels }
  return (
    <section className={styles.group} aria-labelledby="compare-heading">
      <div className="sec-head rv">
        <span className="label"><Glyph kind="dots" />Compare</span>
        <h2 id="compare-heading" className="d-lg">Every plan, <em className="s">side</em> by side.</h2>
      </div>
      <div className={`${styles.compareWrap} rv`}>
        <table className={styles.compare}>
          <thead>
            <tr>
              <th scope="col" className={styles.rowHead}><span className="sr-only">Feature</span></th>
              {plans.map((p) => (
                <th key={p.code} scope="col" className={p.code === featuredCode ? styles.featCol : undefined}>
                  <span className={styles.colName}>{p.name}</span>
                  <span className={styles.colPrice}>{p.priceCents === 0 ? '$0' : `${formatPrice(planPromo(p)?.priceCents ?? p.priceCents)}/mo`}</span>
                </th>
              ))}
            </tr>
          </thead>
          {COMPARE.map((g) => {
            // Rows whose data is still missing (e.g. the model catalog) are hidden entirely.
            const rows = g.rows.filter((r) => !r.requires || ctx[r.requires])
            return (
              <tbody key={g.group}>
                <tr className={styles.groupRow}><th scope="rowgroup" colSpan={plans.length + 1}>{g.group}</th></tr>
                {rows.map((r) => (
                  <tr key={r.label} className={r.rowClass}>
                    <th scope="row" className={styles.rowHead}>
                      {r.href ? <a href={r.href}>{r.label}</a> : r.label}
                    </th>
                    {plans.map((p) => (
                      <td key={p.code} className={p.code === featuredCode ? styles.featCol : undefined}>
                        <CompareCell value={r.cell(p, ctx)} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            )
          })}
        </table>
      </div>
      <p className={styles.compareNote}>
        Live from the current plan catalog; changes apply as soon as they are published. Paid plans also pace spending
        with a 5-hour window. <a href="/docs/19-credits-and-limits">How limits work</a>
      </p>
    </section>
  )
}

/** The card the page features (inverted surface, green button). Matches home. */
const FEATURED_CODE = 'pro'

/**
 * Card entrance: rise, fade and settle. Shared by every card and the
 * Enterprise row so the whole section arrives as one stagger, left to right.
 * Framer's `initial={false}` (reduced motion) skips it entirely.
 */
const ENTER = {
  hidden: { opacity: 0, y: 26, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1 },
}

/** CTA state shared by the grid cards and the Enterprise row. */
function planCta(plan: Plan, currentPlanCode?: string | null) {
  const isFree = plan.code === 'free'
  const isEnterprise = plan.code === 'enterprise'
  const isAvailable = plan.availability === 'active'
  const isCurrent = !!currentPlanCode && plan.code === currentPlanCode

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

  return { ctaLabel, ctaHref, openCheckout, isCurrent }
}

/**
 * API-first with hardcoded fallback: an empty/missing DB value must never
 * blank the page mid-migration. Filter out malformed items (e.g. a benefit
 * with a blank/absent text) so they neither render a stray marker nor
 * suppress the fallback.
 */
function planCopy(plan: Plan) {
  const apiFeatures = (plan.benefits ?? []).filter(
    f => f && typeof f.text === 'string' && f.text.trim(),
  )
  const features = apiFeatures.length ? apiFeatures : (PLAN_FEATURES[plan.code] ?? [])
  const desc = plan.description?.trim() ? plan.description : (PLAN_DESCRIPTIONS[plan.code] ?? '')
  return { features, desc }
}

/**
 * Key inclusions shown on the card (the full list lives in the comparison
 * table below). Styled after the reference card: a rule, a small "Included"
 * label, then one circular check chip per line.
 */
function IncludedList({
  features,
  featured,
}: {
  features: PricingFeature[]
  featured?: boolean
}) {
  const items = features.filter((f) => f.included).slice(0, 3)
  if (!items.length) return null
  return (
    <div className="mt-5 border-t border-[var(--hairline)] pt-4">
      <h4
        className={cn(
          'mb-3 font-mono text-[10.5px] font-medium uppercase tracking-[0.09em]',
          featured ? 'text-[var(--invert-muted)]' : 'text-[var(--muted)]',
        )}
      >
        Included
      </h4>
      <ul className="space-y-2.5">
        {items.map((f, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm leading-snug">
            <span
              className={cn(
                'mt-px inline-flex h-5 w-5 flex-none items-center justify-center rounded-full border',
                featured
                  ? 'border-[var(--hairline)] text-[var(--invert-check)]'
                  : 'border-[var(--hairline-strong)] text-[var(--primary-text)]',
              )}
            >
              <Glyph kind="check" size={11} />
            </span>
            <span className={featured ? 'text-[var(--invert-fg)]' : 'text-[var(--body)]'}>{f.text}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Full-width card button: light on the featured card, ink on the rest. */
function PlanCta({
  plan,
  featured,
  onCheckout,
  currentPlanCode,
}: {
  plan: Plan
  featured?: boolean
  onCheckout?: (plan: Plan) => void
  currentPlanCode?: string | null
}) {
  const { ctaLabel, ctaHref, openCheckout } = planCta(plan, currentPlanCode)
  // `!` because site.css's `.rs a` / `.rs button` resets outrank plain utilities.
  const cls = cn(
    'inline-flex min-h-[46px] w-full items-center justify-center rounded-xl px-4 py-3',
    '!text-base !font-semibold',
    'transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-px',
    'hover:shadow-[0_16px_30px_-14px_rgba(var(--sh),.65)] active:translate-y-0 active:scale-[.99]',
    'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none',
    featured
      ? '!bg-[var(--invert-fg)] !text-[var(--invert-bg)] shadow-lg'
      : '!bg-[var(--ink)] !text-[var(--canvas)] shadow-lg',
  )
  if (openCheckout && onCheckout) {
    return <button type="button" onClick={() => onCheckout(plan)} className={cls}>{ctaLabel}</button>
  }
  if (ctaHref) return <a href={ctaHref} className={cls}>{ctaLabel}</a>
  return <button type="button" className={cls} disabled>{ctaLabel}</button>
}

function PricingCard({
  plan,
  featured,
  index = 0,
  onCheckout,
  currentPlanCode,
}: {
  plan: Plan
  featured?: boolean
  /** Position in the grid, used to stagger the entrance. */
  index?: number
  /** Paid plans open the checkout modal in place instead of redirecting to /billing. */
  onCheckout?: (plan: Plan) => void
  /** The plan the signed-in visitor already holds, if any. */
  currentPlanCode?: string | null
}) {
  const reduce = useReducedMotion()
  const isFree = plan.code === 'free'
  const isEnterprise = plan.code === 'enterprise'
  const promo = planPromo(plan)
  const { isCurrent } = planCta(plan, currentPlanCode)
  const { features, desc } = planCopy(plan)
  const priceLabel = isEnterprise ? 'Custom' : formatPrice(promo ? promo.priceCents : plan.priceCents)
  const period = isEnterprise ? null : isFree ? 'forever' : '/ month'

  return (
    <motion.div
      className="relative w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)] xl:w-[calc(20%-0.8rem)]"
      variants={ENTER}
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, ease: 'easeOut', delay: reduce ? 0 : index * 0.07 }}
    >
      <article
        className={cn(
          'relative flex h-full flex-col rounded-2xl p-6',
          'transition-[transform,box-shadow,border-color] duration-300 ease-out',
          featured
            ? cn('z-10 bg-[var(--invert-bg)] text-[var(--invert-fg)] ring-2 ring-[var(--ink)] shadow-2xl lg:scale-[1.04] lg:hover:scale-[1.055]', styles.glowCard)
            : 'border border-[var(--hairline)] bg-[var(--card)] text-[var(--ink)] hover:-translate-y-1 hover:border-[var(--hairline-strong)] hover:shadow-[0_22px_44px_-26px_rgba(var(--sh),.55)]',
        )}
      >
        {featured && (
          <motion.span
            className="absolute -top-3 left-6 rounded-full bg-[var(--invert-fg)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--invert-bg)]"
            initial={reduce ? false : { opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ type: 'spring', stiffness: 380, damping: 24, delay: reduce ? 0 : index * 0.07 + 0.35 }}
          >
            Most popular
          </motion.span>
        )}

        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-semibold tracking-[-0.03em] xl:text-[2rem]">{priceLabel}</span>
          {period && (
            <span
              className={cn(
                'ml-1 whitespace-nowrap text-sm',
                featured ? 'text-[var(--invert-muted)]' : 'text-[var(--muted)]',
              )}
            >
              {period}
            </span>
          )}
        </div>

        {promo && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <s className={featured ? 'text-[var(--invert-muted)]' : 'text-[var(--muted)]'}>
              <span className="sr-only">Was </span>
              {formatPrice(promo.anchorCents)}
            </s>
            <span
              className={cn(
                'rounded-full px-2 py-0.5 font-semibold',
                featured
                  ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                  : 'bg-[var(--primary-tint)] text-[var(--primary-text)]',
              )}
            >
              Save {promo.percent}%
            </span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <h3 className="text-2xl font-semibold tracking-[-0.02em]">{plan.name}</h3>
          {isCurrent && (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.07em]',
                featured
                  ? 'bg-[var(--invert-fg)] text-[var(--invert-bg)]'
                  : 'bg-[var(--strong)] text-[var(--ink)]',
              )}
            >
              Current plan
            </span>
          )}
          {plan.availability !== 'active' && !isCurrent && (
            <span className="rounded-full bg-[var(--strong)] px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[var(--ink)]">
              Coming soon
            </span>
          )}
        </div>

        <p
          className={cn(
            'mt-1.5 text-sm leading-relaxed',
            featured ? 'text-[var(--invert-muted)]' : 'text-[var(--muted)]',
          )}
        >
          {desc}
        </p>

        <IncludedList features={features} featured={featured} />

        <div className="mt-auto pt-6">
          <PlanCta
            plan={plan}
            featured={featured}
            onCheckout={onCheckout}
            currentPlanCode={currentPlanCode}
          />
        </div>
      </article>
    </motion.div>
  )
}

function EnterpriseRow({ plan, currentPlanCode }: { plan: Plan; currentPlanCode?: string | null }) {
  const reduce = useReducedMotion()
  const { features, desc } = planCopy(plan)
  const { isCurrent } = planCta(plan, currentPlanCode)
  return (
    <motion.div
      className="mt-4 [display:grid] gap-6 rounded-2xl border border-[var(--hairline)] bg-[var(--card)] p-6 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_auto] md:items-center"
      variants={ENTER}
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.55, ease: 'easeOut', delay: reduce ? 0 : 0.1 }}
    >
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xl font-semibold tracking-[-0.02em]">{plan.name}</h3>
          {isCurrent && (
            <span className="rounded-full bg-[var(--strong)] px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[var(--ink)]">
              Current plan
            </span>
          )}
          {plan.availability !== 'active' && !isCurrent && (
            <span className="rounded-full bg-[var(--strong)] px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[var(--ink)]">
              Coming soon
            </span>
          )}
        </div>
        <p className="mt-2 text-sm leading-relaxed text-[var(--body)]">{desc}</p>
      </div>
      <ul className="flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-[var(--body)]">
        {features.filter(f => f.included).map((f, i) => (
          <li key={i} className="flex items-center gap-2">
            <Glyph kind="check" size={11} className="text-[var(--primary-text)]" />
            {f.text}
          </li>
        ))}
      </ul>
      <div className="md:w-44 md:justify-self-end">
        <PlanCta plan={plan} currentPlanCode={currentPlanCode} />
      </div>
    </motion.div>
  )
}

/**
 * Team-plan card: identical visual shape as PricingCard, with a
 * "/ team / month" period and a link CTA (team plans never open a modal).
 *
 * `team` is the viewer's existing membership, if any. A buyer who already has a
 * team is routed to that team's checkout instead of the create form — a team
 * plan can only be paid from a team that exists.
 */
function TeamPricingCard({
  plan,
  featured,
  index = 0,
  token,
  team,
}: {
  plan: TeamPlan
  featured?: boolean
  index?: number
  token?: string | null
  team?: { slug: string; role: 'admin' | 'member' } | null
}) {
  const reduce = useReducedMotion()
  const features: PricingFeature[] = (plan.benefits ?? []).filter(
    (b) => b && typeof b.text === 'string' && b.text.trim(),
  )
  const desc = plan.description?.trim() ?? ''
  const credits = plan.creditsPerPeriod > 0
    ? plan.creditsPerPeriod.toLocaleString('en-US')
    : null

  return (
    <motion.div
      className="relative w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)] xl:w-[calc(20%-0.8rem)]"
      variants={ENTER}
      initial={reduce ? false : 'hidden'}
      whileInView="show"
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.55, ease: 'easeOut', delay: reduce ? 0 : index * 0.07 }}
    >
      <article
        className={cn(
          'relative flex h-full flex-col rounded-2xl p-6',
          'transition-[transform,box-shadow,border-color] duration-300 ease-out',
          featured
            ? cn('z-10 bg-[var(--invert-bg)] text-[var(--invert-fg)] ring-2 ring-[var(--ink)] shadow-2xl lg:scale-[1.04] lg:hover:scale-[1.055]', styles.glowCard)
            : 'border border-[var(--hairline)] bg-[var(--card)] text-[var(--ink)] hover:-translate-y-1 hover:border-[var(--hairline-strong)] hover:shadow-[0_22px_44px_-26px_rgba(var(--sh),.55)]',
        )}
      >
        {featured && (
          <motion.span
            className="absolute -top-3 left-6 rounded-full bg-[var(--invert-fg)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--invert-bg)]"
            initial={reduce ? false : { opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ type: 'spring', stiffness: 380, damping: 24, delay: reduce ? 0 : index * 0.07 + 0.35 }}
          >
            Most popular
          </motion.span>
        )}

        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-semibold tracking-[-0.03em] xl:text-[2rem]">
            {formatPrice(plan.priceCents)}
          </span>
          <span
            className={cn(
              'ml-1 whitespace-nowrap text-sm',
              featured ? 'text-[var(--invert-muted)]' : 'text-[var(--muted)]',
            )}
          >
            / team / month
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <h3 className="text-2xl font-semibold tracking-[-0.02em]">{plan.name}</h3>
          {plan.availability !== 'active' && (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.07em]',
                featured
                  ? 'bg-[var(--invert-fg)] text-[var(--invert-bg)]'
                  : 'bg-[var(--strong)] text-[var(--ink)]',
              )}
            >
              Coming soon
            </span>
          )}
        </div>

        {credits && (
          <p
            className={cn(
              'mt-1 font-mono text-xs',
              featured ? 'text-[var(--invert-muted)]' : 'text-[var(--muted)]',
            )}
          >
            {credits} shared credits / month
          </p>
        )}

        <p
          className={cn(
            'mt-1.5 text-sm leading-relaxed',
            featured ? 'text-[var(--invert-muted)]' : 'text-[var(--muted)]',
          )}
        >
          {desc}
        </p>

        <IncludedList features={features} featured={featured} />

        <div className="mt-auto pt-6">
          <a
            href={teamPlanCtaHref(plan.code, { signedIn: Boolean(token), teamSlug: team?.slug })}
            className={cn(
              'inline-flex min-h-[46px] w-full items-center justify-center rounded-xl px-4 py-3',
              '!text-base !font-semibold',
              'transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-px',
              'hover:shadow-[0_16px_30px_-14px_rgba(var(--sh),.65)] active:translate-y-0 active:scale-[.99]',
              featured
                ? '!bg-[var(--invert-fg)] !text-[var(--invert-bg)] shadow-lg'
                : '!bg-[var(--ink)] !text-[var(--canvas)] shadow-lg',
            )}
          >
            {!token
              ? 'Get started'
              : team
                ? team.role === 'admin'
                  ? 'Buy for your team'
                  : 'View your team'
                : 'Create a team'}
          </a>
        </div>
      </article>
    </motion.div>
  )
}

/**
 * Fetch the public PAYG config. This is fully fault-isolated: ANY failure —
 * network error, non-ok status, non-JSON body (proxy/captive portal), or a
 * payload missing the fields we render — resolves to null, so the PAYG
 * section is simply hidden and the plans fetch is never affected.
 */
/**
 * The TEAM catalogue. Best-effort like PAYG and the model map: a failure only
 * hides the "For teams" section, never errors the pricing page.
 */
async function fetchTeamPlans(): Promise<TeamPlan[]> {
  try {
    const res = await fetch(apiUrl('/plans/team'), { cache: 'no-store' })
    if (!res.ok) return []
    const data = (await res.json()) as TeamPlan[]
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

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

/**
 * Fetch the per-plan hosted-model catalog from GET /plans/models. Fault-
 * isolated like fetchPaygInfo: any failure resolves to null and the row that
 * depends on it is hidden. Keep only non-empty `{ id, name }` entries, and
 * treat a body with no usable plan arrays as unavailable.
 */
async function fetchPlanModels(): Promise<PlanModels | null> {
  try {
    const res = await fetch(apiUrl('/plans/models'), { cache: 'no-store' })
    if (!res.ok) return null
    const body: unknown = await res.json()
    if (!body || typeof body !== 'object' || Array.isArray(body)) return null
    const out: PlanModels = {}
    for (const [code, list] of Object.entries(body as Record<string, unknown>)) {
      if (!Array.isArray(list)) continue
      out[code] = list
        .filter(
          (m): m is PlanModelRow =>
            !!m && typeof m.id === 'string' && m.id.trim() !== ''
              && typeof m.name === 'string' && m.name.trim() !== '',
        )
        // A plan may still list a model the admin has disabled. That cell would
        // advertise something nobody can call, so drop it like the /models page.
        .filter((m) => isModelAvailable(m))
    }
    return Object.values(out).some((list) => list.length > 0) ? out : null
  } catch {
    return null
  }
}

export default function PlansPage() {
  const { token } = useRayuToken()
  const [plans, setPlans] = useState<Plan[]>([])
  // TEAM tiers live in their own catalog and endpoint; empty is a normal state
  // (the section simply does not render), never an error.
  const [teamPlans, setTeamPlans] = useState<TeamPlan[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [retryCount, setRetry] = useState(0)
  // PAYG config; null = not loaded / endpoint unavailable → section hidden.
  const [payg, setPayg] = useState<PaygInfo | null>(null)
  // Hosted-model catalog; null = endpoint unavailable → comparison row hidden.
  const [planModels, setPlanModels] = useState<PlanModels | null>(null)
  // The plan whose checkout modal is open (null = closed).
  const [checkoutPlan, setCheckoutPlan] = useState<Plan | null>(null)
  // Promo code prefilled into checkout: captured from `?promo=` on a share link,
  // or the last code this browser entered.
  const [initialPromo, setInitialPromo] = useState('')
  // The plan this visitor already holds, so its card offers "Renew early".
  // Best-effort: the cards still work as new-plan purchases if this fails.
  const [currentPlanCode, setCurrentPlanCode] = useState<string | null>(null)
  // The team this visitor already belongs to, if any. It decides whether a team
  // plan CTA pays through that team or creates one first — a viewer who is
  // merely a member is routed to the team page, where only an admin can pay.
  const [myTeam, setMyTeam] = useState<{ slug: string; role: 'admin' | 'member' } | null>(null)
  // Toggle between personal and team views.
  const [showTeams, setShowTeams] = useState(false)

  useEffect(() => {
    if (!token) {
      setCurrentPlanCode(null)
      setMyTeam(null)
      return
    }
    const ac = new AbortController()
    // Clear the previous account's team before the new read lands, so a token
    // change can never point this account at somebody else's checkout.
    setMyTeam(null)
    billingApi
      .overview(token, ac.signal)
      .then((o) => setCurrentPlanCode(o.subscription.planCode))
      .catch(() => {
        /* best-effort: no badge/label rather than a broken pricing page */
      })
    // Whether a team already exists decides where a team plan CTA goes. Same
    // best-effort rule: a failed read just leaves the card offering the create
    // flow, which the create page then re-checks itself.
    fetch(apiUrl('/organizations/mine'), {
      headers: { Authorization: `Bearer ${token}` },
      signal: ac.signal,
    })
      .then(async (res) => (res.ok ? ((await res.json()) as TeamMembership[]) : []))
      .then((list) => {
        const m = list[0]
        setMyTeam(m ? { slug: m.organization.slug, role: m.role } : null)
      })
      .catch(() => {
        /* Abort or network failure: keep the CTA on the create flow. */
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
    setPlanModels(null)

    async function load() {
      try {
        // Only the plans fetch gates the render: the page renders as soon as
        // plans arrive. PAYG and the model catalog are loaded best-effort
        // afterwards — a failure or hang in either only hides its section/row
        // and must never block or error the whole pricing page.
        const plansRes = await fetch(apiUrl('/plans'), { cache: 'no-store' })
        if (!plansRes.ok) { if (!cancelled) setError(true); return }
        const data = (await plansRes.json()) as Plan[]
        if (!data.length) { if (!cancelled) setError(true); return }
        if (!cancelled) setPlans(sortPlans(data))
        void Promise.all([fetchPaygInfo(), fetchPlanModels(), fetchTeamPlans()]).then(
          ([info, models, teams]) => {
            if (cancelled) return
            setPayg(info)
            setPlanModels(models)
            setTeamPlans(teams)
          },
        )
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => { cancelled = true }
  }, [retryCount])

  // Self-serve plans share one grid; Enterprise (sales-led) gets its own row.
  const gridPlans = useMemo(() => ([
    plans.find(p => p.code === 'free'),
    plans.find(p => p.code === 'basic'),
    plans.find(p => p.code === 'pro'),
    plans.find(p => p.code === 'pro_plus'),
    plans.find(p => p.code === 'max'),
  ].filter(Boolean) as Plan[]), [plans])

  const enterprisePlan = useMemo(() => plans.find(p => p.code === 'enterprise') ?? null, [plans])

  // TEAM tiers come from their OWN endpoint (`GET /plans/team`), not from the
  // personal catalog, which deliberately does not contain them.
  const teamTiers = useMemo(() => purchasableTeamPlans(teamPlans), [teamPlans])

  // Feature the middle tier when there are 3+, otherwise the first.
  const teamFeaturedCode = useMemo(() => {
    if (teamTiers.length === 0) return null
    return teamTiers.length >= 3 ? teamTiers[1].code : teamTiers[0].code
  }, [teamTiers])

  // Feature Pro when it is listed; otherwise the second (or only) paid card.
  const featuredCode = useMemo(() => {
    const paid = gridPlans.filter(p => p.code !== 'free')
    return paid.find(p => p.code === FEATURED_CODE)?.code ?? paid[1]?.code ?? paid[0]?.code ?? null
  }, [gridPlans])

  const header = (
    <header className={`${styles.head} rv`}>
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-[640px]">
          <span className="label"><Glyph />Pricing</span>
          <h1 className="d-lg mt-4">Hosted credits, <em className="s">or</em> your own keys.</h1>
          <p className="lead mt-4">
            Plan credits pay for Rayu-hosted models and renew each billing period. Your own
            API keys work on every plan, including Free, and use no Rayu credits.
          </p>
        </div>
        {PROMO_DISCOUNT_PERCENT > 0 && (
          <div className="flex shrink-0 items-center gap-3 self-start rounded-full border border-[var(--hairline)] bg-[var(--card)] py-1.5 pl-1.5 pr-4">
            <span className="rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-semibold text-[var(--on-primary)]">
              Limited time
            </span>
            <span className="text-sm text-[var(--body)]">
              <strong className="font-semibold text-[var(--ink)]">{PROMO_DISCOUNT_PERCENT}% off</strong> every paid plan
            </span>
          </div>
        )}
      </div>
    </header>
  )

  if (loading) {
    return (
      <main className={`c ${styles.page}`}>
        {header}
        <p className={`small ${styles.loading}`} role="status">Loading plans…</p>
      </main>
    )
  }

  if (error) {
    return (
      <main className={`c ${styles.page}`}>
        {header}
        <div className={styles.state} role="alert">
          <h2 className="d-sm">Pricing could not load</h2>
          <p>Live plan information is unavailable right now. Please try again shortly.</p>
          <button type="button" onClick={() => setRetry(c => c + 1)} className="hbtn hbtn-white">Retry</button>
        </div>
      </main>
    )
  }

  return (
    <main className={`c ${styles.page}`}>
      {header}

      {/* Plans grid — Personal or Teams, switched by the pill toggle. */}
      <section className={`${styles.group} ${styles.first}`} aria-label="Plans">
        {/* Toggle pill: only shown when team tiers have loaded. */}
        {teamTiers.length > 0 && (
          <div className="mb-6 flex justify-center">
            <div className="inline-flex rounded-full border border-[var(--hairline)] bg-[var(--strong)] p-1 gap-0.5">
              <button
                type="button"
                onClick={() => setShowTeams(false)}
                className={cn(
                  'rounded-full px-5 py-1.5 text-sm font-medium transition-colors',
                  !showTeams
                    ? 'bg-[var(--ink)] text-[var(--canvas)] shadow-sm'
                    : 'text-[var(--muted)] hover:text-[var(--body)]',
                )}
              >
                Personal
              </button>
              <button
                type="button"
                onClick={() => setShowTeams(true)}
                className={cn(
                  'rounded-full px-5 py-1.5 text-sm font-medium transition-colors',
                  showTeams
                    ? 'bg-[var(--ink)] text-[var(--canvas)] shadow-sm'
                    : 'text-[var(--muted)] hover:text-[var(--body)]',
                )}
              >
                Teams
              </button>
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-[var(--hairline)] bg-gradient-to-b from-[var(--canvas-soft)] to-[var(--strong)] p-3 sm:p-4">
          <div className="flex flex-wrap justify-center gap-4">
            {!showTeams
              ? gridPlans.map((plan, index) => (
                  <PricingCard
                    key={plan.code}
                    plan={plan}
                    index={index}
                    featured={plan.code === featuredCode}
                    onCheckout={setCheckoutPlan}
                    currentPlanCode={currentPlanCode}
                  />
                ))
              : teamTiers.map((plan, index) => (
                  <TeamPricingCard
                    key={plan.code}
                    plan={plan}
                    index={index}
                    featured={plan.code === teamFeaturedCode}
                    token={token}
                    team={myTeam}
                  />
                ))}
          </div>
        </div>
        {!showTeams && enterprisePlan && <EnterpriseRow plan={enterprisePlan} currentPlanCode={currentPlanCode} />}
        {showTeams && (
          <p className="mt-3 text-center text-xs leading-5 text-[var(--muted)]">
            One shared credit pool per team. Members keep their personal plan too.{' '}
            Already have a team? Buy or change the plan from the team dashboard.
          </p>
        )}
      </section>

      {!showTeams && gridPlans.length > 1 && <CompareTable plans={gridPlans} featuredCode={featuredCode} planModels={planModels} />}

      {/* Pay As You Go — hidden entirely when disabled or the endpoint is down. */}
      {payg?.enabled && (
        <section className={styles.group}>
          <div className="sec-head rv">
            <span className="label"><Glyph kind="ring" />Pay as you go</span>
            <h2 className="d-lg">Top up <em className="s">on</em> demand.</h2>
          </div>
          <div className={`${styles.payg} rv`}>
            <div>
              <h3 className="t-md">Top-up credits</h3>
              <p>{payg.description?.trim() || PAYG_DEFAULT_DESC}</p>
            </div>
            <div className={styles.paygRate}>
              <span className={styles.big}>
                $1<small>= {payg.creditsPerDollar.toLocaleString()} credits</small>
              </span>
              {payg.minTopupCents > 0 && (
                <span className={styles.min}>
                  Minimum purchase <strong>{formatPrice(payg.minTopupCents)}</strong>
                </span>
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
      <p className={`small ${styles.note}`}>
        All plans include the Rayu CLI and VS Code extension. Credits are used only by
        Rayu-hosted models; paid plans also pace spending with a weekly budget and a
        5-hour window.{' '}
        <a href="/models">Browse models</a>{' · '}
        <a href="/docs">Read the docs</a>
      </p>
    </main>
  )
}
