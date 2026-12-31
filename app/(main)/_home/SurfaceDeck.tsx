'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from 'lucide-react'
import { PRODUCTS } from '@/lib/installProducts'
import { useRelayLang } from '../components/relayLang'
import styles from './SurfaceDeck.module.css'

/*
 * Deck of the four RayuCode surfaces (CLI, VS Code, Desktop, Studio). One card
 * sits flat and fully readable at the front; the others are stacked behind it,
 * lifted, shrunk and leaned out in a small fan (depth via the `--d` custom
 * property). The front card is the only one exposed to assistive tech and the
 * tab order; a polite live region announces it, e.g. "Terminal — 1 of 4".
 *
 * Auto-advance runs every 5s and is drawn as a thin transform-only progress
 * line under the active card. It pauses on hover, focus-within, an in-flight
 * drag, a hidden tab, when the deck scrolls off-screen, and is turned off
 * entirely under reduced motion — the pause button covers the rest (WCAG
 * 2.2.2). The JS timer and the CSS animation share one paused flag and keep the
 * elapsed time, so resuming continues where the line froze.
 */

const AUTO_MS = 5000
const FLING_PX = 48
const DRAG_MAX_PX = 110
const COUNT = 4

type Bi = { en: string; km: string }
type SurfaceKey = 'terminal' | 'vscode' | 'desktop' | 'studio'

interface Surface {
  key: SurfaceKey
  /** Product mark under public/brand/surfaces/. The card title names the
   *  surface, so the mark is decorative and carries no alt text. */
  iconSrc: string
  /** Monochrome glyph painted through a CSS mask so it takes the deck ink;
   *  multi-colour marks (fox, Chrome) ship their own colours as an image. */
  mono?: boolean
  /** Short surface word for the live region, index buttons and card position. */
  short: Bi
  name: string
  line: Bi
  meta: Bi
  href: string
  external?: boolean
  link: Bi
}

const SURFACES: Surface[] = [
  {
    key: 'terminal',
    iconSrc: '/brand/surfaces/terminal.svg',
    mono: true,
    short: { en: 'Terminal', km: 'Terminal' },
    name: PRODUCTS.cli.name,
    line: { en: PRODUCTS.cli.oneLiner, km: 'binary តែមួយ មិនត្រូវការ Node.js។' },
    meta: { en: PRODUCTS.cli.platforms, km: PRODUCTS.cli.platforms },
    href: '/product/cli',
    link: { en: 'Explore Rayu CLI', km: 'ស្វែងយល់ពី Rayu CLI' },
  },
  {
    key: 'vscode',
    iconSrc: '/brand/surfaces/vscode.svg',
    short: { en: 'VS Code', km: 'VS Code' },
    name: PRODUCTS.vscode.name,
    line: { en: PRODUCTS.vscode.oneLiner, km: 'ភ្នាក់ងារដូចគ្នានៅក្នុង editor របស់អ្នក។' },
    meta: { en: PRODUCTS.vscode.platforms, km: PRODUCTS.vscode.platforms },
    href: '/product/vscode',
    link: { en: 'Explore VS Code extension', km: 'ស្វែងយល់ពីផ្នែកបន្ថែម VS Code' },
  },
  {
    key: 'desktop',
    iconSrc: '/brand/surfaces/desktop.svg',
    short: { en: 'Desktop', km: 'Desktop' },
    name: PRODUCTS.desktop.name,
    line: {
      en: PRODUCTS.desktop.oneLiner,
      km: 'កន្លែងធ្វើការពេញលេញ ដោយមាន engine ភ្ជាប់មកជាមួយ។',
    },
    meta: { en: PRODUCTS.desktop.platforms, km: PRODUCTS.desktop.platforms },
    href: '/product/desktop',
    link: { en: 'Explore RayuCode Desktop', km: 'ស្វែងយល់ពី RayuCode Desktop' },
  },
  {
    key: 'studio',
    iconSrc: '/brand/surfaces/studio-chrome.svg',
    short: { en: 'Studio', km: 'Studio' },
    name: PRODUCTS.studio.name,
    line: { en: PRODUCTS.studio.oneLiner, km: 'Rayu នៅក្នុង browser មិនចាំបាច់ដំឡើងអ្វីទេ។' },
    meta: {
      en: PRODUCTS.studio.platforms,
      km: 'browser ទំនើបណាមួយ · មិនចាំបាច់ដំឡើង',
    },
    href: PRODUCTS.studio.url,
    external: true,
    link: { en: `Open ${PRODUCTS.studio.name}`, km: `បើក ${PRODUCTS.studio.name}` },
  },
]

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function twoDigits(value: number) {
  return String(value).padStart(2, '0')
}

export default function SurfaceDeck() {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [hovering, setHovering] = useState(false)
  const [focusWithin, setFocusWithin] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [dragX, setDragX] = useState(0)
  const [hidden, setHidden] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [inView, setInView] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const moved = useRef(false)
  const elapsedRef = useRef(0)
  const startedRef = useRef<number | null>(null)

  const paused =
    !playing || hovering || focusWithin || dragging || hidden || reduced || !inView

  /** Manual move: restart the 5s cycle from zero. */
  const show = useCallback((next: number) => {
    elapsedRef.current = 0
    startedRef.current = null
    setIndex(((next % COUNT) + COUNT) % COUNT)
  }, [])

  const step = useCallback((delta: number) => {
    elapsedRef.current = 0
    startedRef.current = null
    setIndex((current) => (current + delta + COUNT) % COUNT)
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    const sync = () => setHidden(document.hidden)
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1]
        if (entry) setInView(entry.isIntersecting)
      },
      { threshold: 0.3 },
    )
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (paused) {
      if (startedRef.current !== null) {
        elapsedRef.current = Math.min(
          AUTO_MS,
          elapsedRef.current + performance.now() - startedRef.current,
        )
        startedRef.current = null
      }
      return
    }
    startedRef.current = performance.now()
    const remaining = Math.max(250, AUTO_MS - elapsedRef.current)
    const timer = window.setTimeout(() => {
      elapsedRef.current = 0
      startedRef.current = null
      setIndex((index + 1) % COUNT)
    }, remaining)
    return () => {
      window.clearTimeout(timer)
      if (startedRef.current !== null) {
        elapsedRef.current = Math.min(
          AUTO_MS,
          elapsedRef.current + performance.now() - startedRef.current,
        )
        startedRef.current = null
      }
    }
  }, [paused, index])

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    moved.current = false
    setDragging(true)
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      /* capture can fail if the pointer is already gone; the drag still tracks */
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current
    if (!start || start.id !== event.pointerId) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!moved.current && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
      moved.current = true
    }
    if (!moved.current || reduced) return
    setDragX(clamp(dx, -DRAG_MAX_PX, DRAG_MAX_PX))
  }

  const endDrag = (event: PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const start = drag.current
    if (!start || start.id !== event.pointerId) return
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (!cancelled && Math.abs(dx) >= FLING_PX && Math.abs(dx) > Math.abs(dy)) {
      step(dx < 0 ? 1 : -1)
    }
    drag.current = null
    setDragX(0)
    setDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      step(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      step(-1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      show(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      show(COUNT - 1)
    }
  }

  const onPointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') setHovering(true)
  }

  const onPointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') setHovering(false)
  }

  const onFocus = () => setFocusWithin(true)

  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setFocusWithin(false)
    }
  }

  const front = SURFACES[index]
  const position = `${twoDigits(index + 1)} / ${twoDigits(COUNT)}`

  return (
    <section className={styles.section} id="features" aria-labelledby="surface-deck-title">
      <div className={styles.inner}>
        <header className={styles.head}>
          <p className={styles.kicker}>{km ? 'ផ្ទាំងប្រើប្រាស់' : 'Surfaces'}</p>
          <h2 id="surface-deck-title" className={styles.title} data-hm="head">
            {km ? 'គ្រប់ទីកន្លែងដែលអ្នកធ្វើការ' : 'Everywhere you work'}
          </h2>
          <p className={styles.lead} data-hm="lead">
            {km
              ? 'ផ្ទាំងទាំងបួនក្នុងជង់តែមួយ — អូស ឬចុចដើម្បីមើល។'
              : 'Four surfaces, one stack. Swipe, drag, or use the arrow keys to move through them.'}
          </p>
        </header>

        <div
          className={styles.deckWrap}
          style={{ '--auto-ms': `${AUTO_MS}ms` } as CSSProperties}
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
          onFocus={onFocus}
          onBlur={onBlur}
        >
          <div className={styles.deck}>
            <div
              ref={stageRef}
              className={styles.stage}
              data-dragging={dragging || undefined}
              role="group"
              aria-roledescription={km ? 'ការរុញផ្ទាំង' : 'carousel'}
              aria-label={
                km
                  ? 'ផ្ទាំង RayuCode។ ចុច ព្រួញឆ្វេង ឬ ព្រួញស្តាំ ដើម្បីប្តូរ។'
                  : 'RayuCode surfaces. Press Left or Right arrow to change cards.'
              }
              tabIndex={0}
              onKeyDown={onKeyDown}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={(event) => endDrag(event, false)}
              onPointerCancel={(event) => endDrag(event, true)}
              onClickCapture={(event) => {
                if (!moved.current) return
                moved.current = false
                event.preventDefault()
                event.stopPropagation()
              }}
            >
              {SURFACES.map((surface, positionIndex) => {
                const depth = (positionIndex - index + COUNT) % COUNT
                const isFront = depth === 0
                const style = {
                  '--d': depth,
                  '--sign': depth % 2 === 1 ? -1 : 1,
                  '--o': depth === 0 ? 1 : depth === 1 ? 0.72 : depth === 2 ? 0.42 : 0,
                  '--dx': isFront ? `${dragX}px` : '0px',
                  '--drag-rot': isFront && dragX ? `${(dragX * 0.03).toFixed(2)}deg` : '0deg',
                  zIndex: COUNT - depth,
                } as CSSProperties
                return (
                  <article
                    key={surface.key}
                    className={`${styles.card}${isFront ? ` ${styles.front}` : ''}`}
                    data-surface={surface.key}
                    data-depth={depth}
                    aria-hidden={isFront ? undefined : true}
                    style={style}
                  >
                    <div className={styles.cardTop}>
                      {surface.mono ? (
                        <span
                          className={`${styles.cardIcon} ${styles.cardIconMono}`}
                          style={
                            { '--brand-mask': `url(${surface.iconSrc})` } as CSSProperties
                          }
                          aria-hidden="true"
                        />
                      ) : (
                        <Image
                          className={styles.cardIcon}
                          src={surface.iconSrc}
                          alt=""
                          width={24}
                          height={24}
                          unoptimized
                          aria-hidden="true"
                        />
                      )}
                      <span className={styles.cardPos} aria-hidden="true">
                        {position}
                      </span>
                    </div>
                    <h3 className={styles.cardTitle}>{surface.name}</h3>
                    <p className={styles.cardLine}>{surface.line[lang]}</p>
                    <p className={styles.cardMeta}>{surface.meta[lang]}</p>
                    {surface.external ? (
                      <a
                        className={styles.cardLink}
                        href={surface.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        tabIndex={isFront ? 0 : -1}
                      >
                        {surface.link[lang]}
                        <ArrowRight
                          className={styles.cardArrow}
                          size={16}
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                        <span className={styles.srOnly}>
                          {km ? ' (បើកក្នុងផ្ទាំងថ្មី)' : ' (opens in a new tab)'}
                        </span>
                      </a>
                    ) : (
                      <Link
                        className={styles.cardLink}
                        href={surface.href}
                        tabIndex={isFront ? 0 : -1}
                      >
                        {surface.link[lang]}
                        <ArrowRight
                          className={styles.cardArrow}
                          size={16}
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </Link>
                    )}
                  </article>
                )
              })}
            </div>

            {!reduced && (
              <div className={styles.progressTrack} aria-hidden="true">
                <span
                  key={index}
                  className={styles.progressFill}
                  style={{ animationPlayState: paused ? 'paused' : 'running' }}
                />
              </div>
            )}
          </div>

          <div className={styles.nav}>
            <div className={styles.controls}>
              <button
                type="button"
                className={styles.ctrl}
                data-action="prev"
                onClick={() => step(-1)}
                aria-label={km ? 'ផ្ទាំងមុន' : 'Previous surface'}
              >
                <ChevronLeft size={20} strokeWidth={2} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={styles.ctrl}
                data-action="play-pause"
                onClick={() => setPlaying((value) => !value)}
                aria-pressed={!playing}
                aria-label={
                  playing
                    ? km
                      ? 'ផ្អាកការបត់ជាស្វ័យប្រវត្តិ'
                      : 'Pause auto-advance'
                    : km
                      ? 'បន្តការបត់ជាស្វ័យប្រវត្តិ'
                      : 'Start auto-advance'
                }
              >
                {playing ? (
                  <Pause size={20} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Play size={20} strokeWidth={2} aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                className={styles.ctrl}
                data-action="next"
                onClick={() => step(1)}
                aria-label={km ? 'ផ្ទាំងបន្ទាប់' : 'Next surface'}
              >
                <ChevronRight size={20} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            <div
              className={styles.tabs}
              role="group"
              aria-label={km ? 'ជ្រើសរើសផ្ទាំង' : 'Choose a surface'}
            >
              {SURFACES.map((surface, positionIndex) => (
                <button
                  key={surface.key}
                  type="button"
                  className={styles.tab}
                  data-tab={surface.key}
                  aria-current={positionIndex === index ? 'true' : undefined}
                  onClick={() => show(positionIndex)}
                >
                  {surface.short[lang]}
                </button>
              ))}
            </div>
          </div>

          <p className={styles.srOnly} aria-live="polite" aria-atomic="true">
            {km
              ? `${front.short[lang]} — ${index + 1}/${COUNT}`
              : `${front.short[lang]} — ${index + 1} of ${COUNT}`}
          </p>
        </div>
      </div>
    </section>
  )
}
