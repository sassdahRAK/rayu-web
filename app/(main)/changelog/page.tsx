import type { ReactNode } from 'react'
import ChangelogView from './ChangelogView'
import { CHANGELOG_KM } from './changelogKm'
import { parseChangelog } from './parseChangelog'
import { githubDocFileUrl } from '../docs/docText'
import { getChangelogMarkdown, isDocsBuildPhase } from '@/lib/docsSource'
import LocalText from '../components/LocalText'
import s from './changelog.module.css'

export const revalidate = 300

const K = (node: ReactNode) => <span lang="km">{node}</span>

export default async function ChangelogPage() {
  const fetched = await getChangelogMarkdown()
  if (!fetched && !isDocsBuildPhase()) {
    throw new Error('RayuCode-Docs changelog unavailable while rendering /changelog')
  }
  const releases = fetched
    ? parseChangelog(fetched).map((release) => ({
        ...release,
        markdownKm: CHANGELOG_KM[release.version],
      }))
    : []
  const githubUrl = githubDocFileUrl('CHANGELOG')

  return (
    <main className={s.page} id="changelog-top">
      <div className="c">
        <header className={s.head}>
          <h1 className={s.title}>
            <LocalText
              en={<>What&rsquo;s new in Rayu Code</>}
              km={K('អ្វីដែលថ្មីនៅក្នុង Rayu Code')}
            />
          </h1>
          <p className={s.lead}>
            <LocalText
              en={
                <>
                  User-facing changes across Rayu CLI, Desktop, and the VS Code extension, newest first.
                </>
              }
              km={K(
                'ការផ្លាស់ប្តូរសម្រាប់អ្នកប្រើប្រាស់នៅទូទាំង Rayu CLI, Desktop និងផ្នែកបន្ថែម VS Code ដោយបង្ហាញថ្មីបំផុតមុន។',
              )}
            />
          </p>
        </header>

        {!fetched ? (
          <div className={s.notice}>
            <h2 className={s.noticeTitle}>
              <LocalText
                en={<>Couldn&rsquo;t load changelog</>}
                km={K('មិនអាចផ្ទុកបញ្ជីផ្លាស់ប្តូរបានទេ')}
              />
            </h2>
            <p className={s.noticeBody}>
              <LocalText
                en={<>Please try again, or read it directly in our GitHub repository.</>}
                km={K('សូមព្យាយាមម្តងទៀត ឬអានវាដោយផ្ទាល់នៅក្នុងឃ្លាំង GitHub របស់យើង។')}
              />
            </p>
            <a className="hbtn hbtn-primary" href={githubUrl} target="_blank" rel="noopener noreferrer">
              <LocalText en="Read on GitHub" km={K('អាននៅលើ GitHub')} />
            </a>
          </div>
        ) : releases.length === 0 ? (
          <div className={s.notice}>
            <p className={s.noticeBody}>
              <LocalText
                en={
                  <>
                    No entries yet. Read the changelog on{' '}
                    <a className={s.link} href={githubUrl} target="_blank" rel="noopener noreferrer">
                      GitHub
                    </a>
                    .
                  </>
                }
                km={K(
                  <>
                    មិនទាន់មានធាតុនៅឡើយទេ។ អានបញ្ជីផ្លាស់ប្តូរនៅលើ{' '}
                    <a className={s.link} href={githubUrl} target="_blank" rel="noopener noreferrer">
                      GitHub
                    </a>
                    ។
                  </>,
                )}
              />
            </p>
          </div>
        ) : (
          <ChangelogView releases={releases} />
        )}
      </div>
    </main>
  )
}
