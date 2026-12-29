'use client'

import React, { useId, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import s from './docs.module.css'

export interface DocsCommandOption {
  label: string
  command: string
}

/**
 * A compact graphite command surface for the docs home: optional platform tabs
 * plus copy. Kept docs-only and passive outside the button/tab roles.
 */
export default function DocsCommand({
  options,
  label = 'Terminal',
}: {
  options: DocsCommandOption[]
  label?: string
}) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [active, setActive] = useState(0)
  const [copied, setCopied] = useState(false)
  const baseId = useId()
  const current = options[Math.min(active, options.length - 1)] ?? options[0]
  if (!current) return null
  const hasTabs = options.length > 1
  const displayLabel = km && label === 'Terminal' ? 'ផ្ទាំងបញ្ជា' : label

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(current.command)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard unavailable (insecure context or denied) */
    }
  }

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % options.length
        : (index - 1 + options.length) % options.length
    setActive(next)
    const tabs = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    tabs?.[next]?.focus()
  }

  return (
    <div className={s.cmd} lang={km ? 'km' : undefined}>
      <div className={s.cmdHead}>
        {hasTabs ? (
          <div className={s.cmdTabs} role="tablist" aria-label={km ? 'ជ្រើសរើសប្រព័ន្ធរបស់អ្នក' : 'Choose your platform'}>
            {options.map((option, index) => (
              <button
                key={option.label}
                type="button"
                role="tab"
                id={`${baseId}-tab-${index}`}
                aria-selected={index === active}
                aria-controls={`${baseId}-panel`}
                className={s.cmdTab}
                onClick={() => {
                  setActive(index)
                  setCopied(false)
                }}
                onKeyDown={(event) => onTabKeyDown(event, index)}
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : (
          <span className={s.cmdLabel}>{displayLabel}</span>
        )}
        <button
          type="button"
          className={s.cmdCopy}
          onClick={copy}
          aria-label={
            copied
              ? km ? 'បានចម្លង' : 'Copied'
              : km
                ? `ចម្លងពាក្យបញ្ជា ${hasTabs ? current.label : displayLabel}`
                : `Copy ${hasTabs ? current.label : label} command`
          }
        >
          {copied ? (
            <Check size={13} strokeWidth={2.1} aria-hidden="true" />
          ) : (
            <Copy size={13} strokeWidth={1.8} aria-hidden="true" />
          )}
          <span aria-live="polite">
            {copied ? (km ? 'បានចម្លង' : 'Copied') : km ? 'ចម្លង' : 'Copy'}
          </span>
        </button>
      </div>
      <pre
        className={s.cmdPre}
        tabIndex={0}
        id={hasTabs ? `${baseId}-panel` : undefined}
        role={hasTabs ? 'tabpanel' : undefined}
        aria-labelledby={hasTabs ? `${baseId}-tab-${active}` : undefined}
      >
        <code>{current.command}</code>
      </pre>
    </div>
  )
}
