'use client'

import { useEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import s from './docs.module.css'

const KEY = 'rayu-theme'

/**
 * The docs pill's single light/dark toggle — the marketing pill's control
 * (`SiteNav`'s `.theme-btn`), brought to docs.
 *
 * # Why it observes <html data-theme> instead of reading localStorage
 *
 * The docs sidebar ALSO has a theme control (the 3-way `ThemeSwitch`:
 * Light/Dark/System). Two controls, one truth. `ThemeSwitch` used to read
 * `localStorage` once on mount and never again, so flipping either one left the
 * other's icon/`aria-checked` stale and lying. The fix is to treat
 * `<html data-theme>` as the single source of truth and have every control
 * OBSERVE it with a MutationObserver — the pattern `SiteNav` already uses. Both
 * controls now repaint within the same frame no matter which one is clicked.
 *
 * # Why the sidebar switch stays
 *
 * The toggle here is a quick flip; it can only express light or dark. "System"
 * (follow the OS) is only reachable from the sidebar switch, so removing that
 * would be a functional loss nobody asked for. Both write the same `rayu-theme`
 * key; "System" simply removes it.
 */
export default function PillThemeToggle() {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  // 'light' is only the pre-mount placeholder: the server cannot know the
  // stored preference, and the inline <head> script has already set the real
  // attribute by the time this mounts (see app/layout.tsx).
  const [theme, setTheme] = useState<'light' | 'dark'>('light')

  useEffect(() => {
    const read = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
    read()
    // The sidebar switch (and the marketing nav) also write data-theme; observe
    // so this icon never contradicts them.
    const mo = new MutationObserver(read)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])

  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try { localStorage.setItem(KEY, next) } catch { /* storage unavailable */ }
    // No setState here: the observer above is what updates this icon, so the
    // click and an external change take the exact same code path.
  }

  return (
    <button
      type="button"
      className={s.pillTheme}
      onClick={toggle}
      lang={km ? 'km' : undefined}
      // The label states the ACTION, matching SiteNav's toggle.
      aria-label={
        theme === 'dark'
          ? km ? 'ប្តូរទៅរបៀបភ្លឺ' : 'Switch to light theme'
          : km ? 'ប្តូរទៅរបៀបងងឹត' : 'Switch to dark theme'
      }
      title={
        theme === 'dark'
          ? km ? 'ប្តូរទៅរបៀបភ្លឺ' : 'Switch to light theme'
          : km ? 'ប្តូរទៅរបៀបងងឹត' : 'Switch to dark theme'
      }
    >
      {theme === 'dark'
        ? <Sun size={16} strokeWidth={1.7} aria-hidden="true" />
        : <Moon size={16} strokeWidth={1.7} aria-hidden="true" />}
    </button>
  )
}
