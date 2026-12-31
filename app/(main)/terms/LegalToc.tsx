'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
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
 * Sticky "On this page" table of contents with a single sliding active
 * indicator (transform, 200ms). Fully rendered on the server, so links and
 * anchors work without JavaScript; the client only:
 *  - watches the numbered sections with an IntersectionObserver to move the
 *    indicator and mark the current entry with aria-current="location";
 *  - reveals each [data-reveal] section once as it enters the viewport
 *    (skipped under prefers-reduced-motion — content stays visible).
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
  const [active, setActive] = useState<string | null>(items[0]?.id ?? null)
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const shownTitle = km ? titleKm : title
  const listRef = useRef<HTMLDivElement>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({})
  const placedRef = useRef(false)

  /* Scroll spy: the active section is the last one intersecting the strip
     just below the sticky header. Scrolling back up lands on the upper
     section as soon as its heading enters that strip. */
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null)
    if (!sections.length) return
    const visible = new Set<string>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id)
          else visible.delete(entry.target.id)
        }
        for (let i = items.length - 1; i >= 0; i -= 1) {
          if (visible.has(items[i].id)) {
            setActive(items[i].id)
            break
          }
        }
      },
      { rootMargin: '-120px 0px -55% 0px', threshold: 0 },
    )
    sections.forEach((section) => io.observe(section))
    return () => io.disconnect()
  }, [items])

  /* Place the indicator under the active link. Position and height are
     measured from the live layout, so wrapped Khmer labels and zoomed text
     stay aligned. */
  const place = useCallback(() => {
    const indicator = indicatorRef.current
    const list = listRef.current
    if (!indicator || !list) return
    const target = active ? linkRefs.current[active] : null
    if (!target) {
      indicator.style.opacity = '0'
      return
    }
    const listRect = list.getBoundingClientRect()
    const linkRect = target.getBoundingClientRect()
    if (!placedRef.current) indicator.style.transition = 'none'
    indicator.style.transform = `translateY(${(linkRect.top - listRect.top).toFixed(1)}px)`
    indicator.style.height = `${linkRect.height.toFixed(1)}px`
    indicator.style.opacity = '1'
    if (!placedRef.current) {
      placedRef.current = true
      window.requestAnimationFrame(() => {
        indicator.style.transition = ''
      })
    }
  }, [active])

  useEffect(() => {
    const frame = window.requestAnimationFrame(place)
    return () => window.cancelAnimationFrame(frame)
  }, [place, lang])

  useEffect(() => {
    const onResize = () => place()
    window.addEventListener('resize', onResize)
    let cancelled = false
    if ('fonts' in document) {
      document.fonts.ready.then(() => {
        if (!cancelled) place()
      })
    }
    return () => {
      cancelled = true
      window.removeEventListener('resize', onResize)
    }
  }, [place])

  /* One-shot section reveals. Without JS (or with reduced motion) the page
     never gets data-reveal-ready, so every section stays visible; sections
     already in view are marked before the flag flips, so the first screen
     never fades. */
  useEffect(() => {
    const page = document.querySelector<HTMLElement>('[data-legal-page]')
    if (!page) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (typeof IntersectionObserver === 'undefined') return
    const nodes = Array.from(page.querySelectorAll<HTMLElement>('[data-reveal]'))
    if (!nodes.length) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const el = entry.target as HTMLElement
          el.dataset.reveal = 'in'
          io.unobserve(el)
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
    )
    const viewport = window.innerHeight
    for (const node of nodes) {
      const rect = node.getBoundingClientRect()
      if (rect.top < viewport && rect.bottom > 0) node.dataset.reveal = 'in'
      else io.observe(node)
    }
    page.dataset.revealReady = 'true'
    return () => {
      io.disconnect()
      delete page.dataset.revealReady
    }
  }, [])

  return (
    <nav className={s.toc} aria-label={shownTitle}>
      <p className={s.tocTitle} lang={km ? 'km' : undefined}>
        {shownTitle}
      </p>
      <div className={s.tocListWrap} ref={listRef}>
        <ol className={s.tocList}>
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
                  ref={(node) => {
                    linkRefs.current[item.id] = node
                  }}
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
        <span ref={indicatorRef} className={s.tocIndicator} aria-hidden="true" />
      </div>
    </nav>
  )
}
