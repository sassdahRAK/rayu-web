'use client'

import { useEffect } from 'react'

/**
 * One-shot entrance and loop gating for the About page.
 *
 * Content is visible by default (SSR, no JS, reduced motion). After hydration
 * each `[data-rv]` element gets `data-rv-in` the first time it enters the
 * viewport, plays one 700ms rise (staggered by `--rv-i`), then the attribute
 * is removed so hover transforms own the element again.
 *
 * `[data-loop]` elements (the ledger's "now" marker) get `data-loop-run` only
 * while they are on screen and the tab is visible; the CSS pauses their loop
 * otherwise, and never starts it under `prefers-reduced-motion`.
 */
const SETTLE_MS = 1500

export default function AboutReveal() {
  useEffect(() => {
    const root = document.getElementById('about-page')
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (typeof IntersectionObserver === 'undefined') return

    const cleanups: Array<() => void> = []
    const timers = new Set<number>()

    const revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const el = entry.target as HTMLElement
          revealObserver.unobserve(el)
          el.setAttribute('data-rv-in', '')
          const timer = window.setTimeout(() => {
            timers.delete(timer)
            el.removeAttribute('data-rv-in')
          }, SETTLE_MS)
          timers.add(timer)
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -4% 0px' },
    )
    root.querySelectorAll<HTMLElement>('[data-rv]').forEach((el) => revealObserver.observe(el))
    cleanups.push(() => revealObserver.disconnect())

    const loops = Array.from(root.querySelectorAll<HTMLElement>('[data-loop]'))
    if (loops.length) {
      const visible = new Map<HTMLElement, boolean>()
      const sync = () => {
        for (const el of loops) {
          if (visible.get(el) === true && !document.hidden) el.setAttribute('data-loop-run', 'true')
          else el.removeAttribute('data-loop-run')
        }
      }
      const loopObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            visible.set(entry.target as HTMLElement, entry.isIntersecting)
          }
          sync()
        },
        { threshold: 0 },
      )
      loops.forEach((el) => loopObserver.observe(el))
      document.addEventListener('visibilitychange', sync)
      cleanups.push(() => {
        loopObserver.disconnect()
        document.removeEventListener('visibilitychange', sync)
      })
    }

    return () => {
      cleanups.forEach((fn) => fn())
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [])

  return null
}
