'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import s from './docs.module.css'

/** Copies the page's markdown, for pasting into an AI chat or an issue. */
export default function CopyPage({
  markdown,
  markdownKm,
  compact = false,
}: {
  markdown: string
  markdownKm?: string
  compact?: boolean
}) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [done, setDone] = useState(false)
  const source = km && markdownKm ? markdownKm : markdown
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(source)
      setDone(true)
      setTimeout(() => setDone(false), 1600)
    } catch {
      /* clipboard unavailable */
    }
  }
  const Icon = done ? Check : Copy
  return (
    <button
      type="button"
      onClick={copy}
      className={compact ? s.copyLink : s.copyPage}
      aria-live="polite"
      lang={km ? 'km' : undefined}
    >
      <Icon size={compact ? 14 : 15} strokeWidth={1.75} aria-hidden="true" />
      {done ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លងទំព័រ' : 'Copy page'}
    </button>
  )
}
