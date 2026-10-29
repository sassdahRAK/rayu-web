'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AlignLeft } from 'lucide-react'
import type { Heading } from './DocsLayout'
import s from './docs.module.css'

/** Rail x position (in the 24px-wide svg) for each heading depth. */
const X: Record<number, number> = { 2: 8, 3: 20 }
/** Height of the curve that joins two rail segments at different depths. */
const BEND = 12
/** Space under the sticky search bar; a section above this line has scrolled away. */
const TOP_OFFSET = 88

interface Seg { top: number; bottom: number; x: number }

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
 * green stretch of the rail tracks the scroll position across those items.
 */
export default function DocsToc({ items }: { items: Heading[] }) {
  const list = useRef<HTMLUListElement>(null)
  const [segs, setSegs] = useState<Seg[]>([])
  const [active, setActive] = useState<number[]>([])
  const thumb = useRef<SVGPathElement>(null)
  const segsRef = useRef<Seg[]>([])
  segsRef.current = segs

  // Measure each link so the rail and the highlight follow real line heights.
  const measure = useCallback(() => {
    const links = list.current?.querySelectorAll<HTMLAnchorElement>('a[data-toc]')
    if (!links) return
    setSegs([...links].map((a, i) => ({
      top: a.offsetTop,
      bottom: a.offsetTop + a.offsetHeight,
      x: X[items[i].depth] ?? X[2],
    })))
  }, [items])

  useLayoutEffect(() => {
    measure()
    const ro = new ResizeObserver(measure)
    if (list.current) ro.observe(list.current)
    return () => ro.disconnect()
  }, [measure])

  // A section runs from its heading to the next one; it is active while any part of it is on screen.
  // The green stretch is written straight to the DOM every frame, scaled by how much of the first and
  // last visible sections is on screen, so it glides with the scroll instead of jumping per item.
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const tops = items.map((h) => document.getElementById(h.id)?.getBoundingClientRect().top ?? Infinity)
      const end = document.querySelector('[data-docs-article]')?.getBoundingClientRect().bottom ?? Infinity
      const view = window.innerHeight
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      const on: number[] = []
      const shown: number[] = []
      tops.forEach((top, i) => {
        const bottom = i < tops.length - 1 ? tops[i + 1] : end
        const visTop = Math.max(top, TOP_OFFSET)
        const visBottom = Math.min(bottom, view)
        if (visBottom > visTop) { on.push(i); shown.push(Math.min(1, Math.max(0, (visTop - top) / (bottom - top || 1)))) }
      })
      if (atBottom && !on.includes(items.length - 1)) { on.push(items.length - 1); shown.push(0) }
      if (!on.length) {
        let last = 0
        tops.forEach((t, i) => { if (t < TOP_OFFSET) last = i })
        on.push(last)
        shown.push(0)
      }
      setActive((was) => (was.length === on.length && was.every((v, k) => v === on[k]) ? was : on))

      const sg = segsRef.current
      const path = thumb.current
      if (!path || !sg.length) return
      const first = sg[on[0]]
      const lastI = on[on.length - 1]
      const last = sg[lastI]
      const lastTop = tops[lastI]
      const lastBottom = lastI < tops.length - 1 ? tops[lastI + 1] : end
      const lastShown = atBottom ? 1 : Math.min(1, Math.max(0, (view - lastTop) / (lastBottom - lastTop || 1)))
      // Never shrink an item below a third of its row, so the highlight always reads.
      const lo = first.top + (first.bottom - first.top) * Math.min(shown[0], 0.66)
      const hi = Math.max(lo + (last.bottom - last.top) / 3, last.top + (last.bottom - last.top) * lastShown)
      const height = sg[sg.length - 1].bottom
      path.style.clipPath = `inset(${lo.toFixed(1)}px 0 ${Math.max(0, height - hi).toFixed(1)}px 0)`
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
  }, [items, segs])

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

  return (
    <>
      <div className={s.tocHead}><AlignLeft size={14} strokeWidth={1.75} aria-hidden="true" />On this page</div>
      <ul ref={list} className={s.tocList}>
        {segs.length > 0 && (
          <svg className={s.tocRail} width="24" height={height} viewBox={`0 0 24 ${height}`} aria-hidden="true">
            <path d={d} className={s.tocTrack} />
            <path ref={thumb} d={d} className={s.tocThumb} />
          </svg>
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
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </>
  )
}
