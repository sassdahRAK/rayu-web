import type { ReactNode } from 'react'
import Link from 'next/link'
import FaqCommands from '../faq/FaqCommands'
import LocalText from '../components/LocalText'
import type { FaqEntry } from '@/lib/faq'
import s from './sections.module.css'

/** The same marks an answer can have on /faq: `code` and [links](/plans). */
function marked(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\))/g).map((part, index) => {
    if (part.startsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (!link) return part
    const [, label, href] = link
    return href.startsWith('/') ? (
      <Link key={index} className={s.faqLink} href={href}>
        {label}
      </Link>
    ) : (
      <a key={index} className={s.faqLink} href={href} target="_blank" rel="noopener noreferrer">
        {label}
      </a>
    )
  })
}

/**
 * Section 10 — FAQ. Six native `<details>` whose answers come straight from
 * `faqEntries(live facts)` so prices and model names never drift from /faq.
 * The Khmer list is built from the same facts in `_home/data.ts`.
 */
export default function HomeFaq({
  entries,
  entriesKm,
}: {
  entries: FaqEntry[]
  entriesKm: FaqEntry[]
}) {
  if (!entries.length) return null
  const kmById = new Map(entriesKm.map((entry) => [entry.id, entry]))
  return (
    <section className={s.sec} id="faq" aria-labelledby="bh-faq-title">
      <div className="bh-wrap">
        <div className={s.head}>
          <h2 id="bh-faq-title" className={s.h2}>
            <LocalText en="Questions, answered." km="សំណួរទាំងអស់ មានចម្លើយ។" />
          </h2>
          <p className={s.lead}>
            <LocalText
              en="Short answers about RayuCode, its prices, models and install."
              km="ចម្លើយខ្លីៗអំពី រាយុកូដ តម្លៃ ម៉ូដែល និងការដំឡើង។"
            />
          </p>
        </div>

        <div className={s.faqList}>
          {entries.map((entry) => {
            const km = kmById.get(entry.id)
            const [first, ...rest] = entry.answer
            const [firstKm, ...restKm] = km?.answer ?? entry.answer
            return (
              <details className={s.faqItem} key={entry.id}>
                <summary>
                  <LocalText en={entry.question} km={km?.question ?? entry.question} />
                </summary>
                <div className={s.faqBody}>
                  <p>
                    <LocalText en={marked(first)} km={marked(firstKm ?? first)} />
                  </p>
                  {entry.commands ? (
                    <LocalText
                      en={<FaqCommands commands={entry.commands} />}
                      km={<FaqCommands commands={km?.commands ?? entry.commands} />}
                    />
                  ) : null}
                  {rest.map((paragraph, index) => (
                    <p key={paragraph}>
                      <LocalText
                        en={marked(paragraph)}
                        km={marked(restKm[index] ?? paragraph)}
                      />
                    </p>
                  ))}
                </div>
              </details>
            )
          })}
        </div>

        <div className={s.footRow}>
          <span />
          <Link className={s.link} href="/faq">
            <LocalText en="All questions" km="សំណួរទាំងអស់" />
          </Link>
        </div>
      </div>
    </section>
  )
}
