import type { ReactNode } from 'react'
import Link from 'next/link'
import JsonLd from '@/components/JsonLd'
import { faqEntries, faqPlainText } from '@/lib/faq'
import { pageMetadata } from '@/lib/pageMetadata'
import { loadPublicFacts } from '@/lib/publicFacts'
import { LINKS } from '@/lib/site'
import { getFaqSchema } from '@/lib/structured-data'
import LocalText from '../components/LocalText'
import FaqAnswers from './FaqAnswers'
import FaqIssues from './FaqIssues'
import { faqEntriesKm } from './faqKhmer'
import s from './faq.module.css'

export const revalidate = 300

export const metadata = pageMetadata({
  title: 'Questions and answers',
  description:
    'What RayuCode is, what it costs, which AI models and computers it works with, how it supports Khmer, how to pay with KHQR, and how it differs from other coding agents.',
  path: '/faq',
})

const K = (node: ReactNode) => <span lang="km">{node}</span>

export default async function FaqPage() {
  const facts = await loadPublicFacts()
  const entries = faqEntries(facts)
  const entriesKm = faqEntriesKm(facts)
  return (
    <main className={s.page} id="faq-top">
      <JsonLd schema={getFaqSchema(entries.map((entry) => ({ question: entry.question, text: faqPlainText(entry) })))} />
      <div className="c">
        <header className={s.head}>
          <h1 className={s.title}>
            <LocalText
              en={<>Questions people ask about RayuCode</>}
              km={K('សំណួរដែលមនុស្សសួរអំពី RayuCode')}
            />
          </h1>
          <p className={s.lead}>
            <LocalText
              en={
                <>
                  Short answers. The <Link className={s.link} href="/docs">docs</Link> have the long ones, and{' '}
                  <a className={s.link} href={LINKS.support}>support on Telegram</a> answers the rest.
                </>
              }
              km={K(
                <>
                  ចម្លើយខ្លីៗ។ <Link className={s.link} href="/docs">ឯកសារ</Link> មានចម្លើយលម្អិត ហើយ{' '}
                  <a className={s.link} href={LINKS.support}>ជំនួយតាម Telegram</a> ឆ្លើយសំណួរដែលនៅសល់។
                </>,
              )}
            />
          </p>
        </header>

        <FaqIssues />

        <FaqAnswers entriesEn={entries} entriesKm={entriesKm} />
      </div>
    </main>
  )
}
