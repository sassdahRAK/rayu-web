import {
  Download,
  FileDiff,
  KeyRound,
  MessagesSquare,
  Network,
  SquareSlash,
  Waypoints,
} from 'lucide-react'
import { PRODUCTS } from '@/lib/installProducts'
import { pageMetadata } from '@/lib/pageMetadata'
import { LINKS } from '@/lib/site'
import LocalText from '../../components/LocalText'
import {
  ActionLink,
  ClosingCta,
  Code,
  FeatureGrid,
  Hero,
  ProductPage,
  Section,
  SectionHead,
  type FeatureItem,
} from '../ProductUI'
import { VscodeHeroSchematic } from '../ProductVisuals'
import { VscodeInstallPanel } from '../ProductInstall'
import { DOCS } from '../data'
import { PRODUCT_TEXT_KM } from '../productTextKm'
import s from '../product.module.css'

export const metadata = pageMetadata({
  title: 'RayuCode for VS Code — the coding agent in your editor',
  description: PRODUCTS.vscode.blurb,
  path: '/product/vscode',
})

const FEATURES: FeatureItem[] = [
  {
    icon: <MessagesSquare size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Chat tabs and session history" km="ផ្ទាំងជជែក និងប្រវត្តិសម័យ" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              Chat tabs and session history sit alongside your code. <Code>/resume</Code> opens the
              session picker; <Code>/rename</Code> and <Code>/save</Code> work as in the CLI.
            </>
          }
          km={
            <>
              ផ្ទាំងជជែក និងប្រវត្តិសម័យនៅក្បែរកូដរបស់អ្នក។ <Code>/resume</Code>{' '}
              បើកឧបករណ៍ជ្រើសសម័យ។ <Code>/rename</Code> និង <Code>/save</Code> ដំណើរការដូចក្នុង CLI។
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
      {
        href: DOCS.slashCommands,
        label: <LocalText en="Slash commands" km="ពាក្យបញ្ជា slash" />,
      },
    ],
  },
  {
    icon: <FileDiff size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: (
      <LocalText
        en="Editor-native diffs & Source Control"
        km="diff ដើមរបស់កម្មវិធីនិពន្ធ និង Source Control"
      />
    ),
    body: (
      <p>
        <LocalText
          en="Changes appear in the Source Control diff integration for review before you accept; every tool call is visible."
          km="ការផ្លាស់ប្តូរបង្ហាញក្នុងការភ្ជាប់ diff របស់ Source Control សម្រាប់ការពិនិត្យមុនពេលអ្នកទទួលយក។ រាល់ការហៅឧបករណ៍អាចមើលឃើញ។"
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
    icon: <Waypoints size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Swarm view" km="ទិដ្ឋភាព Swarm" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              The Swarm tab (<Code>rayucode.swarm</Code>) opens automatically to show Orchestrator
              workers. Switch models and permission modes from the Composer.
            </>
          }
          km={
            <>
              ផ្ទាំង Swarm (<Code>rayucode.swarm</Code>) បើកដោយស្វ័យប្រវត្តិដើម្បីបង្ហាញ worker
              របស់ Orchestrator។ ប្តូរម៉ូដែល និងរបៀបអនុញ្ញាតពី Composer។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.orchestrator,
        label: (
          <LocalText en="Subagents and Orchestrator" km="Subagent និង Orchestrator" />
        ),
      },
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
    icon: <SquareSlash size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Every slash command" km="រាល់ពាក្យបញ្ជា slash" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              The same <Code>/</Code> palette as the CLI: built-in commands, skills and MCP prompts.
              Pick a model from the <Code>/model</Code> picker or the Composer model dropdown.
            </>
          }
          km={
            <>
              ផ្ទាំង <Code>/</Code> ដូចគ្នានឹង CLI៖ ពាក្យបញ្ជាស្រាប់ ជំនាញ និង prompt MCP។
              ជ្រើសរើសម៉ូដែលពីឧបករណ៍ជ្រើស <Code>/model</Code> ឬ dropdown ម៉ូដែលរបស់ Composer។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.slashCommands,
        label: <LocalText en="Slash commands" km="ពាក្យបញ្ជា slash" />,
      },
      {
        href: DOCS.models,
        label: <LocalText en="Models" km="ម៉ូដែល" />,
      },
    ],
  },
  {
    icon: <Network size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Same engine, shared daemon" km="engine តែមួយ daemon រួមគ្នា" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              Attaches to the shared <Code>rayu api-bridge</Code> (Harness API v1.21+) so sessions,
              skills, MCP servers and config stay in sync with the CLI and Desktop.
            </>
          }
          km={
            <>
              ភ្ជាប់ទៅ <Code>rayu api-bridge</Code> រួមគ្នា (Harness API v1.21+) ដូច្នេះសម័យ
              ជំនាញ ម៉ាស៊ីនមេ MCP និងការកំណត់នៅតែស៊ីគ្នាជាមួយ CLI និង Desktop។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.vscode,
        label: <LocalText en="Extension guide" km="មគ្គុទ្ទេសក៍ផ្នែកបន្ថែម" />,
      },
      {
        href: DOCS.ides,
        label: <LocalText en="IDEs and terminals" km="IDE និង terminal" />,
      },
    ],
  },
  {
    icon: <KeyRound size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Signs in separately" km="ចូលគណនីដោយឡែក" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              VS Code&rsquo;s built-in Rayu Authentication Provider stores credentials in{' '}
              <Code>~/.rayu/auth/vscode.json</Code>; run &ldquo;Rayucode: Sign in to Rayu&rdquo;
              from the Command Palette. Signing out in one surface does not sign out the others.
            </>
          }
          km={
            <>
              Rayu Authentication Provider ស្រាប់ក្នុង VS Code រក្សាព័ត៌មានសម្ងាត់នៅ{' '}
              <Code>~/.rayu/auth/vscode.json</Code>។ ដំណើរការ “Rayucode: Sign in to Rayu” ពី
              Command Palette។ ការចាកចេញពីផ្ទាំងមួយមិនធ្វើឲ្យអ្នកចាកចេញពីផ្ទាំងផ្សេងទៀតទេ។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.troubleshooting,
        label: <LocalText en="Troubleshooting" km="ដោះស្រាយបញ្ហា" />,
      },
      {
        href: DOCS.vscode,
        label: <LocalText en="Extension guide" km="មគ្គុទ្ទេសក៍ផ្នែកបន្ថែម" />,
      },
    ],
  },
]

export default function VscodeProductPage() {
  const product = PRODUCTS.vscode

  return (
    <ProductPage>
      <Hero
        id="vscode-hero-title"
        title={
          <LocalText
            en="The agent, inside your editor."
            km="ភ្នាក់ងារ ក្នុងកម្មវិធីនិពន្ធរបស់អ្នក។"
          />
        }
        lead={
          <LocalText en={product.blurb} km={PRODUCT_TEXT_KM.vscode.blurb} />
        }
        actions={
          <>
            <ActionLink
              href={product.protocolUrl}
              variant="primary"
              icon={<Download size={18} strokeWidth={2} aria-hidden="true" />}
            >
              <LocalText en="Install in VS Code" km="ដំឡើងក្នុង VS Code" />
            </ActionLink>
            <ActionLink href={product.marketplaceUrl} variant="secondary" external>
              <LocalText en="View on Marketplace" km="មើលនៅ Marketplace" />
            </ActionLink>
            <ActionLink href={product.docsPath} variant="text">
              <LocalText
                en="Read the extension guide"
                km="អានមគ្គុទ្ទេសក៍ផ្នែកបន្ថែម"
              />
            </ActionLink>
          </>
        }
        aside={<VscodeHeroSchematic />}
      />

      <Section tone="band" labelledBy="vscode-install-title">
        <div className={s.maxNarrow}>
          <SectionHead
            id="vscode-install-title"
            overline={<LocalText en="Install" km="ដំឡើង" />}
            title={<LocalText en="Install the extension." km="ដំឡើងផ្នែកបន្ថែម។" />}
            lead={
              <LocalText
                en="Add it from the Marketplace or the VS Code URI, or run one command in a terminal. You do not have to install the CLI first."
                km="បន្ថែមវាពី Marketplace ឬ VS Code URI ឬដំណើរការពាក្យបញ្ជាមួយក្នុង terminal។ អ្នកមិនចាំបាច់ដំឡើង CLI ជាមុនទេ។"
              />
            }
          />
          <div style={{ marginTop: 32 }}>
            <VscodeInstallPanel />
          </div>
          <div className={s.infoGrid} data-pm-stagger="">
            <div className={s.infoCard} data-pm-reveal="card">
              <h3 className={s.h3}>
                <LocalText
                  en="First-run engine"
                  km="engine សម្រាប់ការប្រើលើកដំបូង"
                />
              </h3>
              <p>
                <LocalText
                  en={
                    <>
                      On startup, if no compatible <Code>rayu</Code> binary is found in{' '}
                      <Code>~/.rayu/builds/</Code>, <Code>~/.local/bin/</Code>, <Code>PATH</Code> or{' '}
                      <Code>rayucode.binaryPath</Code>, the extension downloads the matching release
                      from{' '}
                      <a
                        className={s.inlineLink}
                        href={LINKS.engineSource}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Choeng-Rayu/rayucode-v2
                        <span className={s.srOnly}> (opens in a new tab)</span>
                      </a>{' '}
                      GitHub Releases, verifies <Code>SHA256SUMS</Code> and stores it in the shared
                      binary store.
                    </>
                  }
                  km={
                    <>
                      ពេលចាប់ផ្តើម ប្រសិនបើរកមិនឃើញ <Code>rayu</Code> binary ដែលត្រូវគ្នានៅ{' '}
                      <Code>~/.rayu/builds/</Code>, <Code>~/.local/bin/</Code>, <Code>PATH</Code>{' '}
                      ឬ <Code>rayucode.binaryPath</Code> ផ្នែកបន្ថែមនឹងទាញយកការចេញដែលត្រូវគ្នាពី{' '}
                      <a
                        className={s.inlineLink}
                        href={LINKS.engineSource}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Choeng-Rayu/rayucode-v2
                        <span className={s.srOnly}> (បើកក្នុងផ្ទាំងថ្មី)</span>
                      </a>{' '}
                      GitHub Releases ផ្ទៀងផ្ទាត់ <Code>SHA256SUMS</Code> ហើយរក្សាទុកក្នុងឃ្លាំង
                      binary រួមគ្នា។
                    </>
                  }
                />
              </p>
            </div>
            <div className={s.infoCard} data-pm-reveal="card">
              <h3 className={s.h3}>
                <LocalText
                  en="Engine auto-update"
                  km="ការធ្វើបច្ចុប្បន្នភាព engine ស្វ័យប្រវត្តិ"
                />
              </h3>
              <p>
                <LocalText
                  en={
                    <>
                      <Code>rayucode.autoUpdateEngine</Code> is on by default. It checks for a newer
                      engine on startup, after extension updates and hourly.
                    </>
                  }
                  km={
                    <>
                      <Code>rayucode.autoUpdateEngine</Code> បើកជាលំនាំដើម។ វាពិនិត្យរក engine
                      ថ្មីជាងនៅពេលចាប់ផ្តើម ក្រោយការធ្វើបច្ចុប្បន្នភាពផ្នែកបន្ថែម និងរៀងរាល់ម៉ោង។
                    </>
                  }
                />
              </p>
            </div>
          </div>
        </div>
      </Section>

      <Section labelledBy="vscode-features-title">
        <SectionHead
          id="vscode-features-title"
          overline={<LocalText en="Inside the editor" km="នៅក្នុងកម្មវិធីនិពន្ធ" />}
          title={<LocalText en="Inside the editor." km="នៅក្នុងកម្មវិធីនិពន្ធ។" />}
          lead={
            <LocalText
              en="Chat tabs, session history, editor-native diffs, the Swarm view, every slash command and the shared engine — without leaving VS Code."
              km="ផ្ទាំងជជែក ប្រវត្តិសម័យ diff ដើមរបស់កម្មវិធីនិពន្ធ ទិដ្ឋភាព Swarm រាល់ពាក្យបញ្ជា slash និង engine រួមគ្នា — ដោយមិនចាកចេញពី VS Code។"
            />
          }
        />
        <FeatureGrid items={FEATURES} cols={3} />
      </Section>

      <Section tone="band" labelledBy="vscode-account-title">
        <div className={s.maxNarrow}>
          <SectionHead
            id="vscode-account-title"
            overline={<LocalText en="One account" km="គណនីតែមួយ" />}
            title={
              <LocalText
                en="One account across CLI, Desktop and VS Code."
                km="គណនីតែមួយសម្រាប់ CLI, Desktop និង VS Code។"
              />
            }
            lead={
              <LocalText
                en="The same Rayu account, the same sessions, skills, MCP servers and config through the shared local daemon."
                km="គណនី Rayu តែមួយ សម័យ ជំនាញ ម៉ាស៊ីនមេ MCP និងការកំណត់ដូចគ្នា តាមរយៈ daemon មូលដ្ឋានរួមគ្នា។"
              />
            }
          />
          <div className={s.splitCopy} style={{ marginTop: 24 }}>
            <p className={s.p}>
              <LocalText
                en={
                  <>
                    The extension attaches to the same <Code>rayu api-bridge</Code> (Harness API
                    v1.21+) as the CLI and Desktop. Each surface keeps its own sign-in file — here it
                    is <Code>~/.rayu/auth/vscode.json</Code> — so signing out of one does not sign
                    out the others.
                  </>
                }
                km={
                  <>
                    ផ្នែកបន្ថែមភ្ជាប់ទៅ <Code>rayu api-bridge</Code> ដូចគ្នា (Harness API v1.21+)
                    នឹង CLI និង Desktop។ ផ្ទាំងប្រើប្រាស់នីមួយៗរក្សាឯកសារចូលគណនីផ្ទាល់ខ្លួន — នៅទីនេះគឺ{' '}
                    <Code>~/.rayu/auth/vscode.json</Code> — ដូច្នេះការចាកចេញពីមួយមិនធ្វើឲ្យចាកចេញពីផ្សេងទៀតទេ។
                  </>
                }
              />
            </p>
            <div className={s.linkRow}>
              <ActionLink href="/product/cli" variant="text">
                Rayu CLI
              </ActionLink>
              <ActionLink href="/product/desktop" variant="text">
                RayuCode Desktop
              </ActionLink>
              <ActionLink href={DOCS.orchestrator} variant="text">
                <LocalText en="Orchestrator story" km="រឿងរ៉ាវ Orchestrator" />
              </ActionLink>
            </div>
          </div>
        </div>
      </Section>

      <Section labelledBy="vscode-more-title">
        <div className={s.headRow}>
          <SectionHead
            id="vscode-more-title"
            overline={<LocalText en="Go further" km="ទៅបន្តទៀត" />}
            title={
              <LocalText
                en="Do more without leaving the editor."
                km="ធ្វើបានកាន់តែច្រើនដោយមិនចាកចេញពីកម្មវិធីនិពន្ធ។"
              />
            }
            lead={
              <LocalText
                en={
                  <>
                    Orchestrator mode, permissions and the destructive-command gate, and models with
                    per-role overrides (<Code>/agents</Code>, <Code>/model</Code>).
                  </>
                }
                km={
                  <>
                    របៀប Orchestrator សិទ្ធិអនុញ្ញាត និងច្រកហាមពាក្យបញ្ជាបំផ្លាញ និងម៉ូដែលជាមួយការជំនួសតាមតួនាទី
                    (<Code>/agents</Code>, <Code>/model</Code>)។
                  </>
                }
              />
            }
          />
          <div className={s.linkRow}>
            <ActionLink href={DOCS.orchestrator} variant="text">
              <LocalText en="Orchestrator mode" km="របៀប Orchestrator" />
            </ActionLink>
            <ActionLink href={DOCS.permissions} variant="text">
              <LocalText
                en="Permissions and plan mode"
                km="សិទ្ធិអនុញ្ញាត និងរបៀប Plan"
              />
            </ActionLink>
            <ActionLink href={DOCS.models} variant="text">
              <LocalText en="Models guide" km="មគ្គុទ្ទេសក៍ម៉ូដែល" />
            </ActionLink>
            <ActionLink href="/models" variant="text">
              <LocalText en="Models and rates" km="ម៉ូដែល និងអត្រា" />
            </ActionLink>
          </div>
        </div>
      </Section>

      <ClosingCta
        id="vscode-close-title"
        title={
          <LocalText
            en="Your next commit could use a companion."
            km="commit បន្ទាប់របស់អ្នកអាចមានដៃគូមួយ។"
          />
        }
        primary={{
          href: product.protocolUrl,
          label: <LocalText en="Install in VS Code" km="ដំឡើងក្នុង VS Code" />,
        }}
        secondary={{
          href: '/download#vscode',
          label: <LocalText en="Download Rayu" km="ទាញយក Rayu" />,
        }}
        quiet={[
          {
            href: product.docsPath,
            label: <LocalText en="Extension guide" km="មគ្គុទ្ទេសក៍ផ្នែកបន្ថែម" />,
          },
          {
            href: '/changelog',
            label: <LocalText en="Changelog" km="បញ្ជីផ្លាស់ប្តូរ" />,
          },
        ]}
      />
    </ProductPage>
  )
}
