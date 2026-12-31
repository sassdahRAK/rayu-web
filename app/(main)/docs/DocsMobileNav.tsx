'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import type { NavGroup } from './docsNav'
import DocsNavList from './DocsNavList'
import s from './docs.module.css'

const PANEL_ID = 'docs-mobile-nav'

/**
 * Mobile docs navigation disclosure. A real button rather than `<details>` so
 * the sheet can slide in (200ms, opacity + transform) and so Escape or an
 * outside press closes it and hands focus back to the button.
 */
export default function DocsMobileNav({ nav, activeSlug }: { nav: NavGroup[]; activeSlug: string }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  const close = useCallback((returnFocus: boolean) => {
    setOpen(false)
    if (returnFocus) toggle.current?.focus()
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      close(true)
    }
    const onPress = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPress)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPress)
    }
  }, [open, close])

  return (
    <div className={s.mobileNav} ref={root} lang={km ? 'km' : undefined}>
      <button
        ref={toggle}
        type="button"
        className={s.mobileToggle}
        aria-expanded={open}
        aria-controls={PANEL_ID}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={s.mobileTitle}>{km ? 'ម៉ឺនុយឯកសារ' : 'Documentation menu'}</span>
        <ChevronDown size={16} strokeWidth={2} className={s.chev} aria-hidden="true" />
      </button>
      <div id={PANEL_ID} className={s.mobileSheet} data-open={open}>
        <nav aria-label={km ? 'ទំព័រឯកសារ' : 'Docs pages'}>
          <DocsNavList nav={nav} activeSlug={activeSlug} onNavigate={() => setOpen(false)} />
        </nav>
      </div>
    </div>
  )
}
