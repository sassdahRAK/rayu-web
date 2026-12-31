'use client'

import { useEffect, useLayoutEffect, useState } from 'react'
import { CHROME_TEXT, useRelayLang } from './relayLang'
import s from './HeaderThemeButton.module.css'

const KEY = 'rayu-theme'
type Theme = 'light' | 'dark'
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

/**
 * Light / dark toggle for the shared site chrome, sitting in the header
 * utility cluster on every route (public bar and private console shell alike).
 * One 44×44 icon button: the sun shows while dark is active (click switches to
 * light), the crescent moon shows while light is active (click switches to
 * dark). Both glyphs stay mounted and cross-fade over 200ms on
 * `data-theme-current`. The label states the ACTION, localized in EN/Khmer
 * from the shared chrome copy; `aria-pressed` mirrors the light theme being
 * active.
 *
 * One truth for the whole site: `<html data-theme>` (set pre-paint by
 * app/layout.tsx from `localStorage["rayu-theme"]`, defaulting to dark). The
 * button state is derived from that attribute and observed with a
 * MutationObserver, so the docs ThemeSwitch and the docs pill stay honest in
 * the same frame — the same contract as PillThemeToggle. Toggling stores an
 * explicit light/dark choice under the shared `rayu-theme` key; there is no
 * separate preference.
 */
export default function HeaderThemeButton() {
  const [lang] = useRelayLang()
  const text = CHROME_TEXT[lang]
  const km = lang === 'km'
  const kmAttr = km ? { lang: 'km' as const } : {}
  // 'dark' is only the pre-mount/server placeholder matching the site default;
  // the inline <head> script has already set the real data-theme by the time
  // this mounts.
  const [theme, setTheme] = useState<Theme>('dark')

  useIsomorphicLayoutEffect(() => {
    const read = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
    read()
    const mo = new MutationObserver(read)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])

  const choose = (next: Theme) => {
    document.documentElement.dataset.theme = next
    try { localStorage.setItem(KEY, next) } catch { /* storage unavailable */ }
    // Update immediately for the click; the observer also mirrors external
    // changes (docs switch, other tab) through the same state.
    setTheme(next)
  }

  const toLight = theme === 'dark'
  const next: Theme = toLight ? 'light' : 'dark'
  const actionLabel = toLight ? text.themeToLight : text.themeToDark

  return (
    <button
      type="button"
      className={s.toggle}
      data-theme-toggle=""
      data-theme-current={theme}
      aria-label={actionLabel}
      aria-pressed={theme === 'light'}
      title={actionLabel}
      onClick={() => choose(next)}
      {...kmAttr}
    >
      {/* Both glyphs are always mounted; opacity cross-fades on
          data-theme-current (200ms, see HeaderThemeButton.module.css). */}
      <span className={s.icon} aria-hidden="true">
        {/* emotion-sunny-weather.svg glyph: sun shown while dark is active */}
        <svg className={s.sun} viewBox="0 0 24 24" width="18" height="18" fill="currentColor" focusable="false">
          <path d="M12 7a5 5 0 0 1 5 5a5 5 0 0 1-5 5a5 5 0 0 1-5-5a5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3a3 3 0 0 0 3 3a3 3 0 0 0 3-3a3 3 0 0 0-3-3m0-7l2.39 3.42C13.65 5.15 12.84 5 12 5s-1.65.15-2.39.42zM3.34 7l4.16-.35A7.2 7.2 0 0 0 5.94 8.5c-.44.74-.69 1.5-.83 2.29zm.02 10l1.76-3.77a7.13 7.13 0 0 0 2.38 4.14zM20.65 7l-1.77 3.79a7.02 7.02 0 0 0-2.38-4.15zm-.01 10l-4.14.36c.59-.51 1.12-1.14 1.54-1.86c.42-.73.69-1.5.83-2.29zM12 22l-2.41-3.44c.74.27 1.55.44 2.41.44c.82 0 1.63-.17 2.37-.44z" />
        </svg>
        {/* crisp crescent moon shown while light is active */}
        <svg className={s.moon} viewBox="0 0 24 24" width="18" height="18" fill="currentColor" focusable="false">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      </span>
    </button>
  )
}
