'use client'

import { useEffect, useRef } from 'react'
import styles from './AuroraField.module.css'

/*
 * AuroraField — atmospheric Blue Aurora backdrop.
 *
 * Four soft horizontal light bands (primary / accent / body at low alpha)
 * drift on independent sine paths for 17–33s, and ~80 faint star specks
 * twinkle at random phases over 7–16s. Everything is drawn with a handful of
 * large radial gradients per frame (never per-pixel noise), so the rAF loop
 * stays cheap.
 *
 * Colours are read from the live `--ba-*` tokens at mount and re-read when
 * `data-theme` changes on <html>, so dark and light both stay on-palette.
 * The loop pauses while the field is off-screen (IntersectionObserver) or the
 * tab is hidden, and never starts under `prefers-reduced-motion: reduce` — in
 * that case (and before hydration) the static CSS gradient shows instead.
 */

type AuroraVariant = 'hero' | 'section'

export type AuroraFieldProps = {
  variant?: AuroraVariant
  intensity?: number
  className?: string
  stars?: boolean
}

type Rgb = [number, number, number]

type BandToken = 'primary' | 'accent' | 'body'

type BandSpec = {
  token: BandToken
  /** Horizontal centre as a fraction of the field width. */
  x: number
  /** Vertical centre as a fraction of the field height. */
  y: number
  /** Ellipse radii as a fraction of the field width, so bands stay horizontal on tall phones. */
  rx: number
  ry: number
  driftX: number
  driftY: number
  /** Full sine cycle in seconds. */
  period: number
  phase: number
  alpha: number
}

type StarSpec = {
  x: number
  y: number
  r: number
  phase: number
  period: number
  base: number
}

type Palette = {
  bg: Rgb
  primary: Rgb
  accent: Rgb
  body: Rgb
  light: boolean
}

const TAU = Math.PI * 2
const STAR_COUNT = 80

const BANDS: Record<AuroraVariant, readonly BandSpec[]> = {
  hero: [
    { token: 'primary', x: 0.3, y: 0.38, rx: 0.62, ry: 0.17, driftX: 0.055, driftY: 0.035, period: 21, phase: 0.3, alpha: 0.2 },
    { token: 'accent', x: 0.72, y: 0.56, rx: 0.58, ry: 0.15, driftX: 0.06, driftY: 0.04, period: 26, phase: 1.6, alpha: 0.16 },
    { token: 'body', x: 0.5, y: 0.28, rx: 0.68, ry: 0.12, driftX: 0.045, driftY: 0.03, period: 31, phase: 2.9, alpha: 0.1 },
    { token: 'accent', x: 0.86, y: 0.68, rx: 0.36, ry: 0.13, driftX: 0.04, driftY: 0.035, period: 17, phase: 4.2, alpha: 0.11 },
  ],
  section: [
    { token: 'primary', x: 0.36, y: 0.52, rx: 0.66, ry: 0.16, driftX: 0.05, driftY: 0.03, period: 24, phase: 0.6, alpha: 0.15 },
    { token: 'accent', x: 0.74, y: 0.44, rx: 0.5, ry: 0.14, driftX: 0.055, driftY: 0.035, period: 29, phase: 2.1, alpha: 0.12 },
    { token: 'body', x: 0.56, y: 0.62, rx: 0.7, ry: 0.12, driftX: 0.045, driftY: 0.025, period: 33, phase: 3.8, alpha: 0.08 },
    { token: 'accent', x: 0.16, y: 0.36, rx: 0.34, ry: 0.12, driftX: 0.035, driftY: 0.03, period: 19, phase: 5, alpha: 0.09 },
  ],
}

/* Token fallbacks mirror app/blue-aurora.css; they only apply if a token is
   ever missing. */
const FALLBACK: Palette = {
  bg: [5, 11, 28],
  primary: [0, 110, 255],
  accent: [59, 139, 255],
  body: [185, 207, 240],
  light: false,
}

function parseColor(value: string, fallback: Rgb): Rgb {
  const text = value.trim()
  if (text.startsWith('#')) {
    const hex = text.slice(1)
    const full =
      hex.length === 3
        ? hex
            .split('')
            .map((c) => c + c)
            .join('')
        : hex
    if (full.length === 6) {
      const int = Number.parseInt(full, 16)
      if (Number.isFinite(int)) return [(int >> 16) & 255, (int >> 8) & 255, int & 255]
    }
  }
  const match = text.match(/rgba?\(([^)]+)\)/i)
  if (match) {
    const parts = match[1]
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map((part) => Number.parseFloat(part))
    if (parts.length >= 3 && parts.slice(0, 3).every(Number.isFinite)) {
      return [parts[0], parts[1], parts[2]]
    }
  }
  return fallback
}

function readPalette(): Palette {
  const root = document.documentElement
  const cs = getComputedStyle(root)
  return {
    bg: parseColor(cs.getPropertyValue('--ba-bg'), FALLBACK.bg),
    primary: parseColor(cs.getPropertyValue('--ba-primary'), FALLBACK.primary),
    accent: parseColor(cs.getPropertyValue('--ba-accent'), FALLBACK.accent),
    body: parseColor(cs.getPropertyValue('--ba-body'), FALLBACK.body),
    light: root.dataset.theme === 'light',
  }
}

function makeStars(): StarSpec[] {
  let seed = 0x9e3779b9
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 0x100000000
  }
  return Array.from({ length: STAR_COUNT }, () => ({
    x: rand(),
    y: rand(),
    r: 0.55 + rand() * 0.85,
    phase: rand() * TAU,
    period: 7 + rand() * 9,
    base: 0.3 + rand() * 0.7,
  }))
}

export default function AuroraField({
  variant = 'hero',
  intensity = 1,
  className,
  stars = true,
}: AuroraFieldProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const host = hostRef.current
    const canvas = canvasRef.current
    if (!host || !canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    const root = document.documentElement
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const bands = BANDS[variant] ?? BANDS.hero
    const starList = stars ? makeStars() : []
    const level = Number.isFinite(intensity) ? Math.max(0, intensity) : 1

    let palette = readPalette()
    let width = 0
    let height = 0
    let raf = 0
    let live = false
    let onScreen = true
    let disposed = false

    const draw = (now: number) => {
      if (!width || !height) return
      const t = now / 1000
      const { bg, light } = palette

      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = `rgb(${bg[0]}, ${bg[1]}, ${bg[2]})`
      ctx.fillRect(0, 0, width, height)

      const tint = light ? 0.78 : 1
      for (const band of bands) {
        const color = palette[band.token]
        const theta = (t / band.period) * TAU + band.phase
        const cx = (band.x + band.driftX * Math.sin(theta)) * width
        const cy = (band.y + band.driftY * Math.sin(theta * 0.63 + band.phase * 1.7)) * height
        const rx = band.rx * width * (1 + 0.07 * Math.sin(theta * 0.8 + 0.9))
        const ry = band.ry * width * (1 + 0.09 * Math.cos(theta * 0.55 + band.phase))
        const alpha = Math.min(
          0.85,
          band.alpha * level * tint * (0.85 + 0.15 * Math.sin(theta * 0.7 + 0.4)),
        )
        const head = `rgba(${color[0]}, ${color[1]}, ${color[2]}, `
        ctx.save()
        ctx.translate(cx, cy)
        ctx.scale(rx, ry)
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
        gradient.addColorStop(0, `${head}${alpha})`)
        gradient.addColorStop(0.42, `${head}${alpha * 0.58})`)
        gradient.addColorStop(0.78, `${head}${alpha * 0.16})`)
        gradient.addColorStop(1, `${head}0)`)
        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.arc(0, 0, 1, 0, TAU)
        ctx.fill()
        ctx.restore()
      }

      if (starList.length) {
        const star = palette.body
        const peak = (light ? 0.22 : 0.42) * level
        if (peak > 0.005) {
          const head = `rgba(${star[0]}, ${star[1]}, ${star[2]}, `
          for (const s of starList) {
            const twinkle = 0.5 + 0.5 * Math.sin((t / s.period) * TAU + s.phase)
            const alpha = peak * s.base * (0.25 + 0.75 * twinkle)
            if (alpha < 0.012) continue
            ctx.fillStyle = `${head}${alpha.toFixed(3)})`
            ctx.beginPath()
            ctx.arc(s.x * width, s.y * height, s.r, 0, TAU)
            ctx.fill()
          }
        }
      }
    }

    const resize = () => {
      const rect = host.getBoundingClientRect()
      const nextW = Math.max(1, Math.round(rect.width))
      const nextH = Math.max(1, Math.round(rect.height))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = nextW
      height = nextH
      canvas.width = Math.round(nextW * dpr)
      canvas.height = Math.round(nextH * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const shouldRun = () => !disposed && live && onScreen && !document.hidden && !motionQuery.matches

    const tick = (now: number) => {
      raf = 0
      if (!shouldRun()) return
      draw(now)
      raf = window.requestAnimationFrame(tick)
    }

    const sync = () => {
      if (shouldRun()) {
        if (!raf) raf = window.requestAnimationFrame(tick)
      } else if (raf) {
        window.cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const stopLive = () => {
      if (raf) {
        window.cancelAnimationFrame(raf)
        raf = 0
      }
      live = false
      host.removeAttribute('data-live')
    }

    const startLive = () => {
      if (motionQuery.matches) {
        stopLive()
        return
      }
      if (!live) {
        resize()
        draw(performance.now())
        live = true
        host.dataset.live = 'true'
      }
      sync()
    }

    const resizeObserver = new ResizeObserver(() => {
      if (!live) return
      resize()
      draw(performance.now())
    })
    resizeObserver.observe(host)

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        onScreen = entries.some((entry) => entry.isIntersecting)
        sync()
      },
      { threshold: 0 },
    )
    intersectionObserver.observe(host)

    const themeObserver = new MutationObserver(() => {
      palette = readPalette()
      if (live && !raf) draw(performance.now())
    })
    themeObserver.observe(root, { attributes: true, attributeFilter: ['data-theme'] })

    const onVisibility = () => sync()
    document.addEventListener('visibilitychange', onVisibility)

    const onMotionChange = () => {
      if (motionQuery.matches) stopLive()
      else startLive()
    }
    motionQuery.addEventListener('change', onMotionChange)

    startLive()

    return () => {
      disposed = true
      if (raf) window.cancelAnimationFrame(raf)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      themeObserver.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
      motionQuery.removeEventListener('change', onMotionChange)
      host.removeAttribute('data-live')
    }
  }, [variant, intensity, stars])

  return (
    <div
      ref={hostRef}
      className={className ? `${styles.field} ${className}` : styles.field}
      data-variant={variant}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
    </div>
  )
}
