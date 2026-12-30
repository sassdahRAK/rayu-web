'use client'

import Link from 'next/link'
import { BookOpen } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import { docGroupKm, docTitleKm, type NavGroup } from './docsNav'
import { stripTitleKhan } from './docText'
import { ICONS } from './docIcons'
import s from './docs.module.css'

/** Sidebar and mobile-drawer navigation list, localized from the shared EN/KM choice. */
export default function DocsNavList({ nav, activeSlug }: { nav: NavGroup[]; activeSlug: string }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'

  return (
    <>
      <Link href="/docs" className={s.navLink} aria-current={activeSlug === '' ? 'page' : undefined}>
        <BookOpen size={16} strokeWidth={1.6} aria-hidden="true" />
        <span>{km ? 'ឯកសារ' : 'Documentation'}</span>
      </Link>
      {nav.map((g) => (
        <div key={g.label} className={s.navGroup}>
          <div className={s.groupLabel}>{km ? stripTitleKhan(docGroupKm(g.label)) : g.label}</div>
          <ul className={s.navList}>
            {g.items.map((item) => {
              const Icon = ICONS[item.icon]
              return (
                <li key={item.slug}>
                  <Link
                    href={`/docs/${item.slug}`}
                    className={s.navLink}
                    aria-current={item.slug === activeSlug ? 'page' : undefined}
                  >
                    <Icon size={16} strokeWidth={1.6} aria-hidden="true" />
                    <span>{km ? stripTitleKhan(docTitleKm(item.slug, item.title)) : item.title}</span>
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
