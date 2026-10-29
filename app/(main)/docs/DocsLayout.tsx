import React from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  BookOpen, Binary, Calculator, ChevronDown, CodeXml, CreditCard, Cpu, Download, Gauge, Image as ImageIcon,
  KeyRound, LifeBuoy, Network, PlugZap, Rocket, Send, Server, Settings2, ShieldCheck, SquareSlash,
  SquareTerminal, Workflow, type LucideIcon,
} from 'lucide-react'
import DocsSearch from './DocsSearch'
import CopyPage from './CopyPage'
import { buildNav, docGroup, docTitle, readingOrder, type DocIcon, type NavGroup, type SearchEntry } from './docsNav'
import s from './docs.module.css'

export interface DocItem {
  slug: string
  filename: string
  title: string
}

export interface Heading {
  id: string
  text: string
  depth: number
  /** 1-based source line, used to match the rendered heading node. */
  line: number
}

/** GitHub-style heading slug, so in-page links written for GitHub keep working. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-')
}

/** Returns a slugger that de-duplicates ids the way GitHub does (`x`, `x-1`, `x-2`). */
export function createSlugger() {
  const seen = new Map<string, number>()
  return (text: string) => {
    const base = slugify(text) || 'section'
    const n = seen.get(base) ?? 0
    seen.set(base, n + 1)
    return n === 0 ? base : `${base}-${n}`
  }
}

/** Plain text of a markdown heading line (drops code ticks, emphasis and link targets). */
function headingText(raw: string): string {
  return raw
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|__|\*|_|~~)(.+?)\1/g, '$2')
    .replace(/\s+#+\s*$/, '')
    .trim()
}

/**
 * Collects every ATX heading outside code fences, in document order, using the
 * same slugger as DocsRenderer so the ids match.
 */
export function extractHeadings(markdown: string): Heading[] {
  const slug = createSlugger()
  const out: Heading[] = []
  let fence: string | null = null
  const lines = markdown.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const f = /^\s{0,3}(`{3,}|~{3,})/.exec(line)
    if (f) {
      if (!fence) fence = f[1][0]
      else if (f[1][0] === fence) fence = null
      continue
    }
    if (fence) continue
    const m = /^\s{0,3}(#{1,6})\s+(.+)$/.exec(line)
    if (!m) continue
    const text = headingText(m[2])
    out.push({ id: slug(text), text, depth: m[1].length, line: i + 1 })
  }
  return out
}

const ICONS: Record<DocIcon, LucideIcon> = {
  book: BookOpen, download: Download, rocket: Rocket, plug: PlugZap, cpu: Cpu, settings: Settings2,
  terminal: SquareTerminal, slash: SquareSlash, network: Network, workflow: Workflow, image: ImageIcon,
  code: CodeXml, send: Send, key: KeyRound, credit: CreditCard, gauge: Gauge, calculator: Calculator,
  shield: ShieldCheck, life: LifeBuoy, binary: Binary, server: Server,
}

function NavGroups({ nav, activeSlug }: { nav: NavGroup[]; activeSlug: string }) {
  return (
    <>
      <Link href="/docs" className={s.navLink} aria-current={activeSlug === '' ? 'page' : undefined}>
        <BookOpen size={16} strokeWidth={1.6} aria-hidden="true" />
        <span>Documentation</span>
      </Link>
      {nav.map((g) => (
        <div key={g.label} className={s.navGroup}>
          <div className={s.groupLabel}>{g.label}</div>
          <ul className={s.navList}>
            {g.items.map((item) => {
              const Icon = ICONS[item.icon]
              return (
                <li key={item.slug}>
                  <Link href={`/docs/${item.slug}`} className={s.navLink} aria-current={item.slug === activeSlug ? 'page' : undefined}>
                    <Icon size={16} strokeWidth={1.6} aria-hidden="true" />
                    <span>{item.title}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </>
  )
}

/**
 * Full-screen docs shell (SiteChrome renders no site nav or footer under /docs):
 * a fixed sidebar with brand, search and grouped pages, the article column,
 * and an "On this page" rail with a copy-page action.
 */
export default function DocsLayout({
  children,
  docs,
  activeSlug,
  content = '',
  index,
  version,
}: {
  children: React.ReactNode
  docs: DocItem[]
  /** '' for the docs home. */
  activeSlug: string
  /** Raw markdown of the current doc; used for the "On this page" list and copy page. */
  content?: string
  index: SearchEntry[]
  version: string
}) {
  const nav = buildNav(docs)
  const order = readingOrder(nav)
  const at = order.indexOf(activeSlug)
  const prev = at > 0 ? order[at - 1] : undefined
  const next = at >= 0 && at < order.length - 1 ? order[at + 1] : activeSlug === '' ? order[0] : undefined
  const titleOf = (slug: string) => docTitle(slug, docs.find((d) => d.slug === slug)?.title ?? slug)
  const toc = extractHeadings(content).filter((h) => h.depth === 2 || h.depth === 3)
  const label = activeSlug ? docGroup(activeSlug) : 'Start here'
  const title = activeSlug ? titleOf(activeSlug) : 'Rayu Code documentation'

  return (
    <div className={s.app}>
      <aside className={s.sidebar} aria-label="Documentation">
        <div className={s.sideTop}>
          <Link href="/?stay=1" className={s.brand} aria-label="Rayu Code home">
            <Image src="/rayu-fox.png" width={28} height={28} alt="" priority />
            <span className={s.brandText}>Rayu Code<small>Docs · {version}</small></span>
          </Link>
          <DocsSearch index={index} />
        </div>
        <nav className={s.sideNav} aria-label="Docs pages">
          <NavGroups nav={nav} activeSlug={activeSlug} />
        </nav>
        <div className={s.sideFoot}>
          <div className={s.sideLinks}>
            <Link href="/?stay=1">Home</Link><Link href="/plans">Pricing</Link><Link href="/changelog">Changelog</Link>
          </div>
          <Link href="/download" className={`hbtn hbtn-primary ${s.sideCta}`}>Install Rayu</Link>
        </div>
      </aside>

      <div className={s.body}>
        <header className={s.topbar}>
          <details className={s.mobileNav} key={activeSlug}>
            <summary>
              <span className={s.mobileTitle}>{title}</span>
              <ChevronDown size={16} strokeWidth={1.75} className={s.chev} aria-hidden="true" />
            </summary>
            <nav className={s.mobileSheet} aria-label="Docs pages">
              <NavGroups nav={nav} activeSlug={activeSlug} />
            </nav>
          </details>
          <div className={s.topSearch}><DocsSearch index={index} /></div>
        </header>

        <div className={s.columns}>
          <main className={s.article}>
            <div className={s.pageHead}>
              <div className={s.pageLabel}>{label}</div>
              <div className={s.titleRow}>
                <h1 className={s.pageTitle}>{title}</h1>
                {content && <CopyPage markdown={content} />}
              </div>
            </div>

            <article>{children}</article>

            {(prev || next) && (
              <nav className={s.pager} aria-label="Previous and next">
                {prev && (
                  <Link href={`/docs/${prev}`} className={s.pagerLink} rel="prev">
                    <span className={s.pagerDir}>Previous</span>
                    <span className={s.pagerTitle}>{titleOf(prev)}</span>
                  </Link>
                )}
                {next && (
                  <Link href={`/docs/${next}`} className={`${s.pagerLink} ${s.pagerNext}`} rel="next">
                    <span className={s.pagerDir}>Next</span>
                    <span className={s.pagerTitle}>{titleOf(next)}</span>
                  </Link>
                )}
              </nav>
            )}
          </main>

          <aside className={s.toc} aria-label="On this page">
            {toc.length > 1 && (
              <>
                <div className={s.tocHead}>On this page</div>
                <ul className={s.tocList}>
                  {toc.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className={`${s.tocLink}${h.depth === 3 ? ` ${s.tocSub}` : ''}`}>{h.text}</a>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {content && <div className={s.tocCopy}><CopyPage markdown={content} compact /></div>}
          </aside>
        </div>
      </div>
    </div>
  )
}
