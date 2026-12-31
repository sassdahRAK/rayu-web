'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import type { FaqEntry } from '@/lib/faq'
import { useRelayLang } from '../components/relayLang'
import FaqCommands from './FaqCommands'
import FaqIndex from './FaqIndex'
import s from './faq.module.css'

/** The two marks an answer can have: `code` and [links](/plans). */
function marked(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    if (part.startsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (!link) return part
    const [, label, href] = link
    return href.startsWith('/') ? (
      <Link key={i} className={s.link} href={href}>{label}</Link>
    ) : (
      <a key={i} className={s.link} href={href}>{label}</a>
    )
  })
}

/**
 * The question list. Each answer is a native `<details>` card with the same
 * open/close treatment as the home FAQ (grid 0fr→1fr, rotating chevron,
 * accent left edge); every card starts open so the page reads and indexes
 * without a click, and the sticky index can still collapse targets.
 */
export default function FaqAnswers({
  entriesEn,
  entriesKm,
}: {
  entriesEn: FaqEntry[]
  entriesKm: FaqEntry[]
}) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const entries = km && entriesKm.length > 0 ? entriesKm : entriesEn

  return (
    <div className={s.layout}>
      <FaqIndex entries={entries.map(({ id, question }) => ({ id, question }))} />

      <div className={s.answers}>
        {entries.map(({ id, question, answer: [first, ...rest], commands }) => (
          <details key={id} id={id} open tabIndex={-1} className={s.faqItem}>
            <summary className={s.faqSummary}>
              <h2 id={`${id}-title`} className={s.faqQuestion}>
                <span lang={km ? 'km' : undefined}>{question}</span>
                <ChevronDown className={s.faqChevron} size={18} strokeWidth={2} aria-hidden="true" />
              </h2>
            </summary>
            <div className={s.faqBodyWrap}>
              <div className={s.faqBodyClip}>
                <div className={s.faqBody}>
                  <p lang={km ? 'km' : undefined}>{marked(first)}</p>
                  {commands && <FaqCommands commands={commands} />}
                  {rest.map((paragraph) => (
                    <p key={paragraph} lang={km ? 'km' : undefined}>{marked(paragraph)}</p>
                  ))}
                </div>
              </div>
            </div>
          </details>
        ))}
        <p className={s.backTop}>
          <a href="#faq-top" lang={km ? 'km' : undefined}>
            {km ? 'ត្រឡប់ទៅខាងលើ' : 'Back to top'}
          </a>
        </p>
      </div>
    </div>
  )
}
