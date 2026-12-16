'use client'

import React from 'react'
import { githubDocFileUrl } from '../docs/docText'
import s from '../docs/docs.module.css'

export default function ChangelogError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <main className={s.single} style={{ paddingTop: '96px', paddingBottom: '64px' }}>
      <header className={s.pageHead}>
        <h1 className={s.pageTitle}>Couldn’t load changelog</h1>
        <p className={s.lede}>
          Please try again, or read it directly in our GitHub repository.
        </p>
      </header>
      <div className={s.startRow}>
        <a
          href={githubDocFileUrl('CHANGELOG')}
          target="_blank"
          rel="noopener noreferrer"
          className="hbtn hbtn-primary"
        >
          Read on GitHub
        </a>
        <button type="button" onClick={() => reset()} className="hbtn hbtn-white">
          Try again
        </button>
      </div>
    </main>
  )
}
