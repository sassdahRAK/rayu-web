'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, Copy } from 'lucide-react'
import { buildModelApiSnippets, MODEL_API_BASE_URL, type SnippetLang } from '@/lib/modelApiSnippets'
import { useRelayLang } from './relayLang'
import s from '../models/models.module.css'

/**
 * A model id rendered as a real copy button. Clicking copies the raw id and
 * shows "Copied" for ~1.2s. Next.js server-renders client components, so the
 * id text stays in the HTML for crawlers.
 */
export function ModelIdCopy({ id, className = '' }: { id: string; className?: string }) {
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(id)
      setCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1200)
    } catch {
      setCopied(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className={`${s.idCopy}${className ? ` ${className}` : ''}`}
        onClick={() => void copy()}
        aria-label={km ? `ចម្លង ID ម៉ូដែល ${id}` : `Copy model id ${id}`}
        title={km ? 'ចម្លង ID ម៉ូដែល' : 'Copy model id'}
      >
        {copied ? (<><Check aria-hidden="true" size={12} />{km ? 'បានចម្លង' : 'Copied'}</>) : id}
      </button>
      <span aria-live="polite" className="sr-only">{copied ? (km ? 'បានចម្លង ID ម៉ូដែល' : 'Model id copied') : ''}</span>
    </>
  )
}

/**
 * Copy button for a whole shell command such as `/model <id>`, used in the
 * "Use it in Rayu Code" panel on the model detail page.
 */
export function CommandCopy({ command, label = 'Copy command' }: { command: string; label?: string }) {
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const copyLabel = km ? 'ចម្លងពាក្យបញ្ជា' : label
  const copiedLabel = km ? 'បានចម្លងពាក្យបញ្ជា' : 'Command copied'

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(command)
      setCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1200)
    } catch {
      setCopied(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className={s.cmdCopy}
        onClick={() => void copy()}
        aria-label={copied ? copiedLabel : copyLabel}
      >
        {copied ? <Check aria-hidden="true" size={14} /> : <Copy aria-hidden="true" size={13} />}
        {copied ? (km ? 'បានចម្លង' : 'Copied') : (km ? 'ចម្លង' : 'Copy')}
      </button>
      <span aria-live="polite" className="sr-only">{copied ? copiedLabel : ''}</span>
    </>
  )
}

/**
 * A model's request example in Python, Node.js and cURL with a copy button.
 * The snippets themselves come from lib/modelApiSnippets so this surface and
 * the docs cannot drift on the base URL, auth header or model id.
 */
export default function ModelApiExample({
  modelId,
  defaultLang = 'python',
}: {
  modelId: string
  defaultLang?: SnippetLang
}) {
  const snippets = useMemo(() => buildModelApiSnippets(modelId), [modelId])
  const [lang, setLang] = useState<SnippetLang>(defaultLang)
  const [uiLang] = useRelayLang()
  const km = uiLang === 'km'
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  // Guard the requested language against a model change that drops it.
  const active = snippets.find((snippet) => snippet.lang === lang) ?? snippets[0]
  const baseId = `api-example-${modelId.replace(/[^A-Za-z0-9_-]/g, '-')}`

  // Roving tabindex (only the selected tab is in the tab order), so the other
  // tabs MUST be reachable with the arrow keys — without this, Node.js and cURL
  // would be unreachable for keyboard users.
  function onTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (delta === 0) return
    event.preventDefault()
    const next = (index + delta + snippets.length) % snippets.length
    setLang(snippets[next].lang)
    setCopied(false)
    const tabs = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    tabs?.[next]?.focus()
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(active.code)
      setCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className={s.ex}>
      <div className={s.exHead}>
        <div className={s.exTabs} role="tablist" aria-label={km ? 'ភាសាសំណើ API' : 'API request language'}>
          {snippets.map((snippet, index) => {
            const selected = snippet.lang === active.lang
            return (
              <button
                key={snippet.lang}
                type="button"
                role="tab"
                id={`${baseId}-tab-${snippet.lang}`}
                aria-selected={selected}
                aria-controls={`${baseId}-panel`}
                tabIndex={selected ? 0 : -1}
                className={s.exTab}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                onClick={() => {
                  setLang(snippet.lang)
                  setCopied(false)
                }}
              >
                {snippet.label}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          className={s.exCopy}
          onClick={() => void copy()}
          aria-label={km ? `ចម្លងឧទាហរណ៍ ${active.label}` : `Copy ${active.label} example`}
        >
          {copied ? <Check aria-hidden="true" size={14} /> : <Copy aria-hidden="true" size={14} />}
          {copied ? (km ? 'បានចម្លង' : 'Copied') : (km ? 'ចម្លង' : 'Copy')}
        </button>
      </div>
      <div role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-tab-${active.lang}`}>
        <pre className={s.exPre}><code>{active.code}</code></pre>
      </div>
      <div className={s.exFoot}>
        <span>{km ? 'កូនសោ៖' : 'Key:'} <code>RAYU_API_KEY</code> · {km ? 'ម៉ូដែល៖' : 'Model:'} <ModelIdCopy id={modelId} className={s.exId} /> · {km ? 'គោល៖' : 'Base:'} <code>{MODEL_API_BASE_URL}/v1</code></span>
        <Link href="/dashboard/api-keys">{km ? 'បង្កើតកូនសោ API' : 'Create an API key'}</Link>
      </div>
      <span aria-live="polite" className="sr-only">{copied ? (km ? `បានចម្លងឧទាហរណ៍ ${active.label}` : `${active.label} example copied`) : ''}</span>
    </div>
  )
}
