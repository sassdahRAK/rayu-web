'use client'

import { ChevronDown } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import type { NavGroup } from './docsNav'
import DocsNavList from './DocsNavList'
import s from './docs.module.css'

/** Mobile docs navigation disclosure, localized from the shared EN/KM choice. */
export default function DocsMobileNav({ nav, activeSlug }: { nav: NavGroup[]; activeSlug: string }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'

  return (
    <details className={s.mobileNav} lang={km ? 'km' : undefined}>
      <summary>
        <span className={s.mobileTitle}>{km ? 'ម៉ឺនុយឯកសារ' : 'Documentation menu'}</span>
        <ChevronDown size={16} className={s.chev} aria-hidden="true" />
      </summary>
      <div className={s.mobileSheet}>
        <nav aria-label={km ? 'ទំព័រឯកសារ' : 'Docs pages'}>
          <DocsNavList nav={nav} activeSlug={activeSlug} />
        </nav>
      </div>
    </details>
  )
}
