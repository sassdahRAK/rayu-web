import type { ReactNode } from 'react'
import Link from 'next/link'
import JsonLd from '@/components/JsonLd'
import { faqEntries, faqPlainText } from '@/lib/faq'
import { pageMetadata } from '@/lib/pageMetadata'
import { loadPublicFacts } from '@/lib/publicFacts'
import { LINKS } from '@/lib/site'
import { getFaqSchema } from '@/lib/structured-data'
import Glyph from '../_home/Glyph'
import page from '../terms/terms.module.css'
import s from './faq.module.css'

export const revalidate = 300

export const metadata = pageMetadata({
  title: 'Questions and answers',
  description:
    'What RayuCode is, what it costs, which AI models and computers it works with, how it supports Khmer, how to pay with KHQR, and how it differs from other coding agents.',
  path: '/faq',
})

/** The two marks an answer can have: `code` and [links](/plans). */
function marked(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (!link) return part
    const [, label, href] = link
    return href.startsWith('/') ? (
      <Link key={i} className={page.link} href={href}>{label}</Link>
    ) : (
      <a key={i} className={page.link} href={href}>{label}</a>
    )
  })
}

export default async function FaqPage() {
  const entries = faqEntries(await loadPublicFacts())
  return (
    <main className={`c ${page.page}`}>
      <JsonLd schema={getFaqSchema(entries.map((entry) => ({ question: entry.question, text: faqPlainText(entry) })))} />
      <header className={page.head}>
        <span className="label"><Glyph kind="cross" />FAQ</span>
        <h1 className="d-lg">Questions people <em className="s">ask</em> about RayuCode</h1>
        <p className={`lead ${s.lead}`}>
          Short answers. The <Link className={page.link} href="/docs">docs</Link> have the long ones, and{' '}
          <a className={page.link} href={LINKS.support}>support on Telegram</a> answers the rest.
        </p>
      </header>

      <div className={page.layout}>
        <nav className={page.toc} aria-label="Questions">
          <p className={page.tocTitle}>Questions</p>
          <ol>
            {entries.map(({ id, question }, i) => (
              <li key={id}>
                <a href={`#${id}`}><span>{i + 1}.</span>{question}</a>
              </li>
            ))}
          </ol>
        </nav>

        <div className={`${page.body} ${s.answers}`}>
          {entries.map(({ id, question, answer: [first, ...rest], commands }, i) => (
            <section key={id} id={id} className={`${page.section} ${s.entry}`} aria-labelledby={`${id}-title`}>
              <h2 id={`${id}-title`}>
                <span className={page.num}>{i + 1}.</span>
                <span>{question}</span>
              </h2>
              <p>{marked(first)}</p>
              {commands && (
                <dl className={s.commands}>
                  {commands.map(({ label, command }) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd><code>{command}</code></dd>
                    </div>
                  ))}
                </dl>
              )}
              {rest.map((paragraph) => <p key={paragraph}>{marked(paragraph)}</p>)}
            </section>
          ))}
        </div>
      </div>
    </main>
  )
}
