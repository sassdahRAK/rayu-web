'use client'

import { useEffect, useState, useMemo, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { apiUrl } from '@/lib/config'
import {
  BILLING_INTERVAL_META,
  Plan,
  applyActivatedPlanCode,
  defaultAddonFeatures,
  enabledIntervalsForPlans,
  fetchEligiblePlans,
  formatPrice,
  intervalSavingsPercent,
  isAddonPlan,
  isContactSalesPlan,
  isPrivatePlan,
  monthlyEquivalentCents,
  normalizePlan,
  planBenefits,
  planPromo,
  planTier,
  planVisibleHostedModels,
  previousTier,
  purchasableTeamTiers,
  resolvePlanBillingOption,
  sortLadder,
  teamPlanCtaHref,
  type BillingInterval,
} from '@/lib/plans'
import BillingIntervalSwitcher from '@/components/BillingIntervalSwitcher'
import type { TeamMembership } from '@/lib/team'
import { isModelAvailable, type ModelAvailabilityFields } from '@/lib/modelAvailability'
import { activePlanCodesOf, billingApi } from '@/lib/billingApi'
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
  team:       'One shared credit pool for the whole team, with every Max feature.',
  team_plus:  'More shared credits for larger teams.',
  team_max:   'The largest team allowance, for company-wide use.',
  enterprise: 'Negotiated credits and limits for teams.',
}

// Fallback bullets, shown only when the API returns no benefits for a plan.
// Kept in line with public/docs/18-subscription-plans.md.
const PLAN_FEATURES: Record<string, PricingFeature[]> = {
  free: [
    { text: 'Your own API keys for 30+ providers',   included: true },
    { text: 'Full agent: files, shell, MCP, skills', included: true },
    { text: 'Rayu-hosted models',                    included: false },
    { text: 'Swarm workers and per-role models',      included: false },
    { text: 'Image and video generation',            included: false },
    { text: 'Telegram bot remote control',           included: false },
  ],
  basic: [
    { text: '15,000 hosted credits a month',         included: true },
    { text: 'No daily turn cap',                     included: true },
    { text: 'Your own API keys for 30+ providers',   included: true },
    { text: 'Swarm workers and per-role models',      included: true },
    { text: 'Image and video generation',            included: true },
    { text: 'Telegram bot remote control',           included: true },
    { text: 'API access',                            included: false },
  ],
  pro: [
    { text: '50,000 hosted credits a month',         included: true },
    { text: 'No daily turn cap',                     included: true },
    { text: 'API access for hosted models',          included: true },
    { text: 'Swarm workers and per-role models',      included: true },
    { text: 'Image and video generation',            included: true },
    { text: 'Telegram bot remote control',           included: true },
  ],
  pro_plus: [
    { text: '115,000 hosted credits a month',        included: true },
    { text: 'No daily turn cap',                     included: true },
    { text: 'API access for hosted models',          included: true },
    { text: 'Swarm workers and per-role models',      included: true },
    { text: 'Image and video generation',            included: true },
    { text: 'Telegram bot remote control',           included: true },
  ],
  max: [
    { text: '300,000 hosted credits a month',        included: true },
    { text: 'No daily turn cap',                     included: true },
    { text: 'API access for hosted models',          included: true },
    { text: 'Swarm workers and per-role models',      included: true },
    { text: 'Image and video generation',            included: true },
    { text: 'Telegram bot remote control',           included: true },
  ],
  team: [
    { text: 'Shared credit pool for every member',   included: true },
    { text: 'Unlimited seats',                       included: true },
    { text: 'Every Max feature, inherited',          included: true },
  ],
  team_plus: [
    { text: 'A larger shared credit pool',           included: true },
    { text: 'Unlimited seats',                       included: true },
    { text: 'Everything in Team, plus…',             included: true },
  ],
  team_max: [
    { text: 'The largest shared credit pool',        included: true },
    { text: 'Unlimited seats',                       included: true },
    { text: 'Everything in Team Plus, plus…',        included: true },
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
      {
        label: 'Plan type',
        cell: (p) => (isAddonPlan(p) ? 'Add-on (standalone or stackable)' : 'Base plan'),
      },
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
        // The allowed-model list (standard + public restricted models) is the source
        // of truth once loaded; falls back to restricted models or credits when the
        // catalog endpoint is unavailable.
        cell: (p, { planModels }) => {
          const models = planVisibleHostedModels(p, planModels)
          if (planModels || models.length > 0) return models.length > 0
          return creditsLabel(limitsOf(p).creditsPerPeriod) !== null
        },
      },
      {
        label: 'Hosted models',
        href: '/models',
        requires: 'planModels',
        rowClass: styles.modelsRow,
        // Names, not a count: includes standard models plus public requestable
        // restricted models granted directly by the plan (e.g. uncensored add-ons).
        cell: (p, { planModels }) => {
          const list = planVisibleHostedModels(p, planModels)
          if (!list.length) return false
          return (
            <ul className={styles.modelList}>
              {list.map((m) => <li key={m.id}>{m.name}</li>)}
            </ul>
          )
        },
      },
      { label: 'Swarm workers', cell: (p) => featureOn(p, 'collaborator_swarm') },
      { label: 'Model per role', cell: (p) => featureOn(p, 'subagent_model') },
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

function CompareTable({
  plans,
  featuredCode,
  planModels,
  billingInterval,
}: {
  plans: Plan[]
  featuredCode: string
  planModels: PlanModels | null
  billingInterval: BillingInterval
}) {
  const ctx: CompareCtx = { planModels }
  const hasAddons = plans.some(isAddonPlan)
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
              {plans.map((p) => {
                const { option } = resolvePlanBillingOption(p, billingInterval)
                const colCents =
                  option.priceCents > 0
                    ? option.interval === 'monthly'
                      ? (planPromo(p, 'monthly')?.priceCents ?? option.priceCents)
                      : monthlyEquivalentCents(option)
                    : p.priceCents
                return (
                  <th key={p.code} scope="col" className={p.code === featuredCode ? styles.featCol : undefined}>
                    <span className={styles.colName}>
                      {p.name}
                      {isAddonPlan(p) ? ' (Add-on)' : ''}
                    </span>
                    <span className={styles.colPrice}>{colCents === 0 ? '$0' : `${formatPrice(colCents)}/mo`}</span>
                  </th>
                )
              })}
            </tr>
          </thead>
          {COMPARE.map((g) => {
            // Rows whose data is still missing (e.g. the model catalog) are hidden entirely.
            // Only show the "Plan type" row when at least one Add-on plan is published.
            const rows = g.rows.filter(
              (r) =>
                (!r.requires || ctx[r.requires]) &&
                (r.label !== 'Plan type' || hasAddons),
            )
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

function safeCtaUrl(url: string | null | undefined): string | null {
  if (!url) return null
  const trimmed = url.trim()
  if (/^(https:\/\/|mailto:|\/(?!\/))/i.test(trimmed)) return trimmed
  return null
}

/** CTA state shared by the grid cards and the Enterprise/contact-sales row. */
function planCta(plan: Plan, activePlanCodes?: ReadonlySet<string> | null) {
  const tier = planTier(plan)
  const isFree = tier === 0 && !isAddonPlan(plan)
  const isSalesLed = isContactSalesPlan(plan)
  const isAvailable = plan.availability === 'active'
  const isCurrent = Boolean(activePlanCodes?.has(plan.code))
  const customUrl = safeCtaUrl(plan.ctaUrl)
  const customLabel = plan.ctaLabel?.trim() || null

  let ctaLabel = customLabel ?? 'Coming soon'
  let ctaHref: string | null = null
  let openCheckout = false
  if (isSalesLed) {
    ctaLabel = customLabel ?? 'Contact sales'
    ctaHref = customUrl ?? 'mailto:sales@rayu.dev?subject=Enterprise%20Plan%20Inquiry'
  } else if (isAvailable) {
    if (isFree) {
      ctaLabel = customLabel ?? 'Get started free'
      ctaHref = customUrl ?? '/dashboard'
    } else if (customUrl) {
      ctaLabel = customLabel ?? 'Get started'
      ctaHref = customUrl
    } else {
      ctaLabel = customLabel ?? (isAddonPlan(plan) ? 'Get add-on' : 'Get started')
      openCheckout = true
    }
  }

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
  const apiFeatures = planBenefits(plan)
  const features = apiFeatures.length
    ? apiFeatures
    : isAddonPlan(plan)
      ? defaultAddonFeatures(plan)
      : (PLAN_FEATURES[plan.code] ?? [])
  const desc = plan.description?.trim()
    ? plan.description
    : isAddonPlan(plan)
      ? 'Buy on its own (no paid base plan needed) or stack with any base plan.'
      : (PLAN_DESCRIPTIONS[plan.code] ?? '')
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
  activePlanCodes,
}: {
  plan: Plan
  featured?: boolean
  onCheckout?: (plan: Plan) => void
  activePlanCodes?: ReadonlySet<string> | null
}) {
  const { ctaLabel, ctaHref, openCheckout } = planCta(plan, activePlanCodes)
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

/**
 * One card for EVERY tier — personal and team alike.
 *
 * A team tier only changes three things: the period reads "/ team / month",
 * its CTA opens team checkout instead of the personal modal, and the credits
 * line says the pool is shared. Everything else (shape, entrance, inherited
 * line, included list) is the same component, so the ladder cannot drift apart
 * into two visual languages again.
 */
function PricingCard({
  plan,
  featured,
  index = 0,
  billingInterval = 'monthly',
  onCheckout,
  activePlanCodes,
  token,
  previous,
  team,
  wideCard = false,
}: {
  plan: Plan
  featured?: boolean
  /** Position in the grid, used to stagger the entrance. */
  index?: number
  /** Active billing cycle selected on the pricing page. */
  billingInterval?: BillingInterval
  /** Paid plans open the checkout modal in place instead of redirecting to /billing. */
  onCheckout?: (plan: Plan) => void
  /** All active personal plan codes (Base + live Add-ons) held by this visitor. */
  activePlanCodes?: ReadonlySet<string> | null
  /** Signed-in buyers create/download a team; visitors sign up first. */
  token?: string | null
  /** The tier below this one; its name heads the inherited line. */
  previous?: Plan | null
  /**
   * The viewer's existing membership, if any. A team plan can only be paid FROM
   * a team that exists, so a buyer who already has one is routed to that team's
   * checkout instead of the create form.
   */
  team?: { slug: string; role: 'admin' | 'member' } | null
  /** Roomier card width for smaller grids (e.g. Add-ons / Teams with 1–3 cards). */
  wideCard?: boolean
}) {
  const reduce = useReducedMotion()
  const isAddon = isAddonPlan(plan)
  const isFree = planTier(plan) === 0 && !isAddon
  const isSalesLed = isContactSalesPlan(plan)
  const isTeam = plan.isTeamPlan
  const isCustom = isPrivatePlan(plan)
  const restrictedModels = plan.restrictedModels ?? []
  const { option: billingOption, fallbackToMonthly } = resolvePlanBillingOption(
    plan,
    billingInterval,
  )
  const activeInterval = billingOption.interval
  const intervalMeta = BILLING_INTERVAL_META[activeInterval]
  const multiMonthSavings = intervalSavingsPercent(plan, billingOption)
  const effectiveMonthlyCents =
    activeInterval === 'monthly'
      ? billingOption.priceCents
      : monthlyEquivalentCents(billingOption)
  // Promo badges are a monthly personal-plan treatment; multi-month cycles show real cycle savings.
  const promo =
    isTeam || isSalesLed || activeInterval !== 'monthly'
      ? null
      : planPromo(plan, activeInterval)
  const { isCurrent } = planCta(plan, activePlanCodes)
  const { features, desc } = planCopy(plan)
  const credits = creditsLabel(limitsOf(plan).creditsPerPeriod)
  const priceLabel = isSalesLed
    ? 'Custom'
    : formatPrice(promo ? promo.priceCents : effectiveMonthlyCents)
  const period = isSalesLed
    ? null
    : isTeam
      ? '/ team / month'
      : isFree
        ? 'forever'
        : '/ month'
  const topBadge = plan.badgeText?.trim() || (featured ? 'Most popular' : null)

  return (
    <motion.div
      className={cn(
        'relative w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.667rem)]',
        wideCard ? 'xl:max-w-[340px]' : 'xl:w-[calc(20%-0.8rem)]',
      )}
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
        {topBadge && (
          <motion.span
            className={cn(
              'absolute -top-3 left-6 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em]',
              featured
                ? 'bg-[var(--invert-fg)] text-[var(--invert-bg)]'
                : 'bg-[var(--ink)] text-[var(--canvas)]',
            )}
            initial={reduce ? false : { opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ type: 'spring', stiffness: 380, damping: 24, delay: reduce ? 0 : index * 0.07 + 0.35 }}
          >
            {topBadge}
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

        {!isSalesLed && !isFree && activeInterval !== 'monthly' && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className={featured ? 'text-[var(--invert-muted)]' : 'text-[var(--muted)]'}>
              Billed {formatPrice(billingOption.priceCents)} {intervalMeta.suffix}
            </span>
            {multiMonthSavings > 0 && (
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 font-semibold',
                  featured
                    ? 'bg-[var(--primary)] text-[var(--on-primary-button)]'
                    : 'bg-[var(--primary-tint)] text-[var(--primary-text)]',
                )}
              >
                Save {multiMonthSavings}%
              </span>
            )}
          </div>
        )}

        {!isSalesLed && !isFree && fallbackToMonthly && (
          <div
            className={cn(
              'mt-1.5 text-[11px] font-mono',
              featured ? 'text-[var(--invert-muted)]' : 'text-[var(--muted)]',
            )}
          >
            Monthly billing only
          </div>
        )}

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
                  ? 'bg-[var(--primary)] text-[var(--on-primary-button)]'
                  : 'bg-[var(--primary-tint)] text-[var(--primary-text)]',
              )}
            >
              Save {promo.percent}%
            </span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <h3 className="text-2xl font-semibold tracking-[-0.02em]">{plan.name}</h3>
          {isAddon && (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.07em]',
                featured
                  ? 'bg-[var(--primary)] text-[var(--on-primary-button)]'
                  : 'bg-[var(--primary-tint)] text-[var(--primary-text)]',
              )}
            >
              Add-on
            </span>
          )}
          {isCustom && (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.07em]',
                featured
                  ? 'bg-[var(--primary)] text-[var(--on-primary-button)]'
                  : 'bg-[var(--primary-tint)] text-[var(--primary-text)]',
              )}
            >
              Custom plan
            </span>
          )}
          {isCurrent && (
            <span
              className={cn(
                'rounded-full px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.07em]',
                featured
                  ? 'bg-[var(--invert-fg)] text-[var(--invert-bg)]'
                  : 'bg-[var(--strong)] text-[var(--ink)]',
              )}
            >
              {isAddon ? 'Active add-on' : 'Current plan'}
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

        {isTeam && credits && (
          <p
            className={cn(
              'mt-1 font-mono text-xs',
              featured ? 'text-[var(--invert-muted)]' : 'text-[var(--muted)]',
            )}
          >
            {credits} shared credits / 30 days
          </p>
        )}

        {isAddon && (
          <p
            className={cn(
              'mt-1 font-mono text-xs',
              featured ? 'text-[var(--invert-muted)]' : 'text-[var(--muted)]',
            )}
          >
            {credits
              ? `${credits} dedicated credits / 30 days · Standalone or stackable`
              : 'Standalone or stackable with any base plan'}
          </p>
        )}

        {restrictedModels.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {restrictedModels.map((rm) => (
              <span
                key={rm.id}
                className={cn(
                  'rounded-full border px-2 py-0.5 font-mono text-[10.5px]',
                  featured
                    ? 'border-[var(--hairline)] text-[var(--invert-fg)]'
                    : 'border-[var(--hairline-strong)] bg-[var(--canvas-soft)] text-[var(--ink)]',
                )}
              >
                {rm.name}
              </span>
            ))}
          </div>
        )}

        {/* Inheritance, stated the way the ladder works: this tier builds on the
            one immediately below it (only when inheritLowerTier is enabled). */}
        {previous && (
          <p
            className={cn(
              'mt-4 text-sm leading-snug',
              featured ? 'text-[var(--invert-muted)]' : 'text-[var(--body)]',
            )}
          >
            Everything in{' '}
            <strong className={featured ? 'text-[var(--invert-fg)]' : 'text-[var(--ink)]'}>
              {previous.name}
            </strong>
            , plus…
          </p>
        )}

        <IncludedList features={features} featured={featured} />

        <div className="mt-auto pt-6">
          {isTeam && !isSalesLed && plan.availability === 'active' && !safeCtaUrl(plan.ctaUrl) ? (
            <a
              href={teamPlanCtaHref(plan.code, {
                signedIn: Boolean(token),
                teamSlug: team?.slug,
                interval: activeInterval,
              })}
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
              {plan.ctaLabel?.trim() ||
                (!token
                  ? 'Get started'
                  : team
                    ? team.role === 'admin'
                      ? 'Buy for your team'
                      : 'View your team'
                    : 'Create a team')}
            </a>
          ) : (
            <PlanCta
              plan={plan}
              featured={featured}
              onCheckout={onCheckout}
              activePlanCodes={activePlanCodes}
            />
          )}
        </div>
      </article>
    </motion.div>
  )
}

function EnterpriseRow({
  plan,
  activePlanCodes,
}: {
  plan: Plan
  activePlanCodes?: ReadonlySet<string> | null
}) {
  const reduce = useReducedMotion()
  const { features, desc } = planCopy(plan)
  const { isCurrent } = planCta(plan, activePlanCodes)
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
        <PlanCta plan={plan} activePlanCodes={activePlanCodes} />
      </div>
    </motion.div>
  )
}

/**
 * Fallback TEAM catalogue for a backend that predates the unified catalog.
 *
 * The primary source is `GET /plans`, which returns every non-retired plan —
 * personal and team — with `tier`. Older servers do not, so this endpoint stays
 * as a best-effort second read and is normalized into the same `Plan` type.
 */
async function fetchTeamPlans(): Promise<Plan[]> {
  try {
    const res = await fetch(apiUrl('/plans/team'), { cache: 'no-store' })
    if (!res.ok) return []
    const data: unknown = await res.json()
    return Array.isArray(data)
      ? data
          .map((row) => normalizePlan(row, true))
          .filter((p): p is Plan => p != null)
      : []
  } catch {
    return []
  }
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
  // Fallback TEAM tiers from `GET /plans/team`, used only when `GET /plans`
  // does not carry them (an older backend). Empty is a normal state.
  const [fallbackTeamTiers, setFallbackTeamTiers] = useState<Plan[]>([])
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
  // All personal plans this visitor currently holds (Base + active Add-ons),
  // so every active card displays its live badge and offers "Renew early".
  const [activePlanCodes, setActivePlanCodes] = useState<Set<string>>(() => new Set())
  // The team this visitor already belongs to, if any. It decides whether a team
  // plan CTA pays through that team or creates one first — a viewer who is
  // merely a member is routed to the team page, where only an admin can pay.
  const [myTeam, setMyTeam] = useState<{ slug: string; role: 'admin' | 'member' } | null>(null)
  // Toggle between Personal, Add-ons, and Teams views (first-class tabs).
  const [audienceTab, setAudienceTab] = useState<'personal' | 'addons' | 'teams'>('personal')
  // Selected billing cycle (1m / 3m / 6m / 12m).
  const [billingInterval, setBillingInterval] = useState<BillingInterval>('monthly')

  useEffect(() => {
    if (!token) {
      setActivePlanCodes(new Set())
      setMyTeam(null)
      return
    }
    const ac = new AbortController()
    // Clear the previous account's team before the new read lands, so a token
    // change can never point this account at somebody else's checkout.
    setMyTeam(null)
    billingApi
      .overview(token, ac.signal)
      .then((o) => setActivePlanCodes(activePlanCodesOf(o)))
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
    const params = new URLSearchParams(window.location.search)
    const fromUrl = params.get('promo')?.trim() ?? ''
    const tabParam = params.get('tab')?.trim().toLowerCase() ?? ''
    if (tabParam === 'addons' || tabParam === 'addon') setAudienceTab('addons')
    else if (tabParam === 'teams' || tabParam === 'team') setAudienceTab('teams')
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
    setError(false)
    // Only show full-page loading skeleton on first load or explicit retry —
    // when `token` resolves after public plans have rendered, upgrade in place
    // without flashing back to "Loading plans…".
    setLoading((prev) => prev || plans.length === 0)

    async function load() {
      try {
        // Fetch plans visible to this visitor (`GET /me/plans` when signed in so
        // assigned private custom plans appear, falling back to `GET /plans`).
        const data = await fetchEligiblePlans(token)
        if (!data.length) { if (!cancelled) setError(true); return }
        if (!cancelled) setPlans(sortLadder(data))
        void Promise.all([fetchPaygInfo(), fetchPlanModels(), fetchTeamPlans()]).then(
          ([info, models, teams]) => {
            if (cancelled) return
            setPayg(info)
            setPlanModels(models)
            setFallbackTeamTiers(teams)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryCount, token])

  // Public self-serve personal plans share the main grid; contact-sales plans
  // get their own banner row(s); assigned private custom plans get a dedicated
  // exclusive section for signed-in recipients.
  const privatePlans = useMemo(
    () => sortLadder(plans.filter((p) => isPrivatePlan(p) && p.availability === 'active')),
    [plans],
  )

  const gridPlans = useMemo(
    () =>
      sortLadder(
        plans.filter(
          (p) => !isPrivatePlan(p) && !p.isTeamPlan && !isContactSalesPlan(p) && !isAddonPlan(p),
        ),
      ),
    [plans],
  )

  const addonPlans = useMemo(
    () =>
      sortLadder(
        plans.filter(
          (p) => !isPrivatePlan(p) && !p.isTeamPlan && !isContactSalesPlan(p) && isAddonPlan(p),
        ),
      ),
    [plans],
  )

  // Personal pricing grid displays both Base plans and published Add-on plans
  // together so visitors who want ONLY an Add-on (e.g. uncensored models) OR a
  // Base + Add-on combination see every option immediately in the main grid.
  const personalGridPlans = useMemo(
    () => [...gridPlans, ...addonPlans],
    [gridPlans, addonPlans],
  )

  const contactSalesPlans = useMemo(
    () =>
      sortLadder(
        plans.filter((p) => !isPrivatePlan(p) && isContactSalesPlan(p)),
      ),
    [plans],
  )

  // Team tiers ride the same catalog when the backend sends them; the legacy
  // team-only endpoint is only a fallback so the page still works against an
  // older backend.
  const teamTiers = useMemo(() => {
    const catalog = purchasableTeamTiers(plans.filter((p) => !isPrivatePlan(p)))
    return catalog.length ? catalog : purchasableTeamTiers(fallbackTeamTiers)
  }, [plans, fallbackTeamTiers])

  // Respect admin `isFeatured` flag; fall back to middle tier when unset.
  const teamFeaturedCode = useMemo(() => {
    if (teamTiers.length === 0) return null
    const explicit = teamTiers.find((p) => p.isFeatured)
    if (explicit) return explicit.code
    return teamTiers.length >= 3 ? teamTiers[1].code : teamTiers[0].code
  }, [teamTiers])

  // Respect admin `isFeatured` flag; fall back to Pro / second paid card when unset.
  const featuredCode = useMemo(() => {
    const paid = gridPlans.filter((p) => planTier(p) > 0)
    const explicit = paid.find((p) => p.isFeatured)
    if (explicit) return explicit.code
    return paid.find((p) => p.code === FEATURED_CODE)?.code ?? paid[1]?.code ?? paid[0]?.code ?? null
  }, [gridPlans])

  // Headline promo banner: only shown when at least one public personal plan (Base or Add-on) has a display discount.
  const maxHeadlineDiscount = useMemo(() => {
    let max = 0
    for (const p of personalGridPlans) {
      const promo = planPromo(p, 'monthly')
      if (promo && promo.percent > max) max = promo.percent
    }
    return max
  }, [personalGridPlans])

  // Keep the active tab valid when a category has no published plans.
  const effectiveTab: 'personal' | 'addons' | 'teams' =
    audienceTab === 'addons' && addonPlans.length === 0
      ? 'personal'
      : audienceTab === 'teams' && teamTiers.length === 0
        ? 'personal'
        : audienceTab

  const activeTabPlans = useMemo(
    () =>
      effectiveTab === 'teams'
        ? teamTiers
        : effectiveTab === 'addons'
          ? addonPlans
          : personalGridPlans,
    [effectiveTab, teamTiers, addonPlans, personalGridPlans],
  )

  // Keep the active tab's effective billing interval valid even when Personal,
  // Add-ons, and Teams expose different sets of enabled billing cycles.
  const activeTabInterval: BillingInterval = useMemo(() => {
    const available = enabledIntervalsForPlans(activeTabPlans)
    return available.includes(billingInterval) ? billingInterval : available[0]
  }, [activeTabPlans, billingInterval])

  const privateTabInterval: BillingInterval = useMemo(() => {
    const available = enabledIntervalsForPlans(privatePlans)
    return available.includes(billingInterval) ? billingInterval : available[0]
  }, [privatePlans, billingInterval])

  const header = (
    <header className={`${styles.head} rv`}>
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-[640px]">
          <span className="label"><Glyph />Pricing</span>
          <h1 className="d-lg mt-4">Hosted credits, <em className="s">or</em> your own keys.</h1>
          <p className="lead mt-4">
            Plan credits pay for Rayu-hosted models and renew every 30 days. Your own
            API keys work on every plan, including Free, and use no Rayu credits.
          </p>
        </div>
        {maxHeadlineDiscount > 0 && (
          <div className="flex shrink-0 items-center gap-3 self-start rounded-full border border-[var(--hairline)] bg-[var(--card)] py-1.5 pl-1.5 pr-4">
            <span className="rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-semibold text-[var(--on-primary)]">
              Limited time
            </span>
            <span className="text-sm text-[var(--body)]">
              Up to <strong className="font-semibold text-[var(--ink)]">{maxHeadlineDiscount}% off</strong> paid plans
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

      {/* Plans grid — Personal, Add-ons, or Teams, switched by the pill toggle. */}
      <section className={`${styles.group} ${styles.first}`} aria-label="Plans">
        {/* Audience toggle + multi-cycle billing switcher */}
        <div className="mb-6 flex flex-wrap items-center justify-center gap-3">
          {(addonPlans.length > 0 || teamTiers.length > 0) && (
            <div className="inline-flex rounded-full border border-[var(--hairline)] bg-[var(--strong)] p-1 gap-0.5">
              <button
                type="button"
                onClick={() => setAudienceTab('personal')}
                className={cn(
                  'rounded-full px-5 py-1.5 text-sm font-medium transition-colors',
                  effectiveTab === 'personal'
                    ? 'bg-[var(--ink)] text-[var(--canvas)] shadow-sm'
                    : 'text-[var(--muted)] hover:text-[var(--body)]',
                )}
              >
                Personal
              </button>
              {addonPlans.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAudienceTab('addons')}
                  className={cn(
                    'rounded-full px-5 py-1.5 text-sm font-medium transition-colors',
                    effectiveTab === 'addons'
                      ? 'bg-[var(--ink)] text-[var(--canvas)] shadow-sm'
                      : 'text-[var(--muted)] hover:text-[var(--body)]',
                  )}
                >
                  Add-ons
                </button>
              )}
              {teamTiers.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAudienceTab('teams')}
                  className={cn(
                    'rounded-full px-5 py-1.5 text-sm font-medium transition-colors',
                    effectiveTab === 'teams'
                      ? 'bg-[var(--ink)] text-[var(--canvas)] shadow-sm'
                      : 'text-[var(--muted)] hover:text-[var(--body)]',
                  )}
                >
                  Teams
                </button>
              )}
            </div>
          )}

          <BillingIntervalSwitcher
            plans={activeTabPlans}
            value={activeTabInterval}
            onChange={setBillingInterval}
            variant="public"
          />
        </div>

        <div className="rounded-2xl border border-[var(--hairline)] bg-gradient-to-b from-[var(--canvas-soft)] to-[var(--strong)] p-3 sm:p-4">
          <div className="flex flex-wrap justify-center gap-4">
            {effectiveTab === 'personal' &&
              gridPlans.map((plan, index) => (
                <PricingCard
                  key={plan.code}
                  plan={plan}
                  index={index}
                  billingInterval={activeTabInterval}
                  featured={plan.code === featuredCode}
                  onCheckout={setCheckoutPlan}
                  activePlanCodes={activePlanCodes}
                  previous={previousTier(plan, plans)}
                  wideCard={gridPlans.length <= 3}
                />
              ))}
            {effectiveTab === 'addons' &&
              addonPlans.map((plan, index) => (
                <PricingCard
                  key={plan.code}
                  plan={plan}
                  index={index}
                  billingInterval={activeTabInterval}
                  featured={plan.isFeatured}
                  onCheckout={setCheckoutPlan}
                  activePlanCodes={activePlanCodes}
                  previous={null}
                  wideCard={addonPlans.length <= 3}
                />
              ))}
            {effectiveTab === 'teams' &&
              teamTiers.map((plan, index) => (
                <PricingCard
                  key={plan.code}
                  plan={plan}
                  index={index}
                  billingInterval={activeTabInterval}
                  featured={plan.code === teamFeaturedCode}
                  token={token}
                  team={myTeam}
                  previous={previousTier(plan, plans)}
                  wideCard={teamTiers.length <= 3}
                />
              ))}
          </div>
        </div>

        {/* On the Personal tab, also surface published Add-on plans right below
            Base plans so visitors can immediately buy an Add-on standalone OR
            pair Base + Add-on without having to hunt for another tab. */}
        {effectiveTab === 'personal' && addonPlans.length > 0 && (
          <div className="mt-8 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3 px-1">
              <div>
                <span className="label"><Glyph kind="ring" />Add-on plans</span>
                <h2 className="d-sm mt-2">Buy standalone, or stack with any Base plan.</h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Need only uncensored or specialized models? Buy an Add-on on its own with no paid base plan required, or combine both — each keeps its own dedicated monthly credit pool.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAudienceTab('addons')}
                className="text-sm font-medium text-[var(--primary-text)] hover:underline whitespace-nowrap"
              >
                View Add-ons only →
              </button>
            </div>
            <div className="rounded-2xl border border-[var(--hairline)] bg-gradient-to-b from-[var(--canvas-soft)] to-[var(--strong)] p-3 sm:p-4">
              <div className="flex flex-wrap justify-center gap-4">
                {addonPlans.map((plan, index) => (
                  <PricingCard
                    key={plan.code}
                    plan={plan}
                    index={index}
                    billingInterval={activeTabInterval}
                    featured={plan.isFeatured}
                    onCheckout={setCheckoutPlan}
                    activePlanCodes={activePlanCodes}
                    previous={null}
                    wideCard={addonPlans.length <= 3}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {effectiveTab === 'addons' && (
          <p className="mt-3 text-center text-xs leading-5 text-[var(--muted)]">
            <strong className="font-semibold text-[var(--ink)]">Standalone or stackable:</strong>{' '}
            Buy any Add-on plan on its own with no paid base plan required, or combine it with any Personal Base or Team plan — each keeps its own dedicated monthly credit pool.
          </p>
        )}
        {activeTabInterval !== 'monthly' && (
          <p className="mt-3 text-center text-xs leading-5 text-[var(--muted)]">
            Multi-month plans lock in your discounted rate for the full term while refreshing your credit allowance every 30 days.
          </p>
        )}
        {effectiveTab !== 'addons' &&
          contactSalesPlans
            .filter((p) => (effectiveTab === 'teams' ? p.isTeamPlan : !p.isTeamPlan))
            .map((p) => (
              <EnterpriseRow key={p.code} plan={p} activePlanCodes={activePlanCodes} />
            ))}
        {effectiveTab === 'teams' && (
          <p className="mt-3 text-center text-xs leading-5 text-[var(--muted)]">
            One shared credit pool per team. Members keep their personal plan too.{' '}
            Already have a team? Buy or change the plan from the team dashboard.
          </p>
        )}
      </section>

      {/* Assigned Private / Custom Plans for the signed-in account */}
      {privatePlans.length > 0 && (
        <section className={styles.group} aria-labelledby="custom-plans-heading">
          <div className="sec-head rv">
            <span className="label"><Glyph kind="ring" />Exclusive</span>
            <h2 id="custom-plans-heading" className="d-lg">Custom plans for <em className="s">your</em> account.</h2>
          </div>
          <div className="mb-4 flex justify-center">
            <BillingIntervalSwitcher
              plans={privatePlans}
              value={privateTabInterval}
              onChange={setBillingInterval}
              variant="public"
            />
          </div>
          <div className="rounded-2xl border border-[var(--hairline)] bg-gradient-to-b from-[var(--canvas-soft)] to-[var(--strong)] p-3 sm:p-4">
            <div className="flex flex-wrap justify-center gap-4">
              {privatePlans.map((plan, index) => (
                <PricingCard
                  key={plan.code}
                  plan={plan}
                  index={index}
                  billingInterval={privateTabInterval}
                  featured={plan.isFeatured}
                  onCheckout={plan.isTeamPlan ? undefined : setCheckoutPlan}
                  activePlanCodes={activePlanCodes}
                  token={token}
                  team={myTeam}
                  previous={null}
                  wideCard={privatePlans.length <= 3}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {effectiveTab === 'personal' && personalGridPlans.length > 1 && (
        <CompareTable
          plans={personalGridPlans}
          featuredCode={featuredCode ?? ''}
          planModels={planModels}
          billingInterval={activeTabInterval}
        />
      )}

      {effectiveTab === 'addons' && addonPlans.length > 0 && (
        <CompareTable
          plans={addonPlans}
          featuredCode={addonPlans.find((p) => p.isFeatured)?.code ?? ''}
          planModels={planModels}
          billingInterval={activeTabInterval}
        />
      )}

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
          key={checkoutPlan.code}
          plan={checkoutPlan}
          initialInterval={isPrivatePlan(checkoutPlan) ? privateTabInterval : activeTabInterval}
          onClose={() => setCheckoutPlan(null)}
          initialPromo={initialPromo}
          companionPlans={
            isAddonPlan(checkoutPlan)
              ? gridPlans.filter((p) => p.availability === 'active' && planTier(p) > 0 && !activePlanCodes.has(p.code))
              : addonPlans.filter((p) => p.availability === 'active' && !activePlanCodes.has(p.code))
          }
          onSelectPlan={(nextPlan) => setCheckoutPlan(nextPlan)}
          onActivated={(activatedCode) => {
            setActivePlanCodes((prev) => applyActivatedPlanCode(prev, activatedCode, plans))
            if (token) {
              billingApi
                .overview(token)
                .then((o) => setActivePlanCodes(activePlanCodesOf(o)))
                .catch(() => {
                  /* keep optimistic slot-aware state on transient network error */
                })
            }
          }}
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
