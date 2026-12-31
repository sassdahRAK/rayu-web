'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import s from './product.module.css'

/**
 * Tilt + spotlight wrapper for the product visual panels.
 *
 * Mirrors the homepage model-card pattern: on fine pointers with motion
 * allowed the panel tilts a few degrees toward the cursor (rAF-throttled,
 * springs back on leave) while --tx/--ty drive the tilt and --mx/--my drive a
 * masked spotlight ring plus a soft glare wash. A slow 7s float runs on the
 * outer wrapper only while the panel is on-screen and the tab visible, pauses
 * on hover or focus, and never exists under prefers-reduced-motion (the JS
 * also clears the tilt vars when the user prefers reduced motion).
 */

/** Must match the pmFloat keyframes duration in product.module.css. */
const FLOAT_CYCLE_S = 7
/** Tilt variables (--tx/--ty, −1..1); cleared on leave so the panel springs back. */
const TILT_VARS = ['--tx', '--ty'] as const

export default function TiltPanel({
  children,
  className,
  floatIndex = 0,
  reveal = true,
  ariaHidden = false,
}: {
  children: ReactNode
  className?: string
  /** Stagger the ambient float: index * (7s / 6), matching the homepage cadence. */
  floatIndex?: number
  /** Mark the panel for the one-shot viewport reveal (ProductReveal). */
  reveal?: boolean
  ariaHidden?: boolean
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef(0)
  const reducedRef = useRef(false)
  const pointRef = useRef<{ x: number; y: number } | null>(null)
  const [live, setLive] = useState(false)

  const flush = useCallback(() => {
    frameRef.current = 0
    const panel = panelRef.current
    const point = pointRef.current
    if (!panel || !point) return
    const rect = panel.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = Math.min(1, Math.max(0, (point.x - rect.left) / rect.width))
    const py = Math.min(1, Math.max(0, (point.y - rect.top) / rect.height))
    panel.style.setProperty('--tx', (px * 2 - 1).toFixed(3))
    panel.style.setProperty('--ty', (py * 2 - 1).toFixed(3))
    panel.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
    panel.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
    panel.dataset.tilt = 'on'
  }, [])

  /** Springs the tilt home; --mx/--my stay put so the spotlight fades in place. */
  const resetTilt = useCallback(() => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current)
      frameRef.current = 0
    }
    pointRef.current = null
    const panel = panelRef.current
    if (!panel) return
    for (const name of TILT_VARS) panel.style.removeProperty(name)
    delete panel.dataset.tilt
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      reducedRef.current = mq.matches
      if (mq.matches) resetTilt()
    }
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [resetTilt])

  useEffect(
    () => () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current)
    },
    [],
  )

  // The ambient float only runs while the panel is on screen and the tab is
  // visible; off-screen or hidden panels hold a static pose.
  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    let onScreen = typeof IntersectionObserver === 'undefined'
    let observer: IntersectionObserver | null = null
    const sync = () => setLive(onScreen && !document.hidden)
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) onScreen = entry.isIntersecting
          sync()
        },
        { threshold: 0.1 },
      )
      observer.observe(wrap)
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  const handleMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || reducedRef.current) return
    pointRef.current = { x: event.clientX, y: event.clientY }
    if (!frameRef.current) frameRef.current = requestAnimationFrame(flush)
  }

  const panelClass = className ? `${className} ${s.tiltPanel}` : s.tiltPanel
  const delay = floatIndex
    ? `${(-floatIndex * (FLOAT_CYCLE_S / 6)).toFixed(2)}s`
    : undefined

  return (
    <div
      ref={wrapRef}
      className={s.pmFloat}
      style={delay ? ({ '--pm-float-delay': delay } as CSSProperties) : undefined}
      data-pm-live={live ? 'true' : undefined}
    >
      <div
        ref={panelRef}
        className={panelClass}
        data-pm-reveal={reveal ? 'panel' : undefined}
        aria-hidden={ariaHidden ? 'true' : undefined}
        onPointerMove={handleMove}
        onPointerLeave={resetTilt}
        onPointerCancel={resetTilt}
      >
        {children}
        <span className={s.pmGlare} aria-hidden="true" />
      </div>
    </div>
  )
}
