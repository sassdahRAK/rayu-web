'use client'

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Workflow,
} from 'lucide-react'
import type { GuideFlow } from './flowTypes'
import FlowScene from './FlowScene'
import { buildTimeline } from './flowSceneRuntime'
import {
  FLOW_GROUP_KM,
  FLOW_KM,
  FLOW_PICKER_KM,
  FLOW_STATE_KM,
  pickerKmLive,
} from './flowKm'
import { useRelayLang } from '../components/relayLang'
import { stripTitleKhan } from './docText'
import s from './FlowPicker.module.css'

type MotionMode = 'unknown' | 'ok' | 'reduced'
type ExpandMode = 'none' | 'native' | 'css'

/** Loop floor for malformed data; authored cycles are several seconds. */
const MIN_CYCLE_MS = 1200

/** Gesture tuning for multi-flow horizontal navigation. */
const WHEEL_STEP_PX = 32
const WHEEL_GESTURE_GAP_MS = 140
const SWIPE_STEP_PX = 44

const MOTION_NOTE_KM = 'ការបន្ថយចលនាត្រូវបានបើក — កំពុងបង្ហាញស៊ុមចុងក្រោយ។'

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value))
}

/**
 * One full playback loop in ms. Matches the FlowScene runtime timeline (its
 * part durations plus end hold) so the loop and the art stay in step.
 * Falls back to the authored cycle fields if the timeline is ever empty.
 */
function cycleMs(flow: GuideFlow): number {
  let end = Number(buildTimeline(flow).cycleEnd) || 0
  if (!(end > 0)) {
    end = Math.max(Number(flow.cycleEnd) || 0, Number(flow.timelineEnd) || 0)
    for (const step of flow.steps || []) {
      end = Math.max(end, (Number(step.startMs) || 0) + (Number(step.durationMs) || 0))
    }
  }
  return Math.max(end, MIN_CYCLE_MS)
}

function flowIdFromHash(): string | null {
  const raw = window.location.hash.slice(1)
  if (!raw) return null
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export interface FlowPickerProps {
  slug: string
  flows: GuideFlow[]
}

/**
 * Chapter diagram picker and playback chrome, laid out like a photo gallery:
 * the dark diagram stage is the single visual surface, its caption (title +
 * summary) sits underneath, and gallery controls (prev/next arrows, position
 * dots, counter) frame it. Owns the flow selection (synced with the URL
 * fragment), the looping playback clock and fullscreen; the artwork itself is
 * rendered by <FlowScene>. progress is 0..1 over the full loop (elapsed /
 * cycleEnd); 1 is the completed final frame.
 */
export default function FlowPicker({ slug, flows }: FlowPickerProps) {
  const baseId = useId()
  const rootRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null)
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const kmLang = km ? 'km' : undefined

  const [currentId, setCurrentId] = useState(() => flows[0]?.id ?? '')
  const [elapsed, setElapsed] = useState(0)
  const [motion, setMotion] = useState<MotionMode>('unknown')
  const [inView, setInView] = useState(true)
  const [pageVisible, setPageVisible] = useState(true)
  const [expanded, setExpanded] = useState<ExpandMode>('none')
  const [clashId, setClashId] = useState<string | null>(null)
  /** Travel direction of the latest flow change; picks the slide animation. */
  const [slideDir, setSlideDir] = useState<-1 | 0 | 1>(0)

  const index = Math.max(
    0,
    flows.findIndex((flow) => flow.id === currentId),
  )
  const current = flows[index] ?? flows[0]
  // Khmer title/summary for the selected flow. The scene gets the same
  // object reference until the language or selection changes, so playback
  // never rebuilds the SVG on re-render.
  const currentKm = km && current ? FLOW_KM[current.id] : undefined
  const sceneFlow = useMemo(() => {
    if (!current || !currentKm) return current
    return { ...current, title: stripTitleKhan(currentKm.title), summary: currentKm.summary }
  }, [current, currentKm])
  const total = flows.length
  const totalMs = cycleMs(current)
  const progress = totalMs > 0 ? clamp(elapsed / totalMs, 0, 1) : 0
  const cycleRounding = Math.max(1, Math.round(totalMs))

  const activePlaying = motion === 'ok'
  const stateKey = motion === 'reduced' ? 'reduced' : activePlaying ? 'playing' : 'paused'
  const stateLabel = km
    ? FLOW_STATE_KM[stateKey]
    : stateKey === 'playing'
      ? 'Playing'
      : stateKey === 'reduced'
        ? 'Final frame'
        : 'Paused'

  /* ---------- selection (shared by arrows, dots, gestures, hash) ---------- */

  const selectFlow = useCallback(
    (id: string, updateHash: boolean) => {
      const nextIndex = flows.findIndex((flow) => flow.id === id)
      if (nextIndex < 0) return
      const match = flows[nextIndex]
      if (id !== currentId) {
        // Direction of travel decides which edge the incoming diagram enters.
        setSlideDir(nextIndex > index ? 1 : nextIndex < index ? -1 : 0)
        setCurrentId(id)
        setElapsed(motion === 'reduced' ? cycleMs(match) : 0)
      }
      if (updateHash && typeof window !== 'undefined') {
        const nextHash = `#${id}`
        if (window.location.hash !== nextHash) {
          // Preserve Next's history state and replace the fragment without
          // scrolling or pushing TOC anchors off the history stack.
          const state = window.history.state
          window.history.replaceState(state ? { ...state } : null, '', nextHash)
        }
      }
    },
    [flows, currentId, index, motion],
  )

  /* ---------- reduced motion ---------- */

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setMotion(query.matches ? 'reduced' : 'ok')
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  // Reduced motion parks on the completed final frame; elapsed is only
  // re-pinned when the mode or the flow changes.
  useEffect(() => {
    if (motion !== 'reduced') return
    setElapsed(totalMs)
  }, [motion, totalMs])

  /* ---------- URL hash sync (deep links + reload) ---------- */

  useEffect(() => {
    const applyHash = () => {
      const id = flowIdFromHash()
      if (!id || id === currentId) return
      const match = flows.find((flow) => flow.id === id)
      if (!match) return
      selectFlow(match.id, false)
    }
    applyHash()
    window.addEventListener('hashchange', applyHash)
    return () => window.removeEventListener('hashchange', applyHash)
  }, [flows, currentId, selectFlow])

  // Keep the selected flow valid when the picker is reused for another slug.
  useEffect(() => {
    if (flows.length === 0) return
    if (flows.some((flow) => flow.id === currentId)) return
    selectFlow(flows[0].id, false)
  }, [flows, currentId, selectFlow])

  // Never duplicate an id the article already owns (e.g. a heading anchor).
  useEffect(() => {
    if (!currentId) return
    const safe = currentId.replace(/["\\]/g, '\\$&')
    if (document.querySelectorAll(`[id="${safe}"]`).length > 1) setClashId(currentId)
  }, [currentId])

  /* ---------- playback clock ---------- */

  useEffect(() => {
    const sync = () => setPageVisible(!document.hidden)
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  useEffect(() => {
    const root = rootRef.current
    if (!root || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1]
        if (entry) setInView(entry.isIntersecting)
      },
      { threshold: 0.08 },
    )
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  const ticking = motion === 'ok' && inView && pageVisible

  useEffect(() => {
    if (!ticking) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const delta = clamp(now - last, 0, 120)
      last = now
      setElapsed((prev) => {
        const next = prev + delta
        return next >= totalMs ? next % totalMs : next
      })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [ticking, totalMs])

  /* ---------- fullscreen (native API, CSS overlay fallback) ---------- */

  useEffect(() => {
    if (expanded !== 'native') return
    const onChange = () => {
      if (document.fullscreenElement !== rootRef.current) setExpanded('none')
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [expanded])

  useEffect(() => {
    if (expanded !== 'css') return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded('none')
    }
    const previousOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.documentElement.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [expanded])

  useEffect(() => {
    const root = rootRef.current
    return () => {
      if (root && document.fullscreenElement === root && typeof document.exitFullscreen === 'function') {
        document.exitFullscreen().catch(() => {})
      }
    }
  }, [])

  /* ---------- actions ---------- */

  const stepFlow = useCallback(
    (direction: 1 | -1) => {
      const nextIndex = clamp(index + direction, 0, total - 1)
      if (nextIndex === index) return
      const next = flows[nextIndex]
      if (next) selectFlow(next.id, true)
    },
    [flows, index, total, selectFlow],
  )
  const stepFlowRef = useRef(stepFlow)
  stepFlowRef.current = stepFlow

  // Multi-flow horizontal gestures switch diagrams one step per gesture.
  // Wheel inertia stays locked until events go quiet, and plain vertical
  // scrolling is left to the page untouched.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || total <= 1) return
    let acc = 0
    let locked = false
    let releaseTimer = 0

    const armRelease = () => {
      window.clearTimeout(releaseTimer)
      releaseTimer = window.setTimeout(() => {
        locked = false
        acc = 0
      }, WHEEL_GESTURE_GAP_MS)
    }

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey) return
      let dx = event.deltaX
      if (event.shiftKey) {
        // Some browsers remap Shift+wheel to deltaX; others keep deltaY.
        if (Math.abs(dx) < Math.abs(event.deltaY)) dx = event.deltaY
      } else if (Math.abs(dx) <= Math.abs(event.deltaY)) {
        if (!locked) acc = 0
        return
      }
      if (dx === 0) return
      event.preventDefault()
      armRelease()
      if (locked) return
      const scale =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? canvas.clientWidth || 320
            : 1
      acc += dx * scale
      if (Math.abs(acc) < WHEEL_STEP_PX) return
      const direction = acc > 0 ? 1 : -1
      acc = 0
      locked = true
      stepFlowRef.current(direction)
    }

    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      canvas.removeEventListener('wheel', onWheel)
      window.clearTimeout(releaseTimer)
    }
  }, [total])

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (total <= 1) return
    if (event.pointerType === 'mouse') {
      if (event.button !== 0) return
    } else if (!event.isPrimary) {
      // A second finger means pinch-zoom: abandon the swipe.
      dragRef.current = null
      return
    }
    dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
    if (event.pointerType === 'mouse') {
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Pointer capture is best-effort; pointerup still ends the drag.
      }
    }
  }

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragRef.current
    if (!start || start.id !== event.pointerId) return
    dragRef.current = null
    const dx = event.clientX - start.x
    const dy = event.clientY - start.y
    if (Math.abs(dx) < SWIPE_STEP_PX || Math.abs(dx) <= Math.abs(dy)) return
    // Dragging the content left advances to the next flow (scroll right).
    stepFlow(dx < 0 ? 1 : -1)
  }

  const cancelDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.id === event.pointerId) dragRef.current = null
  }

  const onCanvasKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (total <= 1) return
    if (event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    stepFlow(event.key === 'ArrowRight' ? 1 : -1)
  }

  const toggleFullscreen = async () => {
    const root = rootRef.current
    if (!root) return
    if (expanded === 'native') {
      try {
        await document.exitFullscreen()
      } catch {
        // The browser already left fullscreen.
      }
      setExpanded('none')
      return
    }
    if (expanded === 'css') {
      setExpanded('none')
      return
    }
    if (typeof root.requestFullscreen === 'function') {
      try {
        await root.requestFullscreen()
        setExpanded('native')
        return
      } catch {
        // Fall back to the in-page overlay below.
      }
    }
    setExpanded('css')
  }

  if (!current) return null

  const titleId = `${baseId}-title`
  const isExpanded = expanded !== 'none'
  const gallery = total > 1
  // Reduced motion swaps instantly; otherwise the incoming diagram slides in
  // from the edge matching the direction of travel.
  const slideClass =
    motion === 'reduced' || slideDir === 0
      ? ''
      : slideDir > 0
        ? s.slideNext
        : s.slidePrev

  return (
    <section
      ref={rootRef}
      id={clashId === current.id ? undefined : current.id}
      className={s.root}
      aria-labelledby={titleId}
      data-flow-picker={slug}
      data-flow-id={current.id}
      data-playing={activePlaying ? 'true' : 'false'}
      data-reduced-motion={motion === 'reduced' ? 'true' : undefined}
      data-expanded={isExpanded ? 'true' : undefined}
      data-cycle-ms={cycleRounding}
    >
      <p className={s.status} role="status" aria-live="polite" lang={kmLang}>
        {km
          ? pickerKmLive(index + 1, total, stripTitleKhan(currentKm?.title ?? current.title))
          : `Flow ${index + 1} of ${total}: ${current.title}`}
      </p>

      <div
        className={s.gallery}
        data-flow-gallery=""
        data-multi-flow={gallery ? 'true' : undefined}
      >
        {gallery && (
          <button
            type="button"
            className={`${s.navArrow} ${s.navPrev}`}
            data-flow-step="prev"
            onClick={() => stepFlow(-1)}
            disabled={index <= 0}
            aria-label={km ? FLOW_PICKER_KM.previousFlow : 'Previous flow'}
            lang={kmLang}
          >
            <ChevronLeft size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        )}

        <div className={s.stage} data-flow-stage="">
          <div className={s.stageTop}>
            <span className={s.stageGroup} aria-hidden="true" lang={kmLang}>
              {km
                ? current.group
                  ? stripTitleKhan(FLOW_GROUP_KM[current.group] ?? current.group)
                  : FLOW_PICKER_KM.flowFallback
                : current.group || 'Flow'}
            </span>
            <span className={s.stageTopRight}>
              <span className={s.stageState} data-state={stateKey} aria-hidden="true" lang={kmLang}>
                <i className={s.dot} />
                {stateLabel}
              </span>
              <button
                type="button"
                className={s.stageFull}
                onClick={() => {
                  void toggleFullscreen()
                }}
                aria-label={
                  km
                    ? isExpanded
                      ? FLOW_PICKER_KM.exitFullscreen
                      : FLOW_PICKER_KM.fullscreen
                    : isExpanded
                      ? 'Exit fullscreen'
                      : 'Fullscreen'
                }
                lang={kmLang}
              >
                {isExpanded ? (
                  <Minimize2 size={14} aria-hidden="true" />
                ) : (
                  <Maximize2 size={14} aria-hidden="true" />
                )}
              </button>
            </span>
          </div>

          <div
            ref={canvasRef}
            className={s.canvas}
            role="group"
            tabIndex={0}
            aria-label={km ? 'ផ្ទាំងដ្យាក្រាម' : 'Diagram canvas'}
            data-multi-flow={gallery ? 'true' : undefined}
            onKeyDown={gallery ? onCanvasKeyDown : undefined}
            onPointerDown={gallery ? onPointerDown : undefined}
            onPointerUp={gallery ? endDrag : undefined}
            onPointerCancel={gallery ? cancelDrag : undefined}
            onLostPointerCapture={gallery ? cancelDrag : undefined}
          >
            <div
              key={current.id}
              className={slideClass ? `${s.scene} ${slideClass}` : s.scene}
            >
              <FlowScene flow={sceneFlow ?? current} progress={progress} />
            </div>
          </div>

          {motion === 'reduced' && (
            <p className={s.motionNote} lang={kmLang}>
              {km ? MOTION_NOTE_KM : 'Reduced motion is on — showing the final frame.'}
            </p>
          )}
        </div>

        {gallery && (
          <button
            type="button"
            className={`${s.navArrow} ${s.navNext}`}
            data-flow-step="next"
            onClick={() => stepFlow(1)}
            disabled={index >= total - 1}
            aria-label={km ? FLOW_PICKER_KM.nextFlow : 'Next flow'}
            lang={kmLang}
          >
            <ChevronRight size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className={s.caption} data-flow-caption="">
        <span className={s.kicker} lang={kmLang}>
          <Workflow size={12} strokeWidth={1.9} aria-hidden="true" />
          {km ? FLOW_PICKER_KM.kicker : 'Diagram flows'}
        </span>
        <h2 id={titleId} className={s.title} lang={kmLang}>
          {stripTitleKhan(currentKm?.title ?? current.title)}
        </h2>
        <p className={s.summary} lang={kmLang}>
          {currentKm?.summary ?? current.summary}
        </p>
      </div>

      {gallery && (
        <div className={s.controls}>
          <nav
            className={s.flowNav}
            aria-label={km ? FLOW_PICKER_KM.chooseFlow : 'Choose a diagram flow'}
            lang={kmLang}
          >
            {flows.map((flow, flowIndex) => {
              const active = flow.id === current.id
              const labelTitle = stripTitleKhan(
                km ? FLOW_KM[flow.id]?.title ?? flow.title : flow.title,
              )
              return (
                <button
                  key={flow.id}
                  type="button"
                  className={s.flowBarBtn}
                  onClick={() => selectFlow(flow.id, true)}
                  aria-label={
                    km
                      ? pickerKmLive(flowIndex + 1, total, labelTitle)
                      : `Show flow ${flowIndex + 1} of ${total}: ${labelTitle}`
                  }
                  aria-current={active ? 'true' : undefined}
                  lang={kmLang}
                >
                  <span
                    className={s.flowBar}
                    data-active={active ? 'true' : undefined}
                    aria-hidden="true"
                  />
                </button>
              )
            })}
          </nav>
          <span className={s.counter} data-flow-counter="" aria-hidden="true">
            {index + 1} / {total}
          </span>
        </div>
      )}
    </section>
  )
}
