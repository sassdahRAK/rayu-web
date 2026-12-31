import Link from 'next/link'
import {
  Code2,
  Download,
  ExternalLink,
  Globe,
  Monitor,
  Terminal,
} from 'lucide-react'
import { PRODUCTS, type ProductId } from '@/lib/installProducts'
import { pageMetadata } from '@/lib/pageMetadata'
import { PRODUCT_SUMMARY } from '@/lib/site'
import LocalText from '../components/LocalText'
import {
  ActionLink,
  ClosingCta,
  Code,
  Hero,
  Kbd,
  ProductPage,
  Section,
  SectionHead,
} from './ProductUI'
import { FlowTrace, HubHeroPanel, SharedStateCard } from './ProductVisuals'
import TiltPanel from './ProductTilt'
import { DOCS, getDesktopAvailability } from './data'
import { PRODUCT_TEXT_KM, productBadgeKm } from './productTextKm'
import s from './product.module.css'

export const metadata = pageMetadata({
  title: 'Product — one agent for terminal, editor and desktop',
  description: PRODUCT_SUMMARY,
  path: '/product',
})

const PRODUCT_SUMMARY_KM =
  'RayuCode គឺជាភ្នាក់ងារសរសេរកូដ AI សម្រាប់ផ្ទាំងបញ្ជា (terminal) កម្មវិធីលើកុំព្យូទ័រ និង VS Code។ វាអានគម្រោងរបស់អ្នក កែសម្រួលឯកសារ និងដំណើរការពាក្យបញ្ជា ហើយអ្នកជ្រើសរើសម៉ូដែល AI សម្រាប់ការងារនីមួយៗលើសមតុល្យឥណទានតែមួយ។'

const ORCH_STEPS = [
  {
    title: <LocalText en="Request" km="សំណើ" />,
    note: (
      <LocalText
        en="You describe the change in plain language."
        km="អ្នកពណ៌នាការផ្លាស់ប្តូរដោយភាសាធម្មតា។"
      />
    ),
  },
  {
    title: 'Orchestrator',
    note: (
      <LocalText
        en="One model plans and scopes owned file packets."
        km="ម៉ូដែលតែមួយរៀបចំផែនការ និងកំណត់វិសាលភាពកញ្ចប់ឯកសារដែលបានប្រគល់ជូន។"
      />
    ),
  },
  {
    title: <LocalText en="Workers" km="worker" />,
    note: (
      <LocalText
        en="Parallel workers build only the scoped lanes."
        km="worker ស្របគ្នាបង្កើតតែបន្ទាត់ការងារដែលបានកំណត់ប៉ុណ្ណោះ។"
      />
    ),
  },
  {
    title: <LocalText en="Review" km="ពិនិត្យ" />,
    note: (
      <LocalText
        en="One diff returns for you to inspect and accept."
        km="diff តែមួយត្រឡប់មកវិញ ដើម្បីឲ្យអ្នកពិនិត្យ និងទទួលយក។"
      />
    ),
  },
]

const ICONS: Record<ProductId, React.ReactNode> = {
  cli: <Terminal size={22} strokeWidth={1.7} aria-hidden="true" />,
  vscode: <Code2 size={22} strokeWidth={1.7} aria-hidden="true" />,
  desktop: <Monitor size={22} strokeWidth={1.7} aria-hidden="true" />,
  studio: <Globe size={22} strokeWidth={1.7} aria-hidden="true" />,
}

const CARD_META: {
  id: ProductId
  productHref: string
  installHref: string
}[] = [
  {
    id: 'cli',
    productHref: '/product/cli',
    installHref: '/download#cli',
  },
  {
    id: 'vscode',
    productHref: '/product/vscode',
    installHref: '/download#vscode',
  },
  {
    id: 'desktop',
    productHref: '/product/desktop',
    installHref: '/download#desktop',
  },
  {
    id: 'studio',
    productHref: PRODUCTS.studio.url,
    installHref: '/download#studio',
  },
]

export default function ProductHubPage() {
  const desktop = getDesktopAvailability()

  return (
    <ProductPage>
      <Hero
        id="product-hero-title"
        title={
          <LocalText en="One agent. Every surface." km="ភ្នាក់ងារតែមួយ។ គ្រប់ផ្ទាំងប្រើប្រាស់។" />
        }
        lead={<LocalText en={PRODUCT_SUMMARY} km={PRODUCT_SUMMARY_KM} />}
        actions={
          <>
            <ActionLink
              href="/download"
              variant="primary"
              icon={<Download size={18} strokeWidth={2} aria-hidden="true" />}
            >
              <LocalText en="Download Rayu" km="ទាញយក Rayu" />
            </ActionLink>
            <ActionLink href="/docs" variant="secondary">
              <LocalText en="Read the docs" km="អានឯកសារ" />
            </ActionLink>
            <ActionLink href="/plans" variant="text">
              <LocalText en="Compare plans" km="ប្រៀបធៀបកញ្ចប់តម្លៃ" />
            </ActionLink>
          </>
        }
        aside={<HubHeroPanel />}
      />

      <Section labelledBy="product-surfaces-title">
        <SectionHead
          id="product-surfaces-title"
          title={<LocalText en="Pick where you work." km="ជ្រើសរើសកន្លែងដែលអ្នកធ្វើការ។" />}
          lead={
            <LocalText
              en="The same agent in the terminal, the editor, a dedicated desktop window and the browser — each with its own install path and one Rayu account."
              km="ភ្នាក់ងារដូចគ្នានៅក្នុងផ្ទាំងបញ្ជា កម្មវិធីនិពន្ធ កម្មវិធីលើកុំព្យូទ័រដោយឡែក និងកម្មវិធីរុករក — នីមួយៗមានផ្លូវដំឡើងផ្ទាល់ខ្លួន និងគណនី Rayu តែមួយ។"
            />
          }
        />
        <ul className={s.surfaceGrid} data-pm-stagger="">
          {CARD_META.map((card) => {
            const product = PRODUCTS[card.id]
            const kmCopy = PRODUCT_TEXT_KM[card.id]
            const isStudio = card.id === 'studio'
            const isDesktop = card.id === 'desktop'
            return (
              <li className={s.surfaceCard} key={card.id} data-pm-reveal="card">
                <div className={s.surfaceTop}>
                  <div className={s.surfaceHead}>
                    <span className={s.surfaceIconBox} aria-hidden="true">
                      {ICONS[card.id]}
                    </span>
                    <h3 className={s.surfaceTitle}>
                      {isStudio ? (
                        <a
                          href={card.productHref}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <LocalText en={product.name} km={kmCopy.name} />
                          <ExternalLink size={15} strokeWidth={1.8} aria-hidden="true" />
                          <span className={s.srOnly}>
                            <LocalText en="(opens in a new tab)" km="(បើកក្នុងផ្ទាំងថ្មី)" />
                          </span>
                        </a>
                      ) : (
                        <Link href={card.productHref}>
                          <LocalText en={product.name} km={kmCopy.name} />
                        </Link>
                      )}
                    </h3>
                  </div>
                  {product.badge ? (
                    <span className={s.badge}>
                      <LocalText en={product.badge} km={productBadgeKm(product.badge)} />
                    </span>
                  ) : isDesktop && desktop.verified && desktop.version ? (
                    <span className={s.versionChip}>v{desktop.version}</span>
                  ) : null}
                </div>
                <p className={s.surfaceLine}>
                  <LocalText en={product.oneLiner} km={kmCopy.oneLiner} />
                </p>
                <p className={s.surfaceText}>
                  <LocalText en={product.blurb} km={kmCopy.blurb} />
                </p>
                <p className={s.surfacePlatforms}>
                  <LocalText en={product.platforms} km={kmCopy.platforms} />
                </p>
                <div className={s.surfaceFoot}>
                  <ActionLink
                    href={card.installHref}
                    variant="text"
                  >
                    {isDesktop && !desktop.verified ? (
                      <LocalText en="Check availability" km="ពិនិត្យភាពអាចប្រើបាន" />
                    ) : isStudio ? (
                      <LocalText
                        en="More on the download page"
                        km="មើលបន្ថែមនៅទំព័រទាញយក"
                      />
                    ) : (
                      <LocalText en="Install" km="ដំឡើង" />
                    )}
                  </ActionLink>
                </div>
              </li>
            )
          })}
        </ul>
      </Section>

      <Section tone="band" labelledBy="product-engine-title">
        <div className={s.split}>
          <div className={s.splitCopy}>
            <SectionHead
              id="product-engine-title"
              title={
                <LocalText
                  en="One daemon. Shared sessions."
                  km="daemon តែមួយ។ សម័យរួមគ្នា។"
                />
              }
              lead={
                <LocalText
                  en={
                    <>
                      The CLI, Desktop app and VS Code extension share one local daemon (
                      <Code>rayu serve</Code> / <Code>rayu api-bridge</Code>, Harness API v1.21+),
                      so sessions, skills, MCP servers and config stay in sync.
                    </>
                  }
                  km={
                    <>
                      CLI កម្មវិធីលើកុំព្យូទ័រ និងផ្នែកបន្ថែម VS Code ប្រើ daemon មូលដ្ឋានតែមួយរួមគ្នា (
                      <Code>rayu serve</Code> / <Code>rayu api-bridge</Code>, Harness API v1.21+)
                      ដូច្នេះសម័យ ជំនាញ ម៉ាស៊ីនមេ MCP និងការកំណត់នៅតែស៊ីគ្នា។
                    </>
                  }
                />
              }
            />
            <p className={s.p}>
              <LocalText
                en={
                  <>
                    Each surface keeps its own sign-in file for the same Rayu account (
                    <Code>rayu-auth.json</Code>, <Code>auth/desktop.json</Code>,{' '}
                    <Code>auth/vscode.json</Code>). Rayu Studio runs in the browser and attaches to
                    a running CLI or VS Code session with <Code>/web-bridge</Code>.
                  </>
                }
                km={
                  <>
                    ផ្ទាំងប្រើប្រាស់នីមួយៗរក្សាឯកសារចូលគណនីផ្ទាល់ខ្លួនសម្រាប់គណនី Rayu តែមួយ (
                    <Code>rayu-auth.json</Code>, <Code>auth/desktop.json</Code>,{' '}
                    <Code>auth/vscode.json</Code>)។ Rayu Studio ដំណើរការក្នុងកម្មវិធីរុករក
                    ហើយភ្ជាប់ទៅសម័យ CLI ឬ VS Code ដែលកំពុងដំណើរការដោយ <Code>/web-bridge</Code>។
                  </>
                }
              />
            </p>
          </div>
          <SharedStateCard />
        </div>
      </Section>

      <Section labelledBy="product-orch-title">
        <SectionHead
          id="product-orch-title"
          title={
            <LocalText
              en="One model plans. A swarm builds."
              km="ម៉ូដែលមួយរៀបចំផែនការ។ ក្រុមភ្នាក់ងាររួមគ្នាសរសេរកូដ។"
            />
          }
          lead={
            <LocalText
              en="When work splits cleanly across files, modules or verification, Orchestrator mode assigns owned file packets to parallel workers and returns one diff to review. Small edits stay in one session."
              km="នៅពេលការងារបែងចែកបានយ៉ាងច្បាស់តាមឯកសារ ម៉ូឌុល ឬការផ្ទៀងផ្ទាត់ របៀប Orchestrator ចាត់កញ្ចប់ឯកសារដែលមានម្ចាស់ជាក់លាក់ទៅ worker ស្របគ្នា ហើយត្រឡប់ diff តែមួយមកដើម្បីពិនិត្យ។ ការកែសម្រួលតូចៗនៅតែក្នុងសម័យតែមួយ។"
            />
          }
        />
        <div className={s.orchTeaser}>
          <div className={s.splitCopy}>
            <p className={s.p}>
              <LocalText
                en={
                  <>
                    Turn it on with <Kbd>Shift+Tab</Kbd> in the TUI or the mode picker in Desktop /
                    VS Code. Watch work with <Code>/activity</Code> (<Kbd>Alt+N</Kbd>) and the Swarm
                    tab.
                  </>
                }
                km={
                  <>
                    បើកវាដោយ <Kbd>Shift+Tab</Kbd> ក្នុង TUI ឬឧបករណ៍ជ្រើសរបៀបក្នុង Desktop / VS
                    Code។ មើលការងារដោយ <Code>/activity</Code> (<Kbd>Alt+N</Kbd>) និងផ្ទាំង Swarm។
                  </>
                }
              />
            </p>
            <div className={s.linkRow}>
              <ActionLink href={DOCS.orchestrator} variant="text">
                <LocalText
                  en="How Orchestrator works"
                  km="របៀបដែល Orchestrator ដំណើរការ"
                />
              </ActionLink>
            </div>
          </div>
          <TiltPanel className={s.flowCard} floatIndex={3}>
            <FlowTrace steps={ORCH_STEPS} />
          </TiltPanel>
        </div>
      </Section>

      <Section tone="band" labelledBy="product-models-title">
        <div className={s.headRow}>
          <SectionHead
            id="product-models-title"
            title={
              <LocalText
                en="One balance. A model for each job."
                km="សមតុល្យតែមួយ។ ម៉ូដែលមួយសម្រាប់ការងារនីមួយៗ។"
              />
            }
            lead={
              <LocalText
                en={
                  <>
                    Every hosted model draws from the same credit balance at its own rate; set the
                    main model with <Code>/model</Code> and per-role models with{' '}
                    <Code>/agents</Code>.
                  </>
                }
                km={
                  <>
                    ម៉ូដែលបង្ហោះគ្រប់មួយទាញយកពីសមតុល្យឥណទានតែមួយតាមអត្រាផ្ទាល់ខ្លួន។
                    កំណត់ម៉ូដែលមេដោយ <Code>/model</Code> និងម៉ូដែលតាមតួនាទីដោយ{' '}
                    <Code>/agents</Code>។
                  </>
                }
              />
            }
          />
          <div className={s.linkRow}>
            <ActionLink href="/models" variant="text">
              <LocalText en="Browse models" km="រកមើលម៉ូដែល" />
            </ActionLink>
            <ActionLink href="/plans" variant="text">
              <LocalText en="See plans" km="មើលកញ្ចប់តម្លៃ" />
            </ActionLink>
          </div>
        </div>
      </Section>

      <Section labelledBy="product-start-title">
        <SectionHead
          id="product-start-title"
          title={
            <LocalText
              en="Pick a surface. Copy one command."
              km="ជ្រើសរើសផ្ទាំងប្រើប្រាស់។ ចម្លងពាក្យបញ្ជាមួយ។"
            />
          }
        />
        <ol className={s.numGrid} data-pm-stagger="">
          <li className={s.numStep} data-pm-reveal="card">
            <span className={s.numNum}>01</span>
            <p className={s.numTitle}>
              <LocalText en="Choose a surface" km="ជ្រើសរើសផ្ទាំងប្រើប្រាស់" />
            </p>
            <p className={s.numText}>
              <LocalText
                en="Pick CLI, Desktop or VS Code — or open Studio in the browser."
                km="ជ្រើសរើស CLI, Desktop ឬ VS Code — ឬបើក Studio ក្នុងកម្មវិធីរុករក។"
              />
            </p>
          </li>
          <li className={s.numStep} data-pm-reveal="card">
            <span className={s.numNum}>02</span>
            <p className={s.numTitle}>
              <LocalText en="Copy the command" km="ចម្លងពាក្យបញ្ជា" />
            </p>
            <p className={s.numText}>
              <LocalText
                en="Copy the command for your OS on the download page."
                km="ចម្លងពាក្យបញ្ជាសម្រាប់ OS របស់អ្នកនៅលើទំព័រទាញយក។"
              />
            </p>
          </li>
          <li className={s.numStep} data-pm-reveal="card">
            <span className={s.numNum}>03</span>
            <p className={s.numTitle}>
              <LocalText
                en="Verify and pick a model"
                km="ផ្ទៀងផ្ទាត់ និងជ្រើសរើសម៉ូដែល"
              />
            </p>
            <p className={s.numText}>
              <LocalText
                en={
                  <>
                    Verify with <Code>rayu version</Code>, sign in, and pick a model with{' '}
                    <Code>/model</Code>.
                  </>
                }
                km={
                  <>
                    ផ្ទៀងផ្ទាត់ដោយ <Code>rayu version</Code> ចូលគណនី ហើយជ្រើសរើសម៉ូដែលដោយ{' '}
                    <Code>/model</Code>។
                  </>
                }
              />
            </p>
          </li>
        </ol>
        <div className={s.sectionActions}>
          <ActionLink
            href="/download"
            variant="primary"
            icon={<Download size={18} strokeWidth={2} aria-hidden="true" />}
          >
            <LocalText en="Download Rayu" km="ទាញយក Rayu" />
          </ActionLink>
          <ActionLink href={DOCS.install} variant="text">
            <LocalText en="Installation guide" km="មគ្គុទ្ទេសក៍ដំឡើង" />
          </ActionLink>
          <ActionLink href={DOCS.quickstart} variant="text">
            <LocalText en="Quickstart" km="ចាប់ផ្តើមរហ័ស" />
          </ActionLink>
        </div>
      </Section>

      <ClosingCta
        id="product-close-title"
        title={
          <LocalText
            en="Your next commit could use a companion."
            km="commit បន្ទាប់របស់អ្នកអាចមានដៃគូមួយ។"
          />
        }
        primary={{
          href: '/download',
          label: <LocalText en="Download Rayu" km="ទាញយក Rayu" />,
        }}
        secondary={{
          href: '/docs',
          label: <LocalText en="Read the docs" km="អានឯកសារ" />,
        }}
      />
    </ProductPage>
  )
}
