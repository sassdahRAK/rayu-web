'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import SiteNav from '../components/SiteNav'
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

export default function DocsError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const pathname = usePathname()
  const slug = slugFromPathname(pathname)
  const docUrl = slug ? githubDocFileUrl(slug) : githubDocsRepoUrl()

  return (
    <>
      <SiteNav />
      <main className={s.single} style={{ paddingTop: '96px', paddingBottom: '64px' }}>
        <header className={s.pageHead}>
          <h1 className={s.pageTitle}>
            {slug ? 'Couldn’t load this document' : 'Couldn’t load documentation'}
          </h1>
          <p className={s.lede}>
            Please try again, or read it directly in our GitHub repository.
          </p>
        </header>
        <div className={s.startRow}>
          <a
            href={docUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hbtn hbtn-primary"
          >
            Read on GitHub
          </a>
          <button type="button" onClick={() => reset()} className="hbtn hbtn-white">
            Try again
          </button>
          {slug && (
            <Link href="/docs" className="hbtn hbtn-white">
              Docs home
            </Link>
          )}
        </div>
      </main>
    </>
  )
}
