'use client'

import { useId } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  Check,
  CircleCheck,
  Command,
  Layers,
  MoreHorizontal,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Terminal,
} from 'lucide-react'

const KHMER_PROOF = 'ភាសាខ្មែរ'

const COPY = {
  en: {
    hero: {
      title: 'Design System',
      lede: 'Color, typography and controls for every RayuCode surface, built on Blue Aurora and legible in dark and light.',
      directions: 'Compare three directions',
    },
    navLabel: 'Design system sections',
    railLabel: 'Sections',
    open: 'Open',
    sections: {
      foundations: {
        title: 'Foundations',
        desc: 'Color, script and icons that carry the RayuCode character.',
      },
      components: {
        title: 'Components',
        desc: 'The controls people touch every day, shown at working size with real states.',
      },
    },
    rail: [
      { id: 'colors', label: 'Colors' },
      { id: 'typography', label: 'Typography' },
      { id: 'icons', label: 'Icons' },
      { id: 'spacing', label: 'Spacing' },
      { id: 'buttons', label: 'Buttons' },
      { id: 'forms', label: 'Forms' },
      { id: 'cards', label: 'Cards' },
      { id: 'tables', label: 'Tables' },
      { id: 'dashboard', label: 'Dashboard' },
    ],
    cards: {
      colors: {
        id: 'colors',
        title: 'Colors',
        desc: 'The Blue Aurora blues with status colors that hold up in dark and light.',
      },
      typography: {
        id: 'typography',
        title: 'Typography',
        desc: 'Rayu display Latin beside Khmer script proof, set on baseline guides.',
      },
      icons: {
        id: 'icons',
        title: 'Icons',
        desc: 'Lucide icons at product sizes, drawn from the set the interface already uses.',
      },
      buttons: {
        id: 'buttons',
        title: 'Buttons',
        desc: 'One filled action per group, with secondary, ghost and destructive styles close at hand.',
      },
      forms: {
        id: 'forms',
        title: 'Inputs & switches',
        desc: 'A focused field and two switch states, each with its label and helper text.',
      },
      tables: {
        id: 'tables',
        title: 'Data table',
        desc: 'Members, plans and status chips, drawn the way the tables example renders them.',
      },
      cards: {
        id: 'cards',
        title: 'Surfaces & cards',
        desc: 'An elevated panel with quiet borders, tabular figures and a single accent bar.',
      },
    },
    palette: {
      status: ['success', 'warning', 'danger'],
    },
    type: {
      latinFace: 'Rayu Custom Color',
      bodyFace: 'Kantumruy Pro',
    },
    buttons: [
      { label: 'Save changes', variant: 'primary', icon: true },
      { label: 'Preview', variant: 'secondary' },
      { label: 'Duplicate', variant: 'ghost' },
      { label: 'Revoke key', variant: 'danger' },
    ],
    forms: {
      emailLabel: 'Work email',
      emailValue: 'sokha@rayucode.com',
      emailHelp: 'Used for receipts and sign-in.',
      switches: [
        { label: 'Release notifications', help: 'New models and changelog posts.', on: true },
        { label: 'Usage digest', help: 'A weekly spend summary by email.', on: false },
      ],
    },
    table: {
      head: ['Member', 'Plan', 'Status'],
      rows: [
        { initials: 'SC', name: 'Sokha Chan', plan: 'Pro', status: 'Active', tone: 'ok' },
        { initials: 'DL', name: 'Dara Lim', plan: 'Team', status: 'Pending', tone: 'warn' },
        { initials: 'MK', name: 'Maly Keo', plan: 'Starter', status: 'Revoked', tone: 'danger' },
      ],
    },
    surface: {
      label: 'Usage this month',
      value: '12,480',
      suffix: '/ 20,000',
      footLeft: '62% of plan',
      footRight: 'Resets 1 Jan',
    },
    outro: {
      title: 'See it in context',
      desc: 'Examples put the same tokens on whole surfaces — dashboard, admin, marketing and documentation.',
      actions: [
        { id: 'dashboard', label: 'Dashboard example', variant: 'primary' },
        { id: 'admin', label: 'Admin example', variant: 'secondary' },
        { id: 'marketing', label: 'Marketing', variant: 'ghost' },
        { id: 'documentation', label: 'Documentation', variant: 'ghost' },
      ],
    },
  },
  km: {
    hero: {
      title: 'ប្រព័ន្ធរចនា',
      lede: 'ពណ៌ អក្សរ និងឧបករណ៍បញ្ជាសម្រាប់គ្រប់ផ្ទៃ RayuCode ផ្អែកលើ Blue Aurora និងអានបានច្បាស់ទាំងងងឹត និងភ្លឺ។',
      directions: 'ប្រៀបធៀបទិសទាំងបី',
    },
    navLabel: 'ផ្នែកនៃប្រព័ន្ធរចនា',
    railLabel: 'ផ្នែក',
    open: 'បើក',
    sections: {
      foundations: {
        title: 'មូលដ្ឋានគ្រឹះ',
        desc: 'ពណ៌ អក្សរ និងរូបតំណាងដែលបង្កើតអត្តសញ្ញាណ RayuCode។',
      },
      components: {
        title: 'សមាសធាតុ',
        desc: 'ឧបករណ៍បញ្ជាដែលអ្នកប្រើប៉ះរាល់ថ្ងៃ បង្ហាញក្នុងទំហំការងារពិត ជាមួយស្ថានភាពពិត។',
      },
    },
    rail: [
      { id: 'colors', label: 'ពណ៌' },
      { id: 'typography', label: 'អក្សរ' },
      { id: 'icons', label: 'រូបតំណាង' },
      { id: 'spacing', label: 'ចន្លោះ' },
      { id: 'buttons', label: 'ប៊ូតុង' },
      { id: 'forms', label: 'ទម្រង់' },
      { id: 'cards', label: 'កាត' },
      { id: 'tables', label: 'តារាង' },
      { id: 'dashboard', label: 'ផ្ទាំងគ្រប់គ្រង' },
    ],
    cards: {
      colors: {
        id: 'colors',
        title: 'ពណ៌',
        desc: 'ពណ៌ខៀវ Blue Aurora ជាមួយពណ៌ស្ថានភាពដែលអានបានច្បាស់ទាំងងងឹត និងភ្លឺ។',
      },
      typography: {
        id: 'typography',
        title: 'អក្សរ',
        desc: 'អក្សរបង្ហាញឡាតាំង Rayu ជាមួយភស្តុតាងអក្សរខ្មែរ តម្រង់លើបន្ទាត់មូលដ្ឋាន។',
      },
      icons: {
        id: 'icons',
        title: 'រូបតំណាង',
        desc: 'រូបតំណាង Lucide ក្នុងទំហំផលិតផល ដកស្រង់ពីសំណុំដែលចំណុចប្រទាក់ប្រើស្រាប់។',
      },
      buttons: {
        id: 'buttons',
        title: 'ប៊ូតុង',
        desc: 'សកម្មភាពពណ៌មួយក្នុងមួយក្រុម ជាមួយបែបបទបន្ទាប់បន្សំ ស្រាល និងបំផ្លាញនៅក្បែរដៃ។',
      },
      forms: {
        id: 'forms',
        title: 'ប្រអប់បញ្ចូល និងកុងតាក់',
        desc: 'ប្រអប់បញ្ចូលដែលកំពុងផ្តោត និងស្ថានភាពកុងតាក់ពីរ ជាមួយស្លាក និងអត្ថបទជំនួយ។',
      },
      tables: {
        id: 'tables',
        title: 'តារាងទិន្នន័យ',
        desc: 'សមាជិក គម្រោង និងស្លាកស្ថានភាព ដូចដែលតារាងឧទាហរណ៍បង្ហាញ។',
      },
      cards: {
        id: 'cards',
        title: 'ស្រទាប់ផ្ទៃ និងកាត',
        desc: 'ផ្ទាំងលើកឡើងជាមួយខ្សែស្តើង តួលេខស្មើគ្នា និងរបារពណ៌សង្កត់តែមួយ។',
      },
    },
    palette: {
      status: ['success', 'warning', 'danger'],
    },
    type: {
      latinFace: 'Rayu Custom Color',
      bodyFace: 'Kantumruy Pro',
    },
    buttons: [
      { label: 'រក្សាទុក', variant: 'primary', icon: true },
      { label: 'មើលជាមុន', variant: 'secondary' },
      { label: 'ចម្លង', variant: 'ghost' },
      { label: 'ដកសិទ្ធិសោ', variant: 'danger' },
    ],
    forms: {
      emailLabel: 'អ៊ីមែលការងារ',
      emailValue: 'sokha@rayucode.com',
      emailHelp: 'ប្រើសម្រាប់បង្កាន់ដៃ និងការចូលប្រើ។',
      switches: [
        { label: 'ការជូនដំណឹងចេញផ្សាយ', help: 'ម៉ូដែលថ្មី និងការជូនដំណឹងបម្រែបម្រួល។', on: true },
        { label: 'សេចក្តីសង្ខេបការប្រើប្រាស់', help: 'សេចក្តីសង្ខេបការចំណាយប្រចាំសប្តាហ៍តាមអ៊ីមែល។', on: false },
      ],
    },
    table: {
      head: ['សមាជិក', 'គម្រោង', 'ស្ថានភាព'],
      rows: [
        { initials: 'SC', name: 'Sokha Chan', plan: 'Pro', status: 'សកម្ម', tone: 'ok' },
        { initials: 'DL', name: 'Dara Lim', plan: 'Team', status: 'រង់ចាំ', tone: 'warn' },
        { initials: 'MK', name: 'Maly Keo', plan: 'Starter', status: 'បានដកហូត', tone: 'danger' },
      ],
    },
    surface: {
      label: 'ការប្រើប្រាស់ខែនេះ',
      value: '12,480',
      suffix: '/ 20,000',
      footLeft: '62% នៃគម្រោង',
      footRight: 'កំណត់ឡើងវិញ 1 មករា',
    },
    outro: {
      title: 'មើលក្នុងបរិបទ',
      desc: 'ឧទាហរណ៍បង្ហាញការប្រើប្រាស់តម្លៃដូចគ្នាលើផ្ទៃពេញលេញ — ផ្ទាំងគ្រប់គ្រង អ្នកគ្រប់គ្រង ទីផ្សារ និងឯកសារ។',
      actions: [
        { id: 'dashboard', label: 'ឧទាហរណ៍ Dashboard', variant: 'primary' },
        { id: 'admin', label: 'ឧទាហរណ៍ Admin', variant: 'secondary' },
        { id: 'marketing', label: 'ទីផ្សារ', variant: 'ghost' },
        { id: 'documentation', label: 'ឯកសារ', variant: 'ghost' },
      ],
    },
  },
}

const FOUNDATION_KEYS = ['colors', 'typography', 'icons']
const CARD_ICONS = [Search, Command, Sparkles, ShieldCheck, Terminal, Bell, Layers, SlidersHorizontal]
const PALETTE_BLUES = ['action', 'hover', 'primary', 'accent']

/* ---------------------------------------------------------------------------
   Silk wave artwork
   Two cubic boundary curves define a ribbon; strands interpolate between them
   (ruled surface), ribs connect the edges into a wire mesh, and a handful of
   bright strands plus soft cobalt blooms sit over sparse stars.
--------------------------------------------------------------------------- */

const EDGE_A = [
  [140, -40], [300, 30], [400, 120], [520, 112],
  [626, 104], [682, 44], [762, 58],
  [842, 72], [892, 132], [918, 224],
]
const EDGE_B = [
  [60, 20], [250, 96], [390, 206], [548, 196],
  [666, 188], [716, 126], [798, 140],
  [866, 152], [900, 212], [922, 320],
]

const round = (value) => Math.round(value * 10) / 10
const mix = (a, b, t) => a + (b - a) * t

function bandPoints(u) {
  return EDGE_A.map((point, index) => [
    mix(point[0], EDGE_B[index][0], u),
    mix(point[1], EDGE_B[index][1], u),
  ])
}

function bandPath(u) {
  const p = bandPoints(u)
  const at = (i) => `${round(p[i][0])} ${round(p[i][1])}`
  return `M ${at(0)} C ${at(1)}, ${at(2)}, ${at(3)} C ${at(4)}, ${at(5)}, ${at(6)} C ${at(7)}, ${at(8)}, ${at(9)}`
}

function cubicAt(p0, p1, p2, p3, t) {
  const m = 1 - t
  const a = m * m * m
  const b = 3 * m * m * t
  const c = 3 * m * t * t
  const d = t * t * t
  return [
    a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
    a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
  ]
}

function bandPointAt(u, segment, t) {
  const p = bandPoints(u)
  const i = segment * 3
  return cubicAt(p[i], p[i + 1], p[i + 2], p[i + 3], t)
}

const STRAND_COUNT = 30
const STRANDS = Array.from({ length: STRAND_COUNT }, (_, index) => {
  const u = index / (STRAND_COUNT - 1)
  const swell = Math.sin(Math.PI * u)
  return {
    d: bandPath(u),
    w: 0.55 + 0.45 * swell,
    o: 0.32 + 0.56 * Math.pow(swell, 0.65),
  }
})

const ECHO_STRANDS = [0.04, 0.2, 0.36, 0.5, 0.64, 0.8, 0.96].map((u) => bandPath(u))
const HIGHLIGHT_STRANDS = [0.22, 0.56, 0.82].map((u) => bandPath(u))
const FLYAWAY_STRANDS = [-0.36, -0.18, 1.18, 1.36].map((u) => bandPath(u))
const PULSE_STRAND = bandPath(0.66)

const RIBS = []
;[0.14, 0.3, 0.46, 0.62, 0.78, 0.92].forEach((t) => {
  for (let segment = 0; segment < 3; segment += 1) {
    const a = bandPointAt(0, segment, t)
    const b = bandPointAt(1, segment, t)
    RIBS.push({
      d: `M ${round(a[0])} ${round(a[1])} L ${round(b[0])} ${round(b[1])}`,
      o: (0.1 + 0.13 * Math.sin(Math.PI * t)).toFixed(2),
    })
  }
})

const STARS = [
  [62, 36, 0.8, 0.5], [104, 86, 0.6, 0.35], [176, 28, 1.1, 0.7], [232, 64, 0.5, 0.3],
  [286, 18, 0.7, 0.45], [336, 104, 0.6, 0.3], [392, 36, 0.9, 0.55], [446, 14, 0.5, 0.3],
  [498, 58, 0.7, 0.4], [556, 24, 0.5, 0.28], [614, 40, 0.9, 0.5], [668, 18, 0.6, 0.3],
  [720, 30, 0.7, 0.35], [782, 20, 1.0, 0.6], [836, 46, 0.6, 0.3], [872, 18, 0.5, 0.3],
  [70, 140, 0.6, 0.3], [128, 196, 0.7, 0.4], [190, 236, 0.6, 0.3], [52, 246, 0.5, 0.25],
  [846, 102, 0.7, 0.4], [866, 198, 0.9, 0.55], [824, 252, 0.6, 0.35], [882, 254, 0.5, 0.3],
  [300, 238, 0.6, 0.28], [420, 250, 0.7, 0.35], [540, 262, 0.5, 0.25], [660, 244, 0.6, 0.3],
  [736, 252, 0.8, 0.4], [902, 84, 0.5, 0.3],
]

function SilkWave() {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  const silk = `ov-silk-${id}`
  const silkSoft = `ov-echo-${id}`
  const hot = `ov-hot-${id}`
  const bloom = `ov-bloom-${id}`
  const core = `ov-core-${id}`
  const soft = `ov-soft-${id}`
  return (
    <div className="ov-hero__art" aria-hidden="true">
      <svg
        className="ov-hero__svg"
        viewBox="0 0 920 280"
        preserveAspectRatio="xMaxYMid slice"
        focusable="false"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={silk} gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="930" y2="0">
            <stop offset="0" stopColor="#3b8bff" stopOpacity="0" />
            <stop offset="0.16" stopColor="#2a6fe6" stopOpacity="0.38" />
            <stop offset="0.4" stopColor="#2f7dff" stopOpacity="0.92" />
            <stop offset="0.62" stopColor="#93c7ff" stopOpacity="1" />
            <stop offset="0.8" stopColor="#3b8bff" stopOpacity="0.92" />
            <stop offset="1" stopColor="#0d3fa3" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id={silkSoft} gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="930" y2="0">
            <stop offset="0" stopColor="#3b8bff" stopOpacity="0" />
            <stop offset="0.3" stopColor="#2a6fe6" stopOpacity="0.52" />
            <stop offset="0.62" stopColor="#7fb9ff" stopOpacity="0.72" />
            <stop offset="1" stopColor="#1d55c4" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id={hot} gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="930" y2="0">
            <stop offset="0" stopColor="#bfe0ff" stopOpacity="0" />
            <stop offset="0.32" stopColor="#d9edff" stopOpacity="0.95" />
            <stop offset="0.64" stopColor="#8cc4ff" stopOpacity="0.95" />
            <stop offset="1" stopColor="#3b8bff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id={bloom} cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#0a63ff" stopOpacity="0.5" />
            <stop offset="0.5" stopColor="#0b47b8" stopOpacity="0.22" />
            <stop offset="1" stopColor="#070e20" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={core} cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#5aa2ff" stopOpacity="0.4" />
            <stop offset="1" stopColor="#3b8bff" stopOpacity="0" />
          </radialGradient>
          <filter id={soft} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="3.4" />
          </filter>
        </defs>

        <g fill="#dcecff">
          {STARS.map((star, index) => (
            <circle key={index} cx={star[0]} cy={star[1]} r={star[2]} opacity={star[3]} />
          ))}
        </g>

        <ellipse cx="612" cy="140" rx="330" ry="176" fill={`url(#${bloom})`} />
        <ellipse cx="742" cy="84" rx="188" ry="92" fill={`url(#${core})`} />

        <g transform="translate(30 -28)" fill="none" stroke={`url(#${silkSoft})`} strokeWidth="0.7" opacity="0.55">
          {ECHO_STRANDS.map((d, index) => (
            <path key={index} d={d} />
          ))}
        </g>

        <g fill="none" stroke={`url(#${silk})`} strokeLinecap="round">
          {STRANDS.map((strand, index) => (
            <path
              key={index}
              d={strand.d}
              strokeWidth={strand.w.toFixed(2)}
              strokeOpacity={strand.o.toFixed(2)}
            />
          ))}
        </g>

        <g fill="none" stroke="#8fc0ff" strokeWidth="0.5" strokeLinecap="round">
          {RIBS.map((rib, index) => (
            <path key={index} d={rib.d} opacity={rib.o} />
          ))}
        </g>

        <g fill="none" stroke="#3b8bff" strokeWidth="3.2" strokeLinecap="round" opacity="0.55" filter={`url(#${soft})`}>
          {HIGHLIGHT_STRANDS.map((d, index) => (
            <path key={index} d={d} />
          ))}
        </g>

        <g fill="none" stroke={`url(#${hot})`} strokeLinecap="round">
          {HIGHLIGHT_STRANDS.map((d, index) => (
            <path key={index} d={d} strokeWidth={index === 1 ? 1.35 : 1.05} opacity={index === 1 ? 0.95 : 0.7} />
          ))}
          {FLYAWAY_STRANDS.map((d, index) => (
            <path key={`fly-${index}`} d={d} strokeWidth="0.6" opacity="0.32" />
          ))}
        </g>

        <path
          className="ov-art__pulse"
          d={PULSE_STRAND}
          fill="none"
          stroke={`url(#${hot})`}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </div>
  )
}

/* --------------------------------------------------------------------------- */

function CardBody({ card }) {
  return (
    <span className="ov-card__body">
      <span className="ov-card__head">
        <span className="ov-card__title">{card.title}</span>
        <span className="ov-card__go" aria-hidden="true">
          <ArrowUpRight size={15} strokeWidth={1.9} aria-hidden="true" />
        </span>
      </span>
      <span className="ov-card__desc">{card.desc}</span>
    </span>
  )
}

function PaletteTray({ palette }) {
  return (
    <span className="ov-tray ov-tray--palette" aria-hidden="true">
      <span className="ov-pal">
        <span className="ov-pal__blues">
          {PALETTE_BLUES.map((role) => (
            <span className="ov-pal__col" key={role}>
              <span className="ov-pal__swatch" data-hue={role} />
              <span className="ov-pal__tag">{role}</span>
            </span>
          ))}
        </span>
        <span className="ov-pal__status">
          {palette.status.map((status) => (
            <span key={status} className="ov-pal__status-item">
              <span className="ov-pal__dot" data-hue={status} />
              {status}
            </span>
          ))}
        </span>
      </span>
    </span>
  )
}

function TypeTray({ copy }) {
  return (
    <span className="ov-tray ov-tray--type" aria-hidden="true">
      <span className="ov-type">
        <span className="ov-type__latin">Aa</span>
        <span className="ov-type__proof">
          <span className="ov-type__khmer" lang="km" dir="ltr">{KHMER_PROOF}</span>
          <span className="ov-type__faces">
            <span>{copy.type.latinFace}</span>
            <span>{copy.type.bodyFace}</span>
          </span>
        </span>
      </span>
    </span>
  )
}

function IconTray() {
  return (
    <span className="ov-tray ov-tray--icons" aria-hidden="true">
      <span className="ov-icons">
        {CARD_ICONS.map((Icon, index) => (
          <span key={index} className="ov-icons__cell" data-hot={index === 2 ? 'true' : undefined}>
            <Icon size={19} strokeWidth={1.75} aria-hidden="true" />
          </span>
        ))}
      </span>
    </span>
  )
}

function ButtonsTray({ buttons }) {
  const rows = [buttons.slice(0, 2), buttons.slice(2)]
  return (
    <span className="ov-tray ov-tray--buttons" aria-hidden="true">
      <span className="ov-btnstack">
        {rows.map((row, rowIndex) => (
          <span className="ov-btnrow" key={rowIndex}>
            {row.map((button) => (
              <span
                key={button.label}
                className={button.variant === 'primary' ? 'ds-btn' : `ds-btn ${button.variant}`}
              >
                {button.icon ? <Check size={16} strokeWidth={2} aria-hidden="true" /> : null}
                {button.label}
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  )
}

function FormsTray({ forms }) {
  return (
    <span className="ov-tray ov-tray--forms" aria-hidden="true">
      <span className="ov-formgrid">
        <span className="ov-field">
          <span className="ov-field__label">{forms.emailLabel}</span>
          <span className="ds-input ov-field__input">
            <span className="ov-field__value">{forms.emailValue}</span>
            <CircleCheck size={16} strokeWidth={1.75} className="ov-field__ok" aria-hidden="true" />
          </span>
          <span className="ov-field__help">{forms.emailHelp}</span>
        </span>
        <span className="ov-switches">
          {forms.switches.map((item) => (
            <span className="ov-switchrow" key={item.label}>
              <span className="ov-switchrow__text">
                <span className="ov-switchrow__label">{item.label}</span>
                <span className="ov-switchrow__help">{item.help}</span>
              </span>
              <span className="ov-switch" data-on={item.on ? 'true' : 'false'}>
                <span className="ov-switch__thumb" />
              </span>
            </span>
          ))}
        </span>
      </span>
    </span>
  )
}

function TableTray({ table }) {
  return (
    <span className="ov-tray ov-tray--table" aria-hidden="true">
      <span className="ov-table">
        <span className="ov-table__head">
          <span>{table.head[0]}</span>
          <span>{table.head[1]}</span>
          <span>{table.head[2]}</span>
        </span>
        {table.rows.map((row) => (
          <span className="ov-table__row" key={row.name}>
            <span className="ov-table__member">
              <span className="ov-table__avatar">{row.initials}</span>
              <span className="ov-table__name">{row.name}</span>
            </span>
            <span className="ov-table__plan">{row.plan}</span>
            <span className={`ov-chip ov-chip--${row.tone}`}>
              <span className="ov-chip__dot" />
              {row.status}
            </span>
          </span>
        ))}
      </span>
    </span>
  )
}

function SurfaceTray({ surface }) {
  return (
    <span className="ov-tray ov-tray--surface" aria-hidden="true">
      <span className="ds-panel ov-mini">
        <span className="ov-mini__top">
          <span className="ov-mini__icon">
            <Layers size={15} strokeWidth={1.75} aria-hidden="true" />
          </span>
          <span className="ov-mini__label">{surface.label}</span>
          <MoreHorizontal size={16} strokeWidth={1.75} className="ov-mini__more" aria-hidden="true" />
        </span>
        <span className="ov-mini__value">
          {surface.value}
          <span className="ov-mini__suffix">{surface.suffix}</span>
        </span>
        <span className="ov-mini__bar">
          <span className="ov-mini__fill" />
        </span>
        <span className="ov-mini__foot">
          <span>{surface.footLeft}</span>
          <span>{surface.footRight}</span>
        </span>
      </span>
    </span>
  )
}

/* --------------------------------------------------------------------------- */

export default function Overview({
  section = 'overview',
  version,
  theme,
  lang = 'en',
  density,
  scale,
  viewport,
  onNavigate,
}) {
  const copy = COPY[lang] || COPY.en
  const navigate = (id) => {
    if (typeof onNavigate === 'function') onNavigate(id)
  }
  const ariaFor = (key) => `${copy.open} ${copy.cards[key].title}`
  const actionClass = (variant) => {
    if (variant === 'ghost') return 'ov-outro__link'
    return variant === 'primary' ? 'ds-btn' : `ds-btn ${variant}`
  }

  return (
    <div
      className="ov-root"
      data-section={section}
      data-version={version}
      data-theme={theme}
      data-lang={lang}
      data-density={density}
      data-viewport={viewport}
      data-scale={scale}
    >
      <header className="ov-hero">
        <SilkWave />
        <div className="ov-hero__inner">
          <p className="ov-hero__eyebrow">
            <span className="ov-hero__dot" aria-hidden="true" />
            <span>RAYUCODE</span>
            <span className="ov-hero__slash" aria-hidden="true">/</span>
            <span>V1.0</span>
          </p>
          <h1 className="ov-hero__title">{copy.hero.title}</h1>
          <p className="ov-hero__lede">{copy.hero.lede}</p>
          <Link href="/directions" className="ov-hero__directions">
            <span>{copy.hero.directions}</span>
            <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <nav className="ov-rail" aria-label={copy.navLabel}>
        <span className="ov-rail__label" aria-hidden="true">{copy.railLabel}</span>
        {copy.rail.map((item) => (
          <button
            key={item.id}
            type="button"
            className="ov-rail__item"
            onClick={() => navigate(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <section className="ov-section" aria-label={copy.sections.foundations.title}>
        <div className="ov-section__head">
          <h2 className="ov-section__title">{copy.sections.foundations.title}</h2>
          <p className="ov-section__desc">{copy.sections.foundations.desc}</p>
        </div>
        <div className="ov-grid ov-grid--found">
          {FOUNDATION_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className={`ov-card ov-card--${key}`}
              onClick={() => navigate(copy.cards[key].id)}
              aria-label={ariaFor(key)}
            >
              {key === 'colors' ? <PaletteTray palette={copy.palette} /> : null}
              {key === 'typography' ? <TypeTray copy={copy} /> : null}
              {key === 'icons' ? <IconTray /> : null}
              <CardBody card={copy.cards[key]} />
            </button>
          ))}
        </div>
      </section>

      <section className="ov-section" aria-label={copy.sections.components.title}>
        <div className="ov-section__head">
          <h2 className="ov-section__title">{copy.sections.components.title}</h2>
          <p className="ov-section__desc">{copy.sections.components.desc}</p>
        </div>
        <div className="ov-grid ov-grid--comp">
          <button
            type="button"
            className="ov-card ov-col-5"
            onClick={() => navigate(copy.cards.buttons.id)}
            aria-label={ariaFor('buttons')}
          >
            <ButtonsTray buttons={copy.buttons} />
            <CardBody card={copy.cards.buttons} />
          </button>
          <button
            type="button"
            className="ov-card ov-col-7"
            onClick={() => navigate(copy.cards.forms.id)}
            aria-label={ariaFor('forms')}
          >
            <FormsTray forms={copy.forms} />
            <CardBody card={copy.cards.forms} />
          </button>
          <button
            type="button"
            className="ov-card ov-col-7"
            onClick={() => navigate(copy.cards.tables.id)}
            aria-label={ariaFor('tables')}
          >
            <TableTray table={copy.table} />
            <CardBody card={copy.cards.tables} />
          </button>
          <button
            type="button"
            className="ov-card ov-col-5"
            onClick={() => navigate(copy.cards.cards.id)}
            aria-label={ariaFor('cards')}
          >
            <SurfaceTray surface={copy.surface} />
            <CardBody card={copy.cards.cards} />
          </button>
        </div>
      </section>

      <section className="ov-outro" aria-label={copy.outro.title}>
        <div className="ov-outro__copy">
          <h2 className="ov-outro__title">{copy.outro.title}</h2>
          <p className="ov-outro__desc">{copy.outro.desc}</p>
        </div>
        <div className="ov-outro__actions">
          {copy.outro.actions.map((action) => (
            <button
              key={action.id}
              type="button"
              className={actionClass(action.variant)}
              onClick={() => navigate(action.id)}
            >
              {action.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
