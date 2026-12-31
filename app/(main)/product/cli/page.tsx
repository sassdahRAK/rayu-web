import {
  BookOpen,
  Code2,
  Download,
  Layers,
  Languages,
  Network,
  Plug,
  ShieldCheck,
  SquareTerminal,
  Waypoints,
  History,
} from 'lucide-react'
import { CLI_CHANNEL_META, CLI_INSTALL_OPTIONS, CLI_OS_ORDER } from '@/lib/cliInstallers'
import { PRODUCTS, promptFor } from '@/lib/installProducts'
import { pageMetadata } from '@/lib/pageMetadata'
import LocalText from '../../components/LocalText'
import {
  ActionLink,
  ClosingCta,
  Code,
  CommandBar,
  FeatureGrid,
  Hero,
  Kbd,
  ProductPage,
  Section,
  SectionHead,
  type FeatureItem,
} from '../ProductUI'
import { CliHeroTerminal } from '../ProductVisuals'
import { CliInstallPanel } from '../ProductInstall'
import { DOCS } from '../data'
import { PRODUCT_TEXT_KM } from '../productTextKm'
import s from '../product.module.css'

export const metadata = pageMetadata({
  title: 'Rayu CLI — the coding agent in your terminal',
  description: PRODUCTS.cli.blurb,
  path: '/product/cli',
})

const FEATURES: FeatureItem[] = [
  {
    icon: <BookOpen size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Reads before it edits" km="អានមុននឹងកែសម្រួល" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              Built-in tools <Code>read</Code>, <Code>glob</Code>, <Code>grep</Code>,{' '}
              <Code>agentgrep</Code> and <Code>bash</Code> explore the repo first. Rayu streams its
              thinking and tracks file diffs, tokens and credits.
            </>
          }
          km={
            <>
              ឧបករណ៍ស្រាប់ក្នុង (<Code>read</Code>, <Code>glob</Code>, <Code>grep</Code>,{' '}
              <Code>agentgrep</Code> និង <Code>bash</Code>) រុករក repo ជាមុនសិន។ Rayu
              បញ្ចាំងការគិតរបស់វាជាចរន្ត ហើយតាមដាន diff ឯកសារ token និងឥណទាន។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.quickstart,
        label: <LocalText en="Quickstart" km="ចាប់ផ្តើមរហ័ស" />,
      },
    ],
  },
  {
    icon: <ShieldCheck size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: (
      <LocalText
        en="Permission modes with a hard floor"
        km="របៀបអនុញ្ញាតដែលមានដែនកំណត់តឹងរ៉ឹង"
      />
    ),
    body: (
      <p>
        <LocalText
          en={
            <>
              Ask, Auto-edit, Plan, Full Manage and Orchestrator.{' '}
              <Code>/plan &lt;goal&gt;</Code> produces a structured plan card, and the
              destructive-command gate still applies.
            </>
          }
          km={
            <>
              Ask, Auto-edit, Plan, Full Manage និង Orchestrator។{' '}
              <Code>/plan &lt;goal&gt;</Code> បង្កើតកាតផែនការមានរចនាសម្ព័ន្ធ
              ហើយច្រកហាមពាក្យបញ្ជាបំផ្លាញនៅតែអនុវត្ត។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.permissions,
        label: (
          <LocalText
            en="Permissions and plan mode"
            km="សិទ្ធិអនុញ្ញាត និងរបៀប Plan"
          />
        ),
      },
    ],
  },
  {
    icon: <History size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Sessions & checkpoints" km="សម័យ និងចំណុចរក្សាទុក" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              Sessions are per-project files in <Code>~/.rayu/sessions/</Code>.{' '}
              <Code>rayu --resume</Code> opens the picker; <Code>/rewind</Code>,{' '}
              <Code>/fork</Code>, <Code>/transfer</Code>, <Code>/rename</Code> and{' '}
              <Code>/save</Code> manage them.
            </>
          }
          km={
            <>
              សម័យជាឯកសារតាមគម្រោងនីមួយៗនៅ <Code>~/.rayu/sessions/</Code>។{' '}
              <Code>rayu --resume</Code> បើកឧបករណ៍ជ្រើសរើស។ <Code>/rewind</Code>,{' '}
              <Code>/fork</Code>, <Code>/transfer</Code>, <Code>/rename</Code> និង{' '}
              <Code>/save</Code> គ្រប់គ្រងពួកវា។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.sessions,
        label: <LocalText en="Sessions and checkpoints" km="សម័យ និងចំណុចរក្សាទុក" />,
      },
    ],
  },
  {
    icon: <Layers size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Memory & project rules" km="ការចងចាំ និងច្បាប់គម្រោង" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              Reads <Code>AGENTS.md</Code>, <Code>RAYU.md</Code>, <Code>.rayu/RAYU.md</Code>,{' '}
              <Code>RAYU.local.md</Code>, global <Code>~/AGENTS.md</Code> /{' '}
              <Code>~/.rayu/RAYU.md</Code> and optional overlays before the first prompt, plus
              per-project auto-memory you review and prune.
            </>
          }
          km={
            <>
              អាន <Code>AGENTS.md</Code>, <Code>RAYU.md</Code>, <Code>.rayu/RAYU.md</Code>,{' '}
              <Code>RAYU.local.md</Code>, <Code>~/AGENTS.md</Code> /{' '}
              <Code>~/.rayu/RAYU.md</Code> ជាសកល និង overlay ជាជម្រើស មុនពេល prompt
              ដំបូង បូករួមការចងចាំស្វ័យប្រវត្តិតាមគម្រោងដែលអ្នកពិនិត្យ និងលុបចោលបាន។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.memory,
        label: (
          <LocalText
            en="Memory and project instructions"
            km="ការចងចាំ និងការណែនាំគម្រោង"
          />
        ),
      },
    ],
  },
  {
    icon: <Plug size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Skills, MCP and hooks" km="ជំនាញ MCP និង hook" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              <Code>SKILL.md</Code> folders are invoked as <Code>/skill-name</Code>. Declare MCP
              servers in JSON (<Code>~/.rayu/mcp.json</Code>, <Code>./.mcp.json</Code>,{' '}
              <Code>./.rayu/mcp.json</Code>, plus Claude-compatible sources);{' '}
              <Code>[hooks]</Code> run your commands at turn/tool events with exit-code decisions.
            </>
          }
          km={
            <>
              ថត <Code>SKILL.md</Code> ត្រូវបានហៅជា <Code>/skill-name</Code>។
              ប្រកាសម៉ាស៊ីនមេ MCP ជា JSON (<Code>~/.rayu/mcp.json</Code>,{' '}
              <Code>./.mcp.json</Code>, <Code>./.rayu/mcp.json</Code> បូករួមប្រភពដែលត្រូវគ្នានឹង
              Claude)។ <Code>[hooks]</Code> ដំណើរការពាក្យបញ្ជារបស់អ្នកនៅព្រឹត្តិការណ៍
              turn/tool ជាមួយការសម្រេចដោយ exit code។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.skills,
        label: <LocalText en="Skills and plugins" km="ជំនាញ និង plugin" />,
      },
      { href: DOCS.mcp, label: 'MCP' },
      { href: DOCS.hooks, label: <LocalText en="Hooks" km="Hook" /> },
    ],
  },
  {
    icon: <Languages size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Khmer in the terminal" km="ភាសាខ្មែរក្នុងផ្ទាំងបញ្ជា" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              Write and read Khmer in chat — Rayu brings its own Khmer font and joins clusters
              itself; <Code>/config-font</Code> changes it. Menus stay English; on Windows it
              needs Windows Terminal 1.21+.
            </>
          }
          km={
            <>
              សរសេរ និងអានភាសាខ្មែរក្នុងការជជែក — Rayu មានពុម្ពអក្សរខ្មែរផ្ទាល់ខ្លួន
              និងភ្ជាប់អក្សរខ្មែរដោយខ្លួនឯង។ <Code>/config-font</Code> ប្តូរវា។
              ម៉ឺនុយនៅជាភាសាអង់គ្លេស។ លើ Windows ត្រូវការ Windows Terminal 1.21+។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: '/faq#khmer',
        label: <LocalText en="Khmer FAQ" km="សំណួរគេសួរញឹកញាប់អំពីខ្មែរ" />,
      },
    ],
  },
]

const BEYOND: FeatureItem[] = [
  {
    icon: <Waypoints size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: 'Remote SSH',
    body: (
      <p>
        <LocalText
          en={
            <>
              <Code>rayu --ssh &lt;host&gt;</Code> attaches the local TUI to a persistent daemon on
              a remote machine. Active turns continue on the remote server if your laptop
              disconnects; <Code>/login</Code> on the remote supports browser/QR or an explicit
              one-time credential import.
            </>
          }
          km={
            <>
              <Code>rayu --ssh &lt;host&gt;</Code> ភ្ជាប់ TUI មូលដ្ឋានទៅ daemon ជាប់លាប់លើម៉ាស៊ីនពីចម្ងាយ។
              turn ដែលកំពុងដំណើរការបន្តលើម៉ាស៊ីនមេពីចម្ងាយ ទោះបី laptop របស់អ្នកដាច់ក៏ដោយ។{' '}
              <Code>/login</Code> លើម៉ាស៊ីនពីចម្ងាយគាំទ្រកម្មវិធីរុករក/QR ឬការនាំចូលព័ត៌មានសម្ងាត់ប្រើបានតែម្តងដោយច្បាស់លាស់។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.remoteSsh,
        label: <LocalText en="Remote SSH and bridges" km="Remote SSH និងស្ពានភ្ជាប់" />,
      },
    ],
  },
  {
    icon: <SquareTerminal size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Headless and CI" km="Headless និង CI" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              <Code>rayu run &quot;…&quot;</Code> prints the answer and exits with{' '}
              <Code>--json</Code>, <Code>--ndjson</Code>, <Code>--quiet</Code>,{' '}
              <Code>--model</Code>, <Code>--tool-profile</Code> and <Code>--tools</Code>. No TUI,
              no server left behind.
            </>
          }
          km={
            <>
              <Code>rayu run &quot;…&quot;</Code> បោះពុម្ពចម្លើយ ហើយចាកចេញជាមួយ{' '}
              <Code>--json</Code>, <Code>--ndjson</Code>, <Code>--quiet</Code>,{' '}
              <Code>--model</Code>, <Code>--tool-profile</Code> និង <Code>--tools</Code>។
              គ្មាន TUI គ្មានម៉ាស៊ីនមេនៅសល់។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.headless,
        label: <LocalText en="Headless and CI" km="Headless និង CI" />,
      },
    ],
  },
  {
    icon: <Code2 size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Other editors" km="កម្មវិធីនិពន្ធផ្សេងទៀត" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              <Code>rayu acp --profile standard|extended|full</Code> exposes the Agent Client
              Protocol over stdio for Zed, JetBrains IDEs, Neovim and other ACP hosts.
            </>
          }
          km={
            <>
              <Code>rayu acp --profile standard|extended|full</Code> បង្ហាញ Agent Client Protocol
              តាម stdio សម្រាប់ Zed, JetBrains IDEs, Neovim និង host ACP ផ្សេងទៀត។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.ides,
        label: <LocalText en="IDEs and terminals" km="IDE និង terminal" />,
      },
    ],
  },
  {
    icon: <Network size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Shared engine" km="engine រួមគ្នា" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              The CLI, Desktop and VS Code share one local daemon (<Code>rayu serve</Code> /{' '}
              <Code>rayu api-bridge</Code>) so sessions, skills, MCP and config stay in sync.
            </>
          }
          km={
            <>
              CLI, Desktop និង VS Code ប្រើ daemon មូលដ្ឋានតែមួយរួមគ្នា (<Code>rayu serve</Code> /{' '}
              <Code>rayu api-bridge</Code>) ដូច្នេះសម័យ ជំនាញ MCP និងការកំណត់នៅតែស៊ីគ្នា។
            </>
          }
        />
      </p>
    ),
    links: [
      { href: '/product/desktop', label: 'RayuCode Desktop' },
      {
        href: '/product/vscode',
        label: <LocalText en="VS Code extension" km="ផ្នែកបន្ថែម VS Code" />,
      },
      {
        href: DOCS.install,
        label: <LocalText en="Installation guide" km="មគ្គុទ្ទេសក៍ដំឡើង" />,
      },
    ],
  },
]

export default function CliProductPage() {
  const meta = CLI_CHANNEL_META.v3
  const legacy = CLI_CHANNEL_META.legacy

  return (
    <ProductPage>
      <Hero
        id="cli-hero-title"
        title={
          <LocalText
            en="The agent in your terminal."
            km="ភ្នាក់ងារនៅក្នុងផ្ទាំងបញ្ជារបស់អ្នក។"
          />
        }
        lead={
          <LocalText en={PRODUCTS.cli.blurb} km={PRODUCT_TEXT_KM.cli.blurb} />
        }
        actions={
          <>
            <ActionLink
              href="/download#cli"
              variant="primary"
              icon={<Download size={18} strokeWidth={2} aria-hidden="true" />}
            >
              <LocalText en="Download Rayu" km="ទាញយក Rayu" />
            </ActionLink>
            <ActionLink href={DOCS.cliReference} variant="secondary">
              <LocalText en="CLI reference" km="ឯកសារយោង CLI" />
            </ActionLink>
          </>
        }
        aside={<CliHeroTerminal />}
      />

      <Section tone="band" labelledBy="cli-install-title">
        <div className={s.maxNarrow}>
          <SectionHead
            id="cli-install-title"
            overline={<LocalText en="Install" km="ដំឡើង" />}
            title={<LocalText en="Install Rayu CLI." km="ដំឡើង Rayu CLI។" />}
            lead={
              <LocalText
                en={
                  <>
                    Pick your OS and copy the <Code>{meta.shortLabel}</Code> command. The catalog
                    below is the same source used by the download page.
                  </>
                }
                km={
                  <>
                    ជ្រើសរើស OS របស់អ្នក ហើយចម្លងពាក្យបញ្ជា <Code>{meta.shortLabel}</Code>។
                    កាតាឡុកខាងក្រោមគឺជាប្រភពដូចគ្នាដែលទំព័រទាញយកប្រើ។
                  </>
                }
              />
            }
          />
          <div style={{ marginTop: 32 }}>
            <CliInstallPanel />
          </div>
        </div>
      </Section>

      <Section labelledBy="cli-loop-title">
        <div className={s.headRow}>
          <SectionHead
            id="cli-loop-title"
            overline={<LocalText en="Daily loop" km="រង្វិលជុំប្រចាំថ្ងៃ" />}
            title={<LocalText en="The daily loop." km="រង្វិលជុំប្រចាំថ្ងៃ។" />}
            lead={
              <LocalText
                en="Four beats from opening a repo to keeping the change."
                km="បួនជំហានពីការបើក repo ដល់ការរក្សាទុកការផ្លាស់ប្តូរ។"
              />
            }
          />
          <ActionLink href={DOCS.quickstart} variant="text">
            <LocalText en="Quickstart" km="ចាប់ផ្តើមរហ័ស" />
          </ActionLink>
        </div>
        <ol className={s.beats} data-pm-stagger="">
          <li className={s.beat} data-pm-reveal="card">
            <span className={s.beatNum} aria-hidden="true">
              01
            </span>
            <div className={s.beatBody}>
              <h3 className={s.beatTitle}>
                <LocalText en="Start in a project" km="ចាប់ផ្តើមក្នុងគម្រោង" />
              </h3>
              <p className={s.beatText}>
                <LocalText
                  en={
                    <>
                      <Code>cd</Code> into any repo and run <Code>rayu</Code>. First launch asks
                      you to sign in with a Rayu account (browser OAuth) or set{' '}
                      <Code>RAYU_API_KEY</Code>.
                    </>
                  }
                  km={
                    <>
                      <Code>cd</Code> ចូលទៅ repo ណាមួយ ហើយដំណើរការ <Code>rayu</Code>។
                      ការបើកលើកដំបូងនឹងសុំឲ្យអ្នកចូលគណនីដោយគណនី Rayu (OAuth តាមកម្មវិធីរុករក) ឬកំណត់{' '}
                      <Code>RAYU_API_KEY</Code>។
                    </>
                  }
                />
              </p>
              <div className={s.beatSnippets}>
                <Code>rayu</Code>
                <Code>rayu login</Code>
                <Code>rayu account status</Code>
              </div>
            </div>
          </li>
          <li className={s.beat} data-pm-reveal="card">
            <span className={s.beatNum} aria-hidden="true">
              02
            </span>
            <div className={s.beatBody}>
              <h3 className={s.beatTitle}>
                <LocalText en="Ask" km="សួរ" />
              </h3>
              <p className={s.beatText}>
                <LocalText
                  en={
                    <>
                      Type a prompt like &ldquo;Explain how authentication works in this repo. Give
                      me file paths.&rdquo; Reference files and symbols with <Code>@</Code>; run a
                      quick shell check with <Code>!git status --short</Code>; ask a side question
                      with <Code>/btw</Code> without cluttering the main thread.
                    </>
                  }
                  km={
                    <>
                      វាយ prompt ដូចជា “ពន្យល់ពីរបៀបដែលការផ្ទៀងផ្ទាត់អត្តសញ្ញាណដំណើរការក្នុង
                      repo នេះ។ សូមប្រាប់ផ្លូវឯកសារ។” យោងឯកសារ និង symbol ដោយ <Code>@</Code>។
                      ដំណើរការការពិនិត្យ shell រហ័សដោយ <Code>!git status --short</Code>។
                      សួរសំណួរបន្ថែមដោយ <Code>/btw</Code> ដោយមិនធ្វើឲ្យ thread មេរំខាន។
                    </>
                  }
                />
              </p>
              <div className={s.beatSnippets}>
                <Code>@src/auth/session.rs</Code>
                <Code>!git status --short</Code>
                <Code>/btw</Code>
              </div>
            </div>
          </li>
          <li className={s.beat} data-pm-reveal="card">
            <span className={s.beatNum} aria-hidden="true">
              03
            </span>
            <div className={s.beatBody}>
              <h3 className={s.beatTitle}>
                <LocalText
                  en="Choose a model per job"
                  km="ជ្រើសរើសម៉ូដែលតាមការងារនីមួយៗ"
                />
              </h3>
              <p className={s.beatText}>
                <LocalText
                  en={
                    <>
                      <Code>/model</Code> opens the searchable picker;{' '}
                      <Code>/model &lt;id&gt;</Code> switches immediately; the effort dial is{' '}
                      <Code>/effort</Code>; per-role overrides live under <Code>/agents</Code>.
                    </>
                  }
                  km={
                    <>
                      <Code>/model</Code> បើកឧបករណ៍ជ្រើសរើសដែលអាចស្វែងរក។{' '}
                      <Code>/model &lt;id&gt;</Code> ប្តូរភ្លាមៗ។ កម្រិត effort គឺ{' '}
                      <Code>/effort</Code>។ ការកំណត់ជំនួសតាមតួនាទីស្ថិតនៅ <Code>/agents</Code>។
                    </>
                  }
                />
              </p>
              <div className={s.beatSnippets}>
                <Code>/model</Code>
                <Code>/effort</Code>
                <Code>/agents</Code>
              </div>
            </div>
          </li>
          <li className={s.beat} data-pm-reveal="card">
            <span className={s.beatNum} aria-hidden="true">
              04
            </span>
            <div className={s.beatBody}>
              <h3 className={s.beatTitle}>
                <LocalText en="Review and keep control" km="ពិនិត្យ និងរក្សាការគ្រប់គ្រង" />
              </h3>
              <p className={s.beatText}>
                <LocalText
                  en={
                    <>
                      <Kbd>Shift+Tab</Kbd> cycles permission modes (
                      <Code>Full Manage → Plan → Ask → Auto-edit → Orchestrator</Code>); edits land
                      as diffs you inspect; the destructive-command gate stays on;{' '}
                      <Kbd>Esc</Kbd> interrupts a turn and <Code>/rewind</Code> goes back.
                    </>
                  }
                  km={
                    <>
                      <Kbd>Shift+Tab</Kbd> ប្តូររបៀបអនុញ្ញាត (
                      <Code>Full Manage → Plan → Ask → Auto-edit → Orchestrator</Code>)។
                      ការកែសម្រួលមកជា diff ដែលអ្នកពិនិត្យ។ ច្រកហាមពាក្យបញ្ជាបំផ្លាញនៅបើកជានិច្ច។{' '}
                      <Kbd>Esc</Kbd> រំខាន turn ហើយ <Code>/rewind</Code> ត្រឡប់ក្រោយ។
                    </>
                  }
                />
              </p>
              <div className={s.beatSnippets}>
                <Code>/plan</Code>
                <Code>/rewind</Code>
                <Code>/changes</Code>
              </div>
            </div>
          </li>
        </ol>
      </Section>

      <Section tone="band" labelledBy="cli-models-title">
        <div className={s.split}>
          <div className={s.splitCopy}>
            <SectionHead
              id="cli-models-title"
              overline={<LocalText en="Models" km="ម៉ូដែល" />}
              title={
                <LocalText
                  en="Pick the model for the job."
                  km="ជ្រើសរើសម៉ូដែលសម្រាប់ការងារ។"
                />
              }
              lead={
                <LocalText
                  en="Models come from your account's live catalog, so new releases appear without updating the CLI."
                  km="ម៉ូដែលមកពីកាតាឡុកផ្ទាល់របស់គណនីអ្នក ដូច្នេះការចេញថ្មីៗនឹងបង្ហាញដោយមិនចាំបាច់ធ្វើបច្ចុប្បន្នភាព CLI។"
                />
              }
            />
            <div className={s.commandList} data-pm-stagger="">
              <div className={s.commandRow} data-pm-reveal="card">
                <Code>rayu model list</Code>
                <span className={s.commandDesc}>
                  <LocalText
                    en="List every model id you can pass to --model."
                    km="បញ្ជីរាល់ model id ដែលអ្នកអាចដាក់បន្ទាប់ពី --model។"
                  />
                </span>
              </div>
              <div className={s.commandRow} data-pm-reveal="card">
                <Code>rayu model list --json</Code>
                <span className={s.commandDesc}>
                  <LocalText
                    en="Machine-readable catalog output."
                    km="ទិន្នផលកាតាឡុកដែលម៉ាស៊ីនអានបាន។"
                  />
                </span>
              </div>
              <div className={s.commandRow} data-pm-reveal="card">
                <Code>rayu --model &lt;id&gt;</Code>
                <span className={s.commandDesc}>
                  <LocalText
                    en="Start on a specific model id."
                    km="ចាប់ផ្តើមលើ model id ជាក់លាក់។"
                  />
                </span>
              </div>
              <div className={s.commandRow} data-pm-reveal="card">
                <Code>/model</Code>
                <span className={s.commandDesc}>
                  <LocalText
                    en="Open the searchable picker, or switch with /model <id>."
                    km="បើកឧបករណ៍ជ្រើសរើសដែលអាចស្វែងរក ឬប្តូរដោយ /model <id>។"
                  />
                </span>
              </div>
              <div className={s.commandRow} data-pm-reveal="card">
                <Code>/refresh-model-list</Code>
                <span className={s.commandDesc}>
                  <LocalText
                    en="Bypass the catalog cache and fetch new models."
                    km="ឆ្លងកាត់ cache កាតាឡុក ហើយទាញយកម៉ូដែលថ្មី។"
                  />
                </span>
              </div>
              <div className={s.commandRow} data-pm-reveal="card">
                <Code>/agents</Code>
                <span className={s.commandDesc}>
                  <LocalText
                    en="Set per-role overrides for workers and other roles."
                    km="កំណត់ការជំនួសតាមតួនាទីសម្រាប់ worker និងតួនាទីផ្សេងទៀត។"
                  />
                </span>
              </div>
            </div>
            <div className={s.linkRow}>
              <ActionLink href="/models" variant="text">
                <LocalText en="Models and rates" km="ម៉ូដែល និងអត្រា" />
              </ActionLink>
              <ActionLink href={DOCS.models} variant="text">
                <LocalText en="Models guide" km="មគ្គុទ្ទេសក៍ម៉ូដែល" />
              </ActionLink>
            </div>
          </div>
          <aside className={s.panelCard} data-pm-reveal="panel">
            <p className={s.panelLabel}>
              <LocalText
                en="Model picker keys"
                km="គ្រាប់ចុចឧបករណ៍ជ្រើសម៉ូដែល"
              />
            </p>
            <div className={s.keyGrid} data-pm-stagger="">
              <div className={s.keyItem} data-pm-reveal="card">
                <Kbd>Ctrl+O</Kbd>
                <span className={s.keyDesc}>
                  <LocalText en="Set default" km="កំណត់លំនាំដើម" />
                </span>
              </div>
              <div className={s.keyItem} data-pm-reveal="card">
                <Kbd>Ctrl+N</Kbd>
                <span className={s.keyDesc}>
                  <LocalText en="Favorite" km="ចូលចិត្ត" />
                </span>
              </div>
              <div className={s.keyItem} data-pm-reveal="card">
                <Kbd>Ctrl+Tab</Kbd>
                <span className={s.keyDesc}>
                  <LocalText en="Next model" km="ម៉ូដែលបន្ទាប់" />
                </span>
              </div>
              <div className={s.keyItem} data-pm-reveal="card">
                <Kbd>Ctrl+Shift+Tab</Kbd>
                <span className={s.keyDesc}>
                  <LocalText en="Previous model" km="ម៉ូដែលមុន" />
                </span>
              </div>
            </div>
            <p className={s.panelNote}>
              <LocalText
                en={
                  <>
                    <Kbd>Shift+Tab</Kbd> cycles permission modes, not models.
                  </>
                }
                km={
                  <>
                    <Kbd>Shift+Tab</Kbd> ប្តូររបៀបអនុញ្ញាត មិនមែនម៉ូដែលទេ។
                  </>
                }
              />
            </p>
          </aside>
        </div>
      </Section>

      <Section labelledBy="cli-features-title">
        <SectionHead
          id="cli-features-title"
          overline={
            <LocalText
              en="Built for real repositories"
              km="សាងសង់សម្រាប់ repo ពិតប្រាកដ"
            />
          }
          title={
            <LocalText
              en="Built for real repositories."
              km="សាងសង់សម្រាប់ repo ពិតប្រាកដ។"
            />
          }
          lead={
            <LocalText
              en="Tools, review modes, sessions, project memory, extensions and Khmer — all in one binary."
              km="ឧបករណ៍ របៀបពិនិត្យសម្រួល សម័យ ការចងចាំគម្រោង ផ្នែកបន្ថែម និងភាសាខ្មែរ — ទាំងអស់ក្នុង binary តែមួយ។"
            />
          }
        />
        <FeatureGrid items={FEATURES} cols={3} />
      </Section>

      <Section tone="band" labelledBy="cli-beyond-title">
        <SectionHead
          id="cli-beyond-title"
          overline={<LocalText en="Beyond the desk" km="ហួសពីតុធ្វើការ" />}
          title={<LocalText en="Beyond the desk." km="ហួសពីតុធ្វើការ។" />}
          lead={
            <LocalText
              en="Remote servers, headless CI, other editors and the shared engine."
              km="ម៉ាស៊ីនមេពីចម្ងាយ CI headless កម្មវិធីនិពន្ធផ្សេងទៀត និង engine រួមគ្នា។"
            />
          }
        />
        <FeatureGrid items={BEYOND} cols={2} />
      </Section>

      <Section labelledBy="cli-update-title">
        <SectionHead
          id="cli-update-title"
          overline={
            <LocalText
              en="Update & uninstall"
              km="ធ្វើបច្ចុប្បន្នភាព និងលុបការដំឡើង"
            />
          }
          title={
            <LocalText
              en="Update and uninstall."
              km="ធ្វើបច្ចុប្បន្នភាព និងលុបការដំឡើង។"
            />
          }
          lead={
            <LocalText
              en="Verified updates, per-OS removal commands, and the legacy Node.js channel kept visible."
              km="ការធ្វើបច្ចុប្បន្នភាពដែលបានផ្ទៀងផ្ទាត់ ពាក្យបញ្ជាលុបតាម OS នីមួយៗ និងប៉ុស្តិ៍ Node.js ជំនាន់ចាស់ដែលនៅបង្ហាញឲ្យឃើញ។"
            />
          }
        />

        <div className={s.accordions}>
          <details className={s.accordion} open>
            <summary className={s.accordionSummary}>
              <LocalText
                en="Update to the latest v3 release"
                km="ធ្វើបច្ចុប្បន្នភាពទៅការចេញ v3 ចុងក្រោយបំផុត"
              />
            </summary>
            <div className={s.accordionBody}>
              <p className={s.p}>
                <LocalText
                  en={
                    <>
                      <Code>rayu update</Code> installs the latest verified v3 release. Running{' '}
                      <Code>rayu update</Code> from legacy upgrades to v3 and preserves the old
                      binary as <Code>rayu-legacy</Code>.
                    </>
                  }
                  km={
                    <>
                      <Code>rayu update</Code> ដំឡើងការចេញ v3 ដែលបានផ្ទៀងផ្ទាត់ចុងក្រោយបំផុត។
                      ការដំណើរការ <Code>rayu update</Code> ពីជំនាន់ចាស់នឹងធ្វើបច្ចុប្បន្នភាពទៅ v3
                      ហើយរក្សា binary ចាស់ជា <Code>rayu-legacy</Code>។
                    </>
                  }
                />
              </p>
              <CommandBar
                command="rayu update"
                targetId="cli-update-command"
                label="Rayu update command"
                labelKm="ពាក្យបញ្ជាធ្វើបច្ចុប្បន្នភាព Rayu"
              />
            </div>
          </details>

          <details className={s.accordion}>
            <summary className={s.accordionSummary}>
              <LocalText en="Uninstall" km="លុបការដំឡើង" />
            </summary>
            <div className={s.accordionBody}>
              <p className={s.p}>
                <LocalText
                  en="Remove the binary with the command for your OS, then remove its install directory if you want your local data gone."
                  km="លុប binary ដោយប្រើពាក្យបញ្ជាសម្រាប់ OS របស់អ្នក បន្ទាប់មកលុបថតដំឡើងរបស់វា ប្រសិនបើអ្នកចង់លុបទិន្នន័យមូលដ្ឋានចោល។"
                />
              </p>
              <div className={s.osCommandList}>
                {CLI_OS_ORDER.map((os) => {
                  const opt = CLI_INSTALL_OPTIONS.v3[os]
                  return (
                    <div className={s.osCommandRow} key={os}>
                      <span className={s.osCommandLabel}>{opt.label}</span>
                      <CommandBar
                        command={opt.uninstallCmd}
                        targetId={`cli-uninstall-${os}`}
                        label={`Rayu CLI ${opt.label} uninstall command`}
                        labelKm={`ពាក្យបញ្ជាលុបការដំឡើង Rayu CLI ${opt.label}`}
                        prompt={promptFor(os)}
                      />
                      <p className={s.muted}>
                        <LocalText
                          en={
                            <>
                              Install dir: <Code>{opt.installDir}</Code>
                            </>
                          }
                          km={
                            <>
                              ថតដំឡើង៖ <Code>{opt.installDir}</Code>
                            </>
                          }
                        />
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>
          </details>

          <details className={s.accordion}>
            <summary className={s.accordionSummary}>
              <LocalText
                en={`Legacy v2 (Node.js) — ${legacy.version}`}
                km={`v2 ជំនាន់ចាស់ (Node.js) — ${legacy.version}`}
              />
            </summary>
            <div className={s.accordionBody}>
              <p className={s.p}>
                <LocalText
                  en={
                    <>
                      The previous Node.js CLI is still available from the legacy installer, with an
                      npm fallback. Running <Code>rayu update</Code> later upgrades to v3 and
                      preserves the old binary as <Code>rayu-legacy</Code>.
                    </>
                  }
                  km={
                    <>
                      CLI Node.js មុននេះនៅតែមានតាមរយៈកម្មវិធីដំឡើងជំនាន់ចាស់ ជាមួយជម្រើសបម្រុង
                      npm។ ការដំណើរការ <Code>rayu update</Code> ក្រោយមកនឹងធ្វើបច្ចុប្បន្នភាពទៅ v3
                      ហើយរក្សា binary ចាស់ជា <Code>rayu-legacy</Code>។
                    </>
                  }
                />
              </p>
              <div className={s.osCommandList}>
                {CLI_OS_ORDER.map((os) => {
                  const opt = CLI_INSTALL_OPTIONS.legacy[os]
                  return (
                    <div className={s.osCommandRow} key={os}>
                      <span className={s.osCommandLabel}>{opt.label}</span>
                      <CommandBar
                        command={opt.cmd}
                        targetId={`cli-legacy-${os}`}
                        label={`Rayu CLI legacy ${opt.label} install command`}
                        labelKm={`ពាក្យបញ្ជាដំឡើង Rayu CLI ជំនាន់ចាស់ ${opt.label}`}
                        prompt={promptFor(os)}
                      />
                    </div>
                  )
                })}
              </div>
              {legacy.npmFallbackCmd ? (
                <div className={s.osCommandRow}>
                  <span className={s.osCommandLabel}>
                    <LocalText en="npm fallback" km="ជម្រើសបម្រុង npm" />
                  </span>
                  <CommandBar
                    command={legacy.npmFallbackCmd}
                    targetId="cli-legacy-npm"
                    label="Rayu CLI legacy npm fallback command"
                    labelKm="ពាក្យបញ្ជា npm បម្រុងសម្រាប់ Rayu CLI ជំនាន់ចាស់"
                    prompt="$ "
                  />
                </div>
              ) : null}
              <div className={s.linkRow}>
                <ActionLink href="/download#cli" variant="text">
                  <LocalText
                    en="Download options on the full download page"
                    km="ជម្រើសទាញយកនៅលើទំព័រទាញយកពេញលេញ"
                  />
                </ActionLink>
              </div>
            </div>
          </details>
        </div>
      </Section>

      <ClosingCta
        id="cli-close-title"
        title={
          <LocalText
            en="Your next commit could use a companion."
            km="commit បន្ទាប់របស់អ្នកអាចមានដៃគូមួយ។"
          />
        }
        primary={{
          href: '/download#cli',
          label: <LocalText en="Download Rayu" km="ទាញយក Rayu" />,
        }}
        secondary={{
          href: DOCS.cliReference,
          label: <LocalText en="CLI reference" km="ឯកសារយោង CLI" />,
        }}
        quiet={[
          {
            href: DOCS.quickstart,
            label: <LocalText en="Quickstart" km="ចាប់ផ្តើមរហ័ស" />,
          },
          {
            href: DOCS.troubleshooting,
            label: <LocalText en="Troubleshooting" km="ដោះស្រាយបញ្ហា" />,
          },
        ]}
      />
    </ProductPage>
  )
}
