'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import s from './product.module.css'

/**
 * Clipboard control shared by every product command bar.
 *
 * Writes the text, swaps its label to "Copied" for 1.5 seconds and announces
 * the result in a polite live region. When the clipboard is denied it selects
 * the matching command text and explains how to copy it by hand.
 */
export function CopyButton({
  text,
  label,
  labelKm,
  targetId,
}: {
  text: string
  label: string
  labelKm?: string
  targetId?: string
}) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const shownLabel = km && labelKm ? labelKm : label
  const [copied, setCopied] = useState(false)
  const [notice, setNotice] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const copy = useCallback(async () => {
    let ok = false
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text)
        ok = true
      }
    } catch {
      ok = false
    }
    if (!ok) {
      if (targetId) {
        try {
          const node = document.getElementById(targetId)
          if (node) {
            const range = document.createRange()
            range.selectNodeContents(node)
            const selection = window.getSelection()
            selection?.removeAllRanges()
            selection?.addRange(range)
          }
        } catch {
          // Selection is a convenience; the message still explains what to copy.
        }
      }
      setCopied(false)
      setNotice(
        km
          ? 'មិនអាចចម្លងដោយស្វ័យប្រវត្តិបានទេ។ អត្ថបទត្រូវបានជ្រើសរើសរួចហើយ — សូមចម្លងវាដោយដៃ។'
          : 'Couldn’t copy automatically. The text is selected — copy it manually.',
      )
      return
    }
    setNotice('')
    setCopied(true)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 1500)
  }, [text, targetId, km])

  return (
    <span className={s.copyWrap}>
      <button type="button" className={s.copyBtn} onClick={copy} data-copied={copied ? 'true' : undefined}>
        {copied ? (
          <Check size={15} strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <Copy size={15} strokeWidth={1.8} aria-hidden="true" />
        )}
        <span>{copied ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}</span>
        <span className={s.srOnly}>{shownLabel}</span>
      </button>
      <span className={notice ? s.copyNotice : s.srOnly} role="status" aria-live="polite">
        {copied
          ? km
            ? `${shownLabel} ត្រូវបានចម្លង។`
            : `${shownLabel} copied.`
          : notice}
      </span>
    </span>
  )
}
