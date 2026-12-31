'use client'

import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'

/**
 * Client behaviour for /social.
 *
 * One-shot entrances: content renders visible by default; only `data-soc-reveal`
 * blocks that start below the fold are marked pending, then revealed the first
 * time they enter view and released once the rise settles. Focus or anchors
 * release pending blocks immediately so nothing stays hidden.
 *
 * Cursor spotlight: one delegated pointermove writes the cursor position into
 * the hovered `[data-soc-spot]` row as `--soc-x` / `--soc-y`; the glow itself
 * is a radial gradient in social.module.css. Touch pointers and reduced motion
 * skip it.
 */
const SETTLE_MS = 1200

export default function SocialMotion({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (typeof IntersectionObserver === 'undefined') return

    const targets = Array.from(host.querySelectorAll<HTMLElement>('[data-soc-reveal]'))
    if (!targets.length) return
    const viewport = window.innerHeight || document.documentElement.clientHeight
    const pending = new Set<HTMLElement>()
    const timers = new Map<HTMLElement, number>()

    for (const el of targets) {
      if (el.getBoundingClientRect().top < viewport) continue
      pending.add(el)
      el.setAttribute('data-soc-reveal', 'pending')
    }
    if (!pending.size) return

    const clean = (el: HTMLElement) => {
      el.removeAttribute('data-soc-reveal')
      const timer = timers.get(el)
      if (timer !== undefined) {
        window.clearTimeout(timer)
        timers.delete(el)
      }
    }

    const release = (el: HTMLElement) => {
      if (!pending.delete(el)) return
      observer.unobserve(el)
      clean(el)
    }

    const reveal = (el: HTMLElement) => {
      if (!pending.delete(el)) return
      observer.unobserve(el)
      el.setAttribute('data-soc-reveal', 'in')
      timers.set(
        el,
        window.setTimeout(() => clean(el), SETTLE_MS),
      )
    }

    const observer = new IntersectionObserver(
      (records) => {
        for (const record of records) {
          if (record.isIntersecting) reveal(record.target as HTMLElement)
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -4% 0px' },
    )
    pending.forEach((el) => observer.observe(el))

    const onFocusIn = (event: FocusEvent) => {
      let node =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>('[data-soc-reveal]')
          : null
      while (node) {
        release(node)
        node = node.parentElement?.closest<HTMLElement>('[data-soc-reveal]') ?? null
      }
    }
    host.addEventListener('focusin', onFocusIn, true)

    return () => {
      observer.disconnect()
      host.removeEventListener('focusin', onFocusIn, true)
      timers.forEach((timer) => window.clearTimeout(timer))
      pending.forEach((el) => el.removeAttribute('data-soc-reveal'))
    }
  }, [])

  const trackSpotlight = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return
    const target =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>('[data-soc-spot]')
        : null
    if (!target) return
    const rect = target.getBoundingClientRect()
    target.style.setProperty('--soc-x', `${(event.clientX - rect.left).toFixed(1)}px`)
    target.style.setProperty('--soc-y', `${(event.clientY - rect.top).toFixed(1)}px`)
  }

  return (
    <div ref={hostRef} className={className} onPointerMove={trackSpotlight}>
      {children}
    </div>
  )
}
