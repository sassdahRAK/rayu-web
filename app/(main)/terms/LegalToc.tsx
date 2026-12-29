'use client'

import { useEffect, useRef, useState } from 'react'
import { useRelayLang } from '../components/relayLang'
import s from './terms.module.css'

export interface LegalTocItem {
  id: string
  number: number
  label: string
  /** Khmer label, shown when the shared language switch is set to ខ្មែរ. */
  labelKm?: string
  /** Optional group heading shown above the entry (privacy policy TOC). */
  group?: string
  groupKm?: string
}

/**
 * Sticky "On this page" table of contents with a quiet scroll-spy tick.
 * Fully rendered on the server; the client only marks the section currently
 * under the fixed header with aria-current, so links work without JavaScript.
 */
export default function LegalToc({
  items,
  title = 'On this page',
  titleKm = 'នៅក្នុងទំព័រនេះ',
}: {
  items: LegalTocItem[]
  title?: string
  titleKm?: string
}) {
  const [active, setActive] = useState<string | null>(null)
  const frame = useRef<number | null>(null)
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const shownTitle = km ? titleKm : title

  useEffect(() => {
    function measure() {
      frame.current = null
      const offset = 140
      let current = items[0]?.id ?? null
      for (const item of items) {
        const el = document.getElementById(item.id)
        if (!el) continue
        if (el.getBoundingClientRect().top - offset <= 0) current = item.id
        else break
      }
      setActive(current)
    }
    function onScroll() {
      if (frame.current != null) return
      frame.current = window.requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame.current != null) window.cancelAnimationFrame(frame.current)
    }
  }, [items])

  return (
    <nav className={s.toc} aria-label={shownTitle}>
      <p className={s.tocTitle} lang={km ? 'km' : undefined}>{shownTitle}</p>
      <ol>
        {items.map((item, i) => {
          const showGroup = item.group && item.group !== items[i - 1]?.group
          const isActive = active === item.id
          const label = km && item.labelKm ? item.labelKm : item.label
          const group = km && item.groupKm ? item.groupKm : item.group
          return (
            <li key={item.id} className={item.group ? s.tocGrouped : undefined}>
              {showGroup && (
                <span className={s.tocGroup} lang={km && item.groupKm ? 'km' : undefined}>
                  {group}
                </span>
              )}
              <a
                href={`#${item.id}`}
                className={`${s.tocLink}${isActive ? ` ${s.tocActive}` : ''}`}
                aria-current={isActive ? 'location' : undefined}
              >
                <span className={s.tocNum}>{item.number}.</span>
                <span lang={km && item.labelKm ? 'km' : undefined}>{label}</span>
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
