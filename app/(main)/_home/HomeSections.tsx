import Link from 'next/link'
import {
  BookOpen,
  Code2,
  Cpu,
  Download,
  ExternalLink,
  FileDiff,
  Globe,
  Languages,
  Monitor,
  Plug,
  SquareTerminal,
  Terminal,
} from 'lucide-react'
import BrandMark from '../components/BrandMark'
import LocalText from '../components/LocalText'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'
import { PRODUCTS } from '@/lib/installProducts'
import MomentsFromTheRoad from '../components/road/MomentsFromTheRoad'
import { EVENT_META, EVENT_META_KM } from '../about/eventMomentsData'
import CommunityFeedback from '../components/road/CommunityFeedback'
import {
  ctxLabel,
  fmt,
  priceLabel,
  type HomeModel,
  type HomePlan,
  type HomeTestimonial,
} from './data'
import s from './sections.module.css'

type Bi = { en: string; km: string }

/* ── 2. Supported models ─────────────────────────────────── */

function ModelCaps({ model }: { model: HomeModel }) {
  const caps: { key: string; label: Bi }[] = [
    model.tools ? { key: 'tools', label: { en: 'Tools', km: 'ឧបករណ៍' } } : null,
    model.image ? { key: 'vision', label: { en: 'Vision', km: 'មើលរូបភាព' } } : null,
    model.reasoning ? { key: 'reasoning', label: { en: 'Reasoning', km: 'វែកញែក' } } : null,
  ].filter((cap): cap is { key: string; label: Bi } => cap !== null)
  if (!caps.length) return null
  return (
    <>
      {caps.map((cap) => (
        <span className={s.tag} key={cap.key}>
          <LocalText en={cap.label.en} km={cap.label.km} />
        </span>
      ))}
    </>
  )
}

function RateBars({ model, max }: { model: HomeModel; max: number }) {
  // Paired input/output bars scaled to the highest shown rate, with a 2.5% floor
  // so free or near-free rates still read as a mark.
  const vals = [model.inp, model.out]
  return (
    <span className={s.rateBars} aria-hidden="true">
      {vals.map((rate, index) => (
        <span className={s.rateBar} key={`${index}-${rate}`}>
          <i
            style={{
              width: `${max > 0 ? Math.max(2.5, (rate / max) * 100) : 2.5}%`,
            }}
          />
        </span>
      ))}
    </span>
  )
}

export function ModelsSection({
  models,
  usingDefaults,
}: {
  models: HomeModel[]
  usingDefaults: boolean
}) {
  const shown = models.slice(0, 6)
  const more = models.length - shown.length
  const max = shown.reduce((highest, model) => Math.max(highest, model.inp, model.out), 0)

  return (
    <section className={s.sec} id="models" aria-labelledby="bh-models-title">
      <div className="bh-wrap">
        <div className={s.head}>
          <h2 id="bh-models-title" className={s.h2}>
            <LocalText en="Supported models" km="ម៉ូដែលដែលគាំទ្រ" />
          </h2>
          <p className={s.lead}>
            <LocalText
              en={
                <>
                  Every hosted model draws from the same credit balance at its own rate per million
                  tokens. Set the main model with <code>/model</code> and per-role models with{' '}
                  <code>/agents</code>.
                </>
              }
              km={
                <>
                  ម៉ូដែលរបស់ Rayu ទាំងអស់ទាញយកពីសមតុល្យឥណទានតែមួយតាមអត្រារៀងៗខ្លួនក្នុងមួយលាន
                  token។ កំណត់ម៉ូដែលចម្បងដោយ <code>/model</code> និងម៉ូដែលតាមតួនាទីដោយ{' '}
                  <code>/agents</code>។
                </>
              }
            />
          </p>
        </div>

        <ul className={s.modelList}>
          {shown.map((model) => {
            const ctx = ctxLabel(model.ctx)
            const ctxKm = ctxLabel(model.ctx, true)
            return (
              <li className={s.model} key={model.id}>
                <div className={s.modelInfo}>
                  <div className={s.modelMain}>
                    <BrandMark of={model.id} size={18} />
                    <Link
                      className={s.modelName}
                      href={`/models/${encodeURIComponent(model.id)}`}
                    >
                      {model.name}
                    </Link>
                    <ModelDiscountBadge discountPercent={model.discountPercent} variant="site" />
                  </div>
                  <div className={s.modelMeta}>
                    {ctx ? (
                      <span className={s.tag}>
                        <LocalText en={ctx} km={ctxKm ?? ctx} />
                      </span>
                    ) : null}
                    <ModelCaps model={model} />
                  </div>
                </div>
                <div className={s.modelRateWrap}>
                  <RateBars model={model} max={max} />
                  <span className={s.rateLine}>
                    <LocalText
                      en={
                        <>
                          <b>{fmt(model.inp)}</b> in, <b>{fmt(model.out)}</b> out · cache read{' '}
                          {fmt(model.read)}
                        </>
                      }
                      km={
                        <>
                          <b>{fmt(model.inp)}</b> ចូល, <b>{fmt(model.out)}</b> ចេញ · អានពី cache{' '}
                          {fmt(model.read)}
                        </>
                      }
                    />
                  </span>
                  <span className={s.rateUnit}>
                    <LocalText en="credits per 1M tokens" km="ឥណទានក្នុង 1M token" />
                  </span>
                </div>
              </li>
            )
          })}
        </ul>

        <div className={s.footRow}>
          <p className={s.muted}>
            <LocalText
              en={
                <>
                  {usingDefaults
                    ? 'Some values on this page are built-in defaults because live data did not fully load. '
                    : ''}
                  Credits per million tokens, before cache discounts.
                  {more > 0 ? ` Showing ${shown.length} of ${models.length} hosted models.` : ''}
                </>
              }
              km={
                <>
                  {usingDefaults
                    ? 'តម្លៃខ្លះនៅលើទំព័រនេះជាតម្លៃលំនាំដើមមានស្រាប់ ព្រោះទិន្នន័យផ្ទាល់មិនបានផ្ទុកពេញលេញ។ '
                    : ''}
                  ឥណទានក្នុងមួយលាន token មុនពេលបញ្ចុះតម្លៃ cache។
                  {more > 0
                    ? ` បង្ហាញ ${shown.length} ក្នុងចំណោមម៉ូដែលរបស់ Rayu ${models.length}។`
                    : ''}
                </>
              }
            />
          </p>
          <Link className={s.link} href="/models">
            <LocalText en="All models and rates" km="ម៉ូដែល និងអត្រាទាំងអស់" />
          </Link>
        </div>
      </div>
    </section>
  )
}

/* ── 5. Six feature grid ─────────────────────────────────── */

const FEATURES: {
  icon: React.ReactNode
  title: Bi
  body: { en: React.ReactNode; km: React.ReactNode }
  links: { href: string; label: Bi }[]
}[] = [
  {
    icon: <Cpu size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: { en: 'A model for each job', km: 'ម៉ូដែលមួយសម្រាប់ការងារនីមួយៗ' },
    body: {
      en: (
        <>
          <code>/model</code> picks the main model and <code>/agents</code> sets per-role overrides
          for subagents. Every hosted model draws on one credit balance.
        </>
      ),
      km: (
        <>
          <code>/model</code> ជ្រើសម៉ូដែលចម្បង ហើយ <code>/agents</code> កំណត់ម៉ូដែលជំនួសតាមតួនាទីសម្រាប់
          subagent។ គ្រប់ម៉ូដែលរបស់ Rayu ទាញយកពីសមតុល្យឥណទានតែមួយ។
        </>
      ),
    },
    links: [
      { href: '/models', label: { en: 'Models and rates', km: 'ម៉ូដែល និងអត្រា' } },
      { href: '/docs/04-models', label: { en: 'Models docs', km: 'ឯកសារម៉ូដែល' } },
    ],
  },
  {
    icon: <FileDiff size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: { en: 'Review every change', km: 'ពិនិត្យរាល់ការផ្លាស់ប្តូរ' },
    body: {
      en: (
        <>
          Edits land as diffs you inspect. Five permission modes cycle with <code>Shift+Tab</code>{' '}
          (Full Manage → Plan → Ask → Auto-edit → Orchestrator), and the destructive-command gate
          stays on even in Full Manage.
        </>
      ),
      km: (
        <>
          ការកែសម្រួលមកដល់ជា diff ដែលអ្នកត្រួតពិនិត្យ។ ម៉ូដសិទ្ធិទាំងប្រាំវិលបន្តបន្ទាប់ដោយ{' '}
          <code>Shift+Tab</code> (Full Manage → Plan → Ask → Auto-edit → Orchestrator) ហើយច្រក
          សុវត្ថិភាពសម្រាប់ពាក្យបញ្ជាបំផ្លាញនៅតែបើក សូម្បីនៅក្នុង Full Manage។
        </>
      ),
    },
    links: [
      {
        href: '/docs/23-permissions-and-plan-mode',
        label: { en: 'Permissions and plan mode', km: 'សិទ្ធិ និងម៉ូដផែនការ' },
      },
    ],
  },
  {
    icon: <Plug size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: { en: 'MCP servers, skills and hooks', km: 'MCP server ជំនាញ និង hook' },
    body: {
      en: (
        <>
          Declare MCP servers in JSON, write <code>SKILL.md</code> procedures invoked as{' '}
          <code>/skill-name</code>, and run hooks at turn or tool events where the exit code decides.
        </>
      ),
      km: (
        <>
          ប្រកាស MCP server ក្នុង JSON សរសេរនីតិវិធី <code>SKILL.md</code> ហៅដោយ{' '}
          <code>/skill-name</code> ហើយដំណើរការ hook នៅពេលវេន ឬពេលឧបករណ៍ដំណើរការ ដែលលេខកូដចេញកំណត់លទ្ធផល។
        </>
      ),
    },
    links: [
      { href: '/docs/27-mcp', label: { en: 'MCP', km: 'MCP' } },
      {
        href: '/docs/26-skills-and-plugins',
        label: { en: 'Skills and plugins', km: 'ជំនាញ និង plugin' },
      },
      { href: '/docs/29-hooks', label: { en: 'Hooks', km: 'Hook' } },
    ],
  },
  {
    icon: <BookOpen size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: { en: 'Memory and project rules', km: 'ការចងចាំ និងច្បាប់គម្រោង' },
    body: {
      en: (
        <>
          Before the first prompt Rayu reads <code>AGENTS.md</code>, <code>RAYU.md</code>,{' '}
          <code>.rayu/RAYU.md</code> and overlays, plus a per-project auto-memory store you review.
        </>
      ),
      km: (
        <>
          មុន prompt ដំបូង Rayu អាន <code>AGENTS.md</code>, <code>RAYU.md</code>,{' '}
          <code>.rayu/RAYU.md</code> និងឯកសារបន្ថែម ព្រមទាំងការចងចាំស្វ័យប្រវត្តិតាមគម្រោងដែលអ្នកអាចពិនិត្យ។
        </>
      ),
    },
    links: [
      {
        href: '/docs/25-memory-and-project-instructions',
        label: { en: 'Memory and project instructions', km: 'ការចងចាំ និងបញ្ជាគម្រោង' },
      },
    ],
  },
  {
    icon: <SquareTerminal size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: { en: 'Runs without a screen', km: 'ដំណើរការដោយគ្មានអេក្រង់' },
    body: {
      en: (
        <>
          <code>rayu run &ldquo;…&rdquo;</code> prints the answer and exits for scripts and CI, with{' '}
          <code>--json</code>, <code>--ndjson</code>, <code>--quiet</code>, <code>--model</code> and
          tool allowlists.
        </>
      ),
      km: (
        <>
          <code>rayu run &ldquo;…&rdquo;</code> បង្ហាញចម្លើយ ហើយបញ្ចប់សម្រាប់ស្គ្រីប និង CI ជាមួយ{' '}
          <code>--json</code>, <code>--ndjson</code>, <code>--quiet</code>, <code>--model</code> និង
          បញ្ជីឧបករណ៍ដែលអនុញ្ញាត។
        </>
      ),
    },
    links: [{ href: '/docs/30-headless-and-ci', label: { en: 'Headless and CI', km: 'Headless និង CI' } }],
  },
  {
    icon: <Languages size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: { en: 'Khmer in the terminal', km: 'ភាសាខ្មែរក្នុង terminal' },
    body: {
      en: (
        <>
          Write and read Khmer in chat. Rayu brings its own Khmer font and joins clusters itself;{' '}
          <code>/config-font</code> changes it. Menus stay English, and on Windows it needs Windows
          Terminal 1.21 or newer.
        </>
      ),
      km: (
        <>
          សរសេរ និងអានជាភាសាខ្មែរក្នុងជជែក។ Rayu នាំយកពុម្ពអក្សរខ្មែរផ្ទាល់ខ្លួន ហើយភ្ជាប់អក្សរខ្មែរដោយខ្លួនឯង។{' '}
          <code>/config-font</code> ប្តូរពុម្ពអក្សរ។ ម៉ឺនុយនៅជាភាសាអង់គ្លេស ហើយនៅ Windows វាត្រូវការ
          Windows Terminal 1.21 ឬថ្មីជាងនេះ។
        </>
      ),
    },
    links: [{ href: '/faq#khmer', label: { en: 'Khmer questions', km: 'សំណួរអំពីភាសាខ្មែរ' } }],
  },
]

export function FeaturesSection() {
  return (
    <section className={`${s.sec} ${s.band}`} id="toolkit" aria-labelledby="bh-toolkit-title">
      <div className="bh-wrap">
        <div className={s.head}>
          <h2 id="bh-toolkit-title" className={s.h2}>
            <LocalText en="More of what it does" km="អ្វីផ្សេងទៀតដែលវាធ្វើបាន" />
          </h2>
          <p className={s.lead}>
            <LocalText
              en="Models, review, extensions, memory, scripts and Khmer — all in the same agent."
              km="ម៉ូដែល ការពិនិត្យ ផ្នែកបន្ថែម ការចងចាំ ស្គ្រីប និងភាសាខ្មែរ — ទាំងអស់នៅក្នុងភ្នាក់ងារតែមួយ។"
            />
          </p>
        </div>

        <ul className={s.grid3}>
          {FEATURES.map((feature) => (
            <li className={s.feature} key={feature.title.en}>
              <span className={s.featureIcon} aria-hidden="true">
                {feature.icon}
              </span>
              <h3 className={s.h3}>
                <LocalText en={feature.title.en} km={feature.title.km} />
              </h3>
              <p className={s.featureText}>
                <LocalText en={feature.body.en} km={feature.body.km} />
              </p>
              <div className={s.featureLinks}>
                {feature.links.map((link) => (
                  <Link className={s.link} href={link.href} key={link.href}>
                    <LocalText en={link.label.en} km={link.label.km} />
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ── 6. One agent. Every surface. ────────────────────────── */

const SURFACES: {
  icon: React.ReactNode
  name: string
  line: Bi
  meta: Bi
  text: { en: React.ReactNode; km: React.ReactNode }
  external?: { href: string; label: Bi }
  links: { href: string; label: Bi }[]
}[] = [
  {
    icon: <Terminal size={20} strokeWidth={1.7} aria-hidden="true" />,
    name: PRODUCTS.cli.name,
    line: { en: PRODUCTS.cli.oneLiner, km: 'binary តែមួយ មិនត្រូវការ Node.js។' },
    meta: { en: PRODUCTS.cli.platforms, km: PRODUCTS.cli.platforms },
    text: {
      en: 'Run rayu in any project folder. One native binary with SHA-256 verified updates.',
      km: 'ដំណើរការ rayu ក្នុងថតគម្រោងណាមួយ។ binary តែមួយជាមួយបច្ចុប្បន្នភាពដែលផ្ទៀងផ្ទាត់ SHA-256។',
    },
    links: [
      { href: '/product/cli', label: { en: 'Explore Rayu CLI', km: 'ស្វែងយល់ពី Rayu CLI' } },
      { href: '/download#cli', label: { en: 'Download CLI', km: 'ទាញយក CLI' } },
      { href: '/docs/06-cli-reference', label: { en: 'CLI reference', km: 'ឯកសារយោង CLI' } },
    ],
  },
  {
    icon: <Code2 size={20} strokeWidth={1.7} aria-hidden="true" />,
    name: PRODUCTS.vscode.name,
    line: { en: PRODUCTS.vscode.oneLiner, km: 'ភ្នាក់ងារដូចគ្នានៅក្នុង editor របស់អ្នក។' },
    meta: { en: PRODUCTS.vscode.eyebrow, km: PRODUCTS.vscode.eyebrow },
    text: {
      en: 'Editor tabs, session history and an editor-native diff view, with the slash commands from the CLI.',
      km: 'ផ្ទាំង editor ប្រវត្តិ session និងទិដ្ឋភាព diff ដើមរបស់ editor ជាមួយពាក្យបញ្ជា slash ពី CLI។',
    },
    links: [
      {
        href: '/product/vscode',
        label: { en: 'Explore VS Code extension', km: 'ស្វែងយល់ពីផ្នែកបន្ថែម VS Code' },
      },
      { href: '/download#vscode', label: { en: 'Get the extension', km: 'យកផ្នែកបន្ថែម' } },
      { href: '/docs/17-vscode-extension', label: { en: 'Extension guide', km: 'ការណែនាំផ្នែកបន្ថែម' } },
    ],
  },
  {
    icon: <Monitor size={20} strokeWidth={1.7} aria-hidden="true" />,
    name: PRODUCTS.desktop.name,
    line: { en: PRODUCTS.desktop.oneLiner, km: 'កន្លែងធ្វើការពេញលេញ ដោយមាន engine ភ្ជាប់មកជាមួយ។' },
    meta: { en: PRODUCTS.desktop.platforms, km: PRODUCTS.desktop.platforms },
    text: {
      en: 'A standalone workspace with the engine bundled in, so there is no separate setup.',
      km: 'កន្លែងធ្វើការឯករាជ្យដែលមាន engine ភ្ជាប់មកជាមួយ ដូច្នេះមិនចាំបាច់ដំឡើងបន្ថែមទេ។',
    },
    links: [
      {
        href: '/product/desktop',
        label: { en: 'Explore RayuCode Desktop', km: 'ស្វែងយល់ពី RayuCode Desktop' },
      },
      { href: '/download#desktop', label: { en: 'Download Desktop', km: 'ទាញយក Desktop' } },
      { href: '/docs/08-desktop-app', label: { en: 'Desktop guide', km: 'ការណែនាំ Desktop' } },
    ],
  },
  {
    icon: <Globe size={20} strokeWidth={1.7} aria-hidden="true" />,
    name: PRODUCTS.studio.name,
    line: { en: PRODUCTS.studio.oneLiner, km: 'Rayu នៅក្នុង browser មិនចាំបាច់ដំឡើងអ្វីទេ។' },
    meta: {
      en: PRODUCTS.studio.platforms,
      km: 'browser ទំនើបណាមួយ · មិនចាំបាច់ដំឡើង',
    },
    text: {
      en: (
        <>
          Connect a running CLI or VS Code session with <code>/web-bridge</code>.
        </>
      ),
      km: (
        <>
          ភ្ជាប់ session CLI ឬ VS Code ដែលកំពុងដំណើរការ ដោយប្រើ <code>/web-bridge</code>។
        </>
      ),
    },
    external: {
      href: PRODUCTS.studio.url,
      label: { en: `Open ${PRODUCTS.studio.name}`, km: `បើក ${PRODUCTS.studio.name}` },
    },
    links: [
      { href: '/download#studio', label: { en: 'Studio download card', km: 'កាតទាញយក Studio' } },
    ],
  },
]

export function SurfacesSection() {
  return (
    <section className={s.sec} id="features" aria-labelledby="bh-features-title">
      <div className="bh-wrap">
        <div className={s.head}>
          <h2 id="bh-features-title" className={s.h2}>
            <LocalText en="One agent. Every surface." km="ភ្នាក់ងារតែមួយ។ ប្រើបានគ្រប់ទីកន្លែង។" />
          </h2>
          <p className={s.lead}>
            <LocalText
              en="The CLI, Desktop app and VS Code extension share one local daemon, so sessions, skills, MCP servers and settings stay in sync. Rayu Studio opens in the browser and attaches to a running session."
              km="CLI កម្មវិធី Desktop និងផ្នែកបន្ថែម VS Code ប្រើ daemon មូលដ្ឋានតែមួយ ដូច្នេះ session ជំនាញ MCP server និងការកំណត់នៅសមកាលកម្មគ្នា។ Rayu Studio បើកក្នុង browser ហើយភ្ជាប់ទៅ session ដែលកំពុងដំណើរការ។"
            />
          </p>
        </div>

        <ul className={s.surfaces}>
          {SURFACES.map((surface) => (
            <li className={s.surface} key={surface.name}>
              <div className={s.surfaceTop}>
                <span className={s.surfaceIcon} aria-hidden="true">
                  {surface.icon}
                </span>
                <div>
                  <h3 className={s.h3}>{surface.name}</h3>
                  <p className={s.surfaceMeta}>
                    <LocalText en={surface.meta.en} km={surface.meta.km} />
                  </p>
                </div>
              </div>
              <p className={s.p}>
                <strong>
                  <LocalText en={surface.line.en} km={surface.line.km} />
                </strong>
              </p>
              <p className={s.surfaceText}>
                <LocalText en={surface.text.en} km={surface.text.km} />
              </p>
              <div className={s.surfaceLinks}>
                {surface.external ? (
                  <a
                    className={s.link}
                    href={surface.external.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <LocalText en={surface.external.label.en} km={surface.external.label.km} />
                    <ExternalLink size={14} aria-hidden="true" />
                    <span className={s.srOnly}>
                      <LocalText en="(opens in a new tab)" km="(បើកក្នុងផ្ទាំងថ្មី)" />
                    </span>
                  </a>
                ) : null}
                {surface.links.map((link) => (
                  <Link className={s.link} href={link.href} key={link.href}>
                    <LocalText en={link.label.en} km={link.label.km} />
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ul>

        <div className={s.footRow}>
          <p className={s.muted}>
            <LocalText
              en="Each surface keeps its own sign-in file for the same Rayu account."
              km="ផ្ទៃនីមួយៗរក្សាឯកសារចូលគណនីរៀងៗខ្លួនសម្រាប់គណនី Rayu តែមួយ។"
            />
          </p>
          <div className={s.linkRow}>
            <Link className={s.link} href="/product">
              <LocalText en="Product overview" km="ទិដ្ឋភាពផលិតផល" />
            </Link>
            <Link className={s.link} href="/download">
              <LocalText en="All downloads" km="ទាញយកទាំងអស់" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── 7. Plans ────────────────────────────────────────────── */

function planNote(plan: HomePlan, km: boolean): string {
  if (!plan.isAddon && plan.credits) {
    return km
      ? `${fmt(plan.credits)} ឥណទានក្នុងមួយខែ។`
      : `${fmt(plan.credits)} credits a month.`
  }
  const description = plan.description?.trim()
  if (description) return description
  if (plan.credits) {
    return km
      ? `${fmt(plan.credits)} ឥណទានពិសេសក្នុងមួយខែ។`
      : `${fmt(plan.credits)} dedicated credits a month.`
  }
  const features = plan.features.slice(0, 2).join('. ')
  return features ? `${features}.` : ''
}

export function PlansSection({
  plans,
  usingDefaults,
}: {
  plans: HomePlan[]
  usingDefaults: boolean
}) {
  const base = plans.filter((plan) => !plan.isAddon)
  const shown = (base.length ? base : plans).slice(0, 6)

  return (
    <section className={`${s.sec} ${s.band}`} id="plans" aria-labelledby="bh-plans-title">
      <div className="bh-wrap">
        <div className={s.head}>
          <h2 id="bh-plans-title" className={s.h2}>
            <LocalText en="Plans" km="កញ្ចប់តម្លៃ" />
          </h2>
          <p className={s.lead}>
            <LocalText
              en="Plan credits renew each month. Top-up credits never expire and are used after plan credits. Pay by card, or by QR with Bakong KHQR in Cambodia."
              km="ឥណទានកញ្ចប់បន្តប្រើបានរៀងរាល់ខែ។ ឥណទានបន្ថែមមិនផុតកំណត់ ហើយប្រើបន្ទាប់ពីឥណទានកញ្ចប់។ បង់ដោយកាត ឬដោយ QR ជាមួយ Bakong KHQR នៅកម្ពុជា។"
            />
          </p>
        </div>

        <ul className={s.planGrid}>
          {shown.map((plan) => {
            const free = !plan.isAddon && plan.priceCents === 0
            return (
              <li
                className={`${s.plan}${plan.isFeatured ? ` ${s.planFeatured}` : ''}`}
                key={plan.code}
              >
                <div className={s.planName}>
                  <span>{plan.name}</span>
                  {plan.isFeatured ? (
                    <span className={s.flag}>
                      <LocalText en="Featured" km="ពិសេស" />
                    </span>
                  ) : null}
                  {plan.isAddon ? (
                    <span className={s.flag}>
                      <LocalText en="Add-on" km="បន្ថែម" />
                    </span>
                  ) : null}
                </div>
                <div className={s.planPrice}>
                  <b>{priceLabel(plan.priceCents)}</b>
                  {plan.priceCents > 0 ? (
                    <small>
                      <LocalText en="a month" km="ក្នុងមួយខែ" />
                    </small>
                  ) : null}
                </div>
                <p className={s.planNote}>
                  <LocalText en={planNote(plan, false)} km={planNote(plan, true)} />
                </p>
                <Link
                  className={`${s.link} ${s.planCta}`}
                  href={free ? '/download' : '/plans'}
                >
                  <LocalText en={free ? 'Download' : 'See plans'} km={free ? 'ទាញយក' : 'មើលកញ្ចប់តម្លៃ'} />
                </Link>
              </li>
            )
          })}
        </ul>

        <div className={s.footRow}>
          <p className={s.muted}>
            <LocalText
              en={
                <>
                  {usingDefaults
                    ? 'Some values on this page are built-in defaults because live data did not fully load. '
                    : ''}
                  Plan features and checkout are on the plans page.
                </>
              }
              km={
                <>
                  {usingDefaults
                    ? 'តម្លៃខ្លះនៅលើទំព័រនេះជាតម្លៃលំនាំដើមមានស្រាប់ ព្រោះទិន្នន័យផ្ទាល់មិនបានផ្ទុកពេញលេញ។ '
                    : ''}
                  លក្ខណៈពិសេសកញ្ចប់ និងការបង់ប្រាក់មាននៅទំព័រកញ្ចប់តម្លៃ។
                </>
              }
            />
          </p>
          <Link className={s.link} href="/plans">
            <LocalText en="Compare all plans" km="ប្រៀបធៀបកញ្ចប់ទាំងអស់" />
          </Link>
        </div>
      </div>
    </section>
  )
}

/* ── 8. Built in Cambodia ────────────────────────────────── */

export function EventsSection() {
  return (
    <div className={s.events}>
      <MomentsFromTheRoad
        heading="Built in Cambodia."
        headingKm="បង្កើតនៅកម្ពុជា។"
        intro="RayuCode is built in Cambodia, by people you can meet. At Franco tech in Phnom Penh we put the agent in front of developers and students and let the demos speak."
        introKm="រាយុកូដ ត្រូវបានបង្កើតនៅកម្ពុជា ដោយមនុស្សដែលអ្នកអាចជួបផ្ទាល់។ នៅ Franco tech ក្នុងរាជធានីភ្នំពេញ យើងបាននាំភ្នាក់ងារនេះមកឲ្យអ្នកអភិវឌ្ឍន៍ និងនិស្សិតមើលផ្ទាល់ ហើយឲ្យការបង្ហាញនិយាយដោយខ្លួនឯង។"
      />
      <div className={`bh-wrap ${s.eventsLinks}`}>
        <p className={s.muted}>
          <LocalText
            en={`${EVENT_META.name}, ${EVENT_META.location} · ${EVENT_META.dates}`}
            km={`${EVENT_META_KM.name}, ${EVENT_META_KM.location} · ${EVENT_META_KM.dates}`}
          />
        </p>
        <div className={s.linkRow}>
          <Link className={s.link} href="/about">
            <LocalText en="More about RayuCode" km="បន្ថែមអំពី រាយុកូដ" />
          </Link>
          <Link className={s.link} href="/about#moments">
            <LocalText en="Events" km="ព្រឹត្តិការណ៍" />
          </Link>
        </div>
      </div>
    </div>
  )
}

/* ── 9. Community feedback ───────────────────────────────── */

export function TestimonialsSection({ testimonials }: { testimonials: HomeTestimonial[] }) {
  return (
    <div id="testimonials">
      <CommunityFeedback
        testimonials={testimonials}
        heading="Community feedback, straight from the people who use it."
        headingKm="មតិយោបល់សហគមន៍ ដោយផ្ទាល់ពីអ្នកដែលប្រើវា។"
      />
    </div>
  )
}

/* ── 11. Closing CTA ─────────────────────────────────────── */

export function ClosingSection({ version }: { version: string }) {
  return (
    <section className={s.closing} aria-labelledby="bh-close-title">
      <div className={s.closingAurora} aria-hidden="true" />
      <div className={`bh-wrap ${s.closingInner}`}>
        <div className={s.closingCopy}>
          <h2 id="bh-close-title" className={s.h2}>
            <LocalText
              en="Your next commit could use a companion."
              km="commit បន្ទាប់របស់អ្នកអាចមានដៃគូម្នាក់។"
            />
          </h2>
          <p className={s.lead}>
            <LocalText
              en={
                <>
                  Open a project and ask <span className={s.brandword}>RayuCode</span>, &ldquo;Where
                  does this app handle sign-in?&rdquo; Then describe a change you have been putting
                  off and review what comes back.
                </>
              }
              km={
                <>
                  បើកគម្រោងមួយ ហើយសួរ <span className={s.brandword}>រាយុកូដ</span>{' '}
                  ថា &ldquo;កម្មវិធីនេះគ្រប់គ្រងការចូលគណនីនៅឯណា?&rdquo; បន្ទាប់មកពិពណ៌នាការផ្លាស់ប្តូរដែលអ្នក
                  បានពន្យារពេល ហើយពិនិត្យលទ្ធផលត្រឡប់មកវិញ។
                </>
              }
            />
          </p>
        </div>
        <div className={s.closingActions}>
          <Link className={`${s.btn} ${s.btnPrimary}`} href="/download">
            <Download size={17} strokeWidth={2} aria-hidden="true" />
            <span>
              <LocalText en="Download Rayu" km="ទាញយក Rayu" />
            </span>
          </Link>
          <Link className={s.btn} href="/docs">
            <LocalText en="Read the docs" km="អានឯកសារ" />
          </Link>
          <Link className={s.link} href="/docs/02-quickstart">
            <LocalText en="Quickstart guide" km="ការណែនាំចាប់ផ្តើមរហ័ស" />
          </Link>
          {version ? (
            <Link className={s.link} href="/changelog">
              <LocalText
                en={`Latest release ${version}`}
                km={`កំណែចេញថ្មីបំផុត ${version}`}
              />
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  )
}
