'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, Moon, Sun } from 'lucide-react'
import Gallery from './Gallery'
import Models from './Models'
import Credits from './Credits'
import Plans from './Plans'
import './interactive.css'

const VIEWS = ['gallery', 'models', 'credits', 'plans']
const LANGS = ['en', 'km']
const THEMES = ['dark', 'light']

const MODULES = { gallery: Gallery, models: Models, credits: Credits, plans: Plans }

const TEXT = {
  en: {
    skip: 'Skip to content',
    navLabel: 'Interactive views',
    nav: { gallery: 'Gallery', models: 'Models', credits: 'Credits', plans: 'Plans' },
    draft: 'Direction D — local draft',
    returnAc: 'Back to Directions A–C',
    returnAcShort: 'A–C',
    language: 'Language',
    theme: 'Theme',
    themeDark: 'Dark theme',
    themeLight: 'Light theme',
    langEn: 'EN',
    langKm: 'ខ្មែរ',
    langNames: { en: 'English', km: 'Khmer' },
    themeNames: { dark: 'Dark theme', light: 'Light theme' },
    announce: 'Showing {view}. {lang}, {theme}.',
    footerMark: 'RayuCode Interactive — Direction D draft',
    footerNote:
      'Local preview. Sample figures and names only — no live account, API call or payment.',
  },
  km: {
    skip: 'រំលងទៅមាតិកា',
    navLabel: 'ទិដ្ឋភាពអន្តរកម្ម',
    nav: { gallery: 'វិចិត្រសាល', models: 'ម៉ូដែល', credits: 'ឥណទាន', plans: 'កញ្ចប់តម្លៃ' },
    draft: 'ទិស D — សេចក្តីព្រាងក្នុងម៉ាស៊ីន',
    returnAc: 'ត្រឡប់ទៅទិស A–C',
    returnAcShort: 'A–C',
    language: 'ភាសា',
    theme: 'ពណ៌',
    themeDark: 'របៀបងងឹត',
    themeLight: 'របៀបភ្លឺ',
    langEn: 'EN',
    langKm: 'ខ្មែរ',
    langNames: { en: 'ភាសាអង់គ្លេស', km: 'ភាសាខ្មែរ' },
    themeNames: { dark: 'របៀបងងឹត', light: 'របៀបភ្លឺ' },
    announce: 'កំពុងបង្ហាញ {view}។ {lang} {theme}។',
    footerMark: 'RayuCode Interactive — សេចក្តីព្រាងទិស D',
    footerNote:
      'មើលជាមុនក្នុងម៉ាស៊ីន។ តួលេខ និងឈ្មោះជាគំរូប៉ុណ្ណោះ — គ្មានគណនីពិត ការហៅ API ឬការបង់ប្រាក់ទេ។',
  },
}

const DEFAULTS = { view: 'gallery', lang: 'en', theme: 'dark' }

function pick(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback
}

function readState(params) {
  return {
    view: pick(params.get('view'), VIEWS, DEFAULTS.view),
    lang: pick(params.get('lang'), LANGS, DEFAULTS.lang),
    theme: pick(params.get('theme'), THEMES, DEFAULTS.theme),
  }
}

function buildSearch({ view, lang, theme }) {
  const query = new URLSearchParams()
  query.set('view', view)
  query.set('lang', lang)
  query.set('theme', theme)
  return `?${query.toString()}`
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function announce(t, view, lang, theme) {
  return t.announce
    .replace('{view}', t.nav[view])
    .replace('{lang}', t.langNames[lang])
    .replace('{theme}', t.themeNames[theme])
}

function InteractiveShell() {
  const searchParams = useSearchParams()
  const [initial] = useState(() => readState(searchParams))
  const [view, setView] = useState(initial.view)
  const [lang, setLang] = useState(initial.lang)
  const [theme, setTheme] = useState(initial.theme)

  const rootRef = useRef(null)
  const headerRef = useRef(null)
  const mainRef = useRef(null)
  const lastViewRef = useRef(initial.view)

  const t = TEXT[lang]
  const ActiveView = MODULES[view]

  // Keep the URL canonical: valid values survive a reload, invalid ones fall back.
  useEffect(() => {
    const nextSearch = buildSearch({ view, lang, theme })
    if (window.location.search === nextSearch) return
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${nextSearch}${window.location.hash}`,
    )
  }, [view, lang, theme])

  // Back / forward across view pushes restores the matching state.
  useEffect(() => {
    const onPopState = () => {
      const next = readState(new URLSearchParams(window.location.search))
      setView(next.view)
      setLang(next.lang)
      setTheme(next.theme)
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // After a view switch focus lands on the new section and it scrolls into view.
  useEffect(() => {
    if (lastViewRef.current === view) return
    lastViewRef.current = view
    const main = mainRef.current
    if (!main) return
    main.focus({ preventScroll: true })
    main.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  }, [view])

  useEffect(() => {
    document.documentElement.lang = lang
    return () => {
      document.documentElement.lang = 'en'
    }
  }, [lang])

  useEffect(() => {
    document.title = `${TEXT[lang].nav[view]} — RayuCode Interactive (Draft D)`
  }, [lang, view])

  useEffect(() => {
    const header = headerRef.current
    const root = rootRef.current
    if (!header || !root) return undefined
    const syncHeaderHeight = () => {
      root.style.setProperty(
        '--di-header-h',
        `${Math.round(header.getBoundingClientRect().height)}px`,
      )
    }
    syncHeaderHeight()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', syncHeaderHeight)
      return () => window.removeEventListener('resize', syncHeaderHeight)
    }
    const observer = new ResizeObserver(syncHeaderHeight)
    observer.observe(header)
    return () => observer.disconnect()
  }, [])

  const chooseView = (next) => {
    if (!VIEWS.includes(next) || next === view) return
    const nextSearch = buildSearch({ view: next, lang, theme })
    window.history.pushState(
      null,
      '',
      `${window.location.pathname}${nextSearch}${window.location.hash}`,
    )
    setView(next)
  }

  const skipToMain = (event) => {
    event.preventDefault()
    const main = mainRef.current
    if (!main) return
    main.focus({ preventScroll: true })
    main.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  const handleBrand = (event) => {
    event.preventDefault()
    if (view !== 'gallery') {
      chooseView('gallery')
      return
    }
    mainRef.current?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  const handleNavKeys = (event) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return
    const buttons = Array.from(event.currentTarget.querySelectorAll('button'))
    const current = buttons.indexOf(document.activeElement)
    if (current === -1) return
    let next = current
    if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = buttons.length - 1
    else {
      const step = event.key === 'ArrowRight' ? 1 : -1
      next = (current + step + buttons.length) % buttons.length
    }
    event.preventDefault()
    buttons[next]?.focus()
  }

  const brandHref = `/interactive${buildSearch({ view: 'gallery', lang, theme })}`
  const returnHref = `/directions?lang=${lang}&theme=${theme}`

  return (
    <div className="di-root" ref={rootRef} data-theme={theme} lang={lang} data-view={view}>
      <div className="di-sky" aria-hidden="true">
        <span className="di-sky__blob di-sky__blob--a" />
        <span className="di-sky__blob di-sky__blob--b" />
      </div>

      <a className="di-skip" href="#di-main" onClick={skipToMain}>
        {t.skip}
      </a>

      <header className="di-header" ref={headerRef}>
        <div className="di-header__inner">
          <div className="di-header__lead">
            <a className="di-brand" href={brandHref} onClick={handleBrand}>
              <Image
                src="/brand/Fox.svg"
                alt=""
                width={30}
                height={30}
                className="di-brand__fox"
                priority
              />
              <span className="di-brand__name">RayuCode</span>
            </a>
            <span className="di-draft" title={t.draft}>
              <span aria-hidden="true">D</span>
              <span className="di-sr">{t.draft}</span>
            </span>
            <Link className="di-return" href={returnHref} aria-label={t.returnAc}>
              <ArrowLeft size={14} strokeWidth={2} aria-hidden="true" />
              <span>{t.returnAcShort}</span>
            </Link>
          </div>

          <nav className="di-nav" aria-label={t.navLabel}>
            <ul className="di-nav__list" onKeyDown={handleNavKeys}>
              {VIEWS.map((id) => (
                <li key={id}>
                  <button
                    type="button"
                    className="di-nav__btn"
                    aria-current={view === id ? 'page' : undefined}
                    onClick={() => chooseView(id)}
                  >
                    {t.nav[id]}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="di-prefs">
            <div className="di-seg" role="group" aria-label={t.language}>
              <button
                type="button"
                className="di-seg__btn"
                lang="en"
                aria-pressed={lang === 'en'}
                onClick={() => setLang('en')}
              >
                {t.langEn}
              </button>
              <button
                type="button"
                className="di-seg__btn"
                lang="km"
                aria-pressed={lang === 'km'}
                onClick={() => setLang('km')}
              >
                {t.langKm}
              </button>
            </div>
            <div className="di-seg" role="group" aria-label={t.theme}>
              <button
                type="button"
                className="di-seg__btn di-seg__btn--icon"
                aria-pressed={theme === 'dark'}
                aria-label={t.themeDark}
                title={t.themeDark}
                onClick={() => setTheme('dark')}
              >
                <Moon size={15} strokeWidth={1.9} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="di-seg__btn di-seg__btn--icon"
                aria-pressed={theme === 'light'}
                aria-label={t.themeLight}
                title={t.themeLight}
                onClick={() => setTheme('light')}
              >
                <Sun size={15} strokeWidth={1.9} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="di-main" id="di-main" ref={mainRef} tabIndex={-1}>
        <p className="di-sr" role="status" aria-live="polite">
          {announce(t, view, lang, theme)}
        </p>

        <div className="di-view" key={view} data-view={view}>
          <ActiveView lang={lang} theme={theme} onView={chooseView} />
        </div>

        <footer className="di-foot">
          <p className="di-foot__mark">{t.footerMark}</p>
          <p className="di-foot__note">{t.footerNote}</p>
        </footer>
      </main>
    </div>
  )
}

export default function InteractivePage() {
  return (
    <Suspense
      fallback={
        <div
          className="di-root di-root--gate"
          data-theme="dark"
          lang="en"
          data-view="gallery"
          aria-hidden="true"
        />
      }
    >
      <InteractiveShell />
    </Suspense>
  )
}
