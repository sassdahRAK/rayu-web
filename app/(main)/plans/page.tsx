'use client'

import { useEffect, useState, useMemo, type ReactNode } from 'react'
import { apiUrl } from '@/lib/config'
import { Plan, sortPlans, planPromo, formatPrice, PROMO_DISCOUNT_PERCENT } from '@/lib/plans'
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

/** Hosted models each plan may use, from GET /plans/models. */
type PlanModels = Record<string, { id: string; name: string }[]>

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

function FeatureList({ features }: { features: PricingFeature[] }) {
  return (
    <ul>
      {features.map((f, i) => (
        <li key={i} className={f.included ? undefined : styles.off}>
          <Glyph kind={f.included ? 'check' : 'cross'} className="glyph" />
          {f.included ? (
            <span>{f.text}</span>
          ) : (
            <span>{f.text}<span className="sr-only"> (not included)</span></span>
          )}
        </li>
      ))}
    </ul>
  )
}

function PlanCta({
  plan,
  primary,
  onCheckout,
  currentPlanCode,
}: {
  plan: Plan
  primary: boolean
  onCheckout?: (plan: Plan) => void
  currentPlanCode?: string | null
}) {
  const { ctaLabel, ctaHref, openCheckout } = planCta(plan, currentPlanCode)
  const cls = `hbtn ${primary ? 'hbtn-primary' : 'hbtn-white'}`
  if (openCheckout && onCheckout) {
    return <button type="button" onClick={() => onCheckout(plan)} className={cls}>{ctaLabel}</button>
  }
  if (ctaHref) return <a href={ctaHref} className={cls}>{ctaLabel}</a>
  return <button type="button" className={`hbtn hbtn-white ${styles.ctaDisabled}`} disabled>{ctaLabel}</button>
}

function PricingCard({
  plan,
  featured,
  onCheckout,
  currentPlanCode,
}: {
  plan: Plan
  featured?: boolean
  /** Paid plans open the checkout modal in place instead of redirecting to /billing. */
  onCheckout?: (plan: Plan) => void
  /** The plan the signed-in visitor already holds, if any. */
  currentPlanCode?: string | null
}) {
  const isFree = plan.code === 'free'
  const isEnterprise = plan.code === 'enterprise'
  const promo = planPromo(plan)
  const { isCurrent } = planCta(plan, currentPlanCode)
  const { features, desc } = planCopy(plan)
  const priceLabel = isEnterprise ? 'Custom' : isFree ? '$0' : formatPrice(promo ? promo.priceCents : plan.priceCents)

  return (
    <div className={`tier${featured ? ' feat' : ''} rv`}>
      <div className={styles.tierTop}>
        <h3 className="t-md">{plan.name}</h3>
        {isCurrent && <span className="tag">Current plan</span>}
      </div>

      {promo && (
        <div className={styles.was}>
          <span className="sr-only">Was </span>
          <s>{formatPrice(promo.anchorCents)}</s>
          <span className={`tag g ${styles.saveTag}`}>Save {promo.percent}%</span>
        </div>
      )}
      <div className="hprice">
        {promo && <span className="sr-only">Now </span>}
        {priceLabel}{' '}
        <small>{isFree ? 'forever' : isEnterprise ? '' : '/ month'}</small>
      </div>
      <p className="desc">{desc}</p>

      <PlanCta plan={plan} primary={!!featured} onCheckout={onCheckout} currentPlanCode={currentPlanCode} />

      {/* Key points only; the full list lives in the comparison table below. */}
      <FeatureList features={features.filter((f) => f.included).slice(0, 3)} />
    </div>
  )
}

function EnterpriseRow({ plan, currentPlanCode }: { plan: Plan; currentPlanCode?: string | null }) {
  const { features, desc } = planCopy(plan)
  const { isCurrent } = planCta(plan, currentPlanCode)
  return (
    <div className={`${styles.ent} rv`}>
      <div>
        <div className={styles.tierTop}>
          <h3 className="t-md">{plan.name}</h3>
          {isCurrent && <span className="tag">Current plan</span>}
          {plan.availability !== 'active' && <span className="tag">Coming soon</span>}
        </div>
        <p className={styles.entDesc}>{desc}</p>
      </div>
      <ul className={styles.entList}>
        {features.filter(f => f.included).map((f, i) => (
          <li key={i}><Glyph kind="check" className="glyph" />{f.text}</li>
        ))}
      </ul>
      <PlanCta plan={plan} primary={false} currentPlanCode={currentPlanCode} />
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
      out[code] = list.filter(
        (m): m is { id: string; name: string } =>
          !!m && typeof m.id === 'string' && m.id.trim() !== ''
            && typeof m.name === 'string' && m.name.trim() !== '',
      )
    }
    return Object.values(out).some((list) => list.length > 0) ? out : null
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
        void Promise.all([fetchPaygInfo(), fetchPlanModels()]).then(([info, models]) => {
          if (cancelled) return
          setPayg(info)
          setPlanModels(models)
        })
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

  // Feature Pro when it is listed; otherwise the second (or only) paid card.
  const featuredCode = useMemo(() => {
    const paid = gridPlans.filter(p => p.code !== 'free')
    return paid.find(p => p.code === FEATURED_CODE)?.code ?? paid[1]?.code ?? paid[0]?.code ?? null
  }, [gridPlans])

  const header = (
    <header className={`sec-head center ${styles.head} rv`}>
      <span className="label"><Glyph />Pricing</span>
      <h1 className="d-lg">Hosted credits, <em className="s">or</em> your own keys.</h1>
      <p className="lead">
        Plan credits pay for Rayu-hosted models and renew each billing period. Your own
        API keys work on every plan, including Free, and use no Rayu credits.
      </p>
      {PROMO_DISCOUNT_PERCENT > 0 && (
        <p className={styles.promo}>
          <span className="tag">Limited time</span>
          <span><strong>{PROMO_DISCOUNT_PERCENT}% off</strong> every paid plan</span>
        </p>
      )}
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

      {/* Self-serve plans */}
      <section className={`${styles.group} ${styles.first}`} aria-label="Plans">
        <div className="tiers" style={{ ['--n' as string]: gridPlans.length }}>
          {gridPlans.map((plan) => (
            <PricingCard
              key={plan.code}
              plan={plan}
              featured={plan.code === featuredCode}
              onCheckout={setCheckoutPlan}
              currentPlanCode={currentPlanCode}
            />
          ))}
        </div>
        {enterprisePlan && <EnterpriseRow plan={enterprisePlan} currentPlanCode={currentPlanCode} />}
      </section>

      {gridPlans.length > 1 && <CompareTable plans={gridPlans} featuredCode={featuredCode} planModels={planModels} />}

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
