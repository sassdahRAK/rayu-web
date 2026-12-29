import React from 'react'
import Link from 'next/link'
import { ArrowDown } from 'lucide-react'
import DocsLayout from './DocsLayout'
import DocsCommand from './DocsCommand'
import ChapterFlows from './ChapterFlows'
import DocsFlowHashRedirect from './DocsFlowHashRedirect'
import LocalText from '../components/LocalText'
import { getFlowIndex } from './fieldGuide'
import { githubDocsRepoUrl, slugify } from './docText'
import { getDocsState } from './getDocs'
import { buildNav, docGroupKm, docTitleKm, type NavGroup } from './docsNav'
import { ICONS } from './docIcons'
import { isDocsBuildPhase } from '@/lib/docsSource'
import s from './docs.module.css'

export const revalidate = 300

/** One factual line per chapter station; only the first is guide copy. */
const CHAPTER_INTRO: Record<string, string> = {
  'Get started': 'Install, sign in, and ask your first question in your project folder.',
  Guides: 'The day-to-day workflows: input, permissions, sessions, tools, and orchestration.',
  'Models and providers': 'Pick a model, connect a provider, and call the API with a Rayu key.',
  'Plans and billing': 'How plans, credits, token charges, and policies fit together.',
  Reference: 'Commands, configuration, privacy, and troubleshooting when something breaks.',
}

const CHAPTER_INTRO_KM: Record<string, string> = {
  'Get started': 'ដំឡើង ចូលគណនី ហើយសួរសំណួរដំបូងរបស់អ្នកនៅក្នុងថតគម្រោង។',
  Guides: 'លំហូរការងារប្រចាំថ្ងៃ៖ ការបញ្ចូល សិទ្ធិ វគ្គ ឧបករណ៍ និងការសម្របសម្រួល។',
  'Models and providers': 'ជ្រើសរើសម៉ូដែល ភ្ជាប់អ្នកផ្តល់សេវា ហើយហៅ API ដោយប្រើកូនសោ Rayu។',
  'Plans and billing': 'របៀបដែលកញ្ចប់ ឥណទាន ការគិតថ្លៃតូខិន និងគោលការណ៍ភ្ជាប់គ្នា។',
  Reference: 'ពាក្យបញ្ជា ការកំណត់រចនាសម្ព័ន្ធ ឯកជនភាព និងការដោះស្រាយបញ្ហានៅពេលមានអ្វីខូច។',
}

const FILE_PATHS: { label: string; labelKm: string; path: string; note: string; noteKm: string }[] = [
  {
    label: 'Launcher on PATH',
    labelKm: 'កម្មវិធីបើកលើ PATH',
    path: '~/.local/bin/rayu',
    note: 'Symlink or shim created by the installer',
    noteKm: 'តំណនិម្មិត ឬ shim ដែលបង្កើតដោយកម្មវិធីដំឡើង',
  },
  {
    label: 'Stable binary',
    labelKm: 'ឯកសារប្រតិបត្តិដែលមានស្ថេរភាព',
    path: '~/.rayu/builds/stable/rayu',
    note: 'Versioned builds live under ~/.rayu/builds/versions/',
    noteKm: 'ការសាងសង់តាមកំណែស្ថិតនៅក្រោម ~/.rayu/builds/versions/',
  },
  {
    label: 'Configuration',
    labelKm: 'ការកំណត់រចនាសម្ព័ន្ធ',
    path: '~/.rayu/config.toml',
    note: 'Model, hooks, and update channel',
    noteKm: 'ម៉ូដែល ហ៊ុក និងបណ្តាញធ្វើបច្ចុប្បន្នភាព',
  },
  {
    label: 'Sessions',
    labelKm: 'វគ្គ',
    path: '~/.rayu/sessions/',
    note: 'Saved transcripts, grouped by project',
    noteKm: 'កំណត់ហេតុសន្ទនាដែលបានរក្សាទុក ដាក់ជាក្រុមតាមគម្រោង',
  },
  {
    label: 'Sign-in',
    labelKm: 'ការចូលគណនី',
    path: '~/.rayu/rayu-auth.json',
    note: 'Rayu account credentials (0600)',
    noteKm: 'ព័ត៌មានសម្គាល់គណនី Rayu (0600)',
  },
  {
    label: 'API key file',
    labelKm: 'ឯកសារកូនសោ API',
    path: '~/.config/rayucode/rayu.env',
    note: 'Stored RAYU_API_KEY and fallback model',
    noteKm: 'រក្សាទុក RAYU_API_KEY និងម៉ូដែលបម្រុង',
  },
]

/** Docs home: practical setup, the interactive quickstart, and a compact guide index. */
export default async function DocsPage() {
  const { available, docs, manifest, source, searchFallback } = await getDocsState()
  if (!available && !isDocsBuildPhase()) {
    throw new Error('RayuCode-Docs snapshot unavailable while rendering /docs')
  }
  const nav: NavGroup[] = available ? buildNav(docs, manifest) : []
  const toc = nav.map((g, i) => ({ id: slugify(g.label), text: g.label, textKm: docGroupKm(g.label), depth: 2, line: i }))
  const firstChapter = nav[0] ? slugify(nav[0].label) : undefined
  const flowIndex = getFlowIndex()

  return (
    <DocsLayout
      docs={docs}
      activeSlug=""
      toc={toc}
      manifest={manifest}
      source={source}
      searchFallback={searchFallback}
    >
      <DocsFlowHashRedirect index={flowIndex} />

      {firstChapter && (
        <a href={`#${firstChapter}`} className={s.homeSkip}>
          <LocalText en="Skip to the guides" km="រំលងទៅមគ្គុទ្ទេសក៍" />
          <ArrowDown size={13} strokeWidth={1.8} aria-hidden="true" />
        </a>
      )}

      <header className={s.homeHero}>
        <div className={s.homeHeroCopy}>
          <h1 className={`${s.pageTitle} ${s.pageTitleBrand}`}>
            <LocalText en="Rayu Code documentation" km="ឯកសារ Rayu Code" />
          </h1>
          <p className={s.lede}>
            <LocalText
              en={
                <>
                  One Rayu account and one local <code>rayu</code> daemon power the CLI &amp; TUI,
                  RayuCode Desktop, and the VS Code extension. Install the native Rust binary, sign in
                  once, and ask from your project folder.
                </>
              }
              km={
                <>
                  គណនី Rayu តែមួយ និង daemon <code>rayu</code> ក្នុងម៉ាស៊ីនតែមួយ បញ្ជាកម្មវិធី CLI &amp; TUI,
                  RayuCode Desktop និងផ្នែកបន្ថែម VS Code។ ដំឡើងឯកសារប្រតិបត្តិ Rust ដើម ចូលគណនីម្តង
                  ហើយសួរពីថតគម្រោងរបស់អ្នក។
                </>
              }
            />
          </p>
          <div className={s.startRow}>
            <Link href="/download" className={s.btnPrimary}>
              <LocalText en="Install Rayu" km="ដំឡើង Rayu" />
            </Link>
            <Link href="/docs/02-quickstart" className={s.btnSecondary}>
              <LocalText en="Quickstart" km="ចាប់ផ្តើមរហ័ស" />
            </Link>
            <a href="#guides" className={s.homeQuietLink}>
              <LocalText en="Browse all guides" km="រកមើលមគ្គុទ្ទេសក៍ទាំងអស់" />
            </a>
          </div>
        </div>

        <aside className={s.homeInstall} aria-label="Install RayuCode">
          <div className={s.homeInstallHead}>
            <span className={s.homeInstallTitle}>
              <LocalText en="Install the CLI &amp; TUI" km="ដំឡើង CLI &amp; TUI" />
            </span>
            <Link href="/docs/01-installation" className={s.homeInstallLink}>
              <LocalText en="Installation" km="ការដំឡើង" />
            </Link>
          </div>
          <DocsCommand
            options={[
              { label: 'macOS & Linux', command: 'curl -fsSL https://rayucode.com/install | bash' },
              { label: 'Windows', command: 'irm https://rayucode.com/install.ps1 | iex' },
            ]}
          />
          <p className={s.homeInstallNote}>
            <LocalText
              en={
                <>
                  No Node, npm, or root required. Links <code>~/.local/bin/rayu</code>.
                </>
              }
              km={
                <>
                  មិនត្រូវការ Node, npm ឬ root ទេ។ បង្កើតតំណទៅ <code>~/.local/bin/rayu</code>។
                </>
              }
            />
          </p>
        </aside>
      </header>

      {!available && (
        <section className={s.homeNotice} aria-labelledby="docs-unavailable">
          <h2 id="docs-unavailable" className={s.homeBlockTitle}>
            <LocalText en="Couldn’t load documentation" km="មិនអាចផ្ទុកឯកសារបានទេ" />
          </h2>
          <p className={s.homeBlockDesc}>
            <LocalText
              en={
                <>
                  Read all guides directly on{' '}
                  <a href={githubDocsRepoUrl()} target="_blank" rel="noopener noreferrer" className={s.textLink}>
                    GitHub
                  </a>
                  .
                </>
              }
              km={
                <>
                  អានមគ្គុទ្ទេសក៍ទាំងអស់ដោយផ្ទាល់នៅលើ{' '}
                  <a href={githubDocsRepoUrl()} target="_blank" rel="noopener noreferrer" className={s.textLink}>
                    GitHub
                  </a>
                  ។
                </>
              }
            />
          </p>
        </section>
      )}

      <section className={s.homeFlow} aria-label="Illustrated quickstart flows">
        <ChapterFlows slug="02-quickstart" />
      </section>

      <section id="setup" className={s.homeBlock} aria-labelledby="setup-title">
        <div className={s.homeBlockHead}>
          <h2 id="setup-title" className={s.homeBlockTitle}>
            <LocalText en="Up and running" km="ចាប់ផ្តើមដំណើរការ" />
          </h2>
          <p className={s.homeBlockDesc}>
            <LocalText
              en={
                <>
                  Verify the binary, start a session in your project, and send a one-shot task.
                  <code>rayu</code> signs in on first launch.
                </>
              }
              km={
                <>
                  ផ្ទៀងផ្ទាត់ឯកសារប្រតិបត្តិ ចាប់ផ្តើមវគ្គក្នុងគម្រោងរបស់អ្នក ហើយផ្ញើការងារម្តងតែមួយ។
                  <code>rayu</code> ចូលគណនីនៅពេលបើកដំបូង។
                </>
              }
            />
          </p>
        </div>

        <ol className={s.setupList}>
          <li className={s.setupStep}>
            <span className={s.setupNum} aria-hidden="true">1</span>
            <div className={s.setupBody}>
              <div className={s.setupTop}>
                <h3 className={s.setupTitle}>
                  <LocalText en="Verify the install" km="ផ្ទៀងផ្ទាត់ការដំឡើង" />
                </h3>
                <Link href="/docs/01-installation" className={s.setupLink}>
                  <LocalText en="Installation" km="ការដំឡើង" />
                </Link>
              </div>
              <p className={s.setupText}>
                <LocalText
                  en={
                    <>
                      Open a new terminal so <code>PATH</code> reloads, then check the native Rust
                      binary. If an old npm install shadows it, remove <code>@rayu-dev/rayu-cli</code>.
                    </>
                  }
                  km={
                    <>
                      បើក terminal ថ្មីដើម្បីឱ្យ <code>PATH</code> ផ្ទុកឡើងវិញ បន្ទាប់មកពិនិត្យឯកសារប្រតិបត្តិ Rust
                      ដើម។ ប្រសិនបើការដំឡើង npm ចាស់បាំងវា សូមលុប <code>@rayu-dev/rayu-cli</code> ចេញ។
                    </>
                  }
                />
              </p>
              <DocsCommand label="Terminal" options={[{ label: 'Terminal', command: 'rayu version' }]} />
            </div>
          </li>
          <li className={s.setupStep}>
            <span className={s.setupNum} aria-hidden="true">2</span>
            <div className={s.setupBody}>
              <div className={s.setupTop}>
                <h3 className={s.setupTitle}>
                  <LocalText en="Start your first session" km="ចាប់ផ្តើមវគ្គដំបូងរបស់អ្នក" />
                </h3>
                <Link href="/docs/02-quickstart" className={s.setupLink}>
                  <LocalText en="Quickstart" km="ចាប់ផ្តើមរហ័ស" />
                </Link>
              </div>
              <p className={s.setupText}>
                <LocalText
                  en={
                    <>
                      Run <code>rayu</code> inside any project folder. First launch walks through
                      browser sign-in with your Rayu account, or you can paste a <code>RAYU_API_KEY</code>.
                    </>
                  }
                  km={
                    <>
                      រត់ <code>rayu</code> ក្នុងថតគម្រោងណាមួយ។ ការបើកលើកដំបូងនឹងណែនាំអ្នកចូលគណនីតាមកម្មវិធីរុករក
                      ជាមួយគណនី Rayu របស់អ្នក ឬអ្នកអាចបិទភ្ជាប់ <code>RAYU_API_KEY</code>។
                    </>
                  }
                />
              </p>
              <DocsCommand
                label="Terminal"
                options={[{ label: 'Terminal', command: 'cd ~/projects/my-app\nrayu' }]}
              />
            </div>
          </li>
          <li className={s.setupStep}>
            <span className={s.setupNum} aria-hidden="true">3</span>
            <div className={s.setupBody}>
              <div className={s.setupTop}>
                <h3 className={s.setupTitle}>
                  <LocalText en="Script a one-shot task" km="សរសេរស្គ្រីបការងារម្តងតែមួយ" />
                </h3>
                <Link href="/docs/30-headless-and-ci" className={s.setupLink}>
                  <LocalText en="Headless &amp; CI" km="ការរត់គ្មានចំណុចប្រទាក់ និង CI" />
                </Link>
              </div>
              <p className={s.setupText}>
                <LocalText
                  en={
                    <>
                      Send one prompt and exit, or add <code>--json</code> for scripts, CI, and
                      GitHub Actions. The same binary serves interactive and headless runs.
                    </>
                  }
                  km={
                    <>
                      ផ្ញើសារមួយ ហើយចាកចេញ ឬបន្ថែម <code>--json</code> សម្រាប់ស្គ្រីប CI និង GitHub Actions។
                      ឯកសារប្រតិបត្តិតែមួយបម្រើទាំងការរត់បែបអន្តរកម្ម និងគ្មានចំណុចប្រទាក់។
                    </>
                  }
                />
              </p>
              <DocsCommand
                label="Terminal"
                options={[{ label: 'Terminal', command: 'rayu run "summarize the last 5 commits"' }]}
              />
            </div>
          </li>
        </ol>
      </section>

      <section id="paths" className={`${s.homeBlock} ${s.pathsBlock}`} aria-labelledby="paths-title">
        <div className={s.homeBlockHead}>
          <h2 id="paths-title" className={s.homeBlockTitle}>
            <LocalText en="Where files live" km="ទីតាំងឯកសារ" />
          </h2>
          <p className={s.homeBlockDesc}>
            <LocalText
              en={
                <>
                  Managed downloads, sessions, and settings stay under your home directory. The
                  installer links one binary on your <code>PATH</code>.
                </>
              }
              km={
                <>
                  ការទាញយក វគ្គ និងការកំណត់ដែលគ្រប់គ្រងដោយ Rayu ស្ថិតក្នុងថតផ្ទះរបស់អ្នក។ កម្មវិធីដំឡើង
                  បង្កើតតំណឯកសារប្រតិបត្តិមួយនៅលើ <code>PATH</code> របស់អ្នក។
                </>
              }
            />
          </p>
        </div>
        <dl className={s.pathGrid}>
          {FILE_PATHS.map((item) => (
            <div key={item.label} className={s.pathItem}>
              <dt className={s.pathLabel}>
                <LocalText en={item.label} km={item.labelKm} />
              </dt>
              <dd className={s.pathValue}>
                <code>{item.path}</code>
                <span>
                  <LocalText en={item.note} km={item.noteKm} />
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <p className={s.pathsFoot}>
          <Link href="/docs/01-installation#where-files-live-on-disk" className={s.textLink}>
            <LocalText en="Full Windows and macOS file map" km="ផែនទីឯកសារពេញលេញសម្រាប់ Windows និង macOS" />
          </Link>
        </p>
      </section>

      {nav.length > 0 && (
        <section
          id="guides"
          className={`${s.homeBlock} ${s.guidesBlock}`}
          data-docs-chapters
          aria-labelledby="guides-title"
        >
          <div className={s.homeBlockHead}>
            <h2 id="guides-title" className={s.homeBlockTitle}>
              <LocalText en="Browse the guides" km="រកមើលមគ្គុទ្ទេសក៍" />
            </h2>
            <p className={s.homeBlockDesc}>
              <LocalText
                en="Every guide in the documentation, grouped by what you are trying to do."
                km="មគ្គុទ្ទេសក៍ទាំងអស់ក្នុងឯកសារ ដាក់ជាក្រុមតាមអ្វីដែលអ្នកចង់ធ្វើ។"
              />
            </p>
          </div>
          <div className={s.indexGroups}>
            {nav.map((group) => {
              const id = slugify(group.label)
              return (
                <section key={group.label} id={id} className={s.indexGroup} aria-labelledby={`${id}-title`}>
                  <div className={s.indexGroupHead}>
                    <h3 id={`${id}-title`} className={s.indexGroupTitle}>
                      <LocalText en={group.label} km={docGroupKm(group.label)} />
                    </h3>
                    {CHAPTER_INTRO[group.label] && (
                      <p className={s.indexGroupDesc}>
                        <LocalText
                          en={CHAPTER_INTRO[group.label]}
                          km={CHAPTER_INTRO_KM[group.label] ?? CHAPTER_INTRO[group.label]}
                        />
                      </p>
                    )}
                  </div>
                  <ul className={s.indexLinks}>
                    {group.items.map((item) => {
                      const Icon = ICONS[item.icon]
                      return (
                        <li key={item.slug}>
                          <Link href={`/docs/${item.slug}`} className={s.indexLink}>
                            <Icon size={15} strokeWidth={1.6} className={s.indexIcon} aria-hidden="true" />
                            <span>
                              <LocalText en={item.title} km={docTitleKm(item.slug, item.title)} />
                            </span>
                          </Link>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )
            })}
          </div>
        </section>
      )}
    </DocsLayout>
  )
}
