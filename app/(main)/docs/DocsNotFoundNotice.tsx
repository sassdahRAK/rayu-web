'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRelayLang } from '../components/relayLang'
import { DocsSearchTrigger } from './DocsSearch'
import s from './docs.module.css'

function readablePath(pathname: string | null): string {
  if (!pathname) return '/docs'
  try {
    return decodeURI(pathname)
  } catch {
    return pathname
  }
}

/** Docs-scoped 404 body: names the requested path and offers the three next steps. */
export default function DocsNotFoundNotice() {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const pathname = usePathname()

  return (
    <div className={s.notFound}>
      <div className={s.stateTrace} aria-hidden="true">
        <span className={s.stateNode} />
        <span className={s.stateLine} />
      </div>
      <div className={s.stateBody}>
        <p className={s.lede}>
          {km ? (
            <>
              គ្មានទំព័រនៅ <code>{readablePath(pathname)}</code> ទេ។ វាប្រហែលជាបានផ្លាស់ទី
              ឬតំណនេះលែងមានសុពលភាព។ ស្វែងរកក្នុងឯកសារ រកមើលពីទំព័រដើមឯកសារ ឬសួរ Rayu។
            </>
          ) : (
            <>
              No page at <code>{readablePath(pathname)}</code>. It may have moved, or the
              link may be out of date. Search the docs, browse from the docs home, or ask
              Rayu.
            </>
          )}
        </p>
        <div className={s.stateSearch}><DocsSearchTrigger /></div>
        <div className={s.startRow}>
          <Link href="/docs" className={s.btnPrimary}>{km ? 'ទំព័រដើមឯកសារ' : 'Docs home'}</Link>
          <Link href="/chatbot" className={s.btnSecondary}>{km ? 'សួរ Rayu' : 'Ask Rayu'}</Link>
        </div>
      </div>
    </div>
  )
}
