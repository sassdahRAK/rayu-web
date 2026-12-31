'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
  ArrowLeft,
  BookOpen,
  House,
  LayoutDashboard,
  Moon,
  Sun,
} from 'lucide-react'
import Concept from './Concept'
import './gallery.css'

const DIRECTIONS = [
  { id: 'a', name: 'Precision Minimal' },
  { id: 'b', name: 'Product Editorial' },
  { id: 'c', name: 'RayuCode Native' },
]

const DIRECTION_IDS = DIRECTIONS.map((direction) => direction.id)

const SURFACES = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'docs', label: 'Docs', icon: BookOpen },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
]

const SURFACE_IDS = SURFACES.map((surface) => surface.id)
const LANGS = ['en', 'km']
const THEMES = ['dark', 'light']

function readState(searchParams) {
  const pick = (key, allowed, fallback) => {
    const value = searchParams.get(key)
    return allowed.includes(value) ? value : fallback
  }
  const direction = pick('direction', DIRECTION_IDS, 'c')
  const surface = pick('surface', SURFACE_IDS, 'home')
  const lang = pick('lang', LANGS, 'en')
  const theme = pick('theme', THEMES, 'dark')
  const rawCompare = searchParams.get('compare')
  const compare =
    DIRECTION_IDS.includes(rawCompare) && rawCompare !== direction ? rawCompare : null
  return { direction, surface, lang, theme, compare }
}

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function directionName(id) {
  return DIRECTIONS.find((direction) => direction.id === id)?.name || ''
}

function DirectionsGallery() {
  const searchParams = useSearchParams()
  const [initial] = useState(() => readState(searchParams))
  const [direction, setDirection] = useState(initial.direction)
  const [surface, setSurface] = useState(initial.surface)
  const [lang, setLang] = useState(initial.lang)
  const [theme, setTheme] = useState(initial.theme)
  const [compare, setCompare] = useState(initial.compare)

  const headerRef = useRef(null)
  const workspaceRef = useRef(null)
  const rootRef = useRef(null)
  const frameRefs = useRef({})

  useEffect(() => {
    const query = new URLSearchParams()
    query.set('direction', direction)
    query.set('surface', surface)
    if (compare) query.set('compare', compare)
    query.set('lang', lang)
    query.set('theme', theme)
    const nextSearch = `?${query.toString()}`
    if (window.location.search === nextSearch) return
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${nextSearch}${window.location.hash}`,
    )
  }, [direction, surface, compare, lang, theme])

  useEffect(() => {
    const header = headerRef.current
    const root = rootRef.current
    if (!header || !root) return undefined
    const syncHeaderHeight = () => {
      root.style.setProperty(
        '--dr-header-h',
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

  const scrollTo = (node) => {
    if (!node) return
    node.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  const skipToPreview = (event) => {
    event.preventDefault()
    const main = workspaceRef.current
    if (!main) return
    main.focus({ preventScroll: true })
    scrollTo(main)
  }

  const chooseDirection = (next) => {
    if (next === direction) return
    if (next === compare) setCompare(direction)
    setDirection(next)
  }

  const chooseCompare = (next) => {
    if (next === 'off') {
      setCompare(null)
      return
    }
    if (next === direction || !DIRECTION_IDS.includes(next)) return
    setCompare(next)
  }

  const chooseSurface = (next) => {
    if (!SURFACE_IDS.includes(next) || next === surface) return
    setSurface(next)
    const workspace = workspaceRef.current
    if (!workspace) return
    const headerHeight = headerRef.current
      ? headerRef.current.getBoundingClientRect().height
      : 0
    if (workspace.getBoundingClientRect().top < headerHeight) {
      scrollTo(workspace)
    }
  }

  const handleConceptSurface = (id, next) => {
    if (!SURFACE_IDS.includes(next) || next === surface) return
    setSurface(next)
    window.requestAnimationFrame(() => scrollTo(frameRefs.current[id]))
  }

  const shown = compare ? [direction, compare] : [direction]
  const surfaceLabel = SURFACES.find((item) => item.id === surface)?.label || surface
  const langLabel = lang === 'km' ? 'Khmer' : 'English'
  const themeLabel = theme === 'dark' ? 'Dark' : 'Light'
  const statusLine = compare
    ? `Comparing Direction ${direction.toUpperCase()} ${directionName(direction)} with Direction ${compare.toUpperCase()} ${directionName(compare)}. ${surfaceLabel} surface, ${langLabel}, ${themeLabel}.`
    : `Showing Direction ${direction.toUpperCase()} ${directionName(direction)}. ${surfaceLabel} surface, ${langLabel}, ${themeLabel}.`

  return (
    <div
      className="dr-root"
      ref={rootRef}
      data-theme={theme}
      data-surface={surface}
      data-direction={direction}
      data-lang={lang}
    >
      <a className="dr-skip" href="#dr-preview" onClick={skipToPreview}>
        Skip to preview
      </a>
      <header className="dr-header" ref={headerRef}>
        <div className="dr-top">
          <Link
            href="/#overview"
            className="dr-back"
            aria-label="Back to the design system overview"
          >
            <ArrowLeft size={14} strokeWidth={2} aria-hidden="true" />
            <span>Design system</span>
          </Link>

          <h1 className="dr-title">
            <Image
              src="/brand/Fox.svg"
              alt=""
              width={22}
              height={22}
              className="dr-title__fox"
              priority
            />
            <span className="dr-title__brand">RayuCode</span>
            <span className="dr-title__sep" aria-hidden="true">/</span>
            <span className="dr-title__page">Directions</span>
          </h1>

          <div className="dr-prefs">
            <div className="dr-seg dr-seg--lang" role="group" aria-label="Preview language">
              <button
                type="button"
                className="dr-seg__btn"
                aria-pressed={lang === 'en'}
                onClick={() => setLang('en')}
              >
                English
              </button>
              <button
                type="button"
                className="dr-seg__btn"
                aria-pressed={lang === 'km'}
                lang="km"
                onClick={() => setLang('km')}
              >
                ខ្មែរ
              </button>
            </div>
            <div className="dr-seg dr-seg--theme" role="group" aria-label="Preview theme">
              <button
                type="button"
                className="dr-seg__btn dr-seg__btn--icon"
                aria-pressed={theme === 'dark'}
                aria-label="Dark theme"
                onClick={() => setTheme('dark')}
              >
                <Moon size={15} strokeWidth={1.9} aria-hidden="true" />
                <span className="dr-seg__label">Dark</span>
              </button>
              <button
                type="button"
                className="dr-seg__btn dr-seg__btn--icon"
                aria-pressed={theme === 'light'}
                aria-label="Light theme"
                onClick={() => setTheme('light')}
              >
                <Sun size={15} strokeWidth={1.9} aria-hidden="true" />
                <span className="dr-seg__label">Light</span>
              </button>
            </div>
          </div>
        </div>

        <div className="dr-deck">
          <div className="dr-group dr-group--surface" role="group" aria-label="Surface">
            <span className="dr-caption" aria-hidden="true">Surface</span>
            <div className="dr-seg dr-seg--surface">
              {SURFACES.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="dr-seg__btn"
                    aria-pressed={surface === item.id}
                    onClick={() => chooseSurface(item.id)}
                  >
                    <Icon
                      size={14}
                      strokeWidth={1.9}
                      aria-hidden="true"
                      className="dr-seg__icon"
                    />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <span className="dr-rule" aria-hidden="true" />

          <div className="dr-group dr-group--direction" role="group" aria-label="Direction">
            <span className="dr-caption" aria-hidden="true">Direction</span>
            <div className="dr-dirs">
              {DIRECTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="dr-dir"
                  aria-pressed={direction === item.id}
                  aria-label={`Direction ${item.id.toUpperCase()} — ${item.name}`}
                  onClick={() => chooseDirection(item.id)}
                >
                  <span className="dr-dir__key" aria-hidden="true">
                    {item.id.toUpperCase()}
                  </span>
                  <span className="dr-dir__name">{item.name}</span>
                </button>
              ))}
              <Link
                href={`/interactive?view=gallery&lang=${lang}&theme=${theme}`}
                className="dr-dir dr-dir--link"
                title="Open Direction D — Interactive (local draft)"
                aria-label="Direction D — Interactive — open the local draft preview"
              >
                <span className="dr-dir__key" aria-hidden="true">D</span>
                <span className="dr-dir__name">Interactive</span>
              </Link>
            </div>
          </div>

          <span className="dr-rule" aria-hidden="true" />

          <div className="dr-group dr-group--compare" role="group" aria-label="Compare with">
            <span className="dr-caption" aria-hidden="true">Compare with</span>
            <div className="dr-seg dr-seg--compare">
              <button
                type="button"
                className="dr-seg__btn"
                aria-pressed={!compare}
                aria-label={`Compare off — show ${directionName(direction)} only`}
                onClick={() => chooseCompare('off')}
              >
                Off
              </button>
              {DIRECTIONS.map((item) => {
                const isCurrent = item.id === direction
                const label = `Direction ${item.id.toUpperCase()} — ${item.name}`
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="dr-seg__btn"
                    aria-pressed={compare === item.id}
                    aria-label={
                      isCurrent
                        ? `${label} is the main direction`
                        : `Compare with ${label}`
                    }
                    title={
                      isCurrent
                        ? `${item.name} is shown on its own`
                        : `Compare with ${item.name}`
                    }
                    disabled={isCurrent}
                    onClick={() => chooseCompare(item.id)}
                  >
                    {item.id.toUpperCase()}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </header>

      <main
        className="dr-main"
        id="dr-preview"
        tabIndex={-1}
        aria-label="Direction preview"
        ref={workspaceRef}
      >
        <p className="dr-sr-only" role="status" aria-live="polite">
          {statusLine}
        </p>

        <div className="dr-grid" data-pair={compare ? 'true' : 'false'}>
          {shown.map((id) => {
            const titleId = `dr-frame-title-${id}`
            return (
              <section
                key={id}
                className="dr-frame"
                data-direction={id}
                data-surface={surface}
                aria-labelledby={titleId}
                ref={(node) => {
                  frameRefs.current[id] = node
                }}
              >
                <div className="dr-frame__bar">
                  <h2 className="dr-frame__name" id={titleId}>
                    <span className="dr-frame__key" aria-hidden="true">
                      {id.toUpperCase()}
                    </span>
                    <span>{directionName(id)}</span>
                  </h2>
                  <div className="dr-frame__info">
                    {compare ? (
                      <span className="dr-frame__chip dr-frame__chip--role">
                        {id === direction ? 'Main' : 'Comparison'}
                      </span>
                    ) : null}
                    <span className="dr-frame__chip">Draft</span>
                    <p className="dr-frame__meta">
                      <span>{surfaceLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{langLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>{themeLabel}</span>
                    </p>
                  </div>
                </div>
                <div className="dr-frame__stage">
                  <Concept
                    direction={id}
                    surface={surface}
                    lang={lang}
                    theme={theme}
                    onSurface={(next) => handleConceptSurface(id, next)}
                  />
                </div>
              </section>
            )
          })}
        </div>

        <footer className="dr-foot">
          <span className="dr-foot__label">Local exploration</span>
          <span className="dr-foot__status">Draft — none approved</span>
          <p>
            Three directions, none chosen yet. Dashboard figures are synthetic preview data.
          </p>
        </footer>
      </main>
    </div>
  )
}

export default function DirectionsPage() {
  return (
    <Suspense
      fallback={<div className="dr-root dr-root--gate" data-theme="dark" aria-hidden="true" />}
    >
      <DirectionsGallery />
    </Suspense>
  )
}
