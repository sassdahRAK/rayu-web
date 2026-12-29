'use client'

import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { Check, Copy } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import { FAQ_ISSUES, issuePrompt, type FaqIssue } from './faqIssuesData'
import s from './faqIssues.module.css'

const LEAD = {
  en: 'Real problems and the checks that usually fix them. Read an issue, then copy it for your AI assistant to diagnose with you.',
  km: 'បញ្ហាពិតដែលអ្នកប្រើជួបញឹកញាប់ ជាមួយការត្រួតពិនិត្យដែលជាធម្មតាដោះស្រាយបាន។ អានបញ្ហា រួចចម្លងវាសម្រាប់ជំនួយការ AI ដើម្បីវិភាគជាមួយអ្នក។',
} as const

const COPY = {
  en: { heading: 'Common issues', copy: 'Copy for AI', copied: 'Copied', docs: 'Docs:', failed: 'Couldn’t copy automatically. Please try again.' },
  km: { heading: 'បញ្ហាទូទៅ', copy: 'ចម្លងសម្រាប់ AI', copied: 'ចម្លងរួចហើយ', docs: 'ឯកសារ៖', failed: 'មិនអាចចម្លងដោយស្វ័យប្រវត្តិបានទេ។ សូមព្យាយាមម្តងទៀត។' },
} as const

/** Renders inline `code` spans; `lang` keeps commands in the mono face inside Khmer text. */
function marked(text: string): ReactNode[] {
  return text.split(/(`[^`]+`)/g).map((part, i) => {
    if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} lang="en">
          {part.slice(1, -1)}
        </code>
      )
    }
    return <Fragment key={i}>{part}</Fragment>
  })
}

/** Clipboard write with a last-resort fallback for insecure contexts. */
async function writeClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Permission denied or insecure context: try the textarea fallback below.
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '-1000px'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}

/**
 * Common RayuCode issues with a Copy for AI action on every issue. Copying
 * puts a self-contained prompt (issue, checks, docs URL, environment
 * checklist) on the clipboard; the button shows "Copied" for two seconds and
 * a polite status region announces it.
 */
export default function FaqIssues() {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const issues = km ? FAQ_ISSUES.km : FAQ_ISSUES.en
  const text = km ? COPY.km : COPY.en
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  const copyIssue = useCallback(
    async (issue: FaqIssue) => {
      const ok = await writeClipboard(issuePrompt(issue, km ? 'km' : 'en'))
      if (!ok) {
        setCopiedId(null)
        setNotice(text.failed)
        return
      }
      setNotice('')
      setCopiedId(issue.id)
      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => setCopiedId(null), 2000)
    },
    [km, text.failed],
  )

  const status = notice
    ? notice
    : copiedId
      ? (() => {
          const current = issues.find((issue) => issue.id === copiedId)
          if (!current) return ''
          return km
            ? `បានចម្លងអត្ថបទសម្រាប់ AI អំពីបញ្ហា៖ ${current.title}`
            : `Copied the prompt for AI: ${current.title}`
        })()
      : ''

  return (
    <section className={s.issues} aria-labelledby="common-issues-title">
      <header className={s.issuesHead}>
        <h2 id="common-issues-title" className={s.issuesTitle} lang={km ? 'km' : undefined}>
          {text.heading}
        </h2>
        <p className={s.issuesLead} lang={km ? 'km' : undefined}>
          {LEAD[km ? 'km' : 'en']}
        </p>
      </header>

      <div className={s.issueList}>
        {issues.map((issue) => {
          const isCopied = copiedId === issue.id
          return (
            <article key={issue.id} id={issue.id} tabIndex={-1} className={s.issue} aria-labelledby={`${issue.id}-title`}>
              <div className={s.issueHead}>
                <h3 id={`${issue.id}-title`} className={s.issueTitle} lang={km ? 'km' : undefined}>
                  {issue.title}
                </h3>
                <button
                  type="button"
                  className={s.copyBtn}
                  data-copied={isCopied ? 'true' : undefined}
                  aria-describedby={`${issue.id}-title`}
                  onClick={() => void copyIssue(issue)}
                >
                  {isCopied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                  <span lang={km ? 'km' : undefined}>{isCopied ? text.copied : text.copy}</span>
                </button>
              </div>
              <p className={s.symptom} lang={km ? 'km' : undefined}>
                {marked(issue.symptom)}
              </p>
              <ol className={s.steps} lang={km ? 'km' : undefined}>
                {issue.steps.map((step, i) => (
                  <li key={i}>{marked(step)}</li>
                ))}
              </ol>
              <p className={s.issueDocs} lang={km ? 'km' : undefined}>
                <span className={s.docsLabel}>{text.docs}</span>
                {issue.docs.map((doc, i) => (
                  <Fragment key={doc.href}>
                    {i > 0 && (
                      <span className={s.dot} aria-hidden="true">
                        ·
                      </span>
                    )}
                    {doc.href.startsWith('/') ? (
                      <Link className={s.docLink} href={doc.href} lang={km ? 'km' : undefined}>
                        {doc.label}
                      </Link>
                    ) : (
                      <a className={s.docLink} href={doc.href} lang={km ? 'km' : undefined}>
                        {doc.label}
                      </a>
                    )}
                  </Fragment>
                ))}
              </p>
            </article>
          )
        })}
      </div>

      <p className="sr-only" role="status" aria-live="polite" lang={km ? 'km' : undefined}>
        {status}
      </p>
    </section>
  )
}
