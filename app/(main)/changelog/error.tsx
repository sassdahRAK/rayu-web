'use client'

import React from 'react'
import { githubDocFileUrl } from '../docs/docText'
import LocalText from '../components/LocalText'
import s from './changelog.module.css'

const K = (node: React.ReactNode) => <span lang="km">{node}</span>

export default function ChangelogError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <main className={s.page}>
      <div className="c">
        <header className={s.head}>
          <h1 className={s.title}>
            <LocalText
              en={<>Couldn&rsquo;t load changelog</>}
              km={K('មិនអាចផ្ទុកបញ្ជីផ្លាស់ប្តូរបានទេ')}
            />
          </h1>
          <p className={s.lead}>
            <LocalText
              en={<>Please try again, or read it directly in our GitHub repository.</>}
              km={K('សូមព្យាយាមម្តងទៀត ឬអានវាដោយផ្ទាល់នៅក្នុងឃ្លាំង GitHub របស់យើង។')}
            />
          </p>
        </header>
        <div className={s.notice}>
          <div className={s.noticeActions}>
            <a
              href={githubDocFileUrl('CHANGELOG')}
              target="_blank"
              rel="noopener noreferrer"
              className="hbtn hbtn-primary"
            >
              <LocalText en="Read on GitHub" km={K('អាននៅលើ GitHub')} />
            </a>
            <button type="button" onClick={() => reset()} className="hbtn hbtn-white">
              <LocalText en="Try again" km={K('ព្យាយាមម្តងទៀត')} />
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
