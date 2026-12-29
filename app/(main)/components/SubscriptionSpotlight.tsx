'use client'

import Link from 'next/link'
import { Check, Code2, GraduationCap, Rocket } from 'lucide-react'
import {
  formatPrice,
  planBenefits,
  resolvePlanBillingOption,
  type Plan,
} from '@/lib/plans'
import { useRelayLang } from './relayLang'
import styles from './SubscriptionSpotlight.module.css'

export interface SubscriptionSpotlightProps {
  /** Live catalog from `loadPublicPlans()`; `null` when the backend cannot be reached. */
  plans: Plan[] | null
  /** Optional small preview banner rendered above the cards. */
  notice?: string
  heading?: string
  intro?: string
}

type SlotKey = 'free' | 'student' | 'pro'

interface SlotData {
  key: SlotKey
  name: string
  priceLabel: string
  unit: string | null
  pricePending: boolean
  description: string
  tag: string | null
  features: string[]
  ctaLabel: string
  ctaHref: string
  featured: boolean
}

/** Typed view of the backend's free-form `limits` object (same shape `/plans` reads). */
interface PlanLimitsView {
  creditsPerPeriod?: number | null
  maxDailyTurns?: number | null
  bringYourOwnKey?: boolean
  features?: Record<string, { enabled?: boolean } | undefined> | null
}

/**
 * Non-price factual bullets, used when a slot has no live plan right now or the
 * catalog sends neither authored benefits nor limits. Never a number.
 */
const FACTUAL_FEATURES: Record<SlotKey, string[]> = {
  free: [
    'Your own API keys',
    'CLI, VS Code and desktop',
    'Review every diff before it applies',
    'Full agent: files, shell, MCP, skills',
  ],
  student: [
    'Hosted models on an entry budget',
    'Bring your own API keys too',
    'Swarm workers and per-role models',
    'Image and video generation',
  ],
  pro: [
    'Higher monthly credit allowance',
    'API access for hosted models',
    'Swarm workers and per-role models',
    'Image and video generation',
    'Telegram bot remote control',
  ],
}

const FACTUAL_FEATURES_KM: Record<SlotKey, string[]> = {
  free: [
    'កូនសោ API ផ្ទាល់ខ្លួនរបស់អ្នក',
    'CLI, VS Code និង desktop',
    'ពិនិត្យរាល់ diff មុនពេលអនុវត្ត',
    'ភ្នាក់ងារពេញលេញ៖ ឯកសារ shell MCP ជំនាញ',
  ],
  student: [
    'ម៉ូដែល hosted លើថវិកាចូលរួម',
    'នាំកូនសោ API ផ្ទាល់ខ្លួនផងដែរ',
    'Worker swarm និងម៉ូដែលតាមតួនាទី',
    'បង្កើតរូបភាព និងវីដេអូ',
  ],
  pro: [
    'ឥណទានប្រចាំខែខ្ពស់ជាង',
    'ការចូលដល់ API សម្រាប់ម៉ូដែល hosted',
    'Worker swarm និងម៉ូដែលតាមតួនាទី',
    'បង្កើតរូបភាព និងវីដេអូ',
    'បញ្ជាពីចម្ងាយតាម Telegram bot',
  ],
}

const FALLBACK_DESCRIPTION: Record<SlotKey, string> = {
  free: 'Bring your own API keys and run the full agent.',
  student: 'Hosted models for learning and building.',
  pro: 'Hosted models with more room for daily work.',
}

const FALLBACK_DESCRIPTION_KM: Record<SlotKey, string> = {
  free: 'នាំកូនសោ API ផ្ទាល់ខ្លួនរបស់អ្នក ហើយប្រើភ្នាក់ងារពេញលេញ។',
  student: 'ម៉ូដែល hosted សម្រាប់ការសិក្សា និងការបង្កើត។',
  pro: 'ម៉ូដែល hosted ជាមួយទំហំច្រើនសម្រាប់ការងារប្រចាំថ្ងៃ។',
}

function fallbackDescription(slot: SlotKey, name: string, km: boolean): string {
  if (slot === 'free') return (km ? FALLBACK_DESCRIPTION_KM : FALLBACK_DESCRIPTION).free
  if (slot === 'student') {
    if (km) return /student/i.test(name) ? 'កញ្ចប់ចូលរួមសម្រាប់អ្នកសិក្សា។' : 'កញ្ចប់ចូលរួមដែលសម្រួលដល់និស្សិត'
    return /student/i.test(name) ? 'An entry plan for learners.' : 'Student-friendly entry plan'
  }
  return (km ? FALLBACK_DESCRIPTION_KM : FALLBACK_DESCRIPTION).pro
}

function limitsOf(plan: Plan): PlanLimitsView {
  return (plan.limits ?? {}) as PlanLimitsView
}

/** Factual bullets derived only from the live `limits` payload. */
function limitFeatures(plan: Plan, km: boolean): string[] {
  const limits = limitsOf(plan)
  const items: string[] = []
  const credits =
    typeof limits.creditsPerPeriod === 'number' &&
    Number.isFinite(limits.creditsPerPeriod) &&
    limits.creditsPerPeriod > 0
      ? limits.creditsPerPeriod
      : null
  if (credits != null) {
    items.push(
      km
        ? `ឥណទាន hosted ${credits.toLocaleString('en-US')} ក្នុងមួយខែ`
        : `${credits.toLocaleString('en-US')} hosted credits a month`,
    )
  }
  if (limits.bringYourOwnKey !== false) items.push(km ? 'នាំកូនសោ API ផ្ទាល់ខ្លួនរបស់អ្នក' : 'Bring your own API keys')
  const features = limits.features ?? {}
  if (features.collaborator_swarm?.enabled === true) {
    items.push(km ? 'Worker swarm និងម៉ូដែលតាមតួនាទី' : 'Swarm workers and per-role models')
  }
  if (features.api_access?.enabled === true) {
    items.push(km ? 'ការចូលដល់ API សម្រាប់ម៉ូដែល hosted' : 'API access for hosted models')
  }
  if (features.image_generation?.enabled === true && features.video_generation?.enabled === true) {
    items.push(km ? 'បង្កើតរូបភាព និងវីដេអូ' : 'Image and video generation')
  }
  if (features.telegram?.enabled === true) {
    items.push(km ? 'បញ្ជាពីចម្ងាយតាម Telegram bot' : 'Telegram bot remote control')
  }
  if (features.multi_api_keys?.enabled === true) {
    items.push(km ? 'កូនសោច្រើនជាមួយការផ្លាស់ប្តូរជំនួស' : 'Multiple keys with failover')
  }
  if (features.ocr_access?.enabled === true && features.audio_access?.enabled === true) {
    items.push(km ? 'ចំណុចចូល OCR និងសំឡេង' : 'OCR and audio endpoints')
  }
  return items
}

/** Authored benefits win; otherwise derive from live limits; otherwise stay general. */
function featureList(plan: Plan | null, slot: SlotKey, km: boolean): string[] {
  const fallback = (km ? FACTUAL_FEATURES_KM : FACTUAL_FEATURES)[slot]
  if (!plan) return fallback.slice(0, 5)
  const authored = planBenefits(plan)
    .filter((benefit) => benefit.included)
    .map((benefit) => benefit.text.trim())
    .filter((text) => text.length > 0)
  const source = authored.length > 0 ? authored : limitFeatures(plan, km)
  const unique = Array.from(new Set(source))
  if (unique.length > 0) return unique.slice(0, 5)
  return fallback.slice(0, 5)
}

/** The monthly price the catalog shows; never a hard-coded number. */
function monthlyPriceCents(plan: Plan): number {
  const { option } = resolvePlanBillingOption(plan, 'monthly')
  if (option.interval === 'monthly' && option.priceCents > 0) return option.priceCents
  return plan.priceCents
}

function priceFor(plan: Plan | null, km: boolean): { label: string; unit: string | null; pending: boolean } {
  if (!plan) return { label: km ? 'ផ្ទៀងផ្ទាត់ពីប៊ីលីង' : 'Live from billing', unit: null, pending: true }
  const cents = monthlyPriceCents(plan)
  if (cents <= 0) return { label: '$0', unit: null, pending: false }
  return { label: formatPrice(cents), unit: km ? '/ ខែ' : '/ month', pending: false }
}

function planDescription(plan: Plan, slot: SlotKey, name: string, km: boolean): string {
  const authored = typeof plan.description === 'string' ? plan.description.trim() : ''
  return authored || fallbackDescription(slot, name, km)
}

function pickStudentPlan(plans: Plan[]): Plan | null {
  const named =
    plans.find((plan) => plan.code === 'student') ??
    plans.find((plan) => plan.name.toLowerCase().includes('student'))
  if (named) return named
  return plans.find((plan) => plan.code === 'basic') ?? null
}

function buildSlot(key: SlotKey, plan: Plan | null, name: string, km: boolean): SlotData {
  const price = priceFor(plan, km)
  const description = plan ? planDescription(plan, key, name, km) : fallbackDescription(key, name, km)
  const badge = plan?.badgeText?.trim() ?? ''
  const tag =
    key === 'student'
      ? badge || (km ? 'សម្រាប់អ្នកសិក្សា' : /student/i.test(name) ? 'For learners' : 'Student spotlight')
      : badge || null
  const ctaLabel =
    key === 'free'
      ? km
        ? 'ចាប់ផ្តើមដោយឥតគិតថ្លៃ'
        : 'Get started free'
      : key === 'student'
        ? plan
          ? km
            ? `ចាប់ផ្តើមជាមួយ ${name}`
            : `Start with ${name}`
          : km
            ? 'រកមើលកញ្ចប់តម្លៃ'
            : 'Explore plans'
        : plan
          ? km
            ? `ជ្រើស ${name}`
            : `Choose ${name}`
          : km
            ? 'រកមើលកញ្ចប់តម្លៃ'
            : 'Explore plans'
  return {
    key,
    name,
    priceLabel: price.label,
    unit: price.unit,
    pricePending: price.pending,
    description,
    tag,
    features: featureList(plan, key, km),
    ctaLabel,
    ctaHref: key === 'free' ? '/download' : '/plans',
    featured: key === 'student',
  }
}

function SlotIcon({ slot }: { slot: SlotKey }) {
  if (slot === 'student') {
    return <GraduationCap size={22} strokeWidth={1.6} aria-hidden="true" />
  }
  if (slot === 'pro') {
    return <Rocket size={22} strokeWidth={1.6} aria-hidden="true" />
  }
  return <Code2 size={22} strokeWidth={1.6} aria-hidden="true" />
}

export default function SubscriptionSpotlight({
  plans,
  notice,
  heading,
  intro,
}: SubscriptionSpotlightProps) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const activePersonal = (plans ?? []).filter(
    (plan) => plan.availability === 'active' && !plan.isTeamPlan && plan.planKind !== 'addon',
  )
  const freePlan = activePersonal.find((plan) => plan.code === 'free') ?? null
  const studentPlan = pickStudentPlan(activePersonal)
  const proPlan = activePersonal.find((plan) => plan.code === 'pro') ?? null
  const offline = !freePlan && !studentPlan && !proPlan

  const slots: SlotData[] = [
    buildSlot('free', freePlan, freePlan?.name?.trim() || (km ? 'ឥតគិតថ្លៃ' : 'Free'), km),
    buildSlot(
      'student',
      studentPlan,
      studentPlan?.name?.trim() || (km ? 'Student / កម្រិតចូលរួម' : 'Student / entry tier'),
      km,
    ),
    buildSlot('pro', proPlan, proPlan?.name?.trim() || 'Pro', km),
  ]

  const noticeText = notice?.trim()

  return (
    <section className={styles.root} aria-labelledby={heading ? 'subscription-spotlight-title' : undefined}>
      <header className={styles.head}>
        <div className={styles.kickerRow}>
          <p className={styles.kicker}>{km ? 'គំរូការជាវ' : 'Subscription model'}</p>
          {!offline && (
            <span className={styles.liveTag}>
              <span className={styles.liveDot} aria-hidden="true" />
              {km ? 'តម្លៃផ្ទាល់' : 'Live pricing'}
            </span>
          )}
        </div>
        {heading && (
          <h2 id="subscription-spotlight-title" className={styles.title}>
            {heading}
          </h2>
        )}
        {intro && <p className={styles.intro}>{intro}</p>}
      </header>

      {noticeText && (
        <p className={styles.notice}>
          <span className={styles.noticeDot} aria-hidden="true" />
          <span>{noticeText}</span>
        </p>
      )}

      {offline && (
        <div className={styles.offline} role="status">
          <p className={styles.offlineText}>
            {km
              ? 'មិនអាចទាក់ទងកាតាឡុកកញ្ចប់តម្លៃផ្ទាល់បានទេ — សូមភ្ជាប់ backend ដើម្បីផ្ទុកតម្លៃ និងកម្រិតឥណទានពិតប្រាកដ។'
              : 'Live plan catalog could not be reached — connect the backend to load exact prices and allowances.'}
          </p>
          <Link href="/plans" className={`${styles.cta} ${styles.ctaPrimary} ${styles.offlineLink}`}>
            {km ? 'បើកទំព័រកញ្ចប់តម្លៃពេញលេញ' : 'Open full plans page'}
          </Link>
        </div>
      )}

      <div className={styles.grid}>
        {slots.map((slot) => (
          <article
            key={slot.key}
            className={`${styles.card} ${slot.featured ? styles.cardFeatured : ''}`}
          >
            <div className={styles.cardTop}>
              <span className={styles.iconBox} aria-hidden="true">
                <SlotIcon slot={slot.key} />
              </span>
              {slot.tag && <span className={styles.tag}>{slot.tag}</span>}
            </div>
            <h3 className={styles.cardTitle}>{slot.name}</h3>
            <p className={styles.priceRow}>
              <span className={slot.pricePending ? styles.pricePending : styles.price}>
                {slot.priceLabel}
              </span>
              {slot.unit && <span className={styles.unit}>{slot.unit}</span>}
            </p>
            {slot.pricePending && (
              <p className={styles.priceNote}>
                {km ? 'តម្លៃផ្ទុកពី API ប៊ីលីង' : 'Price loads from billing API'}
              </p>
            )}
            <p className={styles.desc}>{slot.description}</p>
            <div className={styles.rule} aria-hidden="true" />
            <ul className={styles.features}>
              {slot.features.map((text) => (
                <li key={text} className={styles.feature}>
                  <span className={styles.check} aria-hidden="true">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  <span>{text}</span>
                </li>
              ))}
            </ul>
            <Link
              href={slot.ctaHref}
              className={`${styles.cta} ${
                slot.featured && !offline ? styles.ctaPrimary : styles.ctaGhost
              }`}
            >
              {slot.ctaLabel}
            </Link>
          </article>
        ))}
      </div>

      <p className={styles.foot}>
        {km ? (
          <>
            ឈ្មោះកញ្ចប់ តម្លៃ និងកម្រិតឥណទានផ្ទុកផ្ទាល់ពីប៊ីលីង។ កាត ឬ Bakong KHQR នៅកម្ពុជា
            &middot; គ្មានការបន្តដោយស្វ័យប្រវត្តិទេ។{' '}
          </>
        ) : (
          <>
            Plan names, prices and credit allowances load live from billing. Card or Bakong KHQR in
            Cambodia &middot; no automatic renewal.{' '}
          </>
        )}
        <Link href="/plans" className={styles.footLink}>
          {km ? 'ប្រៀបធៀបកញ្ចប់ទាំងអស់ និងកម្រិតក្រុម →' : 'Compare all plans & team tiers →'}
        </Link>
      </p>
    </section>
  )
}
