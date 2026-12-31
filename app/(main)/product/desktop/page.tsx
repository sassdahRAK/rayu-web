import {
  Download,
  KeyRound,
  Monitor,
  Network,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  Terminal,
  Waypoints,
} from 'lucide-react'
import { PRODUCTS } from '@/lib/installProducts'
import { pageMetadata } from '@/lib/pageMetadata'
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
import { DesktopHeroSchematic, SharedStateCard } from '../ProductVisuals'
import { DesktopInstallPanel } from '../ProductInstall'
import { DOCS, getDesktopAvailability } from '../data'
import { PRODUCT_TEXT_KM } from '../productTextKm'
import s from '../product.module.css'

export const metadata = pageMetadata({
  title: 'RayuCode Desktop — the full workspace, engine bundled in',
  description: PRODUCTS.desktop.blurb,
  path: '/product/desktop',
})

const FEATURES: FeatureItem[] = [
  {
    icon: <Monitor size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Standalone workspace" km="កន្លែងការងារឯករាជ្យ" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              A native macOS, Windows and Linux app powered by the same shared Rust{' '}
              <Code>rayu</Code> engine. The matching engine binary is bundled inside the app, so
              there is no separate engine setup.
            </>
          }
          km={
            <>
              កម្មវិធី native សម្រាប់ macOS, Windows និង Linux ដំណើរការដោយ engine{' '}
              <Code>rayu</Code> Rust រួមគ្នាដូចគ្នា។ binary engine ដែលត្រូវគ្នាភ្ជាប់មកក្នុងកម្មវិធីស្រាប់
              ដូច្នេះមិនចាំបាច់រៀបចំ engine ដោយឡែកទេ។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.desktop,
        label: <LocalText en="Desktop guide" km="មគ្គុទ្ទេសក៍ Desktop" />,
      },
    ],
  },
  {
    icon: <Network size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Shared sessions and skills" km="សម័យ និងជំនាញរួមគ្នា" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              Attaches to the shared local <Code>rayu api-bridge</Code> daemon (protocol{' '}
              <Code>v1.21+</Code>), so sessions, skills (<Code>~/.rayu/skills</Code>), MCP servers
              (<Code>~/.rayu/mcp.json</Code>) and config (<Code>~/.rayu/config.toml</Code>) stay
              synced with the CLI and VS Code.
            </>
          }
          km={
            <>
              ភ្ជាប់ទៅ daemon <Code>rayu api-bridge</Code> មូលដ្ឋានរួមគ្នា (protocol{' '}
              <Code>v1.21+</Code>) ដូច្នេះសម័យ ជំនាញ (<Code>~/.rayu/skills</Code>) ម៉ាស៊ីនមេ MCP
              (<Code>~/.rayu/mcp.json</Code>) និងការកំណត់ (<Code>~/.rayu/config.toml</Code>)
              នៅតែស៊ីគ្នាជាមួយ CLI និង VS Code។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.vscode,
        label: <LocalText en="VS Code extension" km="ផ្នែកបន្ថែម VS Code" />,
      },
      {
        href: DOCS.ides,
        label: <LocalText en="IDEs and terminals" km="IDE និង terminal" />,
      },
    ],
  },
  {
    icon: <SlidersHorizontal size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Composer and models" km="Composer និងម៉ូដែល" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              Pick any discovered model from the Composer&apos;s model dropdown — the selection and
              per-role defaults sync with the engine. Switch permission modes (Ask, Auto-edit, Plan,
              Full Manage, Orchestrator) from the Composer mode selector.
            </>
          }
          km={
            <>
              ជ្រើសរើសម៉ូដែលដែលរកឃើញណាមួយពី dropdown ម៉ូដែលរបស់ Composer — ជម្រើស
              និងលំនាំដើមតាមតួនាទីស៊ីគ្នាជាមួយ engine។ ប្តូររបៀបអនុញ្ញាត (Ask, Auto-edit, Plan, Full
              Manage, Orchestrator) ពីឧបករណ៍ជ្រើសរបៀបរបស់ Composer។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.models,
        label: <LocalText en="Models guide" km="មគ្គុទ្ទេសក៍ម៉ូដែល" />,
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
    icon: <Waypoints size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Swarm tab" km="ផ្ទាំង Swarm" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              Watch Orchestrator workers and background tasks in the Swarm tab.{' '}
              <Code>/activity</Code> (<Kbd>Alt+N</Kbd>) and <Code>/bg</Code> remain available.
            </>
          }
          km={
            <>
              មើល worker របស់ Orchestrator និងការងារផ្ទៃខាងក្រោយក្នុងផ្ទាំង Swarm។{' '}
              <Code>/activity</Code> (<Kbd>Alt+N</Kbd>) និង <Code>/bg</Code> នៅតែមាន។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.orchestrator,
        label: (
          <LocalText en="Orchestrator and subagents" km="Orchestrator និង subagent" />
        ),
      },
    ],
  },
  {
    icon: <KeyRound size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: <LocalText en="Its own sign-in" km="ការចូលគណនីផ្ទាល់ខ្លួន" />,
    body: (
      <p>
        <LocalText
          en={
            <>
              Signs in through a browser hand-off (<Code>/cli-login</Code>) from the welcome or
              Account screen and stores credentials separately in{' '}
              <Code>~/.rayu/auth/desktop.json</Code>. The same Rayu account works across surfaces.
            </>
          }
          km={
            <>
              ចូលគណនីតាមរយៈការផ្ទេរទៅកម្មវិធីរុករក (<Code>/cli-login</Code>) ពីអេក្រង់ស្វាគមន៍
              ឬអេក្រង់ Account ហើយរក្សាព័ត៌មានសម្ងាត់ដោយឡែកនៅ{' '}
              <Code>~/.rayu/auth/desktop.json</Code>។ គណនី Rayu តែមួយប្រើបានគ្រប់ផ្ទាំងប្រើប្រាស់។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.troubleshooting,
        label: (
          <LocalText en="Sign-in troubleshooting" km="ដោះស្រាយបញ្ហាចូលគណនី" />
        ),
      },
    ],
  },
  {
    icon: <RefreshCw size={24} strokeWidth={1.7} aria-hidden="true" />,
    title: (
      <LocalText
        en="Verified updates inside the app"
        km="ការធ្វើបច្ចុប្បន្នភាពដែលបានផ្ទៀងផ្ទាត់ក្នុងកម្មវិធី"
      />
    ),
    body: (
      <p>
        <LocalText
          en={
            <>
              Engine updates share the verified version store:{' '}
              <Code>{'~/.rayu/builds/versions/<ver>/'}</Code>, or{' '}
              <Code>{'%LOCALAPPDATA%\\rayu\\builds\\versions\\<ver>\\'}</Code> on Windows.
            </>
          }
          km={
            <>
              ការធ្វើបច្ចុប្បន្នភាព engine ប្រើឃ្លាំងកំណែដែលបានផ្ទៀងផ្ទាត់រួមគ្នា៖{' '}
              <Code>{'~/.rayu/builds/versions/<ver>/'}</Code> ឬ{' '}
              <Code>{'%LOCALAPPDATA%\\rayu\\builds\\versions\\<ver>\\'}</Code> លើ Windows។
            </>
          }
        />
      </p>
    ),
    links: [
      {
        href: DOCS.desktop,
        label: <LocalText en="Desktop guide" km="មគ្គុទ្ទេសក៍ Desktop" />,
      },
      {
        href: DOCS.install,
        label: <LocalText en="Installation guide" km="មគ្គុទ្ទេសក៍ដំឡើង" />,
      },
    ],
  },
]

export default function DesktopProductPage() {
  const desktop = getDesktopAvailability()
  const product = PRODUCTS.desktop
  const downloadHref = desktop.verified ? '/download#desktop' : '/download'
  const downloadLabel = desktop.verified ? 'Download Rayu' : 'Check availability'
  const downloadLabelKm = desktop.verified ? 'ទាញយក Rayu' : 'ពិនិត្យភាពអាចប្រើបាន'

  return (
    <ProductPage>
      <Hero
        id="desktop-hero-title"
        title={
          <LocalText
            en="The full workspace, engine bundled in."
            km="កន្លែងធ្វើការដែលមានប្រព័ន្ធដំណើរការភ្ជាប់មកស្រាប់។"
          />
        }
        lead={
          <LocalText en={product.blurb} km={PRODUCT_TEXT_KM.desktop.blurb} />
        }
        actions={
          <>
            <ActionLink
              href={downloadHref}
              variant="primary"
              icon={<Download size={18} strokeWidth={2} aria-hidden="true" />}
            >
              <LocalText en={downloadLabel} km={downloadLabelKm} />
            </ActionLink>
            <ActionLink href={DOCS.desktop} variant="secondary">
              <LocalText en="Desktop guide" km="មគ្គុទ្ទេសក៍ Desktop" />
            </ActionLink>
          </>
        }
        aside={<DesktopHeroSchematic showVersion={desktop.verified} />}
      />

      <Section tone="band" labelledBy="desktop-install-title">
        <div className={s.maxNarrow}>
          <SectionHead
            id="desktop-install-title"
            overline={<LocalText en="Install" km="ដំឡើង" />}
            title={
              <LocalText en="Install RayuCode Desktop." km="ដំឡើង RayuCode Desktop។" />
            }
            lead={
              <LocalText
                en={
                  <>
                    Pick your OS and copy the command. The script verifies SHA-256 before
                    installing, and every native package is also on GitHub Releases.
                  </>
                }
                km={
                  <>
                    ជ្រើសរើស OS របស់អ្នក ហើយចម្លងពាក្យបញ្ជា។ ស្គ្រីបផ្ទៀងផ្ទាត់ SHA-256 មុននឹងដំឡើង
                    ហើយរាល់កញ្ចប់ native ក៏មាននៅ GitHub Releases ដែរ។
                  </>
                }
              />
            }
          />
          <div style={{ marginTop: 32 }}>
            <DesktopInstallPanel showVersion={desktop.verified} />
          </div>
        </div>
      </Section>

      <Section labelledBy="desktop-features-title">
        <SectionHead
          id="desktop-features-title"
          overline={<LocalText en="What you get" km="អ្វីដែលអ្នកទទួលបាន" />}
          title={
            <LocalText
              en="One window, the shared engine."
              km="ផ្ទាំងតែមួយ engine រួមគ្នា។"
            />
          }
          lead={
            <LocalText
              en="A native macOS, Windows and Linux app that shares sessions, skills, MCP servers and config with the CLI and VS Code through the local daemon."
              km="កម្មវិធី native សម្រាប់ macOS, Windows និង Linux ដែលចែករំលែកសម័យ ជំនាញ ម៉ាស៊ីនមេ MCP និងការកំណត់ជាមួយ CLI និង VS Code តាមរយៈ daemon មូលដ្ឋាន។"
            />
          }
        />
        <FeatureGrid items={FEATURES} cols={3} />
      </Section>

      <Section tone="band" labelledBy="desktop-trust-title">
        <SectionHead
          id="desktop-trust-title"
          overline={<LocalText en="Install trust" km="ភាពជឿជាក់នៃការដំឡើង" />}
          title={
            <LocalText
              en="Verified downloads, platform by platform."
              km="ការទាញយកដែលបានផ្ទៀងផ្ទាត់ តាមវេទិកានីមួយៗ។"
            />
          }
          lead={
            <LocalText
              en={
                <>
                  The macOS and Linux terminal installers verify <Code>SHA256SUMS</Code>; on
                  Windows 11 with Smart App Control, the Microsoft Store package is the recommended
                  path.
                </>
              }
              km={
                <>
                  កម្មវិធីដំឡើង terminal សម្រាប់ macOS និង Linux ផ្ទៀងផ្ទាត់ <Code>SHA256SUMS</Code>។
                  លើ Windows 11 ជាមួយ Smart App Control កញ្ចប់ Microsoft Store គឺជាផ្លូវដែលបានណែនាំ។
                </>
              }
            />
          }
        />
        <ul className={s.trustGrid} data-pm-stagger="">
          <li className={s.trustCard} data-pm-reveal="card">
            <p className={s.trustTitle}>
              <ShieldCheck size={18} strokeWidth={1.7} aria-hidden="true" />
              macOS
            </p>
            <p className={s.trustFormats}>{product.byOs.macos.formats}</p>
            <p className={s.trustText}>
              <LocalText
                en="The terminal script verifies the archive against SHA-256, adds RayuCode to Applications and clears the macOS quarantine flag."
                km="ស្គ្រីប terminal ផ្ទៀងផ្ទាត់ archive ធៀបនឹង SHA-256 បន្ថែម RayuCode ទៅ Applications ហើយសម្អាតស្លាក quarantine របស់ macOS។"
              />
            </p>
          </li>
          <li className={s.trustCard} data-pm-reveal="card">
            <p className={s.trustTitle}>
              <Terminal size={18} strokeWidth={1.7} aria-hidden="true" />
              Linux
            </p>
            <p className={s.trustFormats}>{product.byOs.linux.formats}</p>
            <p className={s.trustText}>
              <LocalText
                en={
                  <>
                    Installs a verified AppImage plus desktop entry with no sudo. Add{' '}
                    <Code>-s -- --format</Code> for <Code>.tar.gz</Code>, <Code>.deb</Code> or{' '}
                    <Code>.rpm</Code>.
                  </>
                }
                km={
                  <>
                    ដំឡើង AppImage ដែលបានផ្ទៀងផ្ទាត់ បូក desktop entry ដោយគ្មាន sudo។ បន្ថែម{' '}
                    <Code>-s -- --format</Code> សម្រាប់ <Code>.tar.gz</Code>, <Code>.deb</Code> ឬ{' '}
                    <Code>.rpm</Code>។
                  </>
                }
              />
            </p>
          </li>
          <li className={s.trustCard} data-pm-reveal="card">
            <p className={s.trustTitle}>
              <Store size={18} strokeWidth={1.7} aria-hidden="true" />
              Windows
            </p>
            <p className={s.trustFormats}>{product.byOs.windows.formats}</p>
            <p className={s.trustText}>
              <LocalText
                en={
                  <>
                    On Windows 11 with Smart App Control, install the Microsoft Store{' '}
                    <Code>.appx</Code>: Store packages are signed by Microsoft with no SmartScreen
                    warning. Direct <Code>.exe</Code> and portable <Code>.zip</Code> assets follow{' '}
                    <Code>SHA256SUMS</Code> verification — check the release notes for SignPath
                    Authenticode status vs unsigned preview builds.
                  </>
                }
                km={
                  <>
                    លើ Windows 11 ជាមួយ Smart App Control សូមដំឡើង <Code>.appx</Code> ពី Microsoft
                    Store៖ កញ្ចប់ Store ត្រូវបានចុះហត្ថលេខាដោយ Microsoft ដោយគ្មានការព្រមាន
                    SmartScreen។ ឯកសារ <Code>.exe</Code> ផ្ទាល់ និង <Code>.zip</Code> ចល័ត
                    ត្រូវផ្ទៀងផ្ទាត់តាម <Code>SHA256SUMS</Code> — សូមពិនិត្យកំណត់ចំណាំការចេញសម្រាប់ស្ថានភាព
                    SignPath Authenticode ធៀបនឹងការសាងសង់ preview ដែលមិនបានចុះហត្ថលេខា។
                  </>
                }
              />
            </p>
          </li>
        </ul>
        <div className={s.sectionActions}>
          <ActionLink href={DOCS.desktop} variant="text">
            <LocalText en="Desktop guide" km="មគ្គុទ្ទេសក៍ Desktop" />
          </ActionLink>
        </div>
      </Section>

      <Section labelledBy="desktop-shared-title">
        <div className={s.split}>
          <div className={s.splitCopy}>
            <SectionHead
              id="desktop-shared-title"
              overline={<LocalText en="Across surfaces" km="គ្រប់ផ្ទាំងប្រើប្រាស់" />}
              title={
                <LocalText
                  en="One account. The same sessions wherever you open them."
                  km="គណនីតែមួយ។ សម័យតែមួយ គ្រប់កន្លែងដែលអ្នកបើកវា។"
                />
              }
              lead={
                <LocalText
                  en="RayuCode Desktop keeps its own sign-in file for the same Rayu account and shares sessions, skills, MCP servers and config with the CLI and the VS Code extension through the local daemon."
                  km="RayuCode Desktop រក្សាឯកសារចូលគណនីផ្ទាល់ខ្លួនសម្រាប់គណនី Rayu តែមួយ ហើយចែករំលែកសម័យ ជំនាញ ម៉ាស៊ីនមេ MCP និងការកំណត់ជាមួយ CLI និងផ្នែកបន្ថែម VS Code តាមរយៈ daemon មូលដ្ឋាន។"
                />
              }
            />
            <p className={s.p}>
              <LocalText
                en={
                  <>
                    Rayu Studio runs in the browser and attaches to a running CLI or VS Code session
                    with <Code>/web-bridge</Code>.
                  </>
                }
                km={
                  <>
                    Rayu Studio ដំណើរការក្នុងកម្មវិធីរុករក ហើយភ្ជាប់ទៅសម័យ CLI ឬ VS Code
                    ដែលកំពុងដំណើរការដោយ <Code>/web-bridge</Code>។
                  </>
                }
              />
            </p>
            <div className={s.chipsRow}>
              <span className={s.chip}>
                <LocalText en="Sessions" km="សម័យ" />
              </span>
              <span className={s.chip}>
                <LocalText en="Skills & MCP" km="ជំនាញ និង MCP" />
              </span>
              <span className={s.chip}>
                <LocalText en="Config" km="ការកំណត់" />
              </span>
            </div>
            <div className={s.linkRow}>
              <ActionLink href="/product/cli" variant="text">
                Rayu CLI
              </ActionLink>
              <ActionLink href="/product/vscode" variant="text">
                <LocalText en="VS Code extension" km="ផ្នែកបន្ថែម VS Code" />
              </ActionLink>
              <ActionLink href={DOCS.orchestrator} variant="text">
                <LocalText en="Orchestrator story" km="រឿងរ៉ាវ Orchestrator" />
              </ActionLink>
              <ActionLink href={PRODUCTS.studio.url} variant="text" external>
                <LocalText
                  en="Rayu Studio in the browser"
                  km="Rayu Studio ក្នុងកម្មវិធីរុករក"
                />
              </ActionLink>
            </div>
          </div>
          <SharedStateCard />
        </div>
      </Section>

      <ClosingCta
        id="desktop-close-title"
        title={
          <LocalText
            en="Your next commit could use a companion."
            km="commit បន្ទាប់របស់អ្នកអាចមានដៃគូមួយ។"
          />
        }
        primary={{
          href: downloadHref,
          label: <LocalText en={downloadLabel} km={downloadLabelKm} />,
        }}
        secondary={{
          href: DOCS.desktop,
          label: <LocalText en="Desktop guide" km="មគ្គុទ្ទេសក៍ Desktop" />,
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
            href: '/changelog',
            label: <LocalText en="Changelog" km="បញ្ជីផ្លាស់ប្តូរ" />,
          },
        ]}
      />
    </ProductPage>
  )
}
