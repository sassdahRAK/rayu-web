'use client'

import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import s from './docs.module.css'

interface PagerLink {
  slug: string
  title: string
  titleKm: string
}

/** Previous / next article links, localized from the shared EN/KM choice. */
export default function DocsPager({ prev, next }: { prev?: PagerLink; next?: PagerLink }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'

  return (
    <nav
      className={`${s.pager} ${s.pagerInGrid}`}
      aria-label={km ? 'មុន និងបន្ទាប់' : 'Previous and next'}
      lang={km ? 'km' : undefined}
    >
      {prev && (
        <Link href={`/docs/${prev.slug}`} className={s.pagerLink} rel="prev">
          <ChevronLeft size={18} strokeWidth={2} className={s.pagerArrow} aria-hidden="true" />
          <span className={s.pagerText}>
            <span className={s.pagerDir}>{km ? 'មុន' : 'Previous'}</span>
            <span className={s.pagerTitle}>{km ? prev.titleKm : prev.title}</span>
          </span>
        </Link>
      )}
      {next && (
        <Link href={`/docs/${next.slug}`} className={`${s.pagerLink} ${s.pagerNext}`} rel="next">
          <ChevronRight size={18} strokeWidth={2} className={s.pagerArrow} aria-hidden="true" />
          <span className={s.pagerText}>
            <span className={s.pagerDir}>{km ? 'បន្ទាប់' : 'Next'}</span>
            <span className={s.pagerTitle}>{km ? next.titleKm : next.title}</span>
          </span>
        </Link>
      )}
    </nav>
  )
}
