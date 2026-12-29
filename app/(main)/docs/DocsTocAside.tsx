'use client'

import { useRelayLang } from '../components/relayLang'
import type { Heading } from './docText'
import CopyPage from './CopyPage'
import DocsToc from './DocsToc'
import s from './docs.module.css'

/** Right-hand rail: the localized "On this page" TOC and its copy button. */
export default function DocsTocAside({
  items,
  content,
  contentKm,
}: {
  items: Heading[]
  content: string
  contentKm?: string
}) {
  const [lang] = useRelayLang()
  const km = lang === 'km'

  return (
    <aside className={s.toc} aria-label={km ? 'នៅលើទំព័រនេះ' : 'On this page'} lang={km ? 'km' : undefined}>
      {items.length > 1 && <DocsToc items={items} />}
      {content && (
        <div className={s.tocCopy}>
          <CopyPage markdown={content} markdownKm={contentKm} compact />
        </div>
      )}
    </aside>
  )
}
