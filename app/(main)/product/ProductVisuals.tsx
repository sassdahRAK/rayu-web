import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Code2,
  FileCode2,
  FileText,
  Folder,
  Globe,
  Monitor,
  PencilLine,
  Search,
  Terminal,
} from 'lucide-react'
import { CLI_CHANNEL_META } from '@/lib/cliInstallers'
import { PRODUCTS, type ProductId } from '@/lib/installProducts'
import LocalText from '../components/LocalText'
import { PRODUCT_TEXT_KM, productBadgeKm } from './productTextKm'
import s from './product.module.css'

/**
 * Static, data-driven hero and section visuals for the /product family.
 *
 * Every panel is decorative (aria-hidden) or paired with a visible caption;
 * the surrounding page copy carries the same facts for assistive tech. All
 * colours come from the shared --ba-* tokens and nothing animates.
 */

export function HeroAurora() {
  return (
    <div className={s.heroAurora} aria-hidden="true">
      <span className={s.heroStars} />
    </div>
  )
}

function PanelDots() {
  return (
    <span className={s.panelDots} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  )
}

/* ── /product hero: surface index built from PRODUCTS ─────────── */

export function HubHeroPanel() {
  const rows: {
    key: ProductId
    num: string
    name: string
    meta: string
    badge?: string
    icon: React.ReactNode
  }[] = [
    {
      key: 'cli',
      num: '01',
      name: PRODUCTS.cli.name,
      meta: PRODUCTS.cli.platforms,
      badge: PRODUCTS.cli.badge,
      icon: <Terminal size={18} strokeWidth={1.7} aria-hidden="true" />,
    },
    {
      key: 'vscode',
      num: '02',
      name: PRODUCTS.vscode.name,
      meta: PRODUCTS.vscode.platforms,
      icon: <Code2 size={18} strokeWidth={1.7} aria-hidden="true" />,
    },
    {
      key: 'desktop',
      num: '03',
      name: PRODUCTS.desktop.name,
      meta: PRODUCTS.desktop.platforms,
      icon: <Monitor size={18} strokeWidth={1.7} aria-hidden="true" />,
    },
    {
      key: 'studio',
      num: '04',
      name: PRODUCTS.studio.name,
      meta: PRODUCTS.studio.platforms,
      icon: <Globe size={18} strokeWidth={1.7} aria-hidden="true" />,
    },
  ]

  return (
    <div className={s.stage}>
      <HeroAurora />
      <div className={s.panel} aria-hidden="true">
        <div className={s.panelBar}>
          <PanelDots />
          <span className={s.panelTitle}>
            <LocalText en="product · surfaces" km="ផលិតផល · ផ្ទាំងប្រើប្រាស់" />
          </span>
          <span className={s.panelMeta}>
            <LocalText en="4 surfaces" km="4 ផ្ទាំងប្រើប្រាស់" />
          </span>
        </div>
        <ul className={s.surfaceIndex}>
          {rows.map((row) => (
            <li className={s.surfaceRow} key={row.key}>
              <span className={s.surfaceNum}>{row.num}</span>
              <span className={s.surfaceIcon}>{row.icon}</span>
              <span className={s.surfaceInfo}>
                <span className={s.surfaceName}>
                  <LocalText en={row.name} km={PRODUCT_TEXT_KM[row.key].name} />
                </span>
                <span className={s.surfaceMeta}>
                  <LocalText en={row.meta} km={PRODUCT_TEXT_KM[row.key].platforms} />
                </span>
              </span>
              {row.badge ? (
                <span className={s.surfaceBadge}>
                  <LocalText en={row.badge} km={productBadgeKm(row.badge)} />
                </span>
              ) : (
                <ArrowRight size={15} strokeWidth={1.8} />
              )}
            </li>
          ))}
        </ul>
        <div className={s.panelFoot}>
          <span className={s.panelKey}>
            <LocalText en="one account" km="គណនីតែមួយ" />
          </span>
          <span className={s.panelVal}>
            <LocalText
              en="same sessions, skills & config"
              km="សម័យ ជំនាញ និងការកំណត់ដូចគ្នា"
            />
          </span>
        </div>
      </div>
    </div>
  )
}

/* ── /product/cli hero: real CLI syntax, no simulated output ──── */

export function CliHeroTerminal() {
  return (
    <div className={s.stage}>
      <HeroAurora />
      <div className={s.term} aria-hidden="true">
        <div className={s.panelBar}>
          <PanelDots />
          <span className={s.panelTitle}>
            <LocalText en="rayu · terminal" km="rayu · ផ្ទាំងបញ្ជា" />
          </span>
          <span className={s.panelMeta}>{CLI_CHANNEL_META.v3.shortLabel}</span>
        </div>
        <div className={s.termBody}>
          <p className={s.termLine}>
            <span className={s.prompt}>$</span>
            <code>rayu</code>
          </p>
          <p className={s.termLine}>
            <span className={s.prompt}>&gt;</span>
            <code>
              <LocalText
                en="Explain how authentication works in this repo. Give me file paths."
                km="ពន្យល់ពីរបៀបដែលការផ្ទៀងផ្ទាត់អត្តសញ្ញាណដំណើរការក្នុង repo នេះ។ សូមប្រាប់ផ្លូវឯកសារ។"
              />
            </code>
          </p>
          <p className={s.termLine}>
            <span className={s.prompt}>&gt;</span>
            <code>
              <LocalText
                en="@src/auth/session.rs check if expired refresh tokens can race"
                km="@src/auth/session.rs ពិនិត្យមើលថាតើ refresh token ដែលផុតកំណត់អាចមានបញ្ហា race បានឬអត់"
              />
            </code>
          </p>
          <p className={s.termLine}>
            <span className={s.prompt}>&gt;</span>
            <code>!git status --short</code>
          </p>
          <p className={s.termLine}>
            <span className={s.prompt}>&gt;</span>
            <code>
              <LocalText
                en="/btw what does the retry helper return on 429?"
                km="/btw តើ retry helper ត្រឡប់អ្វីមកវិញពេលទទួលបាន 429?"
              />
            </code>
          </p>
          <p className={s.termLabel}>
            <LocalText
              en="Example prompts · real CLI syntax"
              km="ឧទាហរណ៍ prompt · វាក្យសម្ព័ន្ធ CLI ពិតប្រាកដ"
            />
          </p>
        </div>
        <div className={s.termFoot}>
          <span>
            <kbd>Shift+Tab</kbd>{' '}
            <LocalText en="permission modes" km="របៀបអនុញ្ញាត" />
          </span>
          <span>
            <kbd>/model</kbd> <LocalText en="pick a model" km="ជ្រើសរើសម៉ូដែល" />
          </span>
          <span>
            <kbd>/agents</kbd> <LocalText en="per-role" km="តាមតួនាទី" />
          </span>
        </div>
      </div>
    </div>
  )
}

/* ── /product/vscode hero: schematic editor window ────────────── */

export function VscodeHeroSchematic() {
  return (
    <div className={s.stage}>
      <HeroAurora />
      <div className={s.window} aria-hidden="true">
        <div className={s.windowBar}>
          <PanelDots />
          <span className={s.windowTitle}>VS Code · RayuCode.rayucode</span>
          <span className={s.windowMeta}>{PRODUCTS.vscode.requirement}</span>
        </div>
        <div className={s.editorGrid}>
          <div className={s.editorSide}>
            <p className={s.paneLabel}>
              <LocalText en="Explorer" km="អ្នករុករក" />
            </p>
            <ul className={s.tree}>
              <li className={s.treeItem}>
                <Folder size={11} strokeWidth={1.8} /> src
              </li>
              <li className={`${s.treeItem} ${s.treeIn}`}>
                <Folder size={11} strokeWidth={1.8} /> auth
              </li>
              <li className={`${s.treeItem} ${s.treeIn2} ${s.treeActive}`}>
                <FileCode2 size={11} strokeWidth={1.8} /> refresh.ts
              </li>
              <li className={`${s.treeItem} ${s.treeIn2}`}>
                <FileCode2 size={11} strokeWidth={1.8} /> session.ts
              </li>
              <li className={`${s.treeItem} ${s.treeIn2}`}>
                <FileCode2 size={11} strokeWidth={1.8} /> refresh.test.ts
              </li>
            </ul>
            <p className={s.paneLabel}>
              <LocalText en="Source Control" km="ការគ្រប់គ្រងប្រភព" />
            </p>
            <p className={s.scmRow}>
              <span>refresh.ts</span>
              <b>2</b>
            </p>
          </div>
          <div className={s.editorMain}>
            <div className={s.edTabs}>
              <span className={s.edTabActive}>refresh.ts</span>
              <span className={s.edTab}>session.ts</span>
            </div>
            <div className={s.codeLines}>
              <span className={s.codeLine} style={{ width: '66%' }} />
              <span className={s.codeLine} style={{ width: '48%' }} />
              <span className={s.codeLine} style={{ width: '76%' }} />
              <span className={`${s.codeLine} ${s.codeLineDel}`} style={{ width: '42%' }} />
              <span className={`${s.codeLine} ${s.codeLineAdd}`} style={{ width: '58%' }} />
              <span className={`${s.codeLine} ${s.codeLineAdd}`} style={{ width: '64%' }} />
              <span className={s.codeLine} style={{ width: '36%' }} />
            </div>
            <p className={s.editorNote}>
              <LocalText
                en="Editor-native diff view · schematic"
                km="ទិដ្ឋភាព diff ដើមរបស់កម្មវិធីនិពន្ធ · គំនូសបំព្រួញ"
              />
            </p>
          </div>
          <div className={s.chatPane}>
            <div className={s.chatTabs}>
              <span className={s.chatTabOn}>
                <LocalText en="Chat" km="ជជែក" />
              </span>
              <span className={s.chatTab}>Swarm</span>
            </div>
            <div className={s.chatLines}>
              <span className={s.chatLine} style={{ width: '84%' }} />
              <span className={s.chatLine} style={{ width: '62%' }} />
              <span className={s.chatLine} style={{ width: '72%' }} />
              <span className={s.chatLineAccent} />
            </div>
            <div className={s.chatComposer}>
              <div className={s.modeChips}>
                <span className={s.modeChip}>Plan</span>
                <span className={s.modeChip}>Auto-edit</span>
                <span className={`${s.modeChip} ${s.modeChipOn}`}>Orchestrator</span>
              </div>
              <p className={s.composerHint}>
                /model · /agents · /plan
              </p>
            </div>
          </div>
        </div>
        <div className={s.windowFoot}>
          <span>
            <LocalText en="Source Control diff" km="diff ក្នុងការគ្រប់គ្រងប្រភព" />
          </span>
          <span>
            <LocalText en="Swarm view · rayucode.swarm" km="ទិដ្ឋភាព Swarm · rayucode.swarm" />
          </span>
        </div>
      </div>
      <p className={s.stageCaption}>
        <LocalText
          en="Schematic editor layout · illustrative"
          km="ប្លង់កម្មវិធីនិពន្ធជាគំនូសបំព្រួញ · ឧទាហរណ៍បង្ហាញ"
        />
      </p>
    </div>
  )
}

/* ── /product/desktop hero: schematic workspace window ────────── */

export function DesktopHeroSchematic({ showVersion }: { showVersion: boolean }) {
  return (
    <div className={s.stage}>
      <HeroAurora />
      <div className={s.window} aria-hidden="true">
        <div className={s.windowBar}>
          <PanelDots />
          <span className={s.windowTitle}>RayuCode Desktop</span>
          <span className={s.windowMeta}>
            <LocalText
              en={showVersion ? `engine bundled · v${PRODUCTS.desktop.version}` : 'engine bundled'}
              km={
                showVersion
                  ? `ប្រព័ន្ធដំណើរការភ្ជាប់មកស្រាប់ · v${PRODUCTS.desktop.version}`
                  : 'ប្រព័ន្ធដំណើរការភ្ជាប់មកស្រាប់'
              }
            />
          </span>
        </div>
        <div className={s.desktopGrid}>
          <div className={s.desktopRail}>
            <p className={s.paneLabel}>
              <LocalText en="Workspace" km="កន្លែងការងារ" />
            </p>
            <span className={`${s.railItem} ${s.railItemActive}`}>
              <LocalText en="Sessions" km="សម័យ" />
            </span>
            <span className={s.railItem}>
              <LocalText en="Skills" km="ជំនាញ" />
            </span>
            <span className={s.railItem}>MCP</span>
            <span className={s.railItem}>
              <LocalText en="Config" km="ការកំណត់" />
            </span>
            <p className={s.paneLabel}>
              <LocalText en="Account" km="គណនី" />
            </p>
            <span className={s.railItem}>
              <LocalText en="Sign in" km="ចូលគណនី" />
            </span>
          </div>
          <div className={s.desktopMain}>
            <p className={s.paneLabel}>Composer</p>
            <div className={s.desktopComposer}>
              <div className={s.selectMock}>
                <span>
                  <LocalText en="Model · live catalog" km="ម៉ូដែល · កាតាឡុកផ្ទាល់" />
                </span>
                <span aria-hidden="true">▾</span>
              </div>
              <div className={s.modeChips}>
                <span className={s.modeChip}>Ask</span>
                <span className={s.modeChip}>Auto-edit</span>
                <span className={s.modeChip}>Plan</span>
                <span className={`${s.modeChip} ${s.modeChipOn}`}>Orchestrator</span>
              </div>
              <div className={s.desktopLines}>
                <span className={s.chatLine} style={{ width: '86%' }} />
                <span className={s.chatLine} style={{ width: '58%' }} />
              </div>
            </div>
            <p className={s.editorNote}>
              <LocalText
                en="Files, chats and sessions in one window"
                km="ឯកសារ ការជជែក និងសម័យ ក្នុងផ្ទាំងតែមួយ"
              />
            </p>
          </div>
          <div className={s.swarmPane}>
            <p className={s.paneLabel}>
              <LocalText en="Swarm tab" km="ផ្ទាំង Swarm" />
            </p>
            <div className={s.swarmLane}>
              <span className={s.swarmLaneTop}>
                <LocalText en="Task A" km="ការងារ A" />{' '}
                <span className={s.swarmState}>
                  <LocalText en="working" km="កំពុងធ្វើការ" />
                </span>
              </span>
              <span className={s.swarmLaneFile}>src/auth/refresh.ts</span>
            </div>
            <div className={s.swarmLane}>
              <span className={s.swarmLaneTop}>
                <LocalText en="Task B" km="ការងារ B" />{' '}
                <span className={s.swarmState}>
                  <LocalText en="queued" km="កំពុងរង់ចាំ" />
                </span>
              </span>
              <span className={s.swarmLaneFile}>src/auth/refresh.test.ts</span>
            </div>
          </div>
        </div>
        <div className={s.windowFoot}>
          <span>
            <LocalText en="shared rayu api-bridge" km="rayu api-bridge រួមគ្នា" />
          </span>
          <span>
            <LocalText
              en="Secrets · ~/.rayu/auth/desktop.json"
              km="ព័ត៌មានសម្ងាត់ · ~/.rayu/auth/desktop.json"
            />
          </span>
        </div>
      </div>
      <p className={s.stageCaption}>
        <LocalText
          en="Schematic desktop layout · illustrative"
          km="ប្លង់ Desktop ជាគំនូសបំព្រួញ · ឧទាហរណ៍បង្ហាញ"
        />
      </p>
    </div>
  )
}

/* ── /product/swarm hero: static status vocabulary + mode cycle ─ */

export function SwarmHeroPanel() {
  const vocab = [
    { en: 'Thinking', km: 'កំពុងគិត', Icon: Brain },
    { en: 'Grepping', km: 'កំពុងស្វែងរក', Icon: Search },
    { en: 'Reading', km: 'កំពុងអាន', Icon: FileText },
    { en: 'Editing', km: 'កំពុងកែសម្រួល', Icon: PencilLine },
    { en: 'Done', km: 'រួចរាល់', Icon: CheckCircle2 },
  ]
  const modes = ['Full Manage', 'Plan', 'Ask', 'Auto-edit', 'Orchestrator']

  return (
    <div className={s.stage}>
      <HeroAurora />
      <div className={s.panel} aria-hidden="true">
        <div className={s.panelBar}>
          <PanelDots />
          <span className={s.panelTitle}>
            <LocalText
              en="orchestrator · status vocabulary"
              km="orchestrator · វាក្យសព្ទស្ថានភាព"
            />
          </span>
          <span className={s.panelMeta}>
            <LocalText en="illustrative" km="ឧទាហរណ៍បង្ហាញ" />
          </span>
        </div>
        <div className={s.vocabBody}>
          <div className={s.vocabRow}>
            {vocab.map((item, index) => (
              <span className={s.vocabItem} key={item.en}>
                <span className={`${s.vocabChip}${index === vocab.length - 1 ? ` ${s.vocabChipDone}` : ''}`}>
                  <item.Icon size={13} strokeWidth={1.8} />
                  <LocalText en={item.en} km={item.km} />
                </span>
                {index < vocab.length - 1 ? (
                  <span className={s.vocabArrow} aria-hidden="true">
                    →
                  </span>
                ) : null}
              </span>
            ))}
          </div>
          <p className={s.vocabLabel}>
            <LocalText
              en="A shared vocabulary for streamed work — chips are static examples, not live status."
              km="វាក្យសព្ទរួមសម្រាប់ការងារដែលបញ្ចាំងជាចរន្ត — បន្ទះទាំងនេះជាឧទាហរណ៍ស្ថិតស្ថេរ មិនមែនស្ថានភាពផ្ទាល់ទេ។"
            />
          </p>
          <div className={s.cycleBox}>
            <p className={s.cycleTitle}>
              <LocalText en="Shift+Tab · permission modes" km="Shift+Tab · របៀបអនុញ្ញាត" />
            </p>
            <div className={s.cycleRow}>
              {modes.map((mode, index) => (
                <span className={s.cycleItem} key={mode}>
                  <span className={`${s.modeChip}${index === modes.length - 1 ? ` ${s.modeChipOn}` : ''}`}>
                    {mode}
                  </span>
                  {index < modes.length - 1 ? <span className={s.vocabArrow}>→</span> : null}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ── Shared static trace: graphic line is aria-hidden, list is truth ── */

export interface FlowStep {
  title: React.ReactNode
  note: React.ReactNode
}

export function FlowTrace({ steps }: { steps: FlowStep[] }) {
  return (
    <figure className={s.flow}>
      <figcaption className={s.flowCaption}>
        <span className={s.flowDot} aria-hidden="true" />
        <LocalText en="Illustrative workflow" km="លំហូរការងារឧទាហរណ៍" />
      </figcaption>
      <div className={s.flowBody}>
        <div className={s.flowTrack} aria-hidden="true">
          <span className={s.flowLine} />
        </div>
        <ol className={s.flowSteps}>
          {steps.map((step, index) => (
            <li className={s.flowStep} key={index}>
              <span className={s.flowNode} aria-hidden="true" />
              <span className={s.flowNum}>{String(index + 1).padStart(2, '0')}</span>
              <h3 className={s.flowTitle}>{step.title}</h3>
              <p className={s.flowNote}>{step.note}</p>
            </li>
          ))}
        </ol>
      </div>
    </figure>
  )
}

/* ── Shared state card used on hub, VS Code and Desktop pages ─── */

export function SharedStateCard() {
  return (
    <div className={s.stateCard}>
      <div className={s.stateBar}>
        <span className={s.stateBarTitle}>
          <LocalText
            en="~/.rayu · shared local state"
            km="~/.rayu · ស្ថានភាពមូលដ្ឋានរួមគ្នា"
          />
        </span>
        <span className={s.panelMeta}>
          <LocalText en="one daemon" km="daemon តែមួយ" />
        </span>
      </div>
      <div className={s.stateBody}>
        <div className={s.stateRow}>
          <span className={s.stateLabel}>
            <LocalText en="Sessions" km="សម័យ" />
          </span>
          <span className={s.statePath}>~/.rayu/sessions/</span>
        </div>
        <div className={s.stateRow}>
          <span className={s.stateLabel}>
            <LocalText en="Skills" km="ជំនាញ" />
          </span>
          <span className={s.statePath}>~/.rayu/skills</span>
        </div>
        <div className={s.stateRow}>
          <span className={s.stateLabel}>
            <LocalText en="MCP servers" km="ម៉ាស៊ីនមេ MCP" />
          </span>
          <span className={s.statePath}>~/.rayu/mcp.json</span>
        </div>
        <div className={s.stateRow}>
          <span className={s.stateLabel}>
            <LocalText en="Config" km="ការកំណត់" />
          </span>
          <span className={s.statePath}>~/.rayu/config.toml</span>
        </div>
      </div>
      <div className={s.stateSub}>
        <p className={s.stateSubTitle}>
          <LocalText
            en="Per-surface sign-in · same Rayu account"
            km="ចូលគណនីតាមផ្ទាំងនីមួយៗ · គណនី Rayu តែមួយ"
          />
        </p>
        <div className={s.stateSubRow}>
          <span className={s.stateSubName}>CLI</span>
          <span className={s.stateSubPath}>~/.rayu/rayu-auth.json</span>
        </div>
        <div className={s.stateSubRow}>
          <span className={s.stateSubName}>Desktop</span>
          <span className={s.stateSubPath}>~/.rayu/auth/desktop.json</span>
        </div>
        <div className={s.stateSubRow}>
          <span className={s.stateSubName}>VS Code</span>
          <span className={s.stateSubPath}>~/.rayu/auth/vscode.json</span>
        </div>
      </div>
      <div className={s.stateFoot}>
        <span className={s.panelKey}>rayu studio</span>
        <span className={s.stateFootText}>
          <LocalText
            en={
              <>
                Browser session attaches with <code>/web-bridge</code>
              </>
            }
            km={
              <>
                សម័យក្នុងកម្មវិធីរុករកភ្ជាប់ដោយ <code>/web-bridge</code>
              </>
            }
          />
        </span>
      </div>
    </div>
  )
}
