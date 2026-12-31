'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Code,
  GraduationCap,
  Pause,
  Play,
  Sparkles,
  Users,
  type LucideIcon,
} from 'lucide-react'
import LocalText from '../components/LocalText'
import { useRelayLang } from '../components/relayLang'
import s from './about.module.css'

/*
 * AudienceDeck — the four audiences who use RayuCode, as a fanned 3D stack.
 * One card sits forward and readable; its neighbours lean out behind it. The
 * front card is the only one exposed to assistive tech and the tab order, and
 * a polite live region announces it, e.g. "Students — 1 of 4".
 *
 * Auto-advance runs every 6s and is drawn as a thin transform-only progress
 * line under the stack. It pauses on hover, focus-within, an in-flight drag, a
 * hidden tab, when the deck scrolls off-screen, under reduced motion, and via
 * the pause button (WCAG 2.2.2). The JS timer and the CSS animation share one
 * paused flag and keep the elapsed time, so resuming continues where the line
 * froze.
 */

const AUTO_MS = 6000
const FLING_PX = 44
const DRAG_MAX_PX = 96
const COUNT = 4

interface Persona {
  id: 'students' | 'developers' | 'businesses' | 'everyone'
  href: string
  Icon: LucideIcon
  nameEn: string
  nameKm: string
  lineEn: string
  lineKm: string
  showEn: string
  showKm: string
}

const PERSONAS: readonly Persona[] = [
  {
    id: 'students',
    href: '/download',
    Icon: GraduationCap,
    nameEn: 'Students',
    nameKm: 'និស្សិត',
    lineEn: 'Learn faster, build real things.',
    lineKm: 'រៀនលឿន និងបង្កើតរបស់ពិត។',
    showEn: 'Show Students card',
    showKm: 'បង្ហាញកាត និស្សិត',
  },
  {
    id: 'developers',
    href: '/download',
    Icon: Code,
    nameEn: 'Developers',
    nameKm: 'អ្នកអភិវឌ្ឍន៍',
    lineEn: 'Ship more with less friction.',
    lineKm: 'បង្កើតបានច្រើន ជាមួយឧបសគ្គតិច។',
    showEn: 'Show Developers card',
    showKm: 'បង្ហាញកាត អ្នកអភិវឌ្ឍន៍',
  },
  {
    id: 'businesses',
    href: '/plans',
    Icon: Briefcase,
    nameEn: 'Businesses',
    nameKm: 'អាជីវកម្ម',
    lineEn: 'Powerful AI without enterprise prices.',
    lineKm: 'AI ដ៏មានឥទ្ធិពល ដោយគ្មានតម្លៃសហគ្រាស។',
    showEn: 'Show Businesses card',
    showKm: 'បង្ហាញកាត អាជីវកម្ម',
  },
  {
    id: 'everyone',
    href: '/download',
    Icon: Users,
    nameEn: 'Everyone',
    nameKm: 'អ្នកទាំងអស់គ្នា',
    lineEn: 'The latest AI, within everyone’s reach.',
    lineKm: 'AI ថ្មីបំផុត សម្រាប់មនុស្សគ្រប់គ្នា។',
    showEn: 'Show Everyone card',
    showKm: 'បង្ហាញកាត អ្នកទាំងអស់គ្នា',
  },
]

interface Pose {
  tx: string
  ty: string
  tz: string
  ry: string
  rz: string
  sc: string
  op: string
  z: number
}

const POSES: Record<number, Pose> = {
  0: { tx: '0%', ty: '0px', tz: '60px', ry: '0deg', rz: '0deg', sc: '1', op: '1', z: 4 },
  '-1': { tx: '-44%', ty: '18px', tz: '-80px', ry: '12deg', rz: '-5deg', sc: '.86', op: '.72', z: 3 },
  1: { tx: '44%', ty: '18px', tz: '-80px', ry: '-12deg', rz: '5deg', sc: '.86', op: '.72', z: 3 },
  2: { tx: '6%', ty: '32px', tz: '-170px', ry: '-4deg', rz: '0deg', sc: '.76', op: '0', z: 2 },
}

function offsetFor(index: number, active: number) {
  const d = (index - active + PERSONAS.length) % PERSONAS.length
  return d === PERSONAS.length - 1 ? -1 : d
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

export default function AudienceDeck() {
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
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const rafRef = useRef<number | null>(null)
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const moved = useRef(false)
  const elapsedRef = useRef(0)
  const startedRef = useRef<number | null>(null)

  const paused =
    !playing || hovering || focusWithin || dragging || hidden || reduced || !inView
  const ambientPaused = hidden || reduced || !inView

  /** Manual move: restart the 6s cycle from zero. */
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
    const root = rootRef.current
    if (!root) return
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1]
        if (entry) setInView(entry.isIntersecting)
      },
      { threshold: 0.25 },
    )
    observer.observe(root)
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
      setIndex((current) => (current + 1) % COUNT)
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

  const resetTilt = useCallback(() => {
    const el = stageRef.current
    if (!el) return
    el.style.removeProperty('--tilt-x')
    el.style.removeProperty('--tilt-y')
  }, [])

  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    },
    [],
  )

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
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

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = drag.current
    if (start && start.id === event.pointerId) {
      const dx = event.clientX - start.x
      const dy = event.clientY - start.y
      if (!moved.current && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        moved.current = true
      }
      if (moved.current && !reduced) {
        setDragX(clamp(dx, -DRAG_MAX_PX, DRAG_MAX_PX))
      }
      return
    }
    if (event.pointerType !== 'mouse' || rafRef.current !== null) return
    if (reduced || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const { clientX, clientY } = event
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null
      const el = stageRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const px = (clientX - rect.left) / rect.width - 0.5
      const py = (clientY - rect.top) / rect.height - 0.5
      el.style.setProperty('--tilt-x', `${(-py * 7).toFixed(2)}deg`)
      el.style.setProperty('--tilt-y', `${(px * 12).toFixed(2)}deg`)
    })
  }

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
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

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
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

  const onPointerEnter = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') setHovering(true)
  }

  const onPointerLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') {
      setHovering(false)
      resetTilt()
    }
  }

  const onFocus = () => setFocusWithin(true)

  const onBlur = (event: ReactFocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setFocusWithin(false)
    }
  }

  const active = PERSONAS[index]

  return (
    <div
      ref={rootRef}
      className={s.audience}
      data-active={active.id}
      data-ambient={ambientPaused ? 'pause' : 'run'}
      data-rv="card"
      style={{ '--rv-i': 2, '--auto-ms': `${AUTO_MS}ms` } as CSSProperties}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <div className={s.audienceHead}>
        <p className={s.kicker}>
          <Sparkles size={16} strokeWidth={2} aria-hidden="true" />
          <LocalText en="Who it is for" km="សម្រាប់នរណា" />
        </p>
        <p className={s.audienceCount} aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
          <span> / {String(COUNT).padStart(2, '0')}</span>
        </p>
      </div>

      <div
        ref={stageRef}
        className={s.stage}
        data-dragging={dragging ? 'true' : undefined}
        role="group"
        aria-roledescription={km ? 'ក្រុមកាត' : 'carousel'}
        aria-label={
          km
            ? 'រាយុកូដ សម្រាប់នរណា។ ចុចព្រួញឆ្វេង ឬព្រួញស្តាំ ដើម្បីប្តូរ។'
            : 'Who RayuCode is for. Press Left or Right arrow to change cards.'
        }
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(event) => endDrag(event, false)}
        onPointerCancel={(event) => endDrag(event, true)}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          if (!moved.current) return
          moved.current = false
          event.preventDefault()
          event.stopPropagation()
        }}
      >
        <div className={s.tilt}>
          <ul className={s.deck} style={{ '--drag-x': `${dragX}px` } as CSSProperties}>
            {PERSONAS.map((persona, i) => {
              const k = offsetFor(i, index)
              const pose = POSES[k]
              const isActive = k === 0
              const Icon = persona.Icon
              const style = {
                '--tx': pose.tx,
                '--ty': pose.ty,
                '--tz': pose.tz,
                '--ry': pose.ry,
                '--rz': pose.rz,
                '--sc': pose.sc,
                '--op': pose.op,
                zIndex: pose.z,
                pointerEvents: k === 2 ? 'none' : undefined,
              } as CSSProperties
              return (
                <li
                  key={persona.id}
                  className={s.card}
                  data-persona={persona.id}
                  data-k={k}
                  data-active={isActive ? 'true' : 'false'}
                  aria-hidden={isActive ? undefined : true}
                  style={style}
                >
                  <div className={s.cardShell} data-tone={persona.id}>
                    <div className={s.field} aria-hidden="true" />
                    <Icon
                      className={s.cardGlyph}
                      size={150}
                      strokeWidth={1}
                      aria-hidden="true"
                    />
                    <div className={s.cardTop}>
                      <span className={s.cardNum} aria-hidden="true">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <div className={s.cardBody}>
                      <p className={s.cardName}>
                        <LocalText en={persona.nameEn} km={persona.nameKm} />
                      </p>
                      <p className={s.cardLine}>
                        <LocalText en={persona.lineEn} km={persona.lineKm} />
                      </p>
                      <Link
                        className={s.cardLink}
                        href={persona.href}
                        tabIndex={isActive ? 0 : -1}
                        draggable={false}
                      >
                        <LocalText en="Open" km="បើក" />
                        <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                  {!isActive && (
                    <button
                      type="button"
                      className={s.select}
                      tabIndex={-1}
                      onClick={() => show(i)}
                      aria-label={km ? persona.showKm : persona.showEn}
                    />
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </div>

      {!reduced && (
        <div className={s.progressTrack} aria-hidden="true">
          <span
            key={index}
            className={s.progressFill}
            style={{ animationPlayState: paused ? 'paused' : 'running' }}
          />
        </div>
      )}

      <div className={s.controls}>
        <div
          className={s.dots}
          role="group"
          aria-label={km ? 'ជ្រើសរើសក្រុមអ្នកប្រើ' : 'Choose an audience'}
        >
          {PERSONAS.map((persona, i) => (
            <button
              key={persona.id}
              type="button"
              className={s.dot}
              aria-pressed={index === i}
              aria-label={km ? persona.showKm : persona.showEn}
              onClick={() => show(i)}
            >
              <LocalText en={persona.nameEn} km={persona.nameKm} />
            </button>
          ))}
        </div>
        <div className={s.arrows}>
          <button
            type="button"
            className={s.arrowBtn}
            onClick={() => step(-1)}
            aria-label={km ? 'កាតមុន' : 'Previous card'}
          >
            <ChevronLeft size={20} strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={s.arrowBtn}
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
            className={s.arrowBtn}
            onClick={() => step(1)}
            aria-label={km ? 'កាតបន្ទាប់' : 'Next card'}
          >
            <ChevronRight size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {km
          ? `${active.nameKm} — ${index + 1} ក្នុងចំណោម ${COUNT}`
          : `${active.nameEn} — ${index + 1} of ${COUNT}`}
      </p>
    </div>
  )
}
