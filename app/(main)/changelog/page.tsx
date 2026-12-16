import React from 'react'
import Glyph from '../_home/Glyph'
import DocsRenderer from '../docs/DocsRenderer'
import { githubDocFileUrl } from '../docs/docText'
import s from '../docs/docs.module.css'
import { getChangelogMarkdown, isDocsBuildPhase } from '@/lib/docsSource'

export const revalidate = 300

export default async function ChangelogPage() {
  const fetched = await getChangelogMarkdown()
  if (!fetched && !isDocsBuildPhase()) {
    throw new Error('RayuCode-Docs changelog unavailable while rendering /changelog')
  }
  const content =
    fetched ??
    `# Couldn't load changelog\nRead the changelog directly on [GitHub](${githubDocFileUrl('CHANGELOG')}).`

  return (
    <main className={s.single}>
      <header className={s.pageHead}>
        <span className="label"><Glyph kind="dots" />Changelog</span>
        <h1 className="d-lg">What&rsquo;s <em className="s">new</em> in Rayu Code</h1>
        <p className="lead">User-facing changes across Rayu CLI, Desktop, and the VS Code extension, newest first.</p>
      </header>
      <DocsRenderer content={content} variant="changelog" />
    </main>
  )
}
