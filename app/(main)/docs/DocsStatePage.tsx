'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRelayLang } from '../components/relayLang'
import { githubDocFileUrl, githubDocsRepoUrl } from './docText'
import s from './docs.module.css'

function slugFromPathname(pathname: string | null): string | undefined {
  if (!pathname) return undefined
  const match = /^\/docs\/([^/]+)\/?$/.exec(pathname)
  if (!match) return undefined
  try {
    return decodeURIComponent(match[1])
  } catch {
    return match[1]
  }
}

/** Shared error boundary view for `/docs` and `/docs/[slug]` (inside the docs shell). */
export default function DocsErrorState({ onRetry }: { onRetry: () => void }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const pathname = usePathname()
  const slug = slugFromPathname(pathname)
  const title = slug
    ? km ? 'មិនអាចផ្ទុកឯកសារនេះបានទេ' : 'Couldn’t load this document'
    : km ? 'មិនអាចផ្ទុកឯកសារបានទេ' : 'Couldn’t load documentation'
  const target = slug ? githubDocFileUrl(slug) : githubDocsRepoUrl()

  return (
    <main className={`${s.single} ${s.statePage}`}>
      <div className={s.stateTrace} aria-hidden="true">
        <span className={s.stateNode} />
        <span className={s.stateLine} />
      </div>
      <div className={s.stateBody}>
        <h1 className={s.pageTitle}>{title}</h1>
        <p className={s.lede}>
          {km ? (
            <>
              សូមព្យាយាមម្តងទៀត ឬអាន{slug ? 'ទំព័រនេះ' : 'ឯកសារ'}ដោយផ្ទាល់ក្នុងឃ្លាំង GitHub។
            </>
          ) : (
            <>
              Please try again, or read {slug ? 'this page' : 'the documentation'} directly
              in the GitHub repository.
            </>
          )}
        </p>
        <div className={s.startRow}>
          <a href={target} target="_blank" rel="noopener noreferrer" className={s.btnPrimary}>
            {km ? 'អាននៅលើ GitHub' : 'Read on GitHub'}
          </a>
          <button type="button" onClick={onRetry} className={s.btnSecondary}>
            {km ? 'ព្យាយាមម្តងទៀត' : 'Try again'}
          </button>
          {slug && <Link href="/docs" className={s.btnSecondary}>{km ? 'ទំព័រដើមឯកសារ' : 'Docs home'}</Link>}
        </div>
      </div>
    </main>
  )
}
