'use client'

import { useEffect, useRef, useState } from 'react'
import { useRelayLang } from '../../components/relayLang'
import s from './CopyPath.module.css'

type Props = {
  /** Exact text placed on the clipboard. */
  value: string
  /** Optional shorter label shown in the row. */
  display?: string
  /** Short accessible description, e.g. "file path brand/Fox.svg". */
  name: string
  /** Khmer accessible description, when it differs from `name`. */
  nameKm?: string
  tone?: 'paper' | 'stage'
}

/** Copies a real file path or CSS stack and confirms it inline. */
export default function CopyPath({ value, display, name, nameKm, tone = 'paper' }: Props) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const label = km ? (nameKm ?? name) : name

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current)
  }, [])

  async function copy() {
    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value)
        ok = true
      }
    } catch { ok = false }
    if (!ok) {
      try {
        const area = document.createElement('textarea')
        area.value = value
        area.setAttribute('readonly', '')
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        ok = document.execCommand('copy')
        area.remove()
      } catch { ok = false }
    }
    setCopied(ok)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 2000)
  }

  return (
    <span className={s.row} data-tone={tone}>
      <code className={s.code}>{display ?? value}</code>
      <button
        type="button"
        className={s.btn}
        onClick={copy}
        lang={km ? 'km' : 'en'}
        aria-label={
          km
            ? copied
              ? `${label} ត្រូវបានចម្លង`
              : `ចម្លង ${label}`
            : copied
              ? `${name} copied`
              : `Copy ${name}`
        }
      >
        {km ? (copied ? 'បានចម្លង' : 'ចម្លង') : copied ? 'Copied' : 'Copy'}
      </button>
      <span className={s.status} role="status" aria-live="polite">
        {copied ? (km ? 'បានចម្លងរួចរាល់' : 'Copied to clipboard') : ''}
      </span>
    </span>
  )
}
