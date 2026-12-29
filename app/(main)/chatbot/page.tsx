import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, BookOpen } from 'lucide-react'
import LocalText from '../components/LocalText'
import SupportChatThread from '../components/SupportChatThread'
import s from './chatbot.module.css'

export const metadata: Metadata = {
  title: 'Ask Rayu — RayuCode support',
  robots: { index: false, follow: true },
}

export default function ChatbotPage() {
  return (
    <div className={s.page}>
      <header className={s.head}>
        <span className={s.eyebrow}>
          <LocalText en="Support" km={<span lang="km">ជំនួយ</span>} />
        </span>
        <h1 className={s.title}>
          <LocalText en="Ask Rayu" km={<span lang="km">សួរ Rayu</span>} />
        </h1>
        <p className={s.lede}>
          <LocalText
            en="Answers about installing RayuCode, API keys, providers, models and plans — grounded in the official docs."
            km={
              <span lang="km">
                ចម្លើយអំពីការដំឡើង RayuCode កូនសោ API អ្នកផ្តល់សេវា ម៉ូដែល និងកញ្ចប់តម្លៃ — ផ្អែកលើឯកសារផ្លូវការ។
              </span>
            }
          />
        </p>
      </header>

      <div className={s.threadWrap}>
        <SupportChatThread variant="page" />
      </div>

      <p className={s.readMore}>
        <BookOpen size={15} strokeWidth={1.7} aria-hidden="true" />
        <span>
          <LocalText en="Prefer to read?" km={<span lang="km">ចូលចិត្តអានជាងមែនទេ?</span>} />{' '}
          <Link href="/docs">
            <LocalText en="Browse the documentation" km={<span lang="km">រកមើលឯកសារ</span>} />
            <ArrowUpRight size={13} strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </span>
      </p>
    </div>
  )
}
