'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import './plans.css'

/* --------------------------------------------------------------------------
   Illustrative snapshot. Nothing here is fetched live.
   Sources: lib/devMockFixtures.ts (DEV_MOCK_PLANS, DEV_MOCK_PLAN_MODELS,
   DEV_MOCK_MODELS), app/(main)/plans/PlansView.tsx (PLAN_DESCRIPTIONS,
   fallback benefits, compare rows) and the bundled docs chapters 18-20.
   Personal ladder only: Free -> Basic -> Pro -> Plus -> Max.
   -------------------------------------------------------------------------- */

const PLANS = [
  {
    code: 'free',
    name: 'Free',
    priceCents: 0,
    credits: 0,
    weekly: 0,
    models: 0,
    agentTools: false,
    api: false,
    descEn: 'Bring your own keys. The full agent, at no cost.',
    descKm: 'នាំកូនសោផ្ទាល់ខ្លួនរបស់អ្នក។ ភ្នាក់ងារពេញលេញ ដោយមិនចំណាយ។',
  },
  {
    code: 'basic',
    name: 'Basic',
    priceCents: 300,
    credits: 15000,
    weekly: 3750,
    models: 5,
    agentTools: true,
    api: false,
    descEn: 'Hosted models at the lowest price, plus every BYOK feature.',
    descKm: 'ម៉ូដែលបង្ហោះក្នុងតម្លៃទាបបំផុត បូករួមមុខងារ BYOK ទាំងអស់។',
  },
  {
    code: 'pro',
    name: 'Pro',
    priceCents: 1000,
    credits: 50000,
    weekly: 12500,
    models: 10,
    agentTools: true,
    api: true,
    descEn: 'Hosted models with no keys to manage, and API access.',
    descKm: 'ម៉ូដែលបង្ហោះដោយមិនចាំបាច់គ្រប់គ្រងកូនសោ និងការចូលប្រើ API។',
  },
  {
    code: 'pro_plus',
    name: 'Plus',
    priceCents: 2000,
    credits: 115000,
    weekly: 28750,
    models: 10,
    agentTools: true,
    api: true,
    descEn: 'More monthly credits for daily, heavier use.',
    descKm: 'ឥណទានប្រចាំខែច្រើនជាង សម្រាប់ការប្រើប្រាស់ប្រចាំថ្ងៃកាន់តែច្រើន។',
  },
  {
    code: 'max',
    name: 'Max',
    priceCents: 5000,
    credits: 300000,
    weekly: 75000,
    models: 10,
    agentTools: true,
    api: true,
    descEn: 'The largest allowance, for running agents all day.',
    descKm: 'ឥណទានច្រើនបំផុត សម្រាប់ដំណើរការភ្នាក់ងារពេញមួយថ្ងៃ។',
  },
]

// Term discounts mirror billingOptionsFor() in lib/devMockFixtures.ts.
const INTERVALS = [
  { id: 'monthly', months: 1, off: 0 },
  { id: 'quarterly', months: 3, off: 5 },
  { id: 'semiannual', months: 6, off: 10 },
  { id: 'yearly', months: 12, off: 20 },
]

const ROWS = [
  { key: 'credits' },
  { key: 'pace' },
  { key: 'models' },
  { key: 'byok' },
  { key: 'tools' },
  { key: 'api' },
]

// Demo catalog order from DEV_MOCK_MODELS / DEV_MOCK_PLAN_MODELS.
const MODELS_BASIC = [
  'DeepSeek V4 Flash',
  'DeepSeek V4 Pro',
  'GPT-OSS 120B',
  'Llama 4',
  'MiniMax M3',
]

const MODELS_ALL = [
  'DeepSeek V4 Flash',
  'DeepSeek V4 Pro',
  'LongCat 2.0',
  'GLM-5.2',
  'Kimi K2.7 Code',
  'MiniMax M3',
  'Llama 4',
  'GPT-OSS 120B',
  'Qwen3.5 397B',
  'Qwen3.5 122B',
]

const EMPTY_GEO = {
  ready: false,
  w: 0,
  h: 0,
  xmid: 0,
  spineTop: 0,
  spineBottom: 0,
  paths: [],
}

const UI = {
  en: {
    kicker: 'Plans',
    h1: 'Start on Free. Trace what every plan unlocks.',
    lead: 'The left card is the plan as it sells — price, credits and limits. The fox carries each line across to what it means in a working RayuCode session. Pick a plan, pick a billing term, or activate any line to follow its trail.',
    dataNote: 'Illustrative preview data — not live pricing',
    planGroup: 'Choose a plan',
    termGroup: 'Billing term',
    termFree: 'Free has no billing term — $0 with no hosted credit pool.',
    monthlyBilled: 'Billed monthly',
    save: (off) => `Save ${off}%`,
    effective: (price) => `≈ ${price}/mo effective`,
    perMo: '/mo',
    outcomeHead: 'What it means in practice',
    outcomeLead:
      'Every outcome stays readable. Activating a plan line lights its track and lands the fox on the matching card.',
    trailSr:
      'Decorative fox trail: each line on the left plan card is linked by a track to its matching outcome card on the right.',
    rows: {
      credits: 'Hosted credits',
      pace: 'Pacing & limits',
      models: 'Hosted models',
      byok: 'Own keys (BYOK)',
      tools: 'Agent features',
      api: 'API access',
    },
    terms: {
      monthly: 'Monthly',
      quarterly: '3 months',
      semiannual: '6 months',
      yearly: '1 year',
    },
    termSuffix: {
      monthly: '/ month',
      quarterly: '/ 3 months',
      semiannual: '/ 6 months',
      yearly: '/ year',
    },
    none: 'None',
    openCredits: 'Open credits view',
    openModels: 'Open models view',
    included: 'Included',
    notIncluded: 'Not included',
    checks: {
      full: 'Full agent: files, shell, MCP, skills',
      swarm: 'Swarm workers & model per role',
      media: 'Image & video generation',
      telegram: 'Telegram bot remote control',
    },
    provenance:
      'Illustrative snapshot, not live pricing. Prices, allowances, model lists and context windows follow the repo’s synthetic demo catalog (lib/devMockFixtures.ts) and the bundled plans and credits docs (chapters 18–20). Term prices apply the demo catalog’s 5% / 10% / 20% discounts. Nothing here signs in, checks out or charges.',
    creditLine: (n) => `${n} hosted credits a month`,
    creditLineFree: 'no hosted credits, BYOK only',
    announcePlan: (name, priceLine, creditLine) =>
      `${name} selected. ${priceLine}. ${creditLine}.`,
    announceTerm: (label, price, suffix) => `${label}: ${price} ${suffix}.`,
  },
  km: {
    kicker: 'កញ្ចប់តម្លៃ',
    h1: 'ចាប់ផ្តើមពី Free។ តាមដានអ្វីដែលកញ្ចប់នីមួយៗបើកឱ្យ។',
    lead: 'កាតខាងឆ្វេងបង្ហាញកញ្ចប់តម្លៃដូចដែលវាលក់ — តម្លៃ ឥណទាន និងដែនកំណត់។ កញ្ជ្រោងនាំបន្ទាត់នីមួយៗទៅរកអត្ថន័យជាក់ស្តែងក្នុងវគ្គប្រើ RayuCode។ ជ្រើសកញ្ចប់ ជ្រើសរយៈពេលបង់ប្រាក់ ឬចុចបន្ទាត់ណាមួយ ដើម្បីតាមដានផ្លូវរបស់វា។',
    dataNote: 'ទិន្នន័យឧទាហរណ៍ — មិនមែនតម្លៃផ្ទាល់ទេ',
    planGroup: 'ជ្រើសរើសកញ្ចប់តម្លៃ',
    termGroup: 'រយៈពេលបង់ប្រាក់',
    termFree: 'Free គ្មានរយៈពេលបង់ប្រាក់ទេ — $0 និងគ្មានអាងឥណទានម៉ូដែលបង្ហោះ។',
    monthlyBilled: 'គិតប្រាក់ប្រចាំខែ',
    save: (off) => `សន្សំ ${off}%`,
    effective: (price) => `≈ ${price} ក្នុងមួយខែ`,
    perMo: '/ខែ',
    outcomeHead: 'អត្ថន័យជាក់ស្តែង',
    outcomeLead:
      'លទ្ធផលនីមួយៗនៅតែអានបានជានិច្ច។ ចុចបន្ទាត់ណាមួយ នោះផ្លូវរបស់វានឹងភ្លឺ ហើយកញ្ជ្រោងនឹងទៅដល់កាតដែលត្រូវគ្នា។',
    trailSr:
      'ផ្លូវកញ្ជ្រោងតុបតែង៖ បន្ទាត់នីមួយៗលើកាតកញ្ចប់តម្លៃខាងឆ្វេង ត្រូវបានភ្ជាប់ដោយផ្លូវទៅកាន់កាតលទ្ធផលដែលត្រូវគ្នានៅខាងស្តាំ។',
    rows: {
      credits: 'ឥណទានម៉ូដែលបង្ហោះ',
      pace: 'ចង្វាក់ និងដែនកំណត់',
      models: 'ម៉ូដែលបង្ហោះ',
      byok: 'កូនសោផ្ទាល់ខ្លួន (BYOK)',
      tools: 'មុខងារភ្នាក់ងារ',
      api: 'ការចូលប្រើ API',
    },
    terms: {
      monthly: 'ប្រចាំខែ',
      quarterly: '3 ខែ',
      semiannual: '6 ខែ',
      yearly: '1 ឆ្នាំ',
    },
    termSuffix: {
      monthly: '/ ខែ',
      quarterly: '/ 3 ខែ',
      semiannual: '/ 6 ខែ',
      yearly: '/ ឆ្នាំ',
    },
    none: 'គ្មាន',
    openCredits: 'មើលទិដ្ឋភាពឥណទាន',
    openModels: 'មើលទិដ្ឋភាពម៉ូដែល',
    included: 'រួមបញ្ចូល',
    notIncluded: 'មិនរួមបញ្ចូល',
    checks: {
      full: 'ភ្នាក់ងារពេញលេញ៖ ឯកសារ, shell, MCP, skills',
      swarm: 'កម្មករ Swarm និងម៉ូដែលតាមតួនាទី',
      media: 'ការបង្កើតរូបភាព និងវីដេអូ',
      telegram: 'ការគ្រប់គ្រងពីចម្ងាយតាមបុត Telegram',
    },
    provenance:
      'ឧទាហរណ៍សម្រាប់មើលជាមុន មិនមែនតម្លៃផ្ទាល់ទេ។ តម្លៃ ឥណទាន បញ្ជីម៉ូដែល និងបរិបទ ផ្អែកលើកាតាឡុកឧទាហរណ៍ក្នុង lib/devMockFixtures.ts និងឯកសារកញ្ចប់តម្លៃ/ឥណទាន (ជំពូក 18–20)។ តម្លៃតាមរយៈប្រើការបញ្ចុះតម្លៃ 5% / 10% / 20% របស់កាតាឡុកឧទាហរណ៍។ គ្មានការចូលគណនី ការបង់ប្រាក់ ឬការគិតថ្លៃនៅទីនេះទេ។',
    creditLine: (n) => `ឥណទានម៉ូដែលបង្ហោះ ${n} ក្នុងមួយខែ`,
    creditLineFree: 'គ្មានឥណទានម៉ូដែលបង្ហោះ ប្រើបានតែ BYOK',
    announcePlan: (name, priceLine, creditLine) =>
      `បានជ្រើស ${name}។ ${priceLine}។ ${creditLine}។`,
    announceTerm: (label, price, suffix) => `${label}៖ ${price} ${suffix}។`,
  },
}

/* ---------------------------------- helpers -- */

const fmt = (n) => Number(n).toLocaleString('en-US')

function usd(cents) {
  const value = cents / 100
  if (value % 1 === 0) return `$${fmt(value)}`
  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function termPriceCents(plan, term) {
  if (plan.priceCents === 0) return 0
  return Math.round((plan.priceCents * term.months * (100 - term.off)) / 100)
}

function rowCopy(plan, key, isKm, ui) {
  if (key === 'credits') {
    if (plan.credits === 0) {
      return { main: isKm ? 'គ្មាន' : 'None', sub: isKm ? 'BYOK តែប៉ុណ្ណោះ' : 'BYOK only' }
    }
    return {
      main: `${fmt(plan.credits)} ${isKm ? '/ ខែ' : '/ month'}`,
      sub: '',
    }
  }
  if (key === 'pace') {
    if (plan.weekly === 0) {
      return {
        main: isKm ? '50 វេន / ថ្ងៃ UTC' : '50 turns / UTC day',
        sub: isKm ? 'គ្មានចង្វាក់ឥណទាន' : 'no credit pacing',
      }
    }
    const session = Math.round(plan.weekly * 0.05)
    return {
      main: isKm ? `${fmt(plan.weekly)} / សប្តាហ៍` : `${fmt(plan.weekly)} / week`,
      sub: isKm
        ? `≈${fmt(session)} / 5 ម៉ោង · គ្មានកំណត់វេន`
        : `≈${fmt(session)} / 5 h · no turn cap`,
    }
  }
  if (key === 'models') {
    if (plan.models === 0) {
      return { main: ui.none, sub: isKm ? 'កូនសោផ្ទាល់ខ្លួនតែប៉ុណ្ណោះ' : 'own keys only' }
    }
    return {
      main: isKm ? `${plan.models} ម៉ូដែល` : `${plan.models} models`,
      sub: isKm ? 'បរិបទរហូតដល់ 1M' : 'up to 1M context',
    }
  }
  if (key === 'byok') {
    return {
      main: isKm ? 'រួមបញ្ចូល' : 'Included',
      sub: isKm ? 'អ្នកផ្តល់សេវា 30+' : '30+ providers',
    }
  }
  if (key === 'tools') {
    if (!plan.agentTools) {
      return {
        main: isKm ? 'ភ្នាក់ងារស្នូលតែប៉ុណ្ណោះ' : 'Core agent only',
        sub: isKm ? 'គ្មាន Swarm រូបភាព/វីដេអូ ឬ Telegram' : 'no swarm, media or Telegram',
      }
    }
    return {
      main: isKm ? 'ឧបករណ៍ពេញលេញ' : 'Full toolkit',
      sub: isKm
        ? 'Swarm · ម៉ូដែលតាមតួនាទី · រូបភាព/វីដេអូ · Telegram'
        : 'swarm · per-role models · media · Telegram',
    }
  }
  // api
  if (!plan.api) {
    return {
      main: isKm ? 'មិនរួមបញ្ចូល' : 'Not included',
      sub: isKm ? 'BYOK នៅដំណើរការ' : 'BYOK still works',
    }
  }
  return {
    main: isKm ? 'រួមបញ្ចូល' : 'Included',
    sub: isKm ? 'កូនសោ Rayu សម្រាប់ម៉ូដែលបង្ហោះ' : 'Rayu keys for hosted models',
  }
}

/* ---------------------------------- motion hooks -- */

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(query.matches)
    sync()
    if (query.addEventListener) {
      query.addEventListener('change', sync)
      return () => query.removeEventListener('change', sync)
    }
    query.addListener(sync)
    return () => query.removeListener(sync)
  }, [])
  return reduced
}

function useCountUp(target, reduced) {
  const [value, setValue] = useState(target)
  const fromRef = useRef(target)
  useEffect(() => {
    const from = fromRef.current
    fromRef.current = target
    if (reduced || from === target) {
      setValue(target)
      return undefined
    }
    let raf = 0
    const start = performance.now()
    const duration = 520
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(Math.round(from + (target - from) * eased))
      if (t < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, reduced])
  return value
}

/* ---------------------------------- fox artwork -- */

function DenFox({ gradientId }) {
  return (
    <svg
      className="di-plans-den-svg"
      viewBox="0 0 120 112"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="di-plans-stop-a" />
          <stop offset="0.52" className="di-plans-stop-b" />
          <stop offset="1" className="di-plans-stop-c" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="54" r="46" className="di-plans-den-halo" />
      <g fill={`url(#${gradientId})`}>
        <path d="M27 45 L29 10 L52 35 Z" />
        <path d="M93 45 L91 10 L68 35 Z" />
        <path d="M21 46 L45 33 L60 41 L75 33 L99 46 L86 63 L72 71 L60 93 L48 71 L34 63 Z" />
      </g>
      <g className="di-plans-den-inner">
        <path d="M33 37 L34 20 L46 34 Z" />
        <path d="M87 37 L86 20 L74 34 Z" />
      </g>
      <g className="di-plans-den-face">
        <path d="M34 48 L55 54 L42 60 Z" />
        <path d="M86 48 L65 54 L78 60 Z" />
        <path d="M55 68 L65 68 L60 75 Z" />
      </g>
      <path d="M60 93 L60 111" className="di-plans-den-stem" />
    </svg>
  )
}

function TrackMap({
  geo,
  activeRow,
  tick,
  patternId,
  glowId,
  pathRefs,
  runnerRef,
}) {
  if (!geo.ready || geo.paths.length === 0) return null
  const active = geo.paths[activeRow]
  const junction = active ? active.my : geo.spineTop
  const liveKey = `${activeRow}-${tick}`

  return (
    <svg
      className="di-plans-map"
      width={geo.w}
      height={geo.h}
      viewBox={`0 0 ${geo.w} ${geo.h}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={patternId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" className="di-plans-stop-b" />
          <stop offset="0.55" className="di-plans-stop-a" />
          <stop offset="1" className="di-plans-stop-c" />
        </linearGradient>
        <filter id={glowId} x="-40%" y="-120%" width="180%" height="340%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      <path
        d={`M ${geo.xmid} ${geo.spineTop} L ${geo.xmid} ${geo.spineBottom}`}
        className="di-plans-spine"
      />

      {geo.paths.map((p, i) => (
        <path
          key={`base-${i}`}
          ref={(el) => {
            pathRefs.current[i] = el
          }}
          d={p.d}
          className="di-plans-track"
        />
      ))}

      <g className="di-plans-nodes">
        {geo.paths.map((p, i) => (
          <g
            key={`node-${i}`}
            className={i === activeRow ? 'di-plans-node is-on' : 'di-plans-node'}
          >
            <circle cx={p.x1} cy={p.y1} r="4.2" className="di-plans-node-dot" />
            <rect
              x={p.mx - 4.4}
              y={p.my - 4.4}
              width="8.8"
              height="8.8"
              rx="1.6"
              transform={`rotate(45 ${p.mx} ${p.my})`}
              className="di-plans-node-junction"
            />
            <circle cx={p.x2} cy={p.y2} r="4.2" className="di-plans-node-dot" />
          </g>
        ))}
      </g>

      {active ? (
        <g key={`live-${liveKey}`}>
          {junction >= geo.spineTop ? (
            <path
              d={`M ${geo.xmid} ${geo.spineTop} L ${geo.xmid} ${junction}`}
              className="di-plans-spine-live"
              pathLength="1"
            />
          ) : null}
          <path
            d={active.d}
            className="di-plans-track-glow"
            filter={`url(#${glowId})`}
            style={{ stroke: `url(#${patternId})` }}
          />
          <path
            d={active.d}
            className="di-plans-track-live"
            pathLength="1"
            style={{ stroke: `url(#${patternId})` }}
          />
        </g>
      ) : null}

      <g ref={runnerRef} className="di-plans-runner">
        <circle r="17" className="di-plans-runner-halo" />
        <circle r="11" className="di-plans-runner-body" />
        <path
          d="M -5.2 -1.4 L -4.7 -6.4 L -1.6 -3.4 L 1.6 -3.4 L 4.7 -6.4 L 5.2 -1.4 L 2.8 2.2 L 0 5.8 L -2.8 2.2 Z"
          className="di-plans-runner-fox"
        />
      </g>
    </svg>
  )
}

function CheckRow({ on, label, ui }) {
  return (
    <li className={on ? 'di-plans-check' : 'di-plans-check is-off'}>
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" className="di-plans-check-ic">
        {on ? (
          <path
            d="M3.2 8.4 L6.4 11.4 L12.8 4.8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d="M4 8 H12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        )}
      </svg>
      <span className="di-plans-check-tx">{label}</span>
      <span className="di-sr">{on ? ` — ${ui.included}` : ` — ${ui.notIncluded}`}</span>
    </li>
  )
}

/* ---------------------------------- outcome copy -- */

function OutcomeInner({ rowKey, plan, isKm, ui, onView }) {
  const openCredits = typeof onView === 'function' ? (
    <div className="di-plans-out-actions">
      <button
        type="button"
        className="di-secondary di-plans-out-btn"
        onClick={() => onView('credits')}
      >
        {ui.openCredits}
      </button>
    </div>
  ) : null

  const openModels = typeof onView === 'function' ? (
    <div className="di-plans-out-actions">
      <button
        type="button"
        className="di-secondary di-plans-out-btn"
        onClick={() => onView('models')}
      >
        {ui.openModels}
      </button>
    </div>
  ) : null

  if (rowKey === 'credits') {
    if (plan.credits === 0) {
      return (
        <div className="di-plans-out-inner">
          <h3 className="di-plans-out-title">
            {isKm ? 'គ្មានអាងម៉ូដែលបង្ហោះ — អ្នកនាំកូនសោមក។' : 'No hosted pool — you bring the keys.'}
          </h3>
          <p className="di-plans-out-text">
            {isKm
              ? 'Free គ្មានឥណទានប្រចាំខែសម្រាប់ម៉ូដែលដែល Rayu បង្ហោះទេ។ ភ្នាក់ងារពេញលេញនៅតែដំណើរការលើកូនសោ API ផ្ទាល់ខ្លួនរបស់អ្នកសម្រាប់អ្នកផ្តល់សេវា 30+ ហើយការប្រើប្រាស់ម៉ូដែលបង្ហោះត្រូវរាប់ជាវេនវិញ៖ 50 វេនក្នុងមួយថ្ងៃ UTC។'
              : 'Free has no monthly Rayu-hosted credit pool. The full agent still runs on your own API keys for 30+ providers, and hosted use is counted in turns instead: 50 per UTC day.'}
          </p>
          <p className="di-plans-out-note">
            {isKm
              ? 'ឥណទានគិតលើម៉ូដែលដែល Rayu បង្ហោះប៉ុណ្ណោះ តាម token នីមួយៗ។'
              : 'Credits meter Rayu-hosted models only, priced per token across input, output and cache buckets.'}
          </p>
          {openCredits}
        </div>
      )
    }
    // Docs worked example: 8k input + 2k output on DeepSeek V4 Pro = 10 credits.
    const exampleTurns = fmt(Math.round(plan.credits / 10))
    return (
      <div className="di-plans-out-inner">
        <h3 className="di-plans-out-title">
          {isKm
            ? `អាងឥណទានប្រចាំខែ ${fmt(plan.credits)} សម្រាប់ម៉ូដែលដែល Rayu បង្ហោះ។`
            : `${fmt(plan.credits)} credits a month for Rayu-hosted models.`}
        </h3>
        <p className="di-plans-out-text">
          {isKm
            ? `ឧទាហរណ៍ក្នុងឯកសារ៖ វេន DeepSeek V4 Pro មួយ (បញ្ចូល 8k + ចេញ 2k token គ្មាន cache) ចំណាយ 10 ឥណទាន — ដូច្នេះ ${fmt(plan.credits)} ឥណទានគ្រប់គ្រាន់សម្រាប់ប្រហែល ${exampleTurns} វេនបែបនោះ។`
            : `Worked example from the docs: one DeepSeek V4 Pro turn (8k input + 2k output, no cache) costs 10 credits — so ${fmt(plan.credits)} credits cover roughly ${exampleTurns} turns of that shape.`}
        </p>
        <p className="di-plans-out-note">
          {isKm
            ? 'ការគណនាឧទាហរណ៍ពីឯកសារ មិនមែនការព្យាករការប្រើប្រាស់ទេ។ ឥណទានដែលមិនប្រើ មិនរមៀលទៅខែបន្ទាប់ទេ។'
            : 'Illustrative arithmetic from a documented example, not a usage forecast. Unused plan credits do not roll over at renewal.'}
        </p>
        {openCredits}
      </div>
    )
  }

  if (rowKey === 'pace') {
    if (plan.weekly === 0) {
      return (
        <div className="di-plans-out-inner">
          <h3 className="di-plans-out-title">
            {isKm ? 'រាប់ជាវេន៖ 50 វេនក្នុងមួយថ្ងៃ UTC។' : 'Counted in turns: 50 per UTC day.'}
          </h3>
          <p className="di-plans-out-text">
            {isKm
              ? 'Free គ្មានឥណទានឱ្យគ្រប់គ្រងចង្វាក់ទេ ដូច្នេះវាប្រើដែនកំណត់វេនប្រចាំថ្ងៃជំនួសវិញ។ វាកំណត់ឡើងវិញពាក់កណ្តាលអធ្រាត្រ UTC ហើយសំណើដែលត្រូវបដិសេធមុនពេលចាប់ផ្តើមមិនបានប្រើវេនទេ។ កុងតាក់បិទចង្វាក់ក្នុងផ្ទាំងគ្រប់គ្រង ជាការគ្រប់គ្រងពី Basic ឡើងទៅ។'
              : 'Free has no credit allowance to pace, so it uses a daily turn cap instead. It resets at midnight UTC, and a request refused up front burns no turn. The dashboard’s pacing switch is a Basic-and-above control.'}
          </p>
        </div>
      )
    }
    const session = Math.round(plan.weekly * 0.05)
    return (
      <div className="di-plans-out-inner">
        <h3 className="di-plans-out-title">
          {isKm
            ? `${fmt(plan.weekly)} ក្នុងមួយសប្តាហ៍ ≈${fmt(session)} ក្នុងបង្អួច 5 ម៉ោង។`
            : `${fmt(plan.weekly)} a week, ≈${fmt(session)} per 5-hour window.`}
        </h3>
        <p className="di-plans-out-text">
          {isKm
            ? 'ចង្វាក់គ្រាន់តែពន្យារការចំណាយ — មិនកាត់បន្ថយឥណទានទេ។ ថវិកាប្រចាំសប្តាហ៍កំណត់ឡើងវិញថ្ងៃច័ន្ទ 00:00 UTC ហើយបង្អួច 5 ម៉ោងរំសាយនៅពេលការចំណាយចាស់ៗផុតកាលកំណត់។ គ្មានដែនកំណត់វេនប្រចាំថ្ងៃទេ ហើយ Basic ឡើងទៅអាចបិទចង្វាក់ ដើម្បីប្រើឥណទានពេញមួយរយៈពេលក្នុងពេលតែមួយ។'
            : 'Pacing delays spending — it never removes credits. The weekly budget resets Monday 00:00 UTC and the 5-hour window frees as its oldest spend ages out. There is no daily turn cap, and Basic and above can switch pacing off to use the whole period allowance at once.'}
        </p>
        <p className="di-plans-out-note">
          {isKm
            ? 'បង្អួច 5 ម៉ោងបញ្ចេញ 5% នៃថវិកាប្រចាំសប្តាហ៍។'
            : 'The 5-hour window releases 5% of the weekly budget.'}
        </p>
      </div>
    )
  }

  if (rowKey === 'models') {
    if (plan.models === 0) {
      return (
        <div className="di-plans-out-inner">
          <h3 className="di-plans-out-title">
            {isKm ? 'Free គ្មានម៉ូដែលដែល Rayu បង្ហោះទេ។' : 'No Rayu-hosted models on Free.'}
          </h3>
          <p className="di-plans-out-text">
            {isKm
              ? 'អ្នកជ្រើសពីកាតាឡុករបស់អ្នកផ្តល់សេវាផ្ទាល់ខ្លួនជំនួសវិញ។ ម៉ូដែលដែល Rayu បង្ហោះ — និងអត្រាឥណទានតាម token របស់វា — ចាប់ផ្តើមពី Basic។'
              : 'You pick from your own providers’ catalogs instead. Rayu-hosted models — and their per-token credit rates — start on Basic.'}
          </p>
        </div>
      )
    }
    const list = plan.models >= 10 ? MODELS_ALL : MODELS_BASIC
    return (
      <div className="di-plans-out-inner">
        <h3 className="di-plans-out-title">
          {isKm
            ? plan.models >= 10
              ? 'កាតាឡុកឧទាហរណ៍ទាំងមូល៖ ម៉ូដែលបង្ហោះ 10។'
              : 'ម៉ូដែលបង្ហោះចំនួនប្រាំបានបើក។'
            : plan.models >= 10
              ? 'The whole demo catalog: 10 hosted models.'
              : 'Five hosted models open up.'}
        </h3>
        <ul className="di-plans-models">
          {list.map((name) => (
            <li key={name} className="di-plans-model">
              {name}
            </li>
          ))}
        </ul>
        <p className="di-plans-out-text">
          {isKm
            ? plan.models >= 10
              ? 'អ្វីៗដែល Basic បើក បន្ថែម LongCat 2.0, GLM-5.2, Kimi K2.7 Code និង Qwen3.5 ទាំងពីរ។ បរិបទនៅតែជារបស់ម៉ូដែល៖ 1M លើ DeepSeek V4 Pro, 256K លើ Kimi K2.7 Code និង 128K លើ MiniMax M3។'
              : 'ប្តូរម៉ូដែលបានគ្រប់ពេលដោយ /model។ បរិបទជាលក្ខណៈរបស់ម៉ូដែល មិនមែនរបស់កញ្ចប់ទេ៖ DeepSeek V4 Pro អានបាន 1M token រីឯ Llama 4 អានបាន 128K។'
            : plan.models >= 10
              ? 'Everything Basic opens, plus LongCat 2.0, GLM-5.2, Kimi K2.7 Code and the Qwen3.5 pair. Context still belongs to the model: 1M on DeepSeek V4 Pro, 256K on Kimi K2.7 Code, 128K on MiniMax M3.'
              : 'Switch between them any time with /model. Context belongs to the model, not the plan: DeepSeek V4 Pro reads 1M tokens while Llama 4 reads 128K.'}
        </p>
        <p className="di-plans-out-note">
          {isKm
            ? 'បញ្ជីម៉ូដែលជាកាតាឡុកឧទាហរណ៍ — កាតាឡុកផ្ទាល់អាចខុសគ្នា។'
            : 'Model list is the demo catalog — the live catalog can differ.'}
        </p>
        {openModels}
      </div>
    )
  }

  if (rowKey === 'byok') {
    return (
      <div className="di-plans-out-inner">
        <h3 className="di-plans-out-title">
          {isKm
            ? 'កូនសោផ្ទាល់ខ្លួនរបស់អ្នក ដំណើរការលើគ្រប់កញ្ចប់។'
            : 'Your own provider keys work on every plan.'}
        </h3>
        <p className="di-plans-out-text">
          {isKm
            ? 'នាំកូនសោសម្រាប់អ្នកផ្តល់សេវា 30+ ហើយបន្តប្រើវាទៅតាមកម្រិតកញ្ចប់ — BYOK រួមបញ្ចូលទាំង Free និងគ្រប់កញ្ចប់បង់ប្រាក់។ ឥណទានគិតតែលើចរាចរណ៍ទៅម៉ូដែលដែល Rayu បង្ហោះ ដូច្នេះវគ្គដែលប្រើកូនសោផ្ទាល់ខ្លួនមិនប៉ះពាល់អាងឥណទានបង្ហោះទេ។'
            : 'Bring keys for 30+ providers and keep them as you move up — BYOK is included on Free and every paid tier. Credits meter Rayu-hosted traffic, so a session on your own keys does not draw on the hosted allowance.'}
        </p>
        {plan.credits === 0 ? (
          <p className="di-plans-out-note">
            {isKm
              ? 'លើ Free នេះជាមធ្យោបាយទាំងមូល៖ ភ្នាក់ងារពេញលេញ ជាមួយកូនសោរបស់អ្នក។'
              : 'On Free this is the whole model: the full agent, funded by your own keys.'}
          </p>
        ) : null}
      </div>
    )
  }

  if (rowKey === 'tools') {
    const on = plan.agentTools
    return (
      <div className="di-plans-out-inner">
        <h3 className="di-plans-out-title">
          {isKm
            ? on
              ? 'កម្មករ Swarm ម៉ូដែលតាមតួនាទី មេឌៀ និង Telegram បានបើក។'
              : 'ភ្នាក់ងារពេញលេញ ដោយគ្មានមុខងារបន្ថែម។'
            : on
              ? 'Swarm workers, per-role models, media and Telegram switch on.'
              : 'The full agent, without the extras.'}
        </h3>
        <ul className="di-plans-checks">
          <CheckRow on label={ui.checks.full} ui={ui} />
          <CheckRow on={on} label={ui.checks.swarm} ui={ui} />
          <CheckRow on={on} label={ui.checks.media} ui={ui} />
          <CheckRow on={on} label={ui.checks.telegram} ui={ui} />
        </ul>
        <p className="di-plans-out-text">
          {isKm
            ? on
              ? 'ឧទាហរណ៍ជាក់ស្តែង៖ Swarm អាចបែងចែកការសរសេរកូដឡើងវិញឱ្យកម្មករធ្វើស្របគ្នា ដោយតួនាទីនីមួយៗប្រើម៉ូដែលរៀងៗខ្លួន រីឯបុត Telegram ជួយឱ្យអ្នកបន្តវគ្គពីទូរស័ព្ទបាន។ រូបភាព និងវីដេអូជាចំណុចបញ្ចប់ API — CLI v3 គ្មានពាក្យបញ្ជារូបភាព ឬវីដេអូទេ។'
              : 'អ្នកនៅតែទទួលបានរង្វិលជុំស្នូលរបស់ RayuCode — អានឯកសារ ដំណើរការ shell ប្រើ MCP និង skills — ដោយប្រើកូនសោផ្ទាល់ខ្លួន។'
            : on
              ? 'A practical example: a swarm can split a refactor across parallel workers, each role on its own model, while the Telegram bot keeps the session moving from your phone. Image and video are API endpoints — the v3 CLI has no image or video command.'
              : 'You still get RayuCode’s core loop — read files, run shell commands, use MCP servers and skills — running on your own keys.'}
        </p>
      </div>
    )
  }

  // api
  if (!plan.api) {
    return (
      <div className="di-plans-out-inner">
        <h3 className="di-plans-out-title">
          {isKm
            ? `គ្មានកូនសោ API របស់ Rayu លើ ${plan.name} ទេ។`
            : `No Rayu-issued API keys on ${plan.name}.`}
        </h3>
        <p className="di-plans-out-text">
          {isKm
            ? 'BYOK ខុសគ្នា៖ កូនសោអ្នកផ្តល់សេវាផ្ទាល់ខ្លួននៅតែដំណើរការជាមួយភ្នាក់ងារ។ កូនសោ API ដែល Rayu ចេញឱ្យ — គិតលើឥណទានម៉ូដែលបង្ហោះ តាមចំណុចបញ្ចប់ដែលត្រូវគ្នានឹង OpenAI និង Anthropic — ចាប់ផ្តើមពី Pro។'
            : 'BYOK is different: your own provider keys still work with the agent. Rayu-issued API keys — billed in hosted credits through OpenAI- and Anthropic-compatible endpoints — start at Pro.'}
        </p>
        <p className="di-plans-out-note">
          {plan.code === 'basic'
            ? isKm
              ? 'API access ជាមុខងារតែមួយគត់ដែល Basic មិនបើក។'
              : 'API access is the one feature Basic leaves off.'
            : isKm
              ? 'BYOK ភ្ជាប់កូនសោផ្ទាល់ខ្លួនរបស់អ្នក មិនមែនកូនសោដែល Rayu ចេញឱ្យទេ។'
              : 'BYOK connects your keys; it is not a Rayu-issued key.'}
        </p>
      </div>
    )
  }
  return (
    <div className="di-plans-out-inner">
      <h3 className="di-plans-out-title">
        {isKm
          ? 'កូនសោ API របស់ Rayu រួមបញ្ចូលពី Pro ឡើងទៅ។'
          : 'Rayu API keys, included from Pro up.'}
      </h3>
      <p className="di-plans-out-text">
        {isKm
          ? 'កូនសោមួយអាចហៅម៉ូដែលបង្ហោះទាំងអស់ដែលកញ្ចប់អ្នកអនុញ្ញាត តាម gateway.rayucode.com — OpenAI Chat Completions នៅ /v1 និង Anthropic Messages។ ខុសពី BYOK ការប្រើកូនសោ API គិតលើឥណទានម៉ូដែលបង្ហោះរបស់អ្នក។'
          : 'One key calls every hosted model your plan allows through gateway.rayucode.com — OpenAI Chat Completions at /v1 and Anthropic Messages. Unlike BYOK, API-key usage bills your hosted credits.'}
      </p>
      {plan.code === 'pro' ? (
        <p className="di-plans-out-note">
          {isKm
            ? 'API access ជាមុខងារតែមួយដែលបែងចែក Basic និង Pro។'
            : 'API access is the one feature that separates Basic from Pro.'}
        </p>
      ) : null}
    </div>
  )
}

/* ---------------------------------- main component -- */

export default function PlansInteractive({ lang = 'en', onView }) {
  const isKm = lang === 'km'
  const ui = isKm ? UI.km : UI.en

  const [planCode, setPlanCode] = useState('free')
  const [intervalId, setIntervalId] = useState('monthly')
  const [activeRow, setActiveRow] = useState(0)
  const [tick, setTick] = useState(0)
  const [announce, setAnnounce] = useState('')
  const [geo, setGeo] = useState(EMPTY_GEO)

  const reduced = usePrefersReducedMotion()

  const plan = PLANS.find((item) => item.code === planCode) || PLANS[0]
  const term = INTERVALS.find((item) => item.id === intervalId) || INTERVALS[0]
  const shownCredits = useCountUp(plan.credits, reduced)

  const planCents = termPriceCents(plan, term)
  const effectiveCents = plan.priceCents > 0 ? Math.round(planCents / term.months) : 0

  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const baseId = `di-plans-${uid}`
  const foxGradientId = `${baseId}-fox`
  const patternId = `${baseId}-trail`
  const glowId = `${baseId}-glow`
  const termName = `${baseId}-term`

  const boardRef = useRef(null)
  const denRef = useRef(null)
  const rowRefs = useRef([])
  const cardRefs = useRef([])
  const planBtnRefs = useRef([])
  const rowBtnRefs = useRef([])
  const pathRefs = useRef([])
  const runnerRef = useRef(null)
  const sigRef = useRef('')

  const measure = useCallback(() => {
    const board = boardRef.current
    const den = denRef.current
    if (!board || !den) return
    const wide =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(min-width: 901px)').matches
    if (!wide) {
      if (sigRef.current !== 'stacked') {
        sigRef.current = 'stacked'
        setGeo(EMPTY_GEO)
      }
      return
    }
    const br = board.getBoundingClientRect()
    const dr = den.getBoundingClientRect()
    if (br.width === 0 || br.height === 0) return
    const round = (v) => Math.round(v * 100) / 100
    const count = ROWS.length
    const paths = []
    for (let i = 0; i < count; i += 1) {
      const cell = rowRefs.current[i]
      const card = cardRefs.current[i]
      if (!cell || !card) return
      const cr = cell.getBoundingClientRect()
      const or = card.getBoundingClientRect()
      const x1 = cr.right - br.left
      const y1 = cr.top - br.top + cr.height / 2
      const x2 = or.left - br.left
      const y2 = or.top - br.top + or.height / 2
      const gap = x2 - x1
      if (gap < 16) return
      const half = (count - 1) / 2
      const fan = half === 0 ? 0 : (i - half) / half
      const bow = fan * Math.min(20, gap * 0.26)
      const c1x = x1 + gap * 0.34
      const c2x = x2 - gap * 0.34
      const c1y = y1 + bow
      const c2y = y2 + bow
      const d = `M ${round(x1)} ${round(y1)} C ${round(c1x)} ${round(c1y)} ${round(c2x)} ${round(c2y)} ${round(x2)} ${round(y2)}`
      paths.push({
        d,
        x1,
        y1,
        x2,
        y2,
        mx: (x1 + x2) / 2,
        my: (y1 + y2) / 2 + bow * 0.75,
      })
    }
    if (paths.length !== count) return
    const xmid = (paths[0].x1 + paths[0].x2) / 2
    const spineTop = dr.bottom - br.top - 2
    const spineBottom = Math.max(...paths.map((p) => p.my)) + 12
    const sig = [
      Math.round(br.width),
      Math.round(br.height),
      Math.round(spineTop),
      ...paths.map(
        (p) =>
          `${Math.round(p.x1)}:${Math.round(p.y1)}:${Math.round(p.x2)}:${Math.round(p.y2)}:${Math.round(p.my)}`,
      ),
    ].join('|')
    if (sig === sigRef.current) return
    sigRef.current = sig
    setGeo({
      ready: true,
      w: br.width,
      h: br.height,
      xmid,
      spineTop,
      spineBottom,
      paths,
    })
  }, [])

  useEffect(() => {
    const board = boardRef.current
    if (!board) return undefined
    let frame = 0
    const schedule = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        frame = 0
        measure()
      })
    }
    measure()
    schedule()
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null
    if (observer) observer.observe(board)
    window.addEventListener('resize', schedule)
    if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
      document.fonts.ready.then(schedule).catch(() => {})
    }
    return () => {
      if (frame) cancelAnimationFrame(frame)
      if (observer) observer.disconnect()
      window.removeEventListener('resize', schedule)
    }
  }, [measure])

  useEffect(() => {
    measure()
  }, [measure, planCode, intervalId, lang, activeRow])

  // Move the fox token along the active track.
  useEffect(() => {
    const runner = runnerRef.current
    const path = pathRefs.current[activeRow]
    if (!geo.ready || !runner || !path) return undefined
    let length = 0
    try {
      length = path.getTotalLength()
    } catch (error) {
      length = 0
    }
    if (!length) return undefined
    const place = (t) => {
      const point = path.getPointAtLength(Math.max(0, Math.min(1, t)) * length)
      runner.setAttribute(
        'transform',
        `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)})`,
      )
      runner.setAttribute('data-placed', 'true')
    }
    if (reduced) {
      place(1)
      return undefined
    }
    let raf = 0
    const start = performance.now()
    const duration = 760
    const ease = (t) =>
      t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration)
      place(ease(t))
      if (t < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [activeRow, geo, reduced, planCode, intervalId, tick])

  const describePlan = (nextPlan, nextTerm) => {
    const cents = termPriceCents(nextPlan, nextTerm)
    let priceLine
    if (nextPlan.priceCents === 0) {
      priceLine = isKm ? '$0 គ្មានរយៈពេលបង់ប្រាក់' : '$0, no billing term'
    } else {
      const suffix = ui.termSuffix[nextTerm.id]
      const saveText = nextTerm.off
        ? isKm
          ? `, សន្សំ ${nextTerm.off}%`
          : `, save ${nextTerm.off}%`
        : ''
      priceLine = `${usd(cents)} ${suffix}${saveText}`
    }
    const creditLine =
      nextPlan.credits > 0 ? ui.creditLine(fmt(nextPlan.credits)) : ui.creditLineFree
    return ui.announcePlan(nextPlan.name, priceLine, creditLine)
  }

  const choosePlan = (code) => {
    if (code === planCode) return
    const nextPlan = PLANS.find((item) => item.code === code)
    if (!nextPlan) return
    setPlanCode(code)
    setTick((value) => value + 1)
    setAnnounce(describePlan(nextPlan, term))
  }

  const chooseInterval = (id) => {
    if (id === intervalId) return
    const nextTerm = INTERVALS.find((item) => item.id === id)
    if (!nextTerm) return
    setIntervalId(id)
    setTick((value) => value + 1)
    const cents = termPriceCents(plan, nextTerm)
    setAnnounce(
      ui.announceTerm(ui.terms[nextTerm.id], usd(cents), ui.termSuffix[nextTerm.id]),
    )
  }

  const activateRow = (index) => {
    setActiveRow(index)
    setTick((value) => value + 1)
  }

  const handlePlanKeys = (event) => {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End']
    if (!keys.includes(event.key)) return
    const current = PLANS.findIndex((item) => item.code === planCode)
    if (current < 0) return
    let next = current
    if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = PLANS.length - 1
    else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      next = (current + 1) % PLANS.length
    } else {
      next = (current - 1 + PLANS.length) % PLANS.length
    }
    event.preventDefault()
    choosePlan(PLANS[next].code)
    const button = planBtnRefs.current[next]
    if (button) button.focus()
  }

  const handleRowKeys = (event) => {
    const keys = ['ArrowDown', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'Home', 'End']
    if (!keys.includes(event.key)) return
    event.preventDefault()
    const last = ROWS.length - 1
    let next = activeRow
    if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last
    else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      next = Math.min(last, activeRow + 1)
    } else {
      next = Math.max(0, activeRow - 1)
    }
    activateRow(next)
    const button = rowBtnRefs.current[next]
    if (button) button.focus()
  }

  useEffect(() => {
    setAnnounce('')
  }, [lang])

  const planDescription = isKm ? plan.descKm : plan.descEn
  const pillPrice = (item) => {
    if (item.priceCents === 0) return '$0'
    const cents = termPriceCents(item, term)
    const monthly = Math.round(cents / term.months)
    return `${usd(monthly)}${ui.perMo}`
  }

  let termLine
  if (plan.priceCents === 0) {
    termLine = <span>{isKm ? 'គ្មានរយៈពេលបង់ប្រាក់' : 'No billing term'}</span>
  } else if (term.off > 0) {
    termLine = (
      <>
        <span>{ui.effective(usd(effectiveCents))}</span>
        <span className="di-plans-save">{ui.save(term.off)}</span>
      </>
    )
  } else {
    termLine = <span>{ui.monthlyBilled}</span>
  }

  return (
    <section className="di-plans" aria-labelledby={`${baseId}-h1`}>
      <header className="di-plans-head">
        <div className="di-plans-headtop">
          <p className="di-kicker">{ui.kicker}</p>
          <p className="di-plans-datanote">
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <circle
                cx="8"
                cy="8"
                r="6.2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
              />
              <path
                d="M8 7.2 V11.4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <circle cx="8" cy="5" r="0.9" fill="currentColor" />
            </svg>
            <span>{ui.dataNote}</span>
          </p>
        </div>
        <h1 className="di-title di-plans-title" id={`${baseId}-h1`}>
          {ui.h1}
        </h1>
        <p className="di-lead di-plans-lead">{ui.lead}</p>
      </header>

      <p className="di-sr" role="status" aria-live="polite">
        {announce}
      </p>
      <p className="di-sr">{ui.trailSr}</p>

      <div className="di-plans-controls">
        <div className="di-plans-ctl di-plans-ctl--plans">
          <p className="di-plans-ctl-label" id={`${baseId}-plan-label`}>
            {ui.planGroup}
          </p>
          <div
            className="di-plans-pills"
            role="group"
            aria-labelledby={`${baseId}-plan-label`}
            onKeyDown={handlePlanKeys}
          >
            {PLANS.map((item, index) => {
              const selected = item.code === plan.code
              return (
                <button
                  key={item.code}
                  type="button"
                  ref={(el) => {
                    planBtnRefs.current[index] = el
                  }}
                  className="di-plans-pill"
                  aria-pressed={selected}
                  onClick={() => choosePlan(item.code)}
                >
                  <span className="di-plans-pill-name">{item.name}</span>
                  <span className="di-plans-pill-price">{pillPrice(item)}</span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="di-plans-ctl di-plans-ctl--term">
          {plan.priceCents > 0 ? (
            <fieldset className="di-plans-term">
              <legend className="di-plans-ctl-label">{ui.termGroup}</legend>
              <div className="di-plans-terms">
                {INTERVALS.map((item) => (
                  <label key={item.id} className="di-plans-term-opt">
                    <input
                      type="radio"
                      name={termName}
                      value={item.id}
                      className="di-plans-term-input"
                      checked={intervalId === item.id}
                      onChange={() => chooseInterval(item.id)}
                    />
                    <span className="di-plans-term-text">{ui.terms[item.id]}</span>
                    {item.off > 0 ? (
                      <span className="di-plans-term-off">−{item.off}%</span>
                    ) : null}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <div className="di-plans-termfree">
              <p className="di-plans-ctl-label">{ui.termGroup}</p>
              <p className="di-plans-termfree-text">{ui.termFree}</p>
            </div>
          )}
        </div>
      </div>

      <div
        className="di-plans-board"
        ref={boardRef}
        data-plan={plan.code}
      >
        <div className="di-plans-cardbg" aria-hidden="true" />

        <div className="di-plans-cardhead">
          <div
            className="di-plans-cardhead-in"
            key={`${plan.code}-${intervalId}-${lang}`}
          >
            <div className="di-plans-cardhead-top">
              <h2 className="di-plans-name">{plan.name}</h2>
              <div className="di-plans-price">
                <span className="di-plans-price-main">{usd(planCents)}</span>
                {plan.priceCents > 0 ? (
                  <span className="di-plans-price-suffix">
                    {ui.termSuffix[term.id]}
                  </span>
                ) : null}
              </div>
            </div>
            <p className="di-plans-desc">{planDescription}</p>
            <p className="di-plans-termsline">{termLine}</p>
          </div>
        </div>

        {ROWS.map((row, index) => {
          const value = rowCopy(plan, row.key, isKm, ui)
          const isActive = index === activeRow
          const mainText =
            row.key === 'credits' && plan.credits > 0
              ? `${fmt(shownCredits)} ${isKm ? '/ ខែ' : '/ month'}`
              : value.main
          return (
            <div
              key={row.key}
              className={
                index === ROWS.length - 1
                  ? 'di-plans-rowcell di-plans-rowcell--last'
                  : 'di-plans-rowcell'
              }
              style={{ '--pl-row': index + 2 }}
              ref={(el) => {
                rowRefs.current[index] = el
              }}
            >
              <button
                type="button"
                ref={(el) => {
                  rowBtnRefs.current[index] = el
                }}
                className="di-plans-row"
                aria-pressed={isActive}
                aria-controls={`${baseId}-out-${row.key}`}
                onClick={() => activateRow(index)}
                onKeyDown={handleRowKeys}
              >
                <span className="di-plans-row-label">{ui.rows[row.key]}</span>
                <span
                  className="di-plans-row-val"
                  key={`${plan.code}-${lang}-${row.key}`}
                >
                  <span className="di-plans-row-main">{mainText}</span>
                  {value.sub ? (
                    <span className="di-plans-row-sub">{value.sub}</span>
                  ) : null}
                </span>
              </button>
            </div>
          )
        })}

        <div className="di-plans-den" ref={denRef} aria-hidden="true">
          <DenFox gradientId={foxGradientId} />
        </div>

        <div className="di-plans-rhead">
          <h2 className="di-plans-rhead-title">{ui.outcomeHead}</h2>
          <p className="di-plans-rhead-sub">{ui.outcomeLead}</p>
        </div>

        {ROWS.map((row, index) => {
          const isActive = index === activeRow
          return (
            <article
              key={row.key}
              id={`${baseId}-out-${row.key}`}
              style={{ '--pl-row': index + 2 }}
              ref={(el) => {
                cardRefs.current[index] = el
              }}
              className="di-plans-outcome"
              data-on={isActive ? 'true' : 'false'}
              aria-labelledby={`${baseId}-out-${row.key}-label`}
            >
              <p className="di-plans-out-k" id={`${baseId}-out-${row.key}-label`}>
                {ui.rows[row.key]}
              </p>
              <div
                key={`${plan.code}-${lang}`}
                className="di-plans-out-slot"
              >
                <OutcomeInner
                  rowKey={row.key}
                  plan={plan}
                  isKm={isKm}
                  ui={ui}
                  onView={onView}
                />
              </div>
            </article>
          )
        })}

        <TrackMap
          geo={geo}
          activeRow={activeRow}
          tick={tick}
          patternId={patternId}
          glowId={glowId}
          pathRefs={pathRefs}
          runnerRef={runnerRef}
        />
      </div>

      <p className="di-plans-provenance">{ui.provenance}</p>
    </section>
  )
}
