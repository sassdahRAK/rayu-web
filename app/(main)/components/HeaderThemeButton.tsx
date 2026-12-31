'use client'

import { useEffect, useLayoutEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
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
        {/* lucide Sun: shown while dark is active */}
        <Sun className={s.sun} size={18} strokeWidth={1.75} aria-hidden="true" focusable="false" />
        {/* lucide Moon: shown while light is active */}
        <Moon className={s.moon} size={18} strokeWidth={1.75} aria-hidden="true" focusable="false" />
      </span>
    </button>
  )
}
