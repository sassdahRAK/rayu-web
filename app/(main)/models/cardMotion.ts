'use client'

/**
 * Shared motion for the /models catalog cards, mirroring the home's
 * ModelTiltCards: pointer tilt up to ±6° toward the cursor, a masked spotlight
 * ring plus interior glare driven by --mx/--my, and a 7s ambient float per card
 * with a phase offset. The float is gated by `data-live` on the grid (on-screen
 * and tab visible) and pauses on hover/focus-within in CSS; the tilt/spotlight
 * only run on a mouse pointer while prefers-reduced-motion is off.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react'

/** Must match the float keyframes duration in models.module.css (cardFloat). */
export const CARD_FLOAT_CYCLE_S = 7
/** Phase offsets: neighbouring cards start a fraction of the cycle apart. */
export const CARD_FLOAT_PHASES = 6
/** Tilt variables (--tx/--ty, −1..1); cleared on leave so the card springs back. */
const TILT_VARS = ['--tx', '--ty'] as const

/** Per-card float delay (negative, so cards begin mid-cycle out of phase). */
export function cardFloatDelay(index: number): string {
  return `${(-(index % CARD_FLOAT_PHASES) * (CARD_FLOAT_CYCLE_S / CARD_FLOAT_PHASES)).toFixed(2)}s`
}

export function useCardTilt<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const frameRef = useRef(0)
  const reducedRef = useRef(false)
  const pointRef = useRef<{ x: number; y: number } | null>(null)

  const flush = useCallback(() => {
    frameRef.current = 0
    const card = ref.current
    const point = pointRef.current
    if (!card || !point) return
    const rect = card.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = Math.min(1, Math.max(0, (point.x - rect.left) / rect.width))
    const py = Math.min(1, Math.max(0, (point.y - rect.top) / rect.height))
    card.style.setProperty('--tx', (px * 2 - 1).toFixed(3))
    card.style.setProperty('--ty', (py * 2 - 1).toFixed(3))
    card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
    card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
    card.dataset.tilt = 'on'
  }, [])

  /** Springs the tilt home; --mx/--my stay put so the spotlight fades in place. */
  const resetTilt = useCallback(() => {
    if (frameRef.current) {
      cancelAnimationFrame(frameRef.current)
      frameRef.current = 0
    }
    pointRef.current = null
    const card = ref.current
    if (!card) return
    for (const name of TILT_VARS) card.style.removeProperty(name)
    delete card.dataset.tilt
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

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<T>) => {
      if (event.pointerType !== 'mouse' || reducedRef.current) return
      pointRef.current = { x: event.clientX, y: event.clientY }
      if (!frameRef.current) frameRef.current = requestAnimationFrame(flush)
    },
    [flush],
  )

  return {
    ref,
    onPointerMove,
    onPointerLeave: resetTilt,
    onPointerCancel: resetTilt,
  }
}

/**
 * Ambient-float gate for a card grid: true only while the grid is on screen
 * and the tab is visible. `hasGrid` reflects whether the grid is mounted, so
 * the observer re-attaches when a filter empties and refills the grid.
 */
export function useCardGridLive(gridRef: RefObject<Element | null>, hasGrid: boolean): boolean {
  const [live, setLive] = useState(false)

  useEffect(() => {
    const grid = gridRef.current
    if (!grid) {
      setLive(false)
      return
    }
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
      observer.observe(grid)
    }
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', sync)
      setLive(false)
    }
  }, [gridRef, hasGrid])

  return live
}
