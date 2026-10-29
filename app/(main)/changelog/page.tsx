import React from 'react'
import fs from 'fs'
import path from 'path'
import Glyph from '../_home/Glyph'
import DocsRenderer from '../docs/DocsRenderer'
import s from '../docs/docs.module.css'

export default function ChangelogPage() {
  let content = ''
  const docsDir = path.join(process.cwd(), 'public/docs')
  const filePath = path.join(docsDir, 'CHANGELOG.md')

  if (fs.existsSync(filePath)) {
    content = fs.readFileSync(filePath, 'utf-8')
  } else {
    // Fallback to source dir if build pre-step hasn't run yet
    const srcChangelog = path.join(process.cwd(), '../rayu/CHANGELOG.md')
    if (fs.existsSync(srcChangelog)) {
      content = fs.readFileSync(srcChangelog, 'utf-8')
    } else {
      content = '# Changelog Not Found\nThe changelog file could not be loaded.'
    }
  }

  return (
    <main className={s.single}>
      <header className={s.pageHead}>
        <span className="label"><Glyph kind="dots" />Changelog</span>
        <h1 className="d-lg">What&rsquo;s <em className="s">new</em> in Rayu Code</h1>
        <p className="lead">User-facing changes to the CLI and the VS Code extension, newest first.</p>
      </header>
      <DocsRenderer content={content} variant="changelog" />
    </main>
  )
}
