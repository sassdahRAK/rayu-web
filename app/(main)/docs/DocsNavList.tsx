'use client'

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { BookOpen, ChevronDown } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import { docGroupKm, docTitleKm, type NavGroup } from './docsNav'
import { stripTitleKhan } from './docText'
import { ICONS } from './docIcons'
import s from './docs.module.css'

/** Inset of the sliding 2px rule from the top and bottom of the active row. */
const RULE_INSET = 6

/**
 * Sidebar and mobile-drawer navigation list, localized from the shared EN/KM
 * choice.
 *
 * One accent rule is rendered for the whole list and moved with `transform`
 * only, so changing page slides it from the old item to the new one instead of
 * blinking. Groups fold with the `grid-template-rows: 0fr -> 1fr` technique;
 * the links inside a folded group are `inert`, so keyboard and assistive tech
 * skip what the fold hides.
 */
export default function DocsNavList({
  nav,
  activeSlug,
  onNavigate,
}: {
  nav: NavGroup[]
  activeSlug: string
  /** Called when a link is followed — the mobile drawer uses it to close itself. */
  onNavigate?: () => void
}) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const uid = useId()
  const root = useRef<HTMLDivElement>(null)
  const rule = useRef<HTMLSpanElement>(null)
  const [marked, setMarked] = useState(false)
  const [folded, setFolded] = useState<Record<string, boolean>>({})

  // Place the rule on the current page's link. Written straight to the node:
  // the position changes during scroll and resize, and this must not re-render.
  const place = useCallback(() => {
    const box = root.current
    const bar = rule.current
    const link = box?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!box || !bar || !link || link.closest('[inert]')) {
      if (bar) bar.style.opacity = '0'
      return
    }
    const outer = box.getBoundingClientRect()
    const inner = link.getBoundingClientRect()
    bar.style.opacity = '1'
    bar.style.height = `${Math.max(8, inner.height - RULE_INSET * 2)}px`
    bar.style.transform = `translate3d(0, ${(inner.top - outer.top + RULE_INSET).toFixed(2)}px, 0)`
  }, [])

  useLayoutEffect(() => {
    place()
    // Transitions are enabled a frame later so the first paint never animates.
    const frame = requestAnimationFrame(() => setMarked(true))
    const box = root.current
    if (!box) return () => cancelAnimationFrame(frame)
    const ro = new ResizeObserver(place)
    ro.observe(box)
    return () => { cancelAnimationFrame(frame); ro.disconnect() }
  }, [place, activeSlug, folded])

  // Landing on a page whose group was folded opens that group again.
  const activeGroup = nav.find((g) => g.items.some((item) => item.slug === activeSlug))?.label
  useEffect(() => {
    if (activeGroup) setFolded((c) => (c[activeGroup] ? { ...c, [activeGroup]: false } : c))
  }, [activeGroup])

  const toggleGroup = (label: string) => setFolded((c) => ({ ...c, [label]: !c[label] }))

  return (
    <div className={s.navRoot} ref={root} data-marked={marked ? '' : undefined}>
      <span ref={rule} className={s.navRule} aria-hidden="true" />
      <Link
        href="/docs"
        className={s.navLink}
        aria-current={activeSlug === '' ? 'page' : undefined}
        onClick={onNavigate}
      >
        <BookOpen size={16} strokeWidth={2} aria-hidden="true" />
        <span>{km ? 'ឯកសារ' : 'Documentation'}</span>
      </Link>
      {nav.map((g, gi) => {
        const open = !folded[g.label]
        const panelId = `${uid}-group-${gi}`
        return (
          <div key={g.label} className={s.navGroup}>
            <button
              type="button"
              className={s.groupToggle}
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => toggleGroup(g.label)}
            >
              <span className={s.groupLabel}>{km ? stripTitleKhan(docGroupKm(g.label)) : g.label}</span>
              <ChevronDown size={16} strokeWidth={2} className={s.groupChev} aria-hidden="true" />
            </button>
            <div className={s.navFold} id={panelId} data-open={open}>
              <div className={s.navFoldInner} inert={!open || undefined}>
                <ul className={s.navList}>
                  {g.items.map((item) => {
                    const Icon = ICONS[item.icon]
                    return (
                      <li key={item.slug}>
                        <Link
                          href={`/docs/${item.slug}`}
                          className={s.navLink}
                          aria-current={item.slug === activeSlug ? 'page' : undefined}
                          onClick={onNavigate}
                        >
                          <Icon size={16} strokeWidth={2} aria-hidden="true" />
                          <span>{km ? stripTitleKhan(docTitleKm(item.slug, item.title)) : item.title}</span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
