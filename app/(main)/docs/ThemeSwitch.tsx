'use client'

import { useEffect, useState } from 'react'
import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import s from './docs.module.css'

type Mode = 'light' | 'dark' | 'system'

const MODES: { mode: Mode; label: string; labelKm: string; icon: LucideIcon }[] = [
  { mode: 'light', label: 'Light', labelKm: 'ភ្លឺ', icon: Sun },
  { mode: 'dark', label: 'Dark', labelKm: 'ងងឹត', icon: Moon },
  { mode: 'system', label: 'System', labelKm: 'តាមប្រព័ន្ធ', icon: Monitor },
]

const KEY = 'rayu-theme'
const media = () => window.matchMedia('(prefers-color-scheme: dark)')

/** Applies a mode to <html data-theme>; "system" resolves to the OS setting. */
function apply(mode: Mode) {
  document.documentElement.dataset.theme = mode === 'system' ? (media().matches ? 'dark' : 'light') : mode
}

/**
 * Light / Dark / System segmented switch for the docs sidebar. Shares the
 * `rayu-theme` key with the site nav and the pill toggle; no stored value means
 * System, which also follows the OS while the page is open.
 *
 * MODE IS DERIVED FROM <html data-theme>, NOT FROM A ONE-OFF localStorage READ.
 * It used to read storage on mount and never again, so after the pill toggle (or
 * the marketing nav) flipped the theme, this switch kept claiming the old mode —
 * two controls on one page disagreeing about the truth. Two things now keep it
 * honest: a `rayu-theme`-independent MutationObserver on `data-theme` (the
 * rendered theme, whichever control set it) and a `storage` listener for the
 * key (a change in ANOTHER tab, which cannot mutate this document). System can
 * only be inferred as "no key stored", so that listener re-reads the key too.
 *
 * `data-theme` alone cannot express "System" (it always resolves to light or
 * dark), which is exactly why the stored key still decides the MODE while the
 * attribute decides whether the UI agrees with reality.
 */
export default function ThemeSwitch() {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [mode, setMode] = useState<Mode>('system')

  useEffect(() => {
    const readStored = (): Mode => {
      try {
        const stored = localStorage.getItem(KEY)
        return stored === 'light' || stored === 'dark' ? stored : 'system'
      } catch { return 'system' }
    }
    const sync = () => setMode(readStored())
    sync()

    // Another control (the pill toggle, the marketing nav) writes data-theme.
    const mo = new MutationObserver(sync)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    // Another TAB changed the stored mode: this document's attribute has not
    // changed yet, so only the key tells us. Storage events fire on OTHER tabs.
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) sync() }
    window.addEventListener('storage', onStorage)
    return () => { mo.disconnect(); window.removeEventListener('storage', onStorage) }
  }, [])

  useEffect(() => {
    if (mode !== 'system') return
    const mq = media()
    const onChange = () => apply('system')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [mode])

  const choose = (next: Mode) => {
    setMode(next)
    apply(next)
    try {
      if (next === 'system') localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, next)
    } catch { /* storage unavailable */ }
  }

  return (
    <div
      className={s.theme}
      role="radiogroup"
      aria-label={km ? 'ពណ៌' : 'Theme'}
      data-mode={mode}
      lang={km ? 'km' : undefined}
    >
      <span className={s.themeThumb} aria-hidden="true" />
      {MODES.map(({ mode: m, label, labelKm, icon: Icon }) => {
        const text = km ? labelKm : label
        return (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={mode === m}
          aria-label={text}
          title={text}
          className={s.themeBtn}
          onClick={() => choose(m)}
        >
          <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
        </button>
        )
      })}
    </div>
  )
}
