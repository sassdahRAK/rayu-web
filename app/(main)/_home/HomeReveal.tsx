'use client'

import { useEffect } from 'react'
import './reveal.css'

/**
 * One-shot, viewport-entry motion for the homepage body sections.
 *
 * Content renders visible by default (SSR, no JS, reduced motion). Only
 * `data-hm` elements that start below the fold get `data-hm-in` the first
 * time they enter view, and the attribute is removed once the animation
 * settles. Elements already on screen, reached by an anchor, or focused
 * before entry are left static so nothing is hidden by navigation or focus.
 *
 * Named variants (head, lead, card, line, fade) live in reveal.css. A parent
 * marked `data-hm-stagger` gets `--hm-i` assigned to its own `data-hm`
 * children in document order, which steps them by 60ms each; the property is
 * removed again when the entrance settles.
 */
const HEAD_BLOCKS =
  '#swarm > .bh-wrap > :first-child, #demo > .bh-wrap > :first-child, #faq > .bh-wrap > :first-child'
const SETTLE_MS = 2400

export default function HomeReveal({ rootId }: { rootId: string }) {
  useEffect(() => {
    const root = document.getElementById(rootId)
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (typeof IntersectionObserver === 'undefined') return

    // Sections rendered by sibling files that don't own motion get the same
    // heading entrance here; their demo stages and cards are not touched.
    const injected: HTMLElement[] = []
    for (const head of Array.from(root.querySelectorAll<HTMLElement>(HEAD_BLOCKS))) {
      for (const el of Array.from(head.querySelectorAll<HTMLElement>(':scope > h2, :scope > p'))) {
        if (el.hasAttribute('data-hm')) continue
        el.setAttribute('data-hm', el.tagName === 'H2' ? 'head' : 'lead')
        injected.push(el)
      }
    }

    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-hm]'))
    if (!targets.length) {
      for (const el of injected) el.removeAttribute('data-hm')
      return
    }

    // Per-group stagger: a `data-hm-stagger` parent steps its nearest `data-hm`
    // descendants by 60ms each. Elements that already carry an inline index
    // (section-owned `stagger()`) keep theirs.
    const staggered = new Set<HTMLElement>()
    for (const group of Array.from(root.querySelectorAll<HTMLElement>('[data-hm-stagger]'))) {
      const children = Array.from(group.querySelectorAll<HTMLElement>('[data-hm]'))
      children.forEach((el, index) => {
        if (el.closest('[data-hm-stagger]') !== group) return
        if (el.style.getPropertyValue('--hm-i')) return
        el.style.setProperty('--hm-i', String(index))
        staggered.add(el)
      })
    }

    const pending = new Set<HTMLElement>()
    const timers = new Map<HTMLElement, number>()
    let observer: IntersectionObserver | null = null

    const releaseStagger = (el: HTMLElement) => {
      if (!staggered.delete(el)) return
      el.style.removeProperty('--hm-i')
    }

    const settle = (el: HTMLElement) => {
      el.removeAttribute('data-hm-in')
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
      el.setAttribute('data-hm-in', '')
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
        if (target.contains(el) && el.hasAttribute('data-hm-in')) settle(el)
      }
    }

    const settleFocused = (from: Element | null) => {
      let node: Element | null = from?.closest('[data-hm]') ?? null
      while (node) {
        if (node instanceof HTMLElement) {
          if (pending.has(node)) stop(node)
          if (node.hasAttribute('data-hm-in')) settle(node)
        }
        node = node.parentElement?.closest('[data-hm]') ?? null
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
        el.removeAttribute('data-hm-in')
      }
      for (const el of Array.from(staggered)) releaseStagger(el)
      for (const el of injected) el.removeAttribute('data-hm')
    }
  }, [rootId])

  return null
}
