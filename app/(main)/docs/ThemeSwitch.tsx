'use client'

import { useEffect, useState } from 'react'
import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import s from './docs.module.css'

type Mode = 'light' | 'dark' | 'system'

const MODES: { mode: Mode; label: string; icon: LucideIcon }[] = [
  { mode: 'light', label: 'Light', icon: Sun },
  { mode: 'dark', label: 'Dark', icon: Moon },
  { mode: 'system', label: 'System', icon: Monitor },
]

const KEY = 'rayu-theme'
const media = () => window.matchMedia('(prefers-color-scheme: dark)')

/** Applies a mode to <html data-theme>; "system" resolves to the OS setting. */
function apply(mode: Mode) {
  document.documentElement.dataset.theme = mode === 'system' ? (media().matches ? 'dark' : 'light') : mode
}

/**
 * Light / Dark / System segmented switch for the docs sidebar. Shares the
 * `rayu-theme` key with the site nav toggle; no stored value means System,
 * which also follows the OS while the page is open.
 */
export default function ThemeSwitch() {
  const [mode, setMode] = useState<Mode>('system')

  useEffect(() => {
    let stored: string | null = null
    try { stored = localStorage.getItem(KEY) } catch { /* storage unavailable */ }
    setMode(stored === 'light' || stored === 'dark' ? stored : 'system')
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
    <div className={s.theme} role="radiogroup" aria-label="Theme" data-mode={mode}>
      <span className={s.themeThumb} aria-hidden="true" />
      {MODES.map(({ mode: m, label, icon: Icon }) => (
        <button
          key={m}
          type="button"
          role="radio"
          aria-checked={mode === m}
          aria-label={label}
          title={label}
          className={s.themeBtn}
          onClick={() => choose(m)}
        >
          <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}
