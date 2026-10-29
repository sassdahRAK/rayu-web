'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import s from './docs.module.css'

/** Copies the page's markdown, for pasting into an AI chat or an issue. */
export default function CopyPage({ markdown, compact = false }: { markdown: string; compact?: boolean }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(markdown)
      setDone(true)
      setTimeout(() => setDone(false), 1600)
    } catch {
      /* clipboard unavailable */
    }
  }
  const Icon = done ? Check : Copy
  return (
    <button type="button" onClick={copy} className={compact ? s.copyLink : s.copyPage} aria-live="polite">
      <Icon size={compact ? 14 : 15} strokeWidth={1.75} aria-hidden="true" />
      {done ? 'Copied' : 'Copy page'}
    </button>
  )
}
