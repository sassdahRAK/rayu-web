'use client'

import {
  useEffect,
  useState,
  useMemo,
  useRef,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { apiUrl } from '@/lib/config'
import {
  BILLING_INTERVAL_META,
  DEFAULT_ADDON_PLAN_DESCRIPTION,
  DEFAULT_ADDON_SECTION_DESCRIPTION,
  Plan,
  PLANS_BILLING_HISTORY_HREF,
  PLANS_CREDITS_HREF,
  PLANS_MANAGE_HREF,
  applyActivatedPlanCode,
  defaultAddonFeatures,
  enabledIntervalsForPlans,
  fetchEligiblePlans,
  fetchPublicPlanSettings,
  formatPrice,
  freePlanCtaHref,
  hasPlansCheckoutIntentParams,
  intervalSavingsPercent,
  isAddonPlan,
  isContactSalesPlan,
  isPrivatePlan,
  monthlyEquivalentCents,
  normalizePlan,
  parsePlansCheckoutIntent,
  planBenefits,
  planPromo,
  planTier,
  planVisibleHostedModels,
  previousTier,
  purchasableTeamTiers,
  resolvePlansCheckoutIntent,
  resolvePlanBillingOption,
  sortLadder,
  teamPlanCtaHref,
  withoutPlansCheckoutIntent,
  type BillingInterval,
  type PlanCheckoutIntent,
  type PublicPaygInfo,
} from '@/lib/plans'
import PlansIntervalToggle from './PlansIntervalToggle'
import type { TeamMembership } from '@/lib/team'
import { isModelAvailable, type ModelAvailabilityFields } from '@/lib/modelAvailability'
import { activePlanCodesOf, billingApi, type BillingOverview } from '@/lib/billingApi'
import { useRayuToken } from '@/lib/useRayuToken'
import Glyph from '../_home/Glyph'
import { useRelayLang } from '../components/relayLang'
import PlanCheckoutModal from './PlanCheckoutModal'
import { planTextKm } from './planTextKm'
import styles from './plans.module.css'

interface PricingFeature {
  text: string
  included: boolean
}

/** Shown when the admin has not set a PAYG blurb. */
const PAYG_DEFAULT_DESC = 'Top up credits any time and pay only for what you use.'

const INTERVAL_SUFFIX_KM: Record<BillingInterval, string> = {
  monthly: '/ ខែ',
  quarterly: '/ 3 ខែ',
  semiannual: '/ 6 ខែ',
  yearly: '/ ឆ្នាំ',
}

/**
 * Ambient loops only animate while their element is on screen, motion is
 * allowed and the tab is visible. CSS keeps the loop paused by default, so
 * SSR, no-JS and reduced motion all render a clean still frame.
 */
function useAmbientLive<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const [live, setLive] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    let observer: IntersectionObserver | null = null

    const sync = () => setLive(visible && !document.hidden && !motion.matches)

    if (typeof IntersectionObserver === 'undefined') {
      visible = true
      sync()
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting)
          sync()
        },
        { threshold: 0.08 },
      )
      observer.observe(node)
    }

    motion.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer?.disconnect()
      motion.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  return [ref, live] as const
}

/** Cursor spotlight: stores pointer coordinates as CSS custom properties. */
function spotOn(event: ReactPointerEvent<HTMLElement>) {
  if (event.pointerType === 'touch') return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const el = event.currentTarget
  const rect = el.getBoundingClientRect()
  el.style.setProperty('--mx', `${event.clientX - rect.left}px`)
  el.style.setProperty('--my', `${event.clientY - rect.top}px`)
}

function priceText(cents: number, km: boolean): string {
  const label = formatPrice(cents)
  return km && label === 'Free' ? 'ឥតគិតថ្លៃ' : label
}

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
  labelKm: string
  /** Row label links here when set. */
  href?: string
  /** Hide the row entirely until this data is loaded (undefined = always show). */
  requires?: keyof CompareCtx
  /** Extra class on the row, for rows that need their own spacing. */
  rowClass?: string
  cell: (p: Plan, ctx: CompareCtx, km: boolean) => Cell
}
const COMPARE: { group: string; groupKm: string; rows: CompareRow[] }[] = [
  {
    group: 'Usage',
    groupKm: 'ការប្រើប្រាស់',
    rows: [
      {
        label: 'Plan type',
        labelKm: 'ប្រភេទកញ្ចប់តម្លៃ',
        cell: (p, _ctx, km) => (isAddonPlan(p)
          ? (km ? 'កញ្ចប់បន្ថែម (ដាច់ដោយឡែក ឬបញ្ចូលគ្នាបាន)' : 'Add-on (standalone or stackable)')
          : (km ? 'កញ្ចប់មូលដ្ឋាន' : 'Base plan')),
      },
      { label: 'Hosted credits a month', labelKm: 'ឥណទានម៉ូដែលបង្ហោះក្នុងមួយខែ', cell: (p) => creditsLabel(limitsOf(p).creditsPerPeriod) ?? false },
      { label: 'Weekly budget', labelKm: 'ថវិកាប្រចាំសប្តាហ៍', cell: (p) => creditsLabel(limitsOf(p).creditsPerWeek) ?? false },
      {
        label: 'Daily turns',
        labelKm: 'វេនប្រចាំថ្ងៃ',
        cell: (p, _ctx, km) => {
          const n = limitsOf(p).maxDailyTurns
          if (n == null || n <= 0) return km ? 'គ្មានដែនកំណត់' : 'No cap'
          return km ? `${n.toLocaleString('en-US')} ក្នុងមួយថ្ងៃ` : `${n.toLocaleString('en-US')} a day`
        },
      },
      { label: 'Top-up credits', labelKm: 'ឥណទានបន្ថែម', cell: (p) => limitsOf(p).topUpEnabled === true },
      // Absent means the plan did not turn BYOK off (see public/docs/18-subscription-plans.md):
      // only an explicit false excludes it.
      { label: 'Your own API keys (BYOK)', labelKm: 'កូនសោ API ផ្ទាល់ខ្លួន (BYOK)', cell: (p) => limitsOf(p).bringYourOwnKey !== false },
    ],
  },
  {
    group: 'Agent features',
    groupKm: 'មុខងារភ្នាក់ងារ',
    rows: [
      {
        label: 'Rayu-hosted models',
        labelKm: 'ម៉ូដែលដែល Rayu បង្ហោះ',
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
        labelKm: 'ម៉ូដែលបង្ហោះ',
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
      { label: 'Swarm workers', labelKm: 'កម្មករ Swarm', cell: (p) => featureOn(p, 'collaborator_swarm') },
      { label: 'Model per role', labelKm: 'ម៉ូដែលតាមតួនាទី', cell: (p) => featureOn(p, 'subagent_model') },
      { label: 'Image and video generation', labelKm: 'ការបង្កើតរូបភាព និងវីដេអូ', cell: (p) => featureOn(p, 'image_generation') && featureOn(p, 'video_generation') },
      { label: 'Telegram bot', labelKm: 'បុត Telegram', cell: (p) => featureOn(p, 'telegram') },
      { label: 'Multiple keys with failover', labelKm: 'កូនសោច្រើនជាមួយការប្តូរបម្រុង', cell: (p) => featureOn(p, 'multi_api_keys') },
    ],
  },
  {
    group: 'Developer',
    groupKm: 'អ្នកអភិវឌ្ឍន៍',
    rows: [
      { label: 'API access (OpenAI- and Anthropic-compatible)', labelKm: 'ការចូលប្រើ API (ត្រូវគ្នានឹង OpenAI និង Anthropic)', cell: (p) => featureOn(p, 'api_access') },
      { label: 'OCR and audio endpoints', labelKm: 'ចំណុចបញ្ចប់ OCR និងសំឡេង', cell: (p) => featureOn(p, 'ocr_access') && featureOn(p, 'audio_access') },
    ],
  },
]

function CompareCell({ value, km }: { value: Cell | undefined; km: boolean }) {
  if (value === true) return <><Glyph kind="check" size={13} className={styles.yes} /><span className="sr-only">{km ? 'រួមបញ្ចូល' : 'Included'}</span></>
  if (value === false || value === undefined) return <><span className={styles.no} aria-hidden="true">—</span><span className="sr-only">{km ? 'មិនរួមបញ្ចូល' : 'Not included'}</span></>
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
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'
  const ctx: CompareCtx = { planModels }
  const hasAddons = plans.some(isAddonPlan)
  return (
    <section className={styles.group} aria-labelledby="compare-heading">
      <div className={`${styles.sectionHead} ${styles.compareHead}`}>
        <h2 id="compare-heading" className="d-lg">{km ? 'គ្រប់កញ្ចប់តម្លៃ នៅជាប់គ្នា។' : 'Every plan, side by side.'}</h2>
      </div>
      <div className={styles.compareWrap}>
        <table className={styles.compare}>
          <thead>
            <tr>
              <th scope="col" className={styles.rowHead}><span className="sr-only">{km ? 'មុខងារ' : 'Feature'}</span></th>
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
                      {isAddonPlan(p) ? (km ? ' (កញ្ចប់បន្ថែម)' : ' (Add-on)') : ''}
                    </span>
                    <span className={styles.colPrice}>{colCents === 0 ? '$0' : `${formatPrice(colCents)}${km ? '/ខែ' : '/mo'}`}</span>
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
                <tr className={styles.groupRow}><th scope="rowgroup" colSpan={plans.length + 1}>{km ? g.groupKm : g.group}</th></tr>
                {rows.map((r) => (
                  <tr key={r.label} className={r.rowClass}>
                    <th scope="row" className={styles.rowHead}>
                      {r.href ? <a href={r.href}>{km ? r.labelKm : r.label}</a> : (km ? r.labelKm : r.label)}
                    </th>
                    {plans.map((p) => (
                      <td key={p.code} className={p.code === featuredCode ? styles.featCol : undefined}>
                        <CompareCell value={r.cell(p, ctx, km)} km={km} />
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
        {km
          ? 'ផ្ទាល់ពីកាតាឡុកកញ្ចប់តម្លៃបច្ចុប្បន្ន។ ការផ្លាស់ប្តូរមានប្រសិទ្ធភាពភ្លាមៗនៅពេលបានបោះពុម្ព។ កញ្ចប់បង់ប្រាក់ក៏គ្រប់គ្រងការចំណាយជាមួយបង្អួច 5 ម៉ោងផងដែរ។ '
          : 'Live from the current plan catalog; changes apply as soon as they are published. Paid plans also pace spending with a 5-hour window. '}
        <a href="/docs/19-credits-and-limits">{km ? 'របៀបដែលដែនកំណត់ដំណើរការ' : 'How limits work'}</a>
      </p>
    </section>
  )
}

/** The card the page features (graphite surface, accent CTA). Matches home. */
const FEATURED_CODE = 'pro'

function safeCtaUrl(url: string | null | undefined): string | null {
  if (!url) return null
  const trimmed = url.trim()
  if (/^(https:\/\/|mailto:|\/(?!\/))/i.test(trimmed)) return trimmed
  return null
}

/** CTA state shared by the grid cards and the Enterprise/contact-sales row. */
function planCta(
  plan: Plan,
  activePlanCodes?: ReadonlySet<string> | null,
  km = false,
  signedIn = false,
) {
  const tier = planTier(plan)
  const isFree = tier === 0 && !isAddonPlan(plan)
  const isSalesLed = isContactSalesPlan(plan)
  const isAvailable = plan.availability === 'active'
  const isCurrent = Boolean(activePlanCodes?.has(plan.code))
  const customUrl = safeCtaUrl(plan.ctaUrl)
  const rawCustomLabel = plan.ctaLabel?.trim() || null
  const customLabel = rawCustomLabel ? (km ? planTextKm(rawCustomLabel) : rawCustomLabel) : null

  let ctaLabel = customLabel ?? (km ? 'នឹងមកដល់ឆាប់ៗ' : 'Coming soon')
  let ctaHref: string | null = null
  let openCheckout = false
  if (isSalesLed) {
    ctaLabel = customLabel ?? (km ? 'ទាក់ទងផ្នែកលក់' : 'Contact sales')
    ctaHref = customUrl ?? 'mailto:sales@rayu.dev?subject=Enterprise%20Plan%20Inquiry'
  } else if (isAvailable) {
    if (isFree) {
      ctaLabel = customLabel ?? (km ? 'ចាប់ផ្តើមដោយឥតគិតថ្លៃ' : 'Get started free')
      ctaHref = customUrl ?? freePlanCtaHref({ signedIn })
    } else if (customUrl) {
      ctaLabel = customLabel ?? (km ? 'ចាប់ផ្តើម' : 'Get started')
      ctaHref = customUrl
    } else {
      ctaLabel = customLabel ?? (isAddonPlan(plan) ? (km ? 'ទិញកញ្ចប់បន្ថែម' : 'Get add-on') : (km ? 'ចាប់ផ្តើម' : 'Get started'))
      openCheckout = true
    }
  }

  if (isCurrent && openCheckout) ctaLabel = km ? 'បន្តមុនកាលកំណត់' : 'Renew early'

  return { ctaLabel, ctaHref, openCheckout, isCurrent }
}

/**
 * API-first with hardcoded fallback: an empty/missing DB value must never
 * blank the page mid-migration. Filter out malformed items (e.g. a benefit
 * with a blank/absent text) so they neither render a stray marker nor
 * suppress the fallback.
 */
function planCopy(plan: Plan, km = false) {
  const apiFeatures = planBenefits(plan)
  let features = apiFeatures.length
    ? apiFeatures
    : isAddonPlan(plan)
      ? defaultAddonFeatures(plan)
      : (PLAN_FEATURES[plan.code] ?? [])
  let desc = plan.description?.trim()
    ? plan.description
    : isAddonPlan(plan)
      ? DEFAULT_ADDON_PLAN_DESCRIPTION
      : (PLAN_DESCRIPTIONS[plan.code] ?? '')
  if (km) {
    features = features.map((feature) => ({ ...feature, text: planTextKm(feature.text) }))
    desc = planTextKm(desc)
  }
  return { features, desc }
}

/** Key inclusions shown on the card (the full list lives in the comparison table). */
function IncludedList({ features }: { features: PricingFeature[] }) {
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'
  const items = features.filter((f) => f.included).slice(0, 3)
  if (!items.length) return null
  return (
    <div className={styles.included}>
      <h4 className={styles.includedHead}>{km ? 'រួមមាន' : 'Included'}</h4>
      <ul className={styles.includedList}>
        {items.map((f, i) => (
          <li key={i}>
            <span className={styles.checkChip} aria-hidden="true">
              <Glyph kind="check" size={10} />
            </span>
            <span>{f.text}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Full-width card button: the accent action on the featured card, ink on the rest. */
function PlanCta({
  plan,
  featured,
  onCheckout,
  activePlanCodes,
  signedIn = false,
}: {
  plan: Plan
  featured?: boolean
  onCheckout?: (plan: Plan) => void
  activePlanCodes?: ReadonlySet<string> | null
  signedIn?: boolean
}) {
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'
  const { ctaLabel, ctaHref, openCheckout } = planCta(plan, activePlanCodes, km, signedIn)
  const cls = `${styles.cta} ${featured ? styles.ctaPrimary : openCheckout || ctaHref ? styles.ctaInk : styles.ctaGhost}`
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
 * line says the pool is shared. Everything else (shape, inherited line,
 * included list) is the same component, so the ladder cannot drift apart
 * into two visual languages again.
 */
function PricingCard({
  plan,
  featured,
  selectedDetail,
  billingInterval = 'monthly',
  onCheckout,
  activePlanCodes,
  token,
  previous,
  team,
}: {
  plan: Plan
  featured?: boolean
  /** Stage rendering of the plan currently chosen in the pill selector. */
  selectedDetail?: boolean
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
}) {
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'
  const [shimmerRef, shimmerLive] = useAmbientLive<HTMLSpanElement>()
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
  const { isCurrent } = planCta(plan, activePlanCodes, km, Boolean(token))
  const { features, desc } = planCopy(plan, km)
  const credits = creditsLabel(limitsOf(plan).creditsPerPeriod)
  const priceLabel = isSalesLed
    ? (km ? 'តាមតម្រូវការ' : 'Custom')
    : priceText(promo ? promo.priceCents : effectiveMonthlyCents, km)
  const period = isSalesLed
    ? null
    : isTeam
      ? (km ? '/ ក្រុម / ខែ' : '/ team / month')
      : isFree
        ? (km ? 'ជារៀងរហូត' : 'forever')
        : (km ? '/ ខែ' : '/ month')
  const rawBadge = plan.badgeText?.trim() || (featured ? 'Most popular' : null)
  const topBadge = rawBadge ? (km ? planTextKm(rawBadge) : rawBadge) : null

  return (
    <article
      className={`${styles.card}${featured ? ` ${styles.cardFeatured}` : ''}${selectedDetail ? ` ${styles.cardDetail}` : ''}`}
      onPointerMove={featured ? spotOn : undefined}
    >
      {featured && (
        <span
          ref={shimmerRef}
          className={styles.shimmer}
          aria-hidden="true"
          data-live={shimmerLive ? 'on' : undefined}
        >
          <span className={styles.shimmerSpin} />
        </span>
      )}
      {topBadge && <span className={styles.topBadge}>{topBadge}</span>}

      <div className={styles.priceRow}>
        <span className={styles.price}>{priceLabel}</span>
        {period && <span className={styles.period}>{period}</span>}
      </div>

      {!isSalesLed && !isFree && activeInterval !== 'monthly' && (
        <div className={styles.smallRows}>
          <span>
            {km
              ? `គិតថ្លៃ ${priceText(billingOption.priceCents, true)} ${INTERVAL_SUFFIX_KM[activeInterval]}`
              : `Billed ${formatPrice(billingOption.priceCents)} ${intervalMeta.suffix}`}
          </span>
          {multiMonthSavings > 0 && (
            <span className={styles.savePill}>{km ? `សន្សំបាន ${multiMonthSavings}%` : `Save ${multiMonthSavings}%`}</span>
          )}
        </div>
      )}

      {!isSalesLed && !isFree && fallbackToMonthly && (
        <div className={styles.monoNote}>{km ? 'គិតថ្លៃប្រចាំខែប៉ុណ្ណោះ' : 'Monthly billing only'}</div>
      )}

      {promo && (
        <div className={styles.smallRows}>
          <s className={styles.was}>
            <span className="sr-only">{km ? 'តម្លៃដើម ' : 'Was '}</span>
            {formatPrice(promo.anchorCents)}
          </s>
          <span className={styles.savePill}>{km ? `សន្សំបាន ${promo.percent}%` : `Save ${promo.percent}%`}</span>
        </div>
      )}

      <div className={styles.nameRow}>
        <h3 className={styles.planName}>{plan.name}</h3>
        {isAddon && <span className={styles.planTag}>{km ? 'កញ្ចប់បន្ថែម' : 'Add-on'}</span>}
        {isCustom && <span className={styles.planTag}>{km ? 'កញ្ចប់តាមតម្រូវការ' : 'Custom plan'}</span>}
        {isCurrent && (
          <span className={styles.planTagSoft}>
            {isAddon ? (km ? 'កញ្ចប់បន្ថែមសកម្ម' : 'Active add-on') : (km ? 'កញ្ចប់បច្ចុប្បន្ន' : 'Current plan')}
          </span>
        )}
        {plan.availability !== 'active' && !isCurrent && (
          <span className={styles.planTagSoft}>{km ? 'នឹងមកដល់ឆាប់ៗ' : 'Coming soon'}</span>
        )}
      </div>

      <p className={styles.desc}>{desc}</p>

      {isTeam && credits && (
        <p className={styles.creditLine}>
          {km ? `ឥណទានចែករំលែក ${credits} / 30 ថ្ងៃ` : `${credits} shared credits / 30 days`}
        </p>
      )}

      {isAddon && credits && (
        <p className={styles.creditLine}>
          {km ? `ឥណទានដាច់ដោយឡែក ${credits} / 30 ថ្ងៃ` : `${credits} dedicated credits / 30 days`}
        </p>
      )}

      {restrictedModels.length > 0 && (
        <div className={styles.modelChips}>
          {restrictedModels.map((rm) => (
            <span key={rm.id} className={styles.modelChip}>{rm.name}</span>
          ))}
        </div>
      )}

      {/* Inheritance, stated the way the ladder works: this tier builds on the
          one immediately below it (only when inheritLowerTier is enabled). */}
      {previous && (
        <p className={styles.inherit}>
          {km
            ? <>អ្វីៗទាំងអស់ក្នុង <strong>{previous.name}</strong> បូករួម…</>
            : <>Everything in <strong>{previous.name}</strong>, plus…</>}
        </p>
      )}

      <IncludedList features={features} />

      <div className={styles.cardFoot}>
        {isTeam && !isSalesLed && plan.availability === 'active' && !safeCtaUrl(plan.ctaUrl) ? (
          <a
            href={teamPlanCtaHref(plan.code, {
              signedIn: Boolean(token),
              teamSlug: team?.slug,
              interval: activeInterval,
            })}
            className={`${styles.cta} ${featured ? styles.ctaPrimary : styles.ctaInk}`}
          >
            {(plan.ctaLabel?.trim() ? (km ? planTextKm(plan.ctaLabel.trim()) : plan.ctaLabel.trim()) : '') ||
              (!token
                ? (km ? 'ចាប់ផ្តើម' : 'Get started')
                : team
                  ? team.role === 'admin'
                    ? (km ? 'ទិញសម្រាប់ក្រុមរបស់អ្នក' : 'Buy for your team')
                    : (km ? 'មើលក្រុមរបស់អ្នក' : 'View your team')
                  : (km ? 'បង្កើតក្រុមមួយ' : 'Create a team'))}
          </a>
        ) : (
          <PlanCta
            plan={plan}
            featured={featured}
            onCheckout={onCheckout}
            activePlanCodes={activePlanCodes}
            signedIn={Boolean(token)}
          />
        )}
      </div>
    </article>
  )
}

interface Outcome {
  key: string
  k: string
  v: string
  sub?: string
  chips?: string[]
}

/**
 * Short practical lines for the selected plan, read only from its live `limits`
 * and the hosted-model catalog — the same sources as the comparison table.
 */
function planOutcomes(plan: Plan, km: boolean, planModels: PlanModels | null): Outcome[] {
  const lim = limitsOf(plan)
  const out: Outcome[] = []
  const credits = creditsLabel(lim.creditsPerPeriod)
  if (credits) {
    out.push({
      key: 'credits',
      k: km ? 'ឥណទានម៉ូដែលបង្ហោះ' : 'Hosted credits',
      v: km ? `${credits} / 30 ថ្ងៃ` : `${credits} / 30 days`,
      sub: plan.isTeamPlan
        ? (km ? 'អាងចែករំលែកមួយ សម្រាប់សមាជិកទាំងអស់' : 'One shared pool for every member')
        : isAddonPlan(plan)
          ? (km ? 'ដាច់ដោយឡែកពីកញ្ចប់មូលដ្ឋាន' : 'Dedicated to this add-on')
          : (km ? 'ចាប់ផ្តើមឡើងវិញរៀងរាល់ 30 ថ្ងៃ' : 'Refreshes every 30 days'),
    })
  }
  const weekly = creditsLabel(lim.creditsPerWeek)
  const turns = lim.maxDailyTurns
  const paceBits: string[] = []
  if (weekly) paceBits.push(km ? `ថវិកាសប្តាហ៍ ${weekly}` : `${weekly} weekly budget`)
  if (lim.topUpEnabled === true) paceBits.push(km ? 'បន្ថែមឥណទានបាន' : 'Top-up available')
  out.push({
    key: 'pace',
    k: km ? 'ចង្វាក់ប្រើប្រាស់' : 'Pacing',
    v:
      turns == null || turns <= 0
        ? (km ? 'គ្មានដែនកំណត់ប្រចាំថ្ងៃ' : 'No daily cap')
        : (km
            ? `${turns.toLocaleString('en-US')} វេន / ថ្ងៃ`
            : `${turns.toLocaleString('en-US')} turns / day`),
    sub: paceBits.length ? paceBits.join(' · ') : undefined,
  })
  const models = planVisibleHostedModels(plan, planModels)
  if (models.length > 0) {
    out.push({
      key: 'models',
      k: km ? 'ម៉ូដែលបង្ហោះ' : 'Hosted models',
      v: km ? `${models.length} ម៉ូដែល` : `${models.length} models`,
      sub: models.slice(0, 3).map((m) => m.name).join(' · '),
    })
  }
  const chips = [
    featureOn(plan, 'collaborator_swarm') && (km ? 'Swarm' : 'Swarm workers'),
    featureOn(plan, 'subagent_model') && (km ? 'ម៉ូដែលតាមតួនាទី' : 'Model per role'),
    featureOn(plan, 'image_generation') &&
      featureOn(plan, 'video_generation') &&
      (km ? 'រូបភាព និងវីដេអូ' : 'Image & video'),
    featureOn(plan, 'telegram') && (km ? 'បុត Telegram' : 'Telegram bot'),
    featureOn(plan, 'ocr_access') && featureOn(plan, 'audio_access') && (km ? 'OCR និងសំឡេង' : 'OCR & audio'),
    featureOn(plan, 'api_access') && (km ? 'ការចូលប្រើ API' : 'API access'),
  ].filter((c): c is string => Boolean(c))
  if (chips.length) out.push({ key: 'agents', k: km ? 'មុខងារ' : 'Features', v: '', chips })
  const byok = lim.bringYourOwnKey !== false
  out.push({
    key: 'byok',
    k: km ? 'កូនសោផ្ទាល់ខ្លួន' : 'Your own keys',
    v: byok
      ? (km ? 'ប្រើបានលើកញ្ចប់នេះ' : 'Works on this plan')
      : (km ? 'មិនរួមបញ្ចូល' : 'Not included'),
    sub: byok
      ? (km ? 'អ្នកផ្តល់ 30+ ដោយគ្មានឥណទាន Rayu' : '30+ providers, no Rayu credits')
      : undefined,
  })
  return out
}

/**
 * Pill selector + selected-plan detail + practical outcome cards. The detail
 * card is the same PricingCard, so every CTA, badge and checkout path is
 * unchanged; only the presentation is staged. The token beam re-mounts (keyed)
 * when the selection changes, so its one-shot CSS run replays each time.
 */
function PlanStage({
  plans,
  billingInterval,
  featuredCode,
  onCheckout,
  activePlanCodes,
  token,
  team,
  previousOf,
  planModels,
  km,
  selectedCode,
  onSelect,
}: {
  plans: Plan[]
  billingInterval: BillingInterval
  featuredCode: string | null
  onCheckout?: (plan: Plan) => void
  activePlanCodes?: ReadonlySet<string> | null
  token?: string | null
  team?: { slug: string; role: 'admin' | 'member' } | null
  previousOf: (plan: Plan) => Plan | null
  planModels: PlanModels | null
  km: boolean
  selectedCode: string | null
  onSelect: (code: string) => void
}) {
  const pillRefs = useRef<Array<HTMLButtonElement | null>>([])
  const selected =
    plans.find((p) => p.code === selectedCode) ??
    plans.find((p) => planTier(p) === 0 && !isAddonPlan(p)) ??
    plans[0]
  if (!selected) return null

  const pillPrice = (p: Plan): string => {
    if (isContactSalesPlan(p)) return km ? 'តាមតម្រូវការ' : 'Custom'
    const { option } = resolvePlanBillingOption(p, billingInterval)
    const activeInterval = option.interval
    const monthlyCents =
      activeInterval === 'monthly' ? option.priceCents : monthlyEquivalentCents(option)
    const promo =
      p.isTeamPlan || activeInterval !== 'monthly' ? null : planPromo(p, activeInterval)
    const cents = promo ? promo.priceCents : monthlyCents
    const label = priceText(cents, km)
    if (cents === 0) return label
    return `${label}${km ? '/ខែ' : '/mo'}`
  }

  function handleKeys(event: ReactKeyboardEvent<HTMLButtonElement>) {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    const current = plans.findIndex((p) => p.code === selected.code)
    const last = plans.length - 1
    let next = current
    if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (current - 1 + plans.length) % plans.length
    else next = (current + 1) % plans.length
    const target = plans[next]
    if (!target) return
    onSelect(target.code)
    pillRefs.current[next]?.focus()
  }

  const outcomes = planOutcomes(selected, km, planModels)
  const sig = `${selected.code}:${billingInterval}`

  return (
    <div className={styles.stageWrap}>
      <div
        className={styles.pills}
        role="radiogroup"
        aria-label={km ? 'ជ្រើសរើសកញ្ចប់តម្លៃ' : 'Choose a plan'}
      >
        {plans.map((p, i) => {
          const on = p.code === selected.code
          return (
            <button
              key={p.code}
              ref={(el) => {
                pillRefs.current[i] = el
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              className={styles.pill}
              onClick={() => {
                if (!on) onSelect(p.code)
              }}
              onKeyDown={handleKeys}
            >
              <span className={styles.pillName}>{p.name}</span>
              <span className={styles.pillPrice}>{pillPrice(p)}</span>
            </button>
          )
        })}
      </div>
      <p className="sr-only" role="status">
        {km
          ? `បានជ្រើស ${selected.name}។ ${pillPrice(selected)}។`
          : `${selected.name} selected, ${pillPrice(selected)}.`}
      </p>
      <div className={styles.stage}>
        <div className={styles.stageDetail}>
          <PricingCard
            plan={selected}
            billingInterval={billingInterval}
            featured={selected.code === featuredCode}
            selectedDetail
            onCheckout={onCheckout}
            activePlanCodes={activePlanCodes}
            token={token}
            team={team}
            previous={previousOf(selected)}
          />
        </div>
        <div className={styles.stageBeam} aria-hidden="true">
          <span className={styles.beamTrack} />
          <span key={sig} className={styles.beamTok} />
        </div>
        <aside
          className={styles.outcomes}
          aria-label={km ? 'អត្ថន័យជាក់ស្តែង' : 'In practice'}
        >
          <h2 className={styles.outcomesHead}>{km ? 'អត្ថន័យជាក់ស្តែង' : 'In practice'}</h2>
          <ul key={sig} className={styles.outcomeList}>
            {outcomes.map((o, i) => (
              <li key={o.key} className={styles.outcome} style={{ '--i': i } as CSSProperties}>
                <span className={styles.outcomeK}>{o.k}</span>
                {o.v && <span className={styles.outcomeV}>{o.v}</span>}
                {o.chips && (
                  <span className={styles.outcomeChips}>
                    {o.chips.map((c) => (
                      <span key={c} className={styles.outcomeChip}>{c}</span>
                    ))}
                  </span>
                )}
                {o.sub && <span className={styles.outcomeSub}>{o.sub}</span>}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  )
}

function EnterpriseRow({
  plan,
  activePlanCodes,
  signedIn = false,
}: {
  plan: Plan
  activePlanCodes?: ReadonlySet<string> | null
  signedIn?: boolean
}) {
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'
  const { features, desc } = planCopy(plan, km)
  const { isCurrent } = planCta(plan, activePlanCodes, km, signedIn)
  return (
    <div className={styles.enterprise}>
      <div>
        <div className={styles.enterpriseHead}>
          <h3>{plan.name}</h3>
          {isCurrent && <span className={styles.planTagSoft}>{km ? 'កញ្ចប់បច្ចុប្បន្ន' : 'Current plan'}</span>}
          {plan.availability !== 'active' && !isCurrent && (
            <span className={styles.planTagSoft}>{km ? 'នឹងមកដល់ឆាប់ៗ' : 'Coming soon'}</span>
          )}
        </div>
        <p className={styles.enterpriseDesc}>{desc}</p>
      </div>
      <ul className={styles.enterpriseList}>
        {features.filter((f) => f.included).map((f, i) => (
          <li key={i}>
            <Glyph kind="check" size={11} />
            {f.text}
          </li>
        ))}
      </ul>
      <div className={styles.enterpriseCta}>
        <PlanCta plan={plan} activePlanCodes={activePlanCodes} signedIn={signedIn} />
      </div>
    </div>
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

/** Strip only the one-shot checkout intent params, leaving promo/tab/generated URLs intact. */
function clearCheckoutIntentFromUrl() {
  if (typeof window === 'undefined') return
  const current = window.location.pathname + window.location.search + window.location.hash
  const cleaned = withoutPlansCheckoutIntent(current)
  if (cleaned !== current) {
    window.history.replaceState(window.history.state, '', cleaned)
  }
}

/** `initialPlans` is what the server has already put into the page. */
export default function PlansView({ initialPlans }: { initialPlans: Plan[] | null }) {
  const { token } = useRayuToken()
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'
  const [plans, setPlans] = useState<Plan[]>(initialPlans ?? [])
  // Fallback TEAM tiers from `GET /plans/team`, used only when `GET /plans`
  // does not carry them (an older backend). Empty is a normal state.
  const [fallbackTeamTiers, setFallbackTeamTiers] = useState<Plan[]>([])
  const [loading, setLoading] = useState(!initialPlans)
  const [error, setError] = useState(false)
  const [retryCount, setRetry] = useState(0)
  // PAYG config; null = not loaded / endpoint unavailable → section hidden.
  const [payg, setPayg] = useState<PublicPaygInfo | null>(null)
  // Admin-editable Add-on plans section blurb; null = use DEFAULT_ADDON_SECTION_DESCRIPTION.
  const [addonDescription, setAddonDescription] = useState<string | null>(null)
  // Hosted-model catalog; null = endpoint unavailable → comparison row hidden.
  const [planModels, setPlanModels] = useState<PlanModels | null>(null)
  // The plan whose checkout modal is open (null = closed).
  const [checkoutPlan, setCheckoutPlan] = useState<Plan | null>(null)
  // Interval to seed a resumed modal with (cleared on manual opens).
  const [checkoutIntervalOverride, setCheckoutIntervalOverride] = useState<BillingInterval | null>(null)
  // Parsed one-shot checkout intent from `?plan=...&interval=...`, consumed once
  // the catalog has loaded so the chosen plan reopens at the confirm step.
  const [checkoutIntent, setCheckoutIntent] = useState<PlanCheckoutIntent | null>(null)
  // Which token the currently rendered catalog was fetched for (undefined =
  // not loaded yet). Keeps a guest/private-plan intent from resolving early.
  const [loadedForToken, setLoadedForToken] = useState<string | null | undefined>(undefined)
  // Wait a beat for a stored Rayu session to resolve before discarding an
  // unresolved intent, mirroring the checkout modal's auth check.
  const [authCheckDone, setAuthCheckDone] = useState(false)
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
  // Billing overview for the signed-in dashboard strip (plan, credits links).
  const [overview, setOverview] = useState<BillingOverview | null>(null)
  // Toggle between Personal, Add-ons, and Teams views (first-class tabs).
  const [audienceTab, setAudienceTab] = useState<'personal' | 'addons' | 'teams'>('personal')
  // Selected billing cycle (1m / 3m / 6m / 12m).
  const [billingInterval, setBillingInterval] = useState<BillingInterval>('monthly')
  // Pill selector for the plan stage. Null = the default (Free, else first plan).
  const [selectedPlanCode, setSelectedPlanCode] = useState<string | null>(null)

  useEffect(() => {
    if (!token) {
      setActivePlanCodes(new Set())
      setMyTeam(null)
      setOverview(null)
      return
    }
    const ac = new AbortController()
    // Clear the previous account's team before the new read lands, so a token
    // change can never point this account at somebody else's checkout.
    setMyTeam(null)
    setOverview(null)
    billingApi
      .overview(token, ac.signal)
      .then((o) => {
        setOverview(o)
        setActivePlanCodes(activePlanCodesOf(o))
      })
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

  useEffect(() => {
    const t = setTimeout(() => setAuthCheckDone(true), 400)
    return () => clearTimeout(t)
  }, [])

  // Capture `?promo=` from a share link without useSearchParams() — that hook
  // would force this page's tree into a Suspense boundary. The code is stored
  // so it survives a reload; with no query parameter the stored one is used.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const fromUrl = params.get('promo')?.trim() ?? ''
    const tabParam = params.get('tab')?.trim().toLowerCase() ?? ''
    if (tabParam === 'addons' || tabParam === 'addon') setAudienceTab('addons')
    else if (tabParam === 'teams' || tabParam === 'team') setAudienceTab('teams')
    const intent = parsePlansCheckoutIntent(params)
    if (intent) {
      setCheckoutIntent(intent)
      setBillingInterval(intent.interval)
    } else if (hasPlansCheckoutIntentParams(params)) {
      // Malformed or expired replay intent: drop it so a reload cannot reuse it.
      clearCheckoutIntentFromUrl()
    }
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
        void Promise.all([fetchPublicPlanSettings(), fetchPlanModels(), fetchTeamPlans()]).then(
          ([publicSettings, models, teams]) => {
            if (cancelled) return
            setPayg(publicSettings.payg)
            setAddonDescription(publicSettings.addonDescription)
            setPlanModels(models)
            setFallbackTeamTiers(teams)
          },
        )
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) {
          setLoading(false)
          setLoadedForToken(token ?? null)
        }
      }
    }
    void load()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retryCount, token])

  // Resume a post-auth checkout intent once the catalog for the current token
  // has loaded. Only opens the confirm step (never auto-pays); closing the
  // modal strips the replay params from the URL.
  useEffect(() => {
    if (loading || !checkoutIntent || plans.length === 0) return
    if (loadedForToken === undefined || loadedForToken !== (token ?? null)) return
    const resolved = resolvePlansCheckoutIntent(checkoutIntent, plans)
    if (!resolved) {
      if (!authCheckDone) return
      setCheckoutIntent(null)
      clearCheckoutIntentFromUrl()
      return
    }
    setAudienceTab(isAddonPlan(resolved.plan) ? 'addons' : 'personal')
    setBillingInterval(resolved.interval)
    setCheckoutIntervalOverride(resolved.interval)
    setCheckoutPlan(resolved.plan)
    setCheckoutIntent(null)
  }, [checkoutIntent, loading, loadedForToken, token, plans, authCheckDone])

  function openCheckout(plan: Plan) {
    setCheckoutIntervalOverride(null)
    setCheckoutPlan(plan)
  }

  function closeCheckout() {
    setCheckoutPlan(null)
    setCheckoutIntervalOverride(null)
    clearCheckoutIntentFromUrl()
  }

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

  const stagePlans =
    effectiveTab === 'teams' ? teamTiers : effectiveTab === 'addons' ? addonPlans : gridPlans
  const stageFeaturedCode =
    effectiveTab === 'teams'
      ? teamFeaturedCode
      : effectiveTab === 'addons'
        ? (addonPlans.find((p) => p.isFeatured)?.code ?? null)
        : featuredCode
  const showRail =
    addonPlans.length > 0 || teamTiers.length > 0 || enabledIntervalsForPlans(activeTabPlans).length > 1

  const header = (
    <header className={styles.headTop}>
      <div className={styles.headCopy}>
        <h1 className="d-lg">{km ? 'ឥណទានម៉ូដែលបង្ហោះ ឬកូនសោផ្ទាល់ខ្លួនរបស់អ្នក។' : 'Hosted credits, or your own keys.'}</h1>
        <p className="lead">
          {km
            ? 'ឥណទានកញ្ចប់តម្លៃបង់សម្រាប់ម៉ូដែលដែល Rayu បង្ហោះ ហើយបន្តរៀងរាល់ 30 ថ្ងៃ។ កូនសោ API ផ្ទាល់ខ្លួនរបស់អ្នកដំណើរការលើគ្រប់កញ្ចប់តម្លៃ រួមទាំងកញ្ចប់ឥតគិតថ្លៃ ហើយមិនប្រើឥណទាន Rayu ទេ។'
            : 'Plan credits pay for Rayu-hosted models and renew every 30 days. Your own API keys work on every plan, including Free, and use no Rayu credits.'}
        </p>
      </div>
      {maxHeadlineDiscount > 0 && (
        <div className={styles.promoPill}>
          <span className={styles.promoBadge}>{km ? 'មានកំណត់ពេល' : 'Limited time'}</span>
          <span className={styles.promoText}>
            {km
              ? <>បញ្ចុះតម្លៃរហូតដល់ <strong>{maxHeadlineDiscount}%</strong> លើកញ្ចប់តម្លៃបង់ប្រាក់</>
              : <>Up to <strong>{maxHeadlineDiscount}% off</strong> paid plans</>}
          </span>
        </div>
      )}
    </header>
  )

  // Signed-in account strip: current subscription plus the three dashboard
  // destinations. It renders independently of the live price fetch so the links
  // stay usable even when the catalog request fails (e.g. a dev preview backend).
  const currentPlanName = overview
    ? (overview.team?.planName ?? overview.subscription.planName)
    : null
  const accountStrip = token ? (
    <section
      className={styles.accountBar}
      aria-label={km ? 'ផ្ទាំងគ្រប់គ្រងគណនី' : 'Dashboard'}
    >
      <div className={styles.accountCopy}>
        <span className={styles.accountEyebrow}>{km ? 'ផ្ទាំងគ្រប់គ្រង' : 'Dashboard'}</span>
        <p className={styles.accountPlan}>
          {currentPlanName ? (
            <>
              {km ? 'កញ្ចប់បច្ចុប្បន្ន៖ ' : 'Current plan: '}
              <strong>{currentPlanName}</strong>
              {overview?.team?.planName && overview.subscription.planName
                ? overview.subscription.planCode !== 'free'
                  ? ` · ${overview.subscription.planName}`
                  : ''
                : ''}
            </>
          ) : (
            <>{km ? 'កញ្ចប់តម្លៃ ឥណទាន និងប្រវត្តិវិក្កយបត្ររបស់អ្នក។' : 'Your plan, credits, and billing history.'}</>
          )}
        </p>
        {overview && (
          <p className={styles.accountCredits}>
            {km
              ? `ឥណទានកញ្ចប់នៅសល់ ${overview.credits.subscriptionRemaining.toLocaleString('en-US')}`
              : `${overview.credits.subscriptionRemaining.toLocaleString('en-US')} plan credits remaining`}
            {overview.credits.paygBalance > 0
              ? (km
                  ? ` · ឥណទានបន្ថែម ${overview.credits.paygBalance.toLocaleString('en-US')}`
                  : ` · ${overview.credits.paygBalance.toLocaleString('en-US')} top-up credits`)
              : ''}
          </p>
        )}
      </div>
      <nav
        className={styles.accountLinks}
        aria-label={km ? 'តំណផ្ទាំងគ្រប់គ្រង' : 'Dashboard links'}
      >
        <a href={PLANS_MANAGE_HREF} className={styles.accountLink}>
          {km ? 'គ្រប់គ្រងកញ្ចប់តម្លៃ' : 'Manage plan'}
        </a>
        <a href={PLANS_CREDITS_HREF} className={styles.accountLink}>
          {km ? 'ឥណទាន និងការប្រើប្រាស់' : 'Credits & usage'}
        </a>
        <a href={PLANS_BILLING_HISTORY_HREF} className={styles.accountLink}>
          {km ? 'ប្រវត្តិវិក្កយបត្រ' : 'Billing history'}
        </a>
      </nav>
    </section>
  ) : null

  if (loading) {
    return (
      <main className={`c ${styles.page}`}>
        {header}
        {accountStrip}
        <p className={styles.loading} role="status">{km ? 'កំពុងផ្ទុកកញ្ចប់តម្លៃ…' : 'Loading plans…'}</p>
      </main>
    )
  }

  if (error && plans.length === 0) {
    return (
      <main className={`c ${styles.page}`}>
        {header}
        {accountStrip}
        <div className={styles.state} role="alert">
          <h2>{km ? 'មិនអាចផ្ទុកតម្លៃបានទេ' : 'Pricing could not load'}</h2>
          <p>{km ? 'ព័ត៌មានកញ្ចប់តម្លៃផ្ទាល់មិនអាចប្រើបាននៅពេលនេះទេ។ សូមព្យាយាមម្តងទៀតក្នុងពេលឆាប់ៗ។' : 'Live plan information is unavailable right now. Please try again shortly.'}</p>
          <button type="button" onClick={() => setRetry(c => c + 1)}>{km ? 'ព្យាយាមម្តងទៀត' : 'Retry'}</button>
        </div>
      </main>
    )
  }

  return (
    <main className={`c ${styles.page}`}>
      {header}
      {accountStrip}

      {/* Plans grid — Personal, Add-ons, or Teams, switched by the segmented rail. */}
      <section className={`${styles.group} ${styles.first}`} aria-label={km ? 'កញ្ចប់តម្លៃ' : 'Plans'}>
        {showRail && (
          <div className={styles.rail}>
            {(addonPlans.length > 0 || teamTiers.length > 0) && (
              <div className={styles.seg} role="group" aria-label={km ? 'ក្រុមអ្នកប្រើកញ្ចប់តម្លៃ' : 'Plan audience'}>
                <button
                  type="button"
                  aria-pressed={effectiveTab === 'personal'}
                  onClick={() => setAudienceTab('personal')}
                  className={styles.segBtn}
                >
                  {km ? 'ផ្ទាល់ខ្លួន' : 'Personal'}
                </button>
                {addonPlans.length > 0 && (
                  <button
                    type="button"
                    aria-pressed={effectiveTab === 'addons'}
                    onClick={() => setAudienceTab('addons')}
                    className={styles.segBtn}
                  >
                    {km ? 'កញ្ចប់បន្ថែម' : 'Add-ons'}
                  </button>
                )}
                {teamTiers.length > 0 && (
                  <button
                    type="button"
                    aria-pressed={effectiveTab === 'teams'}
                    onClick={() => setAudienceTab('teams')}
                    className={styles.segBtn}
                  >
                    {km ? 'ក្រុម' : 'Teams'}
                  </button>
                )}
              </div>
            )}
            <div className={styles.interval}>
              <PlansIntervalToggle
                plans={activeTabPlans}
                value={activeTabInterval}
                onChange={setBillingInterval}
                km={km}
              />
            </div>
          </div>
        )}

        <PlanStage
          key={effectiveTab}
          plans={stagePlans}
          billingInterval={activeTabInterval}
          featuredCode={stageFeaturedCode}
          onCheckout={effectiveTab === 'teams' ? undefined : openCheckout}
          activePlanCodes={activePlanCodes}
          token={token}
          team={effectiveTab === 'teams' ? myTeam : null}
          previousOf={(p) => (effectiveTab === 'addons' ? null : previousTier(p, plans))}
          planModels={planModels}
          km={km}
          selectedCode={selectedPlanCode}
          onSelect={setSelectedPlanCode}
        />

        {/* On the Personal tab, also surface published Add-on plans right below
            Base plans so visitors can immediately buy an Add-on standalone OR
            pair Base + Add-on without having to hunt for another tab. */}
        {effectiveTab === 'personal' && addonPlans.length > 0 && (
          <div className={styles.addonBlock}>
            <div className={styles.addonHead}>
              <div>
                <span className="label"><Glyph kind="ring" />{km ? 'កញ្ចប់បន្ថែម' : 'Add-on plans'}</span>
                <h2>{km ? 'ទិញដាច់ដោយឡែក ឬបញ្ចូលជាមួយកញ្ចប់មូលដ្ឋានណាមួយ។' : 'Buy standalone, or stack with any Base plan.'}</h2>
                <p>
                  {km
                    ? planTextKm(addonDescription || DEFAULT_ADDON_SECTION_DESCRIPTION)
                    : (addonDescription || DEFAULT_ADDON_SECTION_DESCRIPTION)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAudienceTab('addons')}
                className={styles.textLink}
              >
                {km ? 'មើលតែកញ្ចប់បន្ថែម →' : 'View Add-ons only →'}
              </button>
            </div>
            <div
              className={styles.cards}
              style={{ '--cols': Math.min(Math.max(addonPlans.length, 1), 3) } as CSSProperties}
            >
              {addonPlans.map((plan) => (
                <PricingCard
                  key={plan.code}
                  plan={plan}
                  billingInterval={activeTabInterval}
                  featured={plan.isFeatured}
                  onCheckout={openCheckout}
                  activePlanCodes={activePlanCodes}
                  token={token}
                  previous={null}
                />
              ))}
            </div>
          </div>
        )}

        {effectiveTab === 'addons' && (
          <p className={styles.centerNote}>
            {addonDescription ? (
              km ? planTextKm(addonDescription) : addonDescription
            ) : (
              <>
                <strong>{km ? 'ប្រើដាច់ដោយឡែក ឬបញ្ចូលគ្នាបាន៖' : 'Standalone or stackable:'}</strong>{' '}
                {km ? planTextKm(DEFAULT_ADDON_SECTION_DESCRIPTION) : DEFAULT_ADDON_SECTION_DESCRIPTION}
              </>
            )}
          </p>
        )}
        {activeTabInterval !== 'monthly' && (
          <p className={styles.centerNote}>
            {km
              ? 'កញ្ចប់រយៈពេលច្រើនខែចាក់សោអត្រាបញ្ចុះតម្លៃរបស់អ្នកសម្រាប់រយៈពេលពេញ ខណៈដែលបន្ថែមឥណទានរបស់អ្នកឡើងវិញរៀងរាល់ 30 ថ្ងៃ។'
              : 'Multi-month plans lock in your discounted rate for the full term while refreshing your credit allowance every 30 days.'}
          </p>
        )}
        {effectiveTab !== 'addons' &&
          contactSalesPlans
            .filter((p) => (effectiveTab === 'teams' ? p.isTeamPlan : !p.isTeamPlan))
            .map((p) => (
              <EnterpriseRow
                key={p.code}
                plan={p}
                activePlanCodes={activePlanCodes}
                signedIn={Boolean(token)}
              />
            ))}
        {effectiveTab === 'teams' && (
          <p className={styles.centerNote}>
            {km
              ? 'ឥណទានចែករំលែកមួយសម្រាប់ក្រុមមួយ។ សមាជិកក៏រក្សាកញ្ចប់ផ្ទាល់ខ្លួនរបស់ពួកគេដែរ។ មានក្រុមរួចហើយមែនទេ? ទិញ ឬប្តូរកញ្ចប់តម្លៃពីផ្ទាំងគ្រប់គ្រងក្រុម។'
              : 'One shared credit pool per team. Members keep their personal plan too. Already have a team? Buy or change the plan from the team dashboard.'}
          </p>
        )}
      </section>

      {/* Assigned Private / Custom Plans for the signed-in account */}
      {privatePlans.length > 0 && (
        <section className={styles.group} aria-labelledby="custom-plans-heading">
          <div className={styles.sectionHead}>
            <span className="label"><Glyph kind="ring" />{km ? 'ផ្តាច់មុខ' : 'Exclusive'}</span>
            <h2 id="custom-plans-heading" className="d-lg">{km ? 'កញ្ចប់តម្លៃផ្ទាល់ខ្លួនសម្រាប់គណនីរបស់អ្នក។' : 'Custom plans for your account.'}</h2>
          </div>
          <div className={styles.customSwitcher}>
            <PlansIntervalToggle
              plans={privatePlans}
              value={privateTabInterval}
              onChange={setBillingInterval}
              km={km}
            />
          </div>
          <div
            className={styles.cards}
            style={{ '--cols': Math.min(Math.max(privatePlans.length, 1), 3) } as CSSProperties}
          >
            {privatePlans.map((plan) => (
              <PricingCard
                key={plan.code}
                plan={plan}
                billingInterval={privateTabInterval}
                featured={plan.isFeatured}
                onCheckout={plan.isTeamPlan ? undefined : openCheckout}
                activePlanCodes={activePlanCodes}
                token={token}
                team={myTeam}
                previous={null}
              />
            ))}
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
          <div className={styles.sectionHead}>
            <span className="label"><Glyph kind="ring" />{km ? 'បង់តាមការប្រើប្រាស់' : 'Pay as you go'}</span>
            <h2 className="d-lg">{km ? 'បន្ថែមឥណទានតាមតម្រូវការ។' : 'Top up on demand.'}</h2>
          </div>
          <div className={styles.payg}>
            <div>
              <h3>{km ? 'ឥណទានបន្ថែម' : 'Top-up credits'}</h3>
              <p>
                {km
                  ? planTextKm(payg.description?.trim() || PAYG_DEFAULT_DESC)
                  : (payg.description?.trim() || PAYG_DEFAULT_DESC)}
              </p>
            </div>
            <div className={styles.paygRate}>
              <span className={styles.big}>
                $1<small>= {payg.creditsPerDollar.toLocaleString()} {km ? 'ឥណទាន' : 'credits'}</small>
              </span>
              {payg.minTopupCents > 0 && (
                <span className={styles.min}>
                  {km ? 'ការទិញអប្បបរមា' : 'Minimum purchase'} <strong>{formatPrice(payg.minTopupCents)}</strong>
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
          initialInterval={
            checkoutIntervalOverride ??
            (isPrivatePlan(checkoutPlan) ? privateTabInterval : activeTabInterval)
          }
          onClose={closeCheckout}
          initialPromo={initialPromo}
          companionPlans={
            isAddonPlan(checkoutPlan)
              ? gridPlans.filter((p) => p.availability === 'active' && planTier(p) > 0 && !activePlanCodes.has(p.code))
              : addonPlans.filter((p) => p.availability === 'active' && !activePlanCodes.has(p.code))
          }
          onSelectPlan={(nextPlan) => {
            setCheckoutIntervalOverride(null)
            setCheckoutPlan(nextPlan)
          }}
          onActivated={(activatedCode) => {
            setActivePlanCodes((prev) => applyActivatedPlanCode(prev, activatedCode, plans))
            if (token) {
              billingApi
                .overview(token)
                .then((o) => {
                  setOverview(o)
                  setActivePlanCodes(activePlanCodesOf(o))
                })
                .catch(() => {
                  /* keep optimistic slot-aware state on transient network error */
                })
            }
          }}
        />
      )}

      {/* Footer note */}
      <p className={`small ${styles.note}`}>
        {km
          ? 'គ្រប់កញ្ចប់តម្លៃរួមមាន Rayu CLI និងផ្នែកបន្ថែម VS Code។ ឥណទានប្រើតែសម្រាប់ម៉ូដែលដែល Rayu បង្ហោះប៉ុណ្ណោះ។ កញ្ចប់បង់ប្រាក់ក៏គ្រប់គ្រងការចំណាយតាមថវិកាប្រចាំសប្តាហ៍ និងបង្អួច 5 ម៉ោងផងដែរ។'
          : 'All plans include the Rayu CLI and VS Code extension. Credits are used only by Rayu-hosted models; paid plans also pace spending with a weekly budget and a 5-hour window.'}{' '}
        <a href="/models">{km ? 'រកមើលម៉ូដែល' : 'Browse models'}</a>{' · '}
        <a href="/docs">{km ? 'អានឯកសារ' : 'Read the docs'}</a>
      </p>
    </main>
  )
}
