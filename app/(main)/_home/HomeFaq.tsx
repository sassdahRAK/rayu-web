import type { ReactNode } from 'react'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import FaqCommands from '../faq/FaqCommands'
import LocalText from '../components/LocalText'
import type { FaqEntry } from '@/lib/faq'
import f from './HomeFaq.module.css'

/** The same marks an answer can have on /faq: `code` and [links](/plans). */
function marked(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\))/g).map((part, index) => {
    if (part.startsWith('`')) return <code key={index}>{part.slice(1, -1)}</code>
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (!link) return part
    const [, label, href] = link
    return href.startsWith('/') ? (
      <Link key={index} className={f.faqLink} href={href}>
        {label}
      </Link>
    ) : (
      <a key={index} className={f.faqLink} href={href} target="_blank" rel="noopener noreferrer">
        {label}
      </a>
    )
  })
}

/**
 * Section 10 — FAQ. Six native `<details>` whose answers come straight from
 * `faqEntries(live facts)` so prices and model names never drift from /faq.
 * The Khmer list is built from the same facts in `_home/data.ts`.
 *
 * Styling lives in HomeFaq.module.css (not sections.module.css). Answers open
 * with the CSS grid `0fr → 1fr` technique so height animates without JS, and
 * the reveal attributes feed HomeReveal's one-shot entrances.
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
    <section className={f.sec} id="faq" aria-labelledby="bh-faq-title">
      <div className="bh-wrap">
        <div className={f.head} data-hm-stagger>
          <h2 id="bh-faq-title" className={f.h2} data-hm="head">
            <LocalText en="Questions, answered." km="សំណួរទាំងអស់ មានចម្លើយ។" />
          </h2>
          <p className={f.lead} data-hm="lead">
            <LocalText
              en="Short answers about RayuCode, its prices, models and install."
              km="ចម្លើយខ្លីៗអំពី រាយុកូដ តម្លៃ ម៉ូដែល និងការដំឡើង។"
            />
          </p>
        </div>

        <div className={f.faqList} data-hm-stagger>
          {entries.map((entry) => {
            const km = kmById.get(entry.id)
            const [first, ...rest] = entry.answer
            const [firstKm, ...restKm] = km?.answer ?? entry.answer
            return (
              <details className={f.faqItem} key={entry.id} data-hm="card">
                <summary className={f.faqSummary}>
                  <span className={f.faqQuestion}>
                    <LocalText en={entry.question} km={km?.question ?? entry.question} />
                  </span>
                  <ChevronDown
                    className={f.faqChevron}
                    size={18}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </summary>
                <div className={f.faqBodyWrap}>
                  <div className={f.faqBodyClip}>
                    <div className={f.faqBody}>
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
                  </div>
                </div>
              </details>
            )
          })}
        </div>

        <div className={f.footRow} data-hm-stagger>
          <span className={f.footRule} data-hm="line" aria-hidden="true" />
          <Link className={f.link} href="/faq" data-hm="fade">
            <LocalText en="All questions" km="សំណួរទាំងអស់" />
          </Link>
        </div>
      </div>
    </section>
  )
}
