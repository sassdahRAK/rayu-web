'use client'

import { useEffect } from 'react'

/**
 * One-shot, viewport-entry motion for the /product family, plus terminal
 * cursor liveness.
 *
 * Content renders visible by default (SSR, no JS, reduced motion). Only
 * elements marked `data-pm-reveal` that start below the fold get
 * `data-pm-in` the first time they enter view; the attribute is removed once
 * the animation settles. Elements already on screen, reached by an anchor, or
 * focused before entry stay static. A `data-pm-stagger` parent steps its own
 * `data-pm-reveal` children 60ms apart via `--pm-i`.
 *
 * Terminal cursors (`data-pm-blink`) get `data-pm-on` only while they are on
 * screen and the tab is visible; the 1s blink lives in product.module.css
 * under prefers-reduced-motion: no-preference, so reduced-motion and no-JS
 * readers get a plain static caret.
 */
const SETTLE_MS = 2400

export default function ProductReveal() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-pm-page]')
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (typeof IntersectionObserver === 'undefined') return

    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-pm-reveal]'))
    if (!targets.length) return

    const staggered = new Set<HTMLElement>()
    for (const group of Array.from(root.querySelectorAll<HTMLElement>('[data-pm-stagger]'))) {
      const children = Array.from(group.querySelectorAll<HTMLElement>('[data-pm-reveal]'))
      children.forEach((el, index) => {
        if (el.closest('[data-pm-stagger]') !== group) return
        if (el.style.getPropertyValue('--pm-i')) return
        el.style.setProperty('--pm-i', String(index))
        staggered.add(el)
      })
    }

    const pending = new Set<HTMLElement>()
    const timers = new Map<HTMLElement, number>()
    let observer: IntersectionObserver | null = null

    const releaseStagger = (el: HTMLElement) => {
      if (!staggered.delete(el)) return
      el.style.removeProperty('--pm-i')
    }

    const settle = (el: HTMLElement) => {
      el.removeAttribute('data-pm-in')
      releaseStagger(el)
      el.removeEventListener('animationend', onAnimationEnd)
      const timer = timers.get(el)
      if (timer !== undefined) {
        window.clearTimeout(timer)
        timers.delete(el)
      }
    }

    function onAnimationEnd(event: AnimationEvent) {
      const el = event.currentTarget as HTMLElement
      if (typeof el.getAnimations === 'function') {
        const running = el
          .getAnimations({ subtree: true })
          .some((animation) => animation.playState === 'running')
        if (running) return
      }
      settle(el)
    }

    const stop = (el: HTMLElement) => {
      observer?.unobserve(el)
      pending.delete(el)
      releaseStagger(el)
    }

    const reveal = (el: HTMLElement) => {
      if (!pending.delete(el)) return
      observer?.unobserve(el)
      el.setAttribute('data-pm-in', '')
      el.addEventListener('animationend', onAnimationEnd)
      timers.set(
        el,
        window.setTimeout(() => settle(el), SETTLE_MS),
      )
    }

    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) reveal(entry.target as HTMLElement)
        }
      },
      { threshold: 0.18, rootMargin: '0px 0px -5% 0px' },
    )

    const hashTarget = () => {
      const raw = window.location.hash.slice(1)
      if (!raw) return null
      try {
        return document.getElementById(decodeURIComponent(raw))
      } catch {
        return null
      }
    }

    const anchor = hashTarget()
    const viewport = window.innerHeight || document.documentElement.clientHeight
    for (const el of targets) {
      if (el.getBoundingClientRect().top < viewport) continue
      if (anchor && anchor.contains(el)) continue
      pending.add(el)
      observer.observe(el)
    }

    const settleSection = (target: Element) => {
      for (const el of Array.from(pending)) {
        if (target.contains(el)) stop(el)
      }
      for (const el of targets) {
        if (target.contains(el) && el.hasAttribute('data-pm-in')) settle(el)
      }
    }

    const settleFocused = (from: Element | null) => {
      let node: Element | null = from?.closest('[data-pm-reveal]') ?? null
      while (node) {
        if (node instanceof HTMLElement) {
          if (pending.has(node)) stop(node)
          if (node.hasAttribute('data-pm-in')) settle(node)
        }
        node = node.parentElement?.closest('[data-pm-reveal]') ?? null
      }
    }

    const onFocusIn = (event: FocusEvent) => {
      if (event.target instanceof Element) settleFocused(event.target)
    }

    const onHashChange = () => {
      const target = hashTarget()
      if (target) settleSection(target)
    }

    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return
      const link = event.target.closest('a[href]')
      if (!(link instanceof HTMLAnchorElement)) return
      let url: URL
      try {
        url = new URL(link.href, window.location.href)
      } catch {
        return
      }
      if (
        url.origin !== window.location.origin ||
        url.pathname !== window.location.pathname ||
        !url.hash
      ) {
        return
      }
      let target: HTMLElement | null = null
      try {
        target = document.getElementById(decodeURIComponent(url.hash.slice(1)))
      } catch {
        target = null
      }
      if (target) settleSection(target)
    }

    const active = document.activeElement
    if (active instanceof Element && root.contains(active)) settleFocused(active)

    root.addEventListener('focusin', onFocusIn, true)
    window.addEventListener('hashchange', onHashChange)
    document.addEventListener('click', onClick, true)

    return () => {
      observer?.disconnect()
      root.removeEventListener('focusin', onFocusIn, true)
      window.removeEventListener('hashchange', onHashChange)
      document.removeEventListener('click', onClick, true)
      for (const timer of timers.values()) window.clearTimeout(timer)
      timers.clear()
      for (const el of targets) {
        el.removeEventListener('animationend', onAnimationEnd)
        el.removeAttribute('data-pm-in')
      }
      for (const el of Array.from(staggered)) releaseStagger(el)
    }
  }, [])

  useEffect(() => {
    const root = document.querySelector<HTMLElement>('[data-pm-page]')
    if (!root) return
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const cursors = Array.from(root.querySelectorAll<HTMLElement>('[data-pm-blink]'))
    if (!cursors.length) return

    const visible = new Set<Element>()
    let observer: IntersectionObserver | null = null

    const sync = (el: HTMLElement) => {
      if (!motionQuery.matches && visible.has(el) && !document.hidden) {
        el.setAttribute('data-pm-on', '')
      } else {
        el.removeAttribute('data-pm-on')
      }
    }

    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) visible.add(entry.target)
            else visible.delete(entry.target)
            sync(entry.target as HTMLElement)
          }
        },
        { threshold: 0 },
      )
      for (const el of cursors) observer.observe(el)
    } else {
      for (const el of cursors) visible.add(el)
    }

    const refresh = () => {
      for (const el of cursors) sync(el)
    }
    const onMotionChange = () => {
      if (motionQuery.matches) {
        for (const el of cursors) el.removeAttribute('data-pm-on')
      } else {
        refresh()
      }
    }

    document.addEventListener('visibilitychange', refresh)
    motionQuery.addEventListener('change', onMotionChange)

    return () => {
      observer?.disconnect()
      document.removeEventListener('visibilitychange', refresh)
      motionQuery.removeEventListener('change', onMotionChange)
      for (const el of cursors) el.removeAttribute('data-pm-on')
    }
  }, [])

  return null
}
