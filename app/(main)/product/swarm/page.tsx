import {
  Check,
  Code2,
  Download,
  GitCompare,
  Info,
  Lock,
  Monitor,
  ShieldCheck,
  SquareTerminal,
  Webhook,
} from 'lucide-react'
import { pageMetadata } from '@/lib/pageMetadata'
import RelayDemo from '../../_home/RelayDemo'
import '../../_home/relay-stage.css'
import LocalText from '../../components/LocalText'
import {
  ActionLink,
  ClosingCta,
  Code,
  FeatureGrid,
  Hero,
  Kbd,
  ProductPage,
  Section,
  SectionHead,
  type FeatureItem,
} from '../ProductUI'
import { SwarmHeroPanel } from '../ProductVisuals'
import { DOCS, loadSwarmDemoModels } from '../data'
import s from '../product.module.css'

export const metadata = pageMetadata({
  title: 'Swarm and Orchestrator — one model plans, a swarm builds',
  description:
    'Rayu Code’s Orchestrator mode lets one main model plan the work and hand only cleanly divisible pieces to parallel workers, then returns every change for you to review.',
  path: '/product/swarm',
})

const SURFACES: FeatureItem[] = [
  {
    icon: <SquareTerminal size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: 'Terminal (TUI)',
    body: (
      <p>
        <LocalText
          en={
            <>
              Press <Kbd>Shift+Tab</Kbd> to cycle permission modes:{' '}
              <Code>Full Manage → Plan → Ask → Auto-edit → Orchestrator</Code>.{' '}
              <Kbd>Shift+Tab</Kbd> cycles permission modes, not models.
            </>
          }
          km={
            <>
              ចុច <Kbd>Shift+Tab</Kbd> ដើម្បីប្តូររបៀបអនុញ្ញាត៖{' '}
              <Code>Full Manage → Plan → Ask → Auto-edit → Orchestrator</Code>។{' '}
              <Kbd>Shift+Tab</Kbd> ប្តូររបៀបអនុញ្ញាត មិនមែនម៉ូដែលទេ។
            </>
          }
        />
      </p>
    ),
    links: [],
  },
  {
    icon: <Monitor size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: 'RayuCode Desktop',
    body: (
      <p>
        <LocalText
          en={
            <>
              Choose <strong>Orchestrator</strong> in the Composer mode picker, then open the{' '}
              <strong>Swarm</strong> tab to watch workers.
            </>
          }
          km={
            <>
              ជ្រើសរើស <strong>Orchestrator</strong> ក្នុងឧបករណ៍ជ្រើសរបៀបរបស់ Composer
              បន្ទាប់មកបើកផ្ទាំង <strong>Swarm</strong> ដើម្បីមើល worker។
            </>
          }
        />
      </p>
    ),
    links: [],
  },
  {
    icon: <Code2 size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: 'VS Code',
    body: (
      <p>
        <LocalText
          en={
            <>
              Choose <strong>Orchestrator</strong> in the Composer mode picker; the{' '}
              <strong>Swarm</strong> view (<Code>rayucode.swarm</Code>) auto-opens. Sessions stay
              shared with the CLI and Desktop daemon.
            </>
          }
          km={
            <>
              ជ្រើសរើស <strong>Orchestrator</strong> ក្នុងឧបករណ៍ជ្រើសរបៀបរបស់ Composer។
              ទិដ្ឋភាព <strong>Swarm</strong> (<Code>rayucode.swarm</Code>) បើកដោយស្វ័យប្រវត្តិ។
              សម័យនៅតែចែករំលែកជាមួយ CLI និង daemon របស់ Desktop។
            </>
          }
        />
      </p>
    ),
    links: [],
  },
]

const STEPS: { title: React.ReactNode; note: React.ReactNode }[] = [
  {
    title: <LocalText en="Plan" km="រៀបចំផែនការ" />,
    note: (
      <LocalText
        en={
          <>
            The main agent reads what it needs. <Code>/plan &lt;goal&gt;</Code> can produce a
            structured plan card for review.
          </>
        }
        km={
          <>
            ភ្នាក់ងារមេអានអ្វីដែលវាត្រូវការ។ <Code>/plan &lt;goal&gt;</Code> អាចបង្កើតកាតផែនការមានរចនាសម្ព័ន្ធ
            សម្រាប់ការពិនិត្យ។
          </>
        }
      />
    ),
  },
  {
    title: <LocalText en="Scope" km="កំណត់វិសាលភាព" />,
    note: (
      <LocalText
        en={
          <>
            In Orchestrator mode the coordinator builds a shared plan and assigns{' '}
            <strong>owned file packets</strong> via the <Code>swarm</Code> tool. One-level fan-out
            keeps workers focused on their own scope.
          </>
        }
        km={
          <>
            ក្នុងរបៀប Orchestrator អ្នកសម្របសម្រួលបង្កើតផែនការរួមគ្នា ហើយចាត់{' '}
            <strong>កញ្ចប់ឯកសារដែលមានម្ចាស់</strong> តាមរយៈឧបករណ៍ <Code>swarm</Code>។
            ការបែងចែកកម្រិតតែមួយធ្វើឲ្យ worker ផ្តោតលើវិសាលភាពផ្ទាល់ខ្លួន។
          </>
        }
      />
    ),
  },
  {
    title: <LocalText en="Spawn workers" km="បង្កើត worker" />,
    note: (
      <LocalText
        en={
          <>
            <Code>swarm</Code> <Code>spawn</Code> materialises a task lane and starts a worker in{' '}
            <Code>inline</Code> (default), <Code>visible</Code>, <Code>headless</Code> or{' '}
            <Code>auto</Code> mode. Risky changes can be isolated in <Code>~/.rayu/worktrees</Code>{' '}
            and merged back cleanly.
          </>
        }
        km={
          <>
            <Code>swarm</Code> <Code>spawn</Code> បង្កើតបន្ទាត់ការងារ ហើយចាប់ផ្តើម worker ក្នុងរបៀប{' '}
            <Code>inline</Code> (លំនាំដើម), <Code>visible</Code>, <Code>headless</Code> ឬ{' '}
            <Code>auto</Code>។ ការផ្លាស់ប្តូរដែលមានហានិភ័យអាចបំបែកដាច់នៅ{' '}
            <Code>~/.rayu/worktrees</Code> ហើយបញ្ចូលត្រឡប់មកវិញដោយស្អាត។
          </>
        }
      />
    ),
  },
  {
    title: <LocalText en="Watch and message" km="តាមដាន និងផ្ញើសារ" />,
    note: (
      <LocalText
        en={
          <>
            <Code>status</Code>, <Code>plan_status</Code>, <Code>list</Code>, <Code>summary</Code>,{' '}
            <Code>message</Code> and <Code>await_members</Code> let the coordinator check progress,
            nudge workers and collect results. You watch through the Project Activity Dashboard.
          </>
        }
        km={
          <>
            <Code>status</Code>, <Code>plan_status</Code>, <Code>list</Code>, <Code>summary</Code>,{' '}
            <Code>message</Code> និង <Code>await_members</Code> ជួយអ្នកសម្របសម្រួលពិនិត្យវឌ្ឍនភាព
            ជំរុញ worker និងប្រមូលលទ្ធផល។ អ្នកមើលតាមរយៈ Project Activity Dashboard។
          </>
        }
      />
    ),
  },
  {
    title: <LocalText en="Return and review" km="ត្រឡប់ និងពិនិត្យ" />,
    note: (
      <LocalText
        en={
          <>
            Results return to the coordinator as one change set for your review gate. You inspect
            the diff and accept, ask for a revision, or stop.
          </>
        }
        km={
          <>
            លទ្ធផលត្រឡប់ទៅអ្នកសម្របសម្រួលជាឈុតផ្លាស់ប្តូរតែមួយសម្រាប់ច្រកពិនិត្យរបស់អ្នក។
            អ្នកពិនិត្យ diff ហើយទទួលយក សុំកែបន្ថែម ឬបញ្ឈប់។
          </>
        }
      />
    ),
  },
]

const TRACE = [
  {
    name: <LocalText en="Plan" km="រៀបចំផែនការ" />,
    meta: <LocalText en="reads first · /plan <goal>" km="អានមុនសិន · /plan <goal>" />,
  },
  {
    name: <LocalText en="Scope" km="កំណត់វិសាលភាព" />,
    meta: <LocalText en="owned file packets" km="កញ្ចប់ឯកសារមានម្ចាស់" />,
  },
  {
    name: <LocalText en="Spawn" km="បង្កើត" />,
    meta: (
      <LocalText
        en="inline · visible · headless · auto"
        km="inline · visible · headless · auto"
      />
    ),
  },
  {
    name: <LocalText en="Watch" km="តាមដាន" />,
    meta: (
      <LocalText
        en="status · message · await_members"
        km="status · message · await_members"
      />
    ),
  },
  {
    name: <LocalText en="Review" km="ពិនិត្យ" />,
    meta: <LocalText en="one change set" km="ឈុតផ្លាស់ប្តូរតែមួយ" />,
  },
]

const VERBS = [
  'spawn',
  'status',
  'plan_status',
  'list',
  'summary',
  'message',
  'await_members',
  'stop',
  'resume',
  'retry',
]

export default async function SwarmProductPage() {
  const models = await loadSwarmDemoModels()

  return (
    <ProductPage>
      <Hero
        id="swarm-hero-title"
        title={
          <LocalText
            en="One model plans. A swarm builds."
            km="ម៉ូដែលមួយរៀបចំផែនការ។ ក្រុមភ្នាក់ងាររួមគ្នាសរសេរកូដ។"
          />
        }
        lead={
          <LocalText
            en="Rayu Code’s Orchestrator mode lets one main model plan the work and hand only cleanly divisible pieces to parallel workers, then returns every change for you to review."
            km="របៀប Orchestrator របស់ Rayu Code អនុញ្ញាតឲ្យម៉ូដែលមេតែមួយរៀបចំផែនការការងារ ហើយប្រគល់តែផ្នែកដែលបែងចែកបានយ៉ាងច្បាស់ទៅ worker ស្របគ្នា បន្ទាប់មកត្រឡប់រាល់ការផ្លាស់ប្តូរមកដើម្បីឲ្យអ្នកពិនិត្យ។"
          />
        }
        actions={
          <>
            <ActionLink
              href="/download"
              variant="primary"
              icon={<Download size={18} strokeWidth={2} aria-hidden="true" />}
            >
              <LocalText en="Download Rayu" km="ទាញយក Rayu" />
            </ActionLink>
            <ActionLink href={DOCS.orchestrator} variant="secondary">
              <LocalText
                en="Read the Orchestrator guide"
                km="អានមគ្គុទ្ទេសក៍ Orchestrator"
              />
            </ActionLink>
          </>
        }
        aside={<SwarmHeroPanel />}
      />

      <Section labelledBy="swarm-split-title">
        <SectionHead
          id="swarm-split-title"
          overline={<LocalText en="When it splits" km="ពេលណាគួរបែងចែក" />}
          title={
            <LocalText
              en="When it splits — and when it stays solo."
              km="ពេលណាគួរបែងចែក — និងពេលណាគួរធ្វើតែឯង។"
            />
          }
          lead={
            <LocalText
              en="Orchestrator mode is a deliberate choice: parallel work only earns its coordination cost when the task divides cleanly, and most small edits stay in one session."
              km="របៀប Orchestrator គឺជាជម្រើសដោយចេតនា៖ ការងារស្របគ្នាទទួលបានផលសមរម្យតែពេលការងារបែងចែកបានយ៉ាងច្បាស់ប៉ុណ្ណោះ ហើយការកែសម្រួលតូចៗភាគច្រើននៅក្នុងសម័យតែមួយ។"
            />
          }
        />
        <div className={s.compare}>
          <div className={`${s.compareCard} ${s.compareCardSplit}`}>
            <p className={s.compareLabel}>
              <LocalText en="Split cleanly" km="បែងចែកបានយ៉ាងច្បាស់" />
            </p>
            <p className={s.compareLead}>
              <LocalText
                en="When a task splits cleanly across modules, files, or verification passes, Rayu coordinates Orchestrator workers and in-process subagents from one conversation."
                km="នៅពេលការងារបែងចែកបានយ៉ាងច្បាស់តាមម៉ូឌុល ឯកសារ ឬជំហានផ្ទៀងផ្ទាត់ Rayu សម្របសម្រួល worker របស់ Orchestrator និង subagent ក្នុងដំណើរការតែមួយ ពីការសន្ទនាតែមួយ។"
              />
            </p>
            <ul className={s.compareList}>
              <li>
                <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                <LocalText
                  en="Work across separate modules or separate files"
                  km="ការងារឆ្លងកាត់ម៉ូឌុល ឬឯកសារដាច់ដោយឡែក"
                />
              </li>
              <li>
                <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                <LocalText
                  en="Separate verification passes"
                  km="ជំហានផ្ទៀងផ្ទាត់ដាច់ដោយឡែក"
                />
              </li>
              <li>
                <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                <LocalText
                  en="Parts that can be owned and returned independently"
                  km="ផ្នែកដែលអាចមានម្ចាស់ និងត្រឡប់មកវិញដោយឯករាជ្យ"
                />
              </li>
            </ul>
          </div>
          <div className={s.compareCard}>
            <p className={s.compareLabel}>
              <LocalText en="Keep it solo" km="ទុកឲ្យធ្វើតែឯង" />
            </p>
            <p className={s.compareLead}>
              <LocalText
                en="For a small, single-file edit, one session can handle the work without coordination overhead."
                km="សម្រាប់ការកែសម្រួលតូចក្នុងឯកសារតែមួយ សម័យតែមួយអាចធ្វើការងារនេះបានដោយមិនចាំបាច់មានការសម្របសម្រួលបន្ថែម។"
              />
            </p>
            <p className={s.compareNote}>
              <LocalText
                en="A solo session is a normal outcome, not a failure; the orchestrator decides."
                km="សម័យតែឯងគឺជាលទ្ធផលធម្មតា មិនមែនជាការបរាជ័យទេ។ Orchestrator ជាអ្នកសម្រេច។"
              />
            </p>
            <ul className={s.compareList}>
              <li>
                <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                <LocalText
                  en="Small, focused edits in one file"
                  km="ការកែសម្រួលតូច និងផ្តោតលើឯកសារតែមួយ"
                />
              </li>
              <li>
                <Check size={15} strokeWidth={2.2} aria-hidden="true" />
                <LocalText
                  en="Work that does not divide cleanly"
                  km="ការងារដែលមិនអាចបែងចែកបានយ៉ាងច្បាស់"
                />
              </li>
            </ul>
          </div>
        </div>
      </Section>

      <Section tone="band" labelledBy="swarm-turnon-title">
        <SectionHead
          id="swarm-turnon-title"
          overline={<LocalText en="Turn it on" km="បើកវា" />}
          title={
            <LocalText
              en="Orchestrator on all three surfaces."
              km="Orchestrator លើផ្ទាំងប្រើប្រាស់ទាំងបី។"
            />
          }
          lead={
            <LocalText
              en="The terminal, Desktop and VS Code share the same mode. Pick Orchestrator where you already work."
              km="ផ្ទាំងបញ្ជា Desktop និង VS Code ចែករំលែករបៀបដូចគ្នា។ ជ្រើសរើស Orchestrator នៅកន្លែងដែលអ្នកធ្វើការស្រាប់។"
            />
          }
        />
        <FeatureGrid items={SURFACES} cols={3} />
        <div className={s.callout}>
          <Info className={s.calloutIcon} size={20} strokeWidth={1.8} aria-hidden="true" />
          <div>
            <p className={s.calloutTitle}>
              <LocalText en="v3 change" km="ការផ្លាស់ប្តូរក្នុង v3" />
            </p>
            <p className={s.calloutText}>
              <LocalText
                en={
                  <>
                    The old <Code>/swarm</Code> slash-command toggle was retired. Switch into
                    Orchestrator mode instead, then monitor work with the Project Activity Dashboard
                    (<Code>/activity</Code>, <Kbd>Alt+N</Kbd>).
                  </>
                }
                km={
                  <>
                    ការបិទបើកដោយពាក្យបញ្ជា <Code>/swarm</Code> ចាស់ត្រូវបានលុបចោល។ សូមប្តូរទៅរបៀប
                    Orchestrator ជំនួសវិញ បន្ទាប់មកតាមដានការងារដោយ Project Activity Dashboard (
                    <Code>/activity</Code>, <Kbd>Alt+N</Kbd>)។
                  </>
                }
              />
            </p>
          </div>
        </div>
      </Section>

      <Section labelledBy="swarm-how-title">
        <SectionHead
          id="swarm-how-title"
          overline={
            <LocalText
              en="How Orchestrator works"
              km="របៀបដែល Orchestrator ដំណើរការ"
            />
          }
          title={
            <LocalText
              en="Five steps from request to review."
              km="ប្រាំជំហានពីសំណើដល់ការពិនិត្យ។"
            />
          }
          lead={
            <LocalText
              en="The coordinator plans and scopes the work, workers build their own lanes, and the result returns as one change set."
              km="អ្នកសម្របសម្រួលរៀបចំផែនការ និងកំណត់វិសាលភាពការងារ worker បង្កើតបន្ទាត់ការងារផ្ទាល់ខ្លួន ហើយលទ្ធផលត្រឡប់មកជាឈុតផ្លាស់ប្តូរតែមួយ។"
            />
          }
        />
        <div className={s.stepsLayout}>
          <div>
            <ol className={s.stepList}>
              {STEPS.map((step, index) => (
                <li className={s.stepItem} key={index}>
                  <span className={s.stepNum} aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className={s.stepBody}>
                    <h3 className={s.stepTitle}>{step.title}</h3>
                    <p className={s.stepText}>{step.note}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className={s.verbStrip}>
              <span className={s.verbStripLabel}>
                <LocalText en="swarm tool verbs" km="កិរិយាសព្ទឧបករណ៍ swarm" />
              </span>
              {VERBS.map((verb) => (
                <Code key={verb}>{verb}</Code>
              ))}
            </div>
          </div>
          <aside className={s.traceRail} aria-hidden="true">
            <p className={s.traceRailLabel}>
              <span className={s.flowDot} />
              <LocalText en="Illustrative workflow" km="លំហូរការងារឧទាហរណ៍" />
            </p>
            <ol className={s.traceRailList}>
              {TRACE.map((item, index) => (
                <li className={s.traceRailItem} key={index}>
                  <span className={s.traceRailNode}>{String(index + 1).padStart(2, '0')}</span>
                  <span>
                    <span className={s.traceRailName}>{item.name}</span>
                    <span className={s.traceRailMeta}>{item.meta}</span>
                  </span>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </Section>

      <Section tone="band" labelledBy="swarm-models-title">
        <div className={s.split}>
          <div className={s.splitCopy}>
            <SectionHead
              id="swarm-models-title"
              overline={<LocalText en="Per-role models" km="ម៉ូដែលតាមតួនាទី" />}
              title={
                <LocalText
                  en="A stronger planner. Cheaper workers."
                  km="អ្នករៀបចំផែនការខ្លាំងជាង។ worker ថោកជាង។"
                />
              }
              lead={
                <LocalText
                  en={
                    <>
                      The planner can stay on a stronger model while workers use a cheaper one. Set
                      the main model with <Code>/model</Code>; set per-role overrides with{' '}
                      <Code>/agents</Code>. Hosted models draw on one credit balance at each
                      model&rsquo;s own rate.
                    </>
                  }
                  km={
                    <>
                      អ្នករៀបចំផែនការអាចប្រើម៉ូដែលខ្លាំងជាង ខណៈ worker ប្រើម៉ូដែលថោកជាង។
                      កំណត់ម៉ូដែលមេដោយ <Code>/model</Code>។ កំណត់ការជំនួសតាមតួនាទីដោយ{' '}
                      <Code>/agents</Code>។ ម៉ូដែលបង្ហោះទាញយកពីសមតុល្យឥណទានតែមួយ
                      តាមអត្រាផ្ទាល់ខ្លួនរបស់ម៉ូដែលនីមួយៗ។
                    </>
                  }
                />
              }
            />
            <div className={s.linkRow}>
              <ActionLink href="/models" variant="text">
                <LocalText en="Models and rates" km="ម៉ូដែល និងអត្រា" />
              </ActionLink>
              <ActionLink href={DOCS.slashCommands} variant="text">
                <LocalText en="Slash commands" km="ពាក្យបញ្ជា slash" />
              </ActionLink>
            </div>
          </div>
          <aside className={s.panelCard}>
            <p className={s.panelLabel}>
              <LocalText en="Roles" km="តួនាទី" />
            </p>
            <ul className={s.roleList}>
              <li className={s.roleRow}>
                <span className={s.roleName}>
                  <LocalText en="Planner (main)" km="អ្នករៀបចំផែនការ (មេ)" />
                </span>
                <Code>/model</Code>
              </li>
              <li className={s.roleRow}>
                <span className={s.roleName}>
                  <LocalText en="Swarm workers" km="worker របស់ Swarm" />
                </span>
                <Code>/agents</Code>
              </li>
              <li className={s.roleRow}>
                <span className={s.roleName}>
                  <LocalText en="Subagents" km="Subagent" />
                </span>
                <Code>/agents</Code>
              </li>
              <li className={s.roleRow}>
                <span className={s.roleName}>
                  <LocalText
                    en="Review, judge & memory"
                    km="ការពិនិត្យ ការវិនិច្ឆ័យ និងការចងចាំ"
                  />
                </span>
                <Code>/agents</Code>
              </li>
            </ul>
            <p className={s.panelNote}>
              <LocalText
                en={
                  <>
                    Per-role defaults can also live under <Code>[agents]</Code> in{' '}
                    <Code>~/.rayu/config.toml</Code>.
                  </>
                }
                km={
                  <>
                    លំនាំដើមតាមតួនាទីក៏អាចស្ថិតនៅក្រោម <Code>[agents]</Code> ក្នុង{' '}
                    <Code>~/.rayu/config.toml</Code> បានដែរ។
                  </>
                }
              />
            </p>
          </aside>
        </div>
      </Section>

      <Section labelledBy="swarm-watch-title">
        <SectionHead
          id="swarm-watch-title"
          overline={
            <LocalText en="Where the swarm shows up" km="កន្លែងដែល Swarm បង្ហាញខ្លួន" />
          }
          title={<LocalText en="Watch the work." km="មើលការងារ។" />}
          lead={
            <LocalText
              en="One dashboard for every session, background task and swarm worker — from the terminal, Desktop or VS Code."
              km="ផ្ទាំងគ្រប់គ្រងតែមួយសម្រាប់រាល់សម័យ ការងារផ្ទៃខាងក្រោយ និង worker របស់ swarm — ពីផ្ទាំងបញ្ជា Desktop ឬ VS Code។"
            />
          }
        />
        <div className={s.watchGrid}>
          <ul className={s.watchCard}>
            <li className={s.watchItem}>
              <span className={s.watchCmd}>
                <Code>/activity</Code>
                <Kbd>Alt+N</Kbd>
              </span>
              <span className={s.watchDesc}>
                <LocalText
                  en={
                    <>
                      <strong>Project Activity Dashboard</strong> — all sessions, background tasks
                      and swarm workers.
                    </>
                  }
                  km={
                    <>
                      <strong>Project Activity Dashboard</strong> — គ្រប់សម័យ ការងារផ្ទៃខាងក្រោយ
                      និង worker របស់ swarm។
                    </>
                  }
                />
              </span>
            </li>
            <li className={s.watchItem}>
              <span className={s.watchCmd}>
                <Code>/bg</Code>
              </span>
              <span className={s.watchDesc}>
                <LocalText
                  en="Jump straight to Background Tasks & Watchers."
                  km="លោតទៅ Background Tasks & Watchers ដោយផ្ទាល់។"
                />
              </span>
            </li>
            <li className={s.watchItem}>
              <span className={s.watchCmd}>
                <Code>/active</Code>
              </span>
              <span className={s.watchDesc}>
                <LocalText en="List live sessions." km="បញ្ជីសម័យដែលកំពុងដំណើរការ។" />
              </span>
            </li>
            <li className={s.watchItem}>
              <span className={s.watchCmd}>
                <Code>/catchup</Code>
              </span>
              <span className={s.watchDesc}>
                <LocalText
                  en="Jump into sessions that finished while you were away."
                  km="ចូលទៅសម័យដែលបានបញ្ចប់ពេលអ្នកមិននៅ។"
                />
              </span>
            </li>
            <li className={s.watchItem}>
              <span className={s.watchCmd}>
                <LocalText en="Swarm tab" km="ផ្ទាំង Swarm" />
              </span>
              <span className={s.watchDesc}>
                <LocalText
                  en="Watch workers in Desktop and VS Code; the Swarm view opens automatically in VS Code."
                  km="មើល worker ក្នុង Desktop និង VS Code។ ទិដ្ឋភាព Swarm បើកដោយស្វ័យប្រវត្តិក្នុង VS Code។"
                />
              </span>
            </li>
          </ul>
          <div className={s.watchSide}>
            <p className={s.panelLabel}>
              <LocalText en="Keeps running" km="នៅតែដំណើរការ" />
            </p>
            <p className={s.p}>
              <LocalText
                en={
                  <>
                    Background tasks and Orchestrator sessions keep running inside the daemon after
                    you quit the TUI. Reopen them with <Code>rayu --resume</Code>.
                  </>
                }
                km={
                  <>
                    ការងារផ្ទៃខាងក្រោយ និងសម័យ Orchestrator នៅតែដំណើរការក្នុង daemon
                    បន្ទាប់ពីអ្នកបិទ TUI។ បើកពួកវាឡើងវិញដោយ <Code>rayu --resume</Code>។
                  </>
                }
              />
            </p>
            <p className={s.muted}>
              <LocalText
                en="Sessions are shared across the terminal, Desktop and VS Code through the same local daemon."
                km="សម័យត្រូវបានចែករំលែកឆ្លងកាត់ផ្ទាំងបញ្ជា Desktop និង VS Code តាមរយៈ daemon មូលដ្ឋានតែមួយ។"
              />
            </p>
            <div className={s.linkRow}>
              <ActionLink href={DOCS.orchestrator} variant="text">
                <LocalText en="Orchestrator guide" km="មគ្គុទ្ទេសក៍ Orchestrator" />
              </ActionLink>
              <ActionLink href={DOCS.sessions} variant="text">
                <LocalText en="Sessions and checkpoints" km="សម័យ និងចំណុចរក្សាទុក" />
              </ActionLink>
            </div>
          </div>
        </div>
      </Section>

      <Section tone="band" labelledBy="swarm-safety-title">
        <SectionHead
          id="swarm-safety-title"
          overline={<LocalText en="Review and safety" km="ការពិនិត្យ និងសុវត្ថិភាព" />}
          title={<LocalText en="You hold the review gate." km="អ្នកកាន់ច្រកពិនិត្យ។" />}
          lead={
            <LocalText
              en={
                <>
                  Permission modes and <Code>/plan</Code> keep intent visible; the
                  destructive-command gate stays on even in Full Manage; and the combined diff comes
                  back to you before anything is accepted.
                </>
              }
              km={
                <>
                  របៀបអនុញ្ញាត និង <Code>/plan</Code> ធ្វើឲ្យគោលបំណងអាចមើលឃើញ។
                  ច្រកហាមពាក្យបញ្ជាបំផ្លាញនៅបើកជានិច្ច ទោះក្នុង Full Manage ក៏ដោយ។
                  ហើយ diff រួមត្រឡប់មករកអ្នក មុនពេលអ្វីៗត្រូវបានទទួលយក។
                </>
              }
            />
          }
        />
        <div className={s.safetyGrid}>
          <div className={s.safetyItem}>
            <ShieldCheck size={20} strokeWidth={1.7} aria-hidden="true" />
            <div>
              <p className={s.safetyTitle}>
                <LocalText en="Permission modes and /plan" km="របៀបអនុញ្ញាត និង /plan" />
              </p>
              <p className={s.safetyText}>
                <LocalText
                  en={
                    <>
                      Modes and <Code>/plan</Code> keep intent visible before work is handed to
                      workers.
                    </>
                  }
                  km={
                    <>
                      របៀប និង <Code>/plan</Code> ធ្វើឲ្យគោលបំណងអាចមើលឃើញ មុនពេលការងារត្រូវបានប្រគល់ទៅ
                      worker។
                    </>
                  }
                />
              </p>
            </div>
          </div>
          <div className={s.safetyItem}>
            <Lock size={20} strokeWidth={1.7} aria-hidden="true" />
            <div>
              <p className={s.safetyTitle}>
                <LocalText
                  en="Destructive-command gate"
                  km="ច្រកហាមពាក្យបញ្ជាបំផ្លាញ"
                />
              </p>
              <p className={s.safetyText}>
                <LocalText
                  en="The destructive-command gate stays on even in Full Manage."
                  km="ច្រកហាមពាក្យបញ្ជាបំផ្លាញនៅបើកជានិច្ច ទោះក្នុង Full Manage ក៏ដោយ។"
                />
              </p>
            </div>
          </div>
          <div className={s.safetyItem}>
            <GitCompare size={20} strokeWidth={1.7} aria-hidden="true" />
            <div>
              <p className={s.safetyTitle}>
                <LocalText en="Combined diff review" km="ការពិនិត្យ diff រួម" />
              </p>
              <p className={s.safetyText}>
                <LocalText
                  en="Review the combined diff from every worker before accepting the change."
                  km="ពិនិត្យ diff រួមពី worker គ្រប់រូប មុនពេលទទួលយកការផ្លាស់ប្តូរ។"
                />
              </p>
            </div>
          </div>
          <div className={s.safetyItem}>
            <Webhook size={20} strokeWidth={1.7} aria-hidden="true" />
            <div>
              <p className={s.safetyTitle}>
                <LocalText en="Hooks enforce policy" km="Hook អនុវត្តគោលការណ៍" />
              </p>
              <p className={s.safetyText}>
                <LocalText
                  en={
                    <>
                      <Code>pre_tool</Code> hooks — for example blocking edits to protected paths —
                      can enforce repository policy before a tool runs.
                    </>
                  }
                  km={
                    <>
                      Hook <Code>pre_tool</Code> — ឧទាហរណ៍ ការទប់ស្កាត់ការកែសម្រួលលើផ្លូវដែលបានការពារ —
                      អាចអនុវត្តគោលការណ៍របស់ repo មុនពេលឧបករណ៍ដំណើរការ។
                    </>
                  }
                />
              </p>
            </div>
          </div>
        </div>
        <div className={s.sectionActions}>
          <ActionLink href={DOCS.permissions} variant="text">
            <LocalText
              en="Permissions and safety"
              km="សិទ្ធិអនុញ្ញាត និងសុវត្ថិភាព"
            />
          </ActionLink>
          <ActionLink href={DOCS.hooks} variant="text">
            <LocalText en="Hooks" km="Hook" />
          </ActionLink>
        </div>
      </Section>

      <Section labelledBy="swarm-demo-title">
        <SectionHead
          id="swarm-demo-title"
          overline={<LocalText en="Illustrative workflow" km="លំហូរការងារឧទាហរណ៍" />}
          title={
            <LocalText
              en="Watch one request travel from plan to review."
              km="មើលសំណើមួយធ្វើដំណើរពីផែនការដល់ការពិនិត្យ។"
            />
          }
          lead={
            <LocalText
              en="A self-contained storyboard with no network. Switch between Team and Solo session, run the timeline, review the diff and read the transcript — nothing runs until you press Run."
              km="ការបង្ហាញឧទាហរណ៍ដែលគ្រប់ជ្រុងជ្រោយ គ្មានបណ្តាញ។ ប្តូររវាងសម័យ Team និង Solo ដំណើរការកាលវិភាគ ពិនិត្យ diff និងអានអត្ថបទសន្ទនា — គ្មានអ្វីដំណើរការទេ រហូតដល់អ្នកចុច Run។"
            />
          }
        />
        <div className={s.demoStage}>
          <div className="ba-stage">
            <RelayDemo models={models} />
          </div>
        </div>
      </Section>

      <ClosingCta
        id="swarm-close-title"
        title={
          <LocalText
            en="Review the diff before you trust the swarm."
            km="ពិនិត្យ diff ជាមុនសិន មុនពេលអ្នកទុកចិត្ត Swarm។"
          />
        }
        lead={
          <LocalText
            en="One model plans, the swarm builds, and every change returns as one diff for your review gate."
            km="ម៉ូដែលមួយរៀបចំផែនការ ក្រុមភ្នាក់ងាររួមគ្នាសរសេរកូដ ហើយរាល់ការផ្លាស់ប្តូរត្រឡប់មកជា diff តែមួយសម្រាប់ច្រកពិនិត្យរបស់អ្នក។"
          />
        }
        primary={{
          href: '/download',
          label: <LocalText en="Download Rayu" km="ទាញយក Rayu" />,
        }}
        secondary={{
          href: DOCS.orchestrator,
          label: (
            <LocalText
              en="Read the Orchestrator guide"
              km="អានមគ្គុទ្ទេសក៍ Orchestrator"
            />
          ),
        }}
        quiet={[
          {
            href: DOCS.permissions,
            label: (
              <LocalText
                en="Permissions and safety"
                km="សិទ្ធិអនុញ្ញាត និងសុវត្ថិភាព"
              />
            ),
          },
          {
            href: DOCS.sessions,
            label: <LocalText en="Sessions and checkpoints" km="សម័យ និងចំណុចរក្សាទុក" />,
          },
        ]}
      />
    </ProductPage>
  )
}
