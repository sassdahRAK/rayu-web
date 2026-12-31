'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AlignLeft } from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import type { Heading } from './docText'
import s from './docs.module.css'

/** Rail x position (in the 24px-wide svg) for each heading depth. */
const X: Record<number, number> = { 2: 8, 3: 20 }
/** Height of the curve that joins two rail segments at different depths. */
const BEND = 12
/** Space under the sticky search bar; a section above this line has scrolled away. */
const TOP_OFFSET = 88

interface Seg { top: number; bottom: number; x: number; mid: number }

/** One continuous rail through every item, bending where the depth changes. */
function railPath(segs: Seg[]): string {
  let d = ''
  segs.forEach((seg, i) => {
    const prev = segs[i - 1]
    const next = segs[i + 1]
    const start = prev && prev.x !== seg.x ? seg.top + BEND / 2 : seg.top
    const end = next && next.x !== seg.x ? seg.bottom - BEND / 2 : seg.bottom
    if (!prev) d += `M ${seg.x} ${start}`
    else if (prev.x !== seg.x) {
      const mid = (start + (prev.bottom - BEND / 2)) / 2
      d += ` C ${prev.x} ${mid} ${seg.x} ${mid} ${seg.x} ${start}`
    } else d += ` L ${seg.x} ${start}`
    d += ` L ${seg.x} ${end}`
  })
  return d
}

/**
 * "On this page" rail. Every section that is on screen is highlighted, and a
 * green stretch of the rail slides with them, covering exactly those items.
 */
export default function DocsToc({ items }: { items: Heading[] }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const list = useRef<HTMLUListElement>(null)
  const [segs, setSegs] = useState<Seg[]>([])
  const [active, setActive] = useState<number[]>([])
  const thumb = useRef<SVGPathElement>(null)
  // Where the green line is drawn now, and where it is heading.
  const pos = useRef({ lo: 0, hi: 0, toLo: 0, toHi: 0, h: 0, raf: 0, ready: false })

  // Measure each link so the rail and the highlight follow real line heights.
  const measure = useCallback(() => {
    const links = list.current?.querySelectorAll<HTMLAnchorElement>('a[data-toc]')
    if (!links) return
    setSegs([...links].map((a, i) => {
      // First-line centre: where the marker bead sits, so a wrapped heading
      // keeps its bead on the line that starts it.
      const cs = getComputedStyle(a)
      const line = parseFloat(cs.lineHeight) || a.offsetHeight
      const pad = parseFloat(cs.paddingTop) || 0
      return {
        top: a.offsetTop,
        bottom: a.offsetTop + a.offsetHeight,
        x: X[items[i].depth] ?? X[2],
        mid: a.offsetTop + pad + line / 2,
      }
    }))
  }, [items])

  useLayoutEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    if (list.current) ro.observe(list.current)
    return () => ro.disconnect()
  }, [measure])

  // A section runs from its heading to the next one; it is active while any part of it is on screen.
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const tops = items.map((h) => document.getElementById(h.id)?.getBoundingClientRect().top ?? Infinity)
      const end = document.querySelector('[data-docs-article]')?.getBoundingClientRect().bottom ?? Infinity
      const view = window.innerHeight
      const on: number[] = []
      tops.forEach((top, i) => {
        const bottom = i < tops.length - 1 ? tops[i + 1] : end
        if (Math.min(bottom, view) > Math.max(top, TOP_OFFSET)) on.push(i)
      })
      // At the very bottom the last sections may never reach the top line; include the last one.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2 && !on.includes(items.length - 1)) {
        on.push(items.length - 1)
      }
      if (!on.length) {
        let last = 0
        tops.forEach((t, i) => { if (t < TOP_OFFSET) last = i })
        on.push(last)
      }
      setActive((was) => (was.length === on.length && was.every((v, k) => v === on[k]) ? was : on))
    }
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [items])

  // The line chases the highlighted items a fixed fraction per frame. Unlike a CSS transition it never
  // restarts when the target moves mid-scroll, so it stays within a few frames of the text.
  useEffect(() => {
    const p = pos.current
    if (!segs.length || !active.length) return
    p.toLo = segs[active[0]].top
    p.toHi = segs[active[active.length - 1]].bottom
    p.h = segs[segs.length - 1].bottom
    const paint = () => { thumb.current?.style.setProperty('clip-path', `inset(${p.lo.toFixed(2)}px 0 ${Math.max(0, p.h - p.hi).toFixed(2)}px 0)`) }
    const still = !p.ready || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still) { p.lo = p.toLo; p.hi = p.toHi; p.ready = true; paint(); return }
    const step = () => {
      p.lo += (p.toLo - p.lo) * 0.3
      p.hi += (p.toHi - p.hi) * 0.3
      if (Math.abs(p.toLo - p.lo) < 0.3 && Math.abs(p.toHi - p.hi) < 0.3) { p.lo = p.toLo; p.hi = p.toHi; p.raf = 0 }
      else p.raf = requestAnimationFrame(step)
      paint()
    }
    if (!p.raf) p.raf = requestAnimationFrame(step)
  }, [active, segs])
  useEffect(() => () => { if (pos.current.raf) cancelAnimationFrame(pos.current.raf) }, [])

  // Keep the first active item in view when the list is taller than the rail.
  useEffect(() => {
    const first = active[0]
    const box = list.current?.closest('aside')
    const seg = segs[first]
    if (!box || !seg || box.scrollHeight <= box.clientHeight) return
    const listTop = list.current!.offsetTop
    if (listTop + seg.top < box.scrollTop + 40 || listTop + seg.bottom > box.scrollTop + box.clientHeight - 40) {
      box.scrollTo({ top: listTop + seg.top - box.clientHeight / 3, behavior: 'smooth' })
    }
  }, [active, segs])

  const height = segs.length ? segs[segs.length - 1].bottom : 0
  const d = railPath(segs)
  // Bead for the heading that is being read; it slides between rail positions.
  const head = active.length ? segs[active[0]] : undefined

  return (
    <>
      <div className={s.tocHead}>
        <AlignLeft size={14} strokeWidth={1.75} aria-hidden="true" />
        {km ? 'នៅលើទំព័រនេះ' : 'On this page'}
      </div>
      <ul ref={list} className={s.tocList}>
        {segs.length > 0 && (
          <svg className={s.tocRail} width="24" height={height} viewBox={`0 0 24 ${height}`} aria-hidden="true">
            <path d={d} className={s.tocTrack} />
            <path ref={thumb} d={d} className={s.tocThumb} />
          </svg>
        )}
        {segs.length > 0 && head && (
          <span
            className={s.tocMarker}
            aria-hidden="true"
            style={{ transform: `translate3d(${head.x}px, ${head.mid.toFixed(2)}px, 0)` }}
          />
        )}
        {items.map((h, i) => (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              data-toc
              data-active={active.includes(i) || undefined}
              aria-current={active.includes(i) ? 'true' : undefined}
              className={`${s.tocLink}${h.depth === 3 ? ` ${s.tocSub}` : ''}`}
            >
              {km && h.textKm ? h.textKm : h.text}
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}
