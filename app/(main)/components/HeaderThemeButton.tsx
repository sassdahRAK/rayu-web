'use client'

import { useEffect, useLayoutEffect, useState } from 'react'
import { CHROME_TEXT, useRelayLang } from './relayLang'
import s from './HeaderThemeButton.module.css'

const KEY = 'rayu-theme'
type Theme = 'light' | 'dark'
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect

/**
 * Explicit light / dark pair for the shared site chrome: a minimal sun and
 * crescent with a slim blue divider, centred below the sticky header on public
 * routes and kept in the utility row inside the fixed private console shell.
 * Both are always visible with transparent 44px hit targets; the active choice
 * carries a subtle blue-tinted disc, blue icon and hairline ring, backed by
 * `aria-pressed`.
 *
 * The glyph geometry comes from the supplied RayuCode icon set
 * (`emotion-sunny-weather.svg` and `zodiac-crescent-moon.svg`), drawn with
 * `currentColor` so each theme supplies its own contrast.
 *
 * One truth for the whole site: `<html data-theme>` (set pre-paint by
 * app/layout.tsx from `localStorage["rayu-theme"]`, falling back to the OS
 * setting). The pressed state is derived from that attribute and observed with
 * a MutationObserver, so the docs ThemeSwitch, the docs pill and the System
 * OS preference all keep this pair honest in the same frame — the same
 * contract as PillThemeToggle. Clicking either button stores an explicit
 * light/dark choice under the shared `rayu-theme` key; there is no separate
 * preference.
 *
 * `variant="compact"` is the phone header control (public routes <=760px): one
 * bare 44px button showing the single supplied Rayu SVG for the opposite theme
 * (sun in dark, moon in light). It keeps the same `data-theme` observer and
 * `rayu-theme` persistence, labels the ACTION, and has no pressed state.
 *
 * Pair labels state the ACTION, localized in EN/Khmer from the shared chrome
 * copy, and `aria-pressed` marks the theme currently showing.
 */
export default function HeaderThemeButton({ variant = 'pair' }: { variant?: 'pair' | 'compact' }) {
  const [lang] = useRelayLang()
  const text = CHROME_TEXT[lang]
  const km = lang === 'km'
  const kmAttr = km ? { lang: 'km' as const } : {}
  // 'light' is only the pre-mount/server placeholder; the inline <head> script
  // has already set the real data-theme by the time this mounts.
  const [theme, setTheme] = useState<Theme>('light')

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
    // changes (docs switch, OS, other tab) through the same state.
    setTheme(next)
  }

  const toLight = theme === 'dark'
  const next: Theme = toLight ? 'light' : 'dark'
  const actionLabel = toLight ? text.themeToLight : text.themeToDark

  if (variant === 'compact') {
    return (
      <button
        type="button"
        className={s.single}
        data-theme-choice={next}
        aria-label={actionLabel}
        title={actionLabel}
        onClick={() => choose(next)}
        {...kmAttr}
      >
        {toLight ? (
          /* emotion-sunny-weather.svg glyph */
          <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true" focusable="false">
            <path d="M12 7a5 5 0 0 1 5 5a5 5 0 0 1-5 5a5 5 0 0 1-5-5a5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3a3 3 0 0 0 3 3a3 3 0 0 0 3-3a3 3 0 0 0-3-3m0-7l2.39 3.42C13.65 5.15 12.84 5 12 5s-1.65.15-2.39.42zM3.34 7l4.16-.35A7.2 7.2 0 0 0 5.94 8.5c-.44.74-.69 1.5-.83 2.29zm.02 10l1.76-3.77a7.13 7.13 0 0 0 2.38 4.14zM20.65 7l-1.77 3.79a7.02 7.02 0 0 0-2.38-4.15zm-.01 10l-4.14.36c.59-.51 1.12-1.14 1.54-1.86c.42-.73.69-1.5.83-2.29zM12 22l-2.41-3.44c.74.27 1.55.44 2.41.44c.82 0 1.63-.17 2.37-.44z" />
          </svg>
        ) : (
          /* zodiac-crescent-moon.svg glyph */
          <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true" focusable="false">
            <path d="m17.75 4.09l-2.53 1.94l.91 3.06l-2.63-1.81l-2.63 1.81l.91-3.06l-2.53-1.94L12.44 4l1.06-3l1.06 3zm3.5 6.91l-1.64 1.25l.59 1.98l-1.7-1.17l-1.7 1.17l.59-1.98L15.75 11l2.06-.05L18.5 9l.69 1.95zm-2.28 4.95c.83-.08 1.72 1.1 1.19 1.85c-.32.45-.66.87-1.08 1.27C15.17 23 8.84 23 4.94 19.07c-3.91-3.9-3.91-10.24 0-14.14c.4-.4.82-.76 1.27-1.08c.75-.53 1.93.36 1.85 1.19c-.27 2.86.69 5.83 2.89 8.02a9.96 9.96 0 0 0 8.02 2.89m-1.64 2.02a12.08 12.08 0 0 1-7.8-3.47c-2.17-2.19-3.33-5-3.49-7.82c-2.81 3.14-2.7 7.96.31 10.98c3.02 3.01 7.84 3.12 10.98.31" />
          </svg>
        )}
      </button>
    )
  }

  return (
    <div className={s.pair} role="group" aria-label={text.theme} {...kmAttr}>
      <button
        type="button"
        className={s.choice}
        data-theme-choice="light"
        aria-pressed={theme === 'light'}
        aria-label={text.themeToLight}
        title={text.themeToLight}
        onClick={() => choose('light')}
        {...kmAttr}
      >
        <span className={s.orb} aria-hidden="true">
          {/* emotion-sunny-weather.svg glyph */}
          <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" focusable="false">
            <path d="M12 7a5 5 0 0 1 5 5a5 5 0 0 1-5 5a5 5 0 0 1-5-5a5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3a3 3 0 0 0 3 3a3 3 0 0 0 3-3a3 3 0 0 0-3-3m0-7l2.39 3.42C13.65 5.15 12.84 5 12 5s-1.65.15-2.39.42zM3.34 7l4.16-.35A7.2 7.2 0 0 0 5.94 8.5c-.44.74-.69 1.5-.83 2.29zm.02 10l1.76-3.77a7.13 7.13 0 0 0 2.38 4.14zM20.65 7l-1.77 3.79a7.02 7.02 0 0 0-2.38-4.15zm-.01 10l-4.14.36c.59-.51 1.12-1.14 1.54-1.86c.42-.73.69-1.5.83-2.29zM12 22l-2.41-3.44c.74.27 1.55.44 2.41.44c.82 0 1.63-.17 2.37-.44z" />
          </svg>
        </span>
      </button>
      <span className={s.sep} aria-hidden="true" />
      <button
        type="button"
        className={s.choice}
        data-theme-choice="dark"
        aria-pressed={theme === 'dark'}
        aria-label={text.themeToDark}
        title={text.themeToDark}
        onClick={() => choose('dark')}
        {...kmAttr}
      >
        <span className={s.orb} aria-hidden="true">
          {/* zodiac-crescent-moon.svg glyph */}
          <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" focusable="false">
            <path d="m17.75 4.09l-2.53 1.94l.91 3.06l-2.63-1.81l-2.63 1.81l.91-3.06l-2.53-1.94L12.44 4l1.06-3l1.06 3zm3.5 6.91l-1.64 1.25l.59 1.98l-1.7-1.17l-1.7 1.17l.59-1.98L15.75 11l2.06-.05L18.5 9l.69 1.95zm-2.28 4.95c.83-.08 1.72 1.1 1.19 1.85c-.32.45-.66.87-1.08 1.27C15.17 23 8.84 23 4.94 19.07c-3.91-3.9-3.91-10.24 0-14.14c.4-.4.82-.76 1.27-1.08c.75-.53 1.93.36 1.85 1.19c-.27 2.86.69 5.83 2.89 8.02a9.96 9.96 0 0 0 8.02 2.89m-1.64 2.02a12.08 12.08 0 0 1-7.8-3.47c-2.17-2.19-3.33-5-3.49-7.82c-2.81 3.14-2.7 7.96.31 10.98c3.02 3.01 7.84 3.12 10.98.31" />
          </svg>
        </span>
      </button>
    </div>
  )
}
