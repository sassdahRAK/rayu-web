'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  Check,
  ClipboardCheck,
  FileDiff,
  FileText,
  FolderOpen,
  Pause,
  Play,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useRelayLang } from '../components/relayLang'
import s from './RequestTransform.module.css'

/*
 * How it works — one request flowing through the RayuCode pipeline.
 *
 * The diagram is a single rAF clock (CYCLE_MS): four packets ride the SVG rail
 * from the request card to the reviewed change, lighting each step node as the
 * first packet passes its port and revealing that step's label. After the last
 * packet arrives every node rests lit for the final PAUSE_MS before the cycle
 * restarts with the next example request. The clock only advances while the
 * stage is on screen, the tab is visible, no node is hovered or keyboard-
 * focused, the Pause control is off and reduced motion is not requested.
 * Hover/focus lights the step directly; activating a node pins its one-line
 * description under the diagram (aria-pressed). Reduced motion, SSR and the
 * no-JS render show the settled final state: every node lit, no packets.
 */

type StepKey = 'plan' | 'files' | 'workers' | 'diff' | 'checks'

interface StepCopy {
  title: string
  /** Short label revealed when a packet lights the node. */
  label: string
  /** One-line description shown in the readout when the node is selected. */
  desc: string
}

interface RequestExample {
  prompt: string
  file: string
}

interface Copy {
  eyebrow: string
  title: string
  lead: string
  docLabel: string
  outcome: string
  hint: string
  pause: string
  play: string
  pauseText: string
  playText: string
  /** Visually hidden description of the flow order and the example requests. */
  flow: string
  steps: Record<StepKey, StepCopy>
  requests: RequestExample[]
}

const STEP_KEYS: StepKey[] = ['plan', 'files', 'workers', 'diff', 'checks']

const STEP_ICONS = {
  plan: ClipboardCheck,
  files: FolderOpen,
  workers: Users,
  diff: FileDiff,
  checks: ShieldCheck,
} as const

const CYCLE_MS = 7000
const PAUSE_MS = 1500
const PACKET_COUNT = 4
const PACKET_MS = 3000
const PACKET_STAGGER_MS = 800
const TRAIL_PX = 16

/** Must match the mobile block in RequestTransform.module.css. */
const RAIL_INSET = 24

const COPY: Record<'en' | 'km', Copy> = {
  en: {
    eyebrow: 'How it works',
    title: 'One request in. A reviewed change out.',
    lead: 'Watch a request become a plan, edits and checks.',
    docLabel: 'Request',
    outcome: 'Reviewed change',
    hint: 'Select a step to see what happens to the request there.',
    pause: 'Pause animation',
    play: 'Play animation',
    pauseText: 'Pause',
    playText: 'Play',
    flow: 'Flow order: request, then Plan, Files, Workers, Diff and Checks, ending in a reviewed change. Example requests: Add token refresh to auth (auth/session.ts); Fix the failing test (tests/relay.test.ts); Write Khmer docs (docs/guide.md); Review this diff (pull/128.diff).',
    steps: {
      plan: {
        title: 'Plan',
        label: 'written first',
        desc: 'The orchestrator reads the repository and writes a plan before editing anything.',
      },
      files: {
        title: 'Files',
        label: 'edits in place',
        desc: 'Your request becomes edits in the files you named.',
      },
      workers: {
        title: 'Workers',
        label: 'owned files',
        desc: 'Work splits only when it divides cleanly, and each worker edits only the files it owns.',
      },
      diff: {
        title: 'Diff',
        label: 'one review gate',
        desc: 'Every change returns through one review gate as a diff you inspect and approve.',
      },
      checks: {
        title: 'Checks',
        label: 'tests pass',
        desc: 'Tests and checks verify the change before you approve it.',
      },
    },
    requests: [
      { prompt: 'Add token refresh to auth', file: 'auth/session.ts' },
      { prompt: 'Fix the failing test', file: 'tests/relay.test.ts' },
      { prompt: 'Write Khmer docs', file: 'docs/guide.md' },
      { prompt: 'Review this diff', file: 'pull/128.diff' },
    ],
  },
  km: {
    eyebrow: 'របៀបដំណើរការ',
    title: 'សំណើមួយចូល។ ការផ្លាស់ប្តូរដែលបានពិនិត្យចេញ។',
    lead: 'មើលសំណើមួយក្លាយជាផែនការ ការកែសម្រួល និងការផ្ទៀងផ្ទាត់។',
    docLabel: 'សំណើ',
    outcome: 'ការផ្លាស់ប្តូរដែលបានពិនិត្យ',
    hint: 'ជ្រើសជំហានមួយដើម្បីមើលថាមានអ្វីកើតឡើងចំពោះសំណើនៅទីនោះ។',
    pause: 'ផ្អាកចលនា',
    play: 'បន្តចលនា',
    pauseText: 'ផ្អាក',
    playText: 'បន្ត',
    flow: 'លំដាប់លំហូរ៖ សំណើ បន្ទាប់មក ផែនការ ឯកសារ Worker Diff និងការផ្ទៀងផ្ទាត់ បញ្ចប់ដោយការផ្លាស់ប្តូរដែលបានពិនិត្យ។ សំណើឧទាហរណ៍៖ បន្ថែមការបន្ត token ក្នុង auth (auth/session.ts); ជួសជុល test ដែលបរាជ័យ (tests/relay.test.ts); សរសេរឯកសារជាភាសាខ្មែរ (docs/guide.md); ពិនិត្យ diff នេះ (pull/128.diff)។',
    steps: {
      plan: {
        title: 'ផែនការ',
        label: 'សរសេរមុនការកែ',
        desc: 'Orchestrator អានឃ្លាំងកូដ ហើយសរសេរផែនការមុនពេលកែសម្រួលអ្វីមួយ។',
      },
      files: {
        title: 'ឯកសារ',
        label: 'កែក្នុងឯកសារ',
        desc: 'សំណើរបស់អ្នកក្លាយជាការកែសម្រួលនៅក្នុងឯកសារដែលអ្នកបានបញ្ជាក់។',
      },
      workers: {
        title: 'Worker',
        label: 'ឯកសាររបស់ខ្លួន',
        desc: 'ការងារបែងចែកតែនៅពេលវាបែងចែកបានស្អាត។ Worker ម្នាក់ៗកែតែឯកសារក្នុងកញ្ចប់របស់ខ្លួន។',
      },
      diff: {
        title: 'Diff',
        label: 'ច្រកពិនិត្យតែមួយ',
        desc: 'អ្វីៗត្រឡប់មកវិញតាមច្រកពិនិត្យតែមួយជា diff ដែលអ្នកត្រួតពិនិត្យ និងអនុម័ត។',
      },
      checks: {
        title: 'ការផ្ទៀងផ្ទាត់',
        label: 'តេស្តជាប់',
        desc: 'តេស្ត និងការផ្ទៀងផ្ទាត់ពិនិត្យការផ្លាស់ប្តូរមុនពេលអ្នកអនុម័ត។',
      },
    },
    requests: [
      { prompt: 'បន្ថែមការបន្ត token ក្នុង auth', file: 'auth/session.ts' },
      { prompt: 'ជួសជុល test ដែលបរាជ័យ', file: 'tests/relay.test.ts' },
      { prompt: 'សរសេរឯកសារជាភាសាខ្មែរ', file: 'docs/guide.md' },
      { prompt: 'ពិនិត្យ diff នេះ', file: 'pull/128.diff' },
    ],
  },
}

interface Box {
  left: number
  top: number
  right: number
  bottom: number
  cx: number
  cy: number
}

interface RailGeometry {
  d: string
  total: number
  /** Path-length fraction (0–1) where each node's port sits on the rail. */
  stops: number[]
  pins: { x1: number; y1: number; x2: number; y2: number }[]
  ports: { x: number; y: number }[]
}

function boxOf(rect: DOMRect, base: DOMRect): Box {
  const left = rect.left - base.left
  const top = rect.top - base.top
  return {
    left,
    top,
    right: left + rect.width,
    bottom: top + rect.height,
    cx: left + rect.width / 2,
    cy: top + rect.height / 2,
  }
}

/* A detached 0×0 SVG path measures sub-curves. Kept in the document because a
   few engines only report path lengths for connected geometry. */
let measureSvg: SVGSVGElement | null = null
let measurePath: SVGPathElement | null = null

function lengthOf(d: string): number {
  if (typeof document === 'undefined') return 0
  if (!measurePath) {
    measureSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    measureSvg.setAttribute('aria-hidden', 'true')
    measureSvg.setAttribute('width', '0')
    measureSvg.setAttribute('height', '0')
    measureSvg.style.position = 'absolute'
    measureSvg.style.left = '-9999px'
    measureSvg.style.top = '-9999px'
    measureSvg.style.visibility = 'hidden'
    measureSvg.style.pointerEvents = 'none'
    measurePath = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    measureSvg.appendChild(measurePath)
    document.body.appendChild(measureSvg)
  }
  measurePath.setAttribute('d', d)
  try {
    return measurePath.getTotalLength()
  } catch {
    return 0
  }
}

const f = (value: number) => Number(value.toFixed(1))

function buildRail(
  base: DOMRect,
  request: DOMRect,
  outcome: DOMRect,
  nodeRects: DOMRect[],
): RailGeometry | null {
  if (nodeRects.length < 2) return null
  const nodes = nodeRects.map((rect) => boxOf(rect, base))
  const req = boxOf(request, base)
  const out = boxOf(outcome, base)
  const horizontal = Math.abs(nodes[1].left - nodes[0].left) > 8

  if (horizontal) {
    const railY = Math.max(...nodes.map((box) => box.bottom)) + 26
    const ports = nodes.map((box) => ({ x: box.cx, y: railY }))
    const first = ports[0]
    const last = ports[ports.length - 1]
    const start = { x: req.right, y: req.cy }
    const end = { x: out.left, y: out.cy }
    const k1 = Math.max(18, (first.x - start.x) * 0.55)
    const k2 = Math.max(18, (end.x - last.x) * 0.55)
    const head =
      `M ${f(start.x)} ${f(start.y)} C ${f(start.x + k1)} ${f(start.y)} ` +
      `${f(first.x - k1)} ${f(first.y)} ${f(first.x)} ${f(first.y)}`
    const line = ports
      .slice(1)
      .map((port) => ` L ${f(port.x)} ${f(port.y)}`)
      .join('')
    const tail =
      ` C ${f(last.x + k2)} ${f(last.y)} ${f(end.x - k2)} ${f(end.y)} ` +
      `${f(end.x)} ${f(end.y)}`
    const headLen = lengthOf(head)
    const tailLen = lengthOf(`M ${f(last.x)} ${f(last.y)}${tail}`)
    const total = headLen + (last.x - first.x) + tailLen
    if (!(total > 0)) return null
    return {
      d: `${head}${line}${tail}`,
      total,
      stops: ports.map((port) => (headLen + (port.x - first.x)) / total),
      pins: nodes.map((box) => ({ x1: box.cx, y1: box.bottom, x2: box.cx, y2: railY })),
      ports,
    }
  }

  // Narrow screens: the rail drops from the request card, runs down the left
  // gutter past every node port and curves into the outcome.
  const railX = Math.min(...nodes.map((box) => box.left)) - RAIL_INSET
  const ports = nodes.map((box) => ({ x: railX, y: box.cy }))
  const start = { x: req.cx, y: req.bottom }
  const end = { x: out.left, y: out.cy }
  const bendIn = Math.min(start.y + 28, ports[0].y - 12)
  const kIn = Math.max(8, (bendIn - start.y) * 0.55)
  const head =
    `M ${f(start.x)} ${f(start.y)} C ${f(start.x)} ${f(start.y + kIn)} ` +
    `${f(railX)} ${f(bendIn - kIn)} ${f(railX)} ${f(bendIn)}`
  const bendOut = Math.max(ports[ports.length - 1].y + 12, end.y - 28)
  const line = ports.map((port) => ` L ${f(port.x)} ${f(port.y)}`).join('')
  const outKx = Math.max(railX + 6, end.x - 18)
  const tail = ` L ${f(railX)} ${f(bendOut)} C ${f(railX)} ${f(bendOut + 14)} ${f(outKx)} ${f(end.y)} ${f(end.x)} ${f(end.y)}`
  const headLen = lengthOf(head)
  const tailLen = lengthOf(
    `M ${f(railX)} ${f(bendOut)} C ${f(railX)} ${f(bendOut + 14)} ${f(outKx)} ${f(end.y)} ${f(end.x)} ${f(end.y)}`,
  )
  const total = headLen + (bendOut - bendIn) + tailLen
  if (!(total > 0)) return null
  return {
    d: `${head}${line}${tail}`,
    total,
    stops: ports.map((port) => (headLen + (port.y - bendIn)) / total),
    pins: nodes.map((box, index) => ({
      x1: railX,
      y1: ports[index].y,
      x2: box.left,
      y2: ports[index].y,
    })),
    ports,
  }
}

function isFocusVisible(el: HTMLElement) {
  try {
    return el.matches(':focus-visible')
  } catch {
    return true
  }
}

export default function RequestTransform() {
  const [lang] = useRelayLang()
  const copy = COPY[lang === 'km' ? 'km' : 'en']

  const [live, setLive] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [inView, setInView] = useState(false)
  const [tabHidden, setTabHidden] = useState(false)
  const [hoverKey, setHoverKey] = useState<StepKey | null>(null)
  const [focusKey, setFocusKey] = useState<StepKey | null>(null)
  const [selected, setSelected] = useState<StepKey | null>(null)
  const [manualPaused, setManualPaused] = useState(false)
  const [lit, setLit] = useState<boolean[]>(() => STEP_KEYS.map(() => false))
  const [cycle, setCycle] = useState(0)
  const [headIn, setHeadIn] = useState(false)
  const [rail, setRail] = useState<RailGeometry | null>(null)

  const headRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const diagramRef = useRef<HTMLDivElement>(null)
  const requestRef = useRef<HTMLDivElement>(null)
  const outcomeRef = useRef<HTMLParagraphElement>(null)
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([])
  const pathRef = useRef<SVGPathElement>(null)
  const progressBarRef = useRef<HTMLElement>(null)
  const packetRefs = useRef<(SVGGElement | null)[]>([])
  const railKeyRef = useRef('')
  const progressRef = useRef(0)
  const maskRef = useRef(0)
  const cycleRef = useRef(0)

  // Reduced motion: stop the clock and rest on the settled state.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      setReduced(mq.matches)
      setLive(!mq.matches)
    }
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  // The loop keeps time only while the stage is on screen and the tab visible.
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) setInView(entry.isIntersecting)
      },
      { threshold: 0.2 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const sync = () => setTabHidden(document.hidden)
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  // One-shot heading entrance on first viewport entry.
  useEffect(() => {
    const el = headRef.current
    if (!el || reduced || typeof IntersectionObserver === 'undefined') {
      setHeadIn(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHeadIn(true)
          observer.disconnect()
        }
      },
      { threshold: 0.2 },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [reduced])

  const measure = useCallback(() => {
    const root = diagramRef.current
    const request = requestRef.current
    const outcome = outcomeRef.current
    const nodes = nodeRefs.current.filter((el): el is HTMLButtonElement => el !== null)
    if (!root || !request || !outcome || nodes.length !== STEP_KEYS.length) return
    const base = root.getBoundingClientRect()
    if (base.width < 60 || base.height < 60) return
    const next = buildRail(
      base,
      request.getBoundingClientRect(),
      outcome.getBoundingClientRect(),
      nodes.map((el) => el.getBoundingClientRect()),
    )
    if (!next) return
    const key = `${next.d}|${next.total.toFixed(1)}`
    if (key === railKeyRef.current) return
    railKeyRef.current = key
    setRail(next)
  }, [])

  // Re-measure the rail whenever layout, text wrapping or fonts change.
  useEffect(() => {
    let cancelled = false
    let frame = 0
    const schedule = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        if (!cancelled) measure()
      })
    }
    measure()
    const root = diagramRef.current
    if (!root) return
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule)
    observer?.observe(root)
    if (requestRef.current) observer?.observe(requestRef.current)
    if (outcomeRef.current) observer?.observe(outcomeRef.current)
    for (const node of nodeRefs.current) {
      if (node) observer?.observe(node)
    }
    window.addEventListener('resize', schedule)
    if (document.fonts?.ready) {
      document.fonts.ready.then(schedule).catch(() => {})
    }
    return () => {
      cancelled = true
      if (frame) cancelAnimationFrame(frame)
      observer?.disconnect()
      window.removeEventListener('resize', schedule)
    }
  }, [measure, lang])

  /** Draws one frame of the diagram at cycle time `t` (ms). */
  const paint = useCallback(
    (t: number) => {
      const path = pathRef.current
      if (!path || !rail) return

      if (progressBarRef.current) {
        const progress = Math.min(1, Math.max(0, t / CYCLE_MS))
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`
      }

      for (let index = 0; index < PACKET_COUNT; index += 1) {
        const packet = packetRefs.current[index]
        if (!packet) continue
        const u = (t - index * PACKET_STAGGER_MS) / PACKET_MS
        if (u <= 0 || u >= 1) {
          packet.style.opacity = '0'
          continue
        }
        const dist = u * rail.total
        const point = path.getPointAtLength(dist)
        const back = path.getPointAtLength(Math.max(0, dist - 2))
        const angle = (Math.atan2(point.y - back.y, point.x - back.x) * 180) / Math.PI
        packet.setAttribute(
          'transform',
          `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)}) rotate(${angle.toFixed(2)})`,
        )
        const fade = Math.min(1, u / 0.06, (1 - u) / 0.06)
        packet.style.opacity = (fade * 0.95).toFixed(2)
      }

      let mask = 0
      for (let index = 0; index < STEP_KEYS.length; index += 1) {
        if (t >= rail.stops[index] * PACKET_MS) mask |= 1 << index
      }
      if (mask !== maskRef.current) {
        maskRef.current = mask
        setLit(STEP_KEYS.map((_, index) => Boolean(mask & (1 << index))))
      }
    },
    [rail],
  )

  // Keep the frozen frame aligned when the rail geometry changes (resize/lang).
  useEffect(() => {
    if (rail) paint(progressRef.current * CYCLE_MS)
  }, [rail, paint])

  const highlight = hoverKey ?? focusKey
  const running =
    live && !reduced && !manualPaused && highlight === null && inView && !tabHidden && rail !== null

  useEffect(() => {
    if (!running || !rail) return
    let frame = 0
    let last = performance.now()
    let cancelled = false

    const tick = (now: number) => {
      if (cancelled) return
      const delta = Math.max(0, Math.min(now - last, 120))
      last = now
      let t = progressRef.current * CYCLE_MS + delta
      if (t >= CYCLE_MS) {
        t %= CYCLE_MS
        cycleRef.current += 1
        setCycle(cycleRef.current)
      }
      progressRef.current = t / CYCLE_MS
      paint(t)
      frame = requestAnimationFrame(tick)
    }

    frame = requestAnimationFrame(tick)
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
    }
  }, [running, rail, paint])

  const activeRequest = copy.requests[cycle % copy.requests.length]
  const selectedStep = selected ? copy.steps[selected] : null
  const SelectedIcon = selected ? STEP_ICONS[selected] : null
  // Before geometry exists (or while motion is off) the diagram rests on its
  // final state: every node lit and labelled.
  const litAt = (key: StepKey, index: number) =>
    !live || rail === null || lit[index] || highlight === key || selected === key

  const onNodeFocus = (key: StepKey) => (event: FocusEvent<HTMLButtonElement>) => {
    if (isFocusVisible(event.currentTarget)) setFocusKey(key)
  }
  const onNodeBlur = (key: StepKey) => () => {
    setFocusKey((current) => (current === key ? null : current))
  }
  const onNodeEnter = (key: StepKey) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' || event.pointerType === 'pen') setHoverKey(key)
  }
  const onNodeLeave = (key: StepKey) => () => {
    setHoverKey((current) => (current === key ? null : current))
  }

  return (
    <section id="how-it-works" className={s.section} aria-labelledby="how-it-works-title">
      <div className={`bh-wrap ${s.inner}`}>
        <header ref={headRef} className={s.head} data-in={headIn ? 'true' : 'false'}>
          <p className={s.eyebrow}>{copy.eyebrow}</p>
          <h2 id="how-it-works-title" className={s.title}>
            {copy.title}
          </h2>
          <p className={s.lead}>{copy.lead}</p>
        </header>

        <p className={s.srOnly}>{copy.flow}</p>

        <div className={s.stage} ref={stageRef} data-live={live ? 'true' : 'false'}>
          <div className={s.diagram} ref={diagramRef}>
            <svg className={s.rail} aria-hidden="true" focusable="false">
              {rail ? (
                <>
                  <path ref={pathRef} className={s.railPath} d={rail.d} />
                  {rail.pins.map((pin, index) => (
                    <line
                      key={`pin-${STEP_KEYS[index]}`}
                      className={s.pin}
                      data-lit={litAt(STEP_KEYS[index], index) ? 'true' : 'false'}
                      x1={pin.x1}
                      y1={pin.y1}
                      x2={pin.x2}
                      y2={pin.y2}
                    />
                  ))}
                  {rail.ports.map((port, index) => (
                    <circle
                      key={`port-${STEP_KEYS[index]}`}
                      className={s.port}
                      data-lit={litAt(STEP_KEYS[index], index) ? 'true' : 'false'}
                      cx={port.x}
                      cy={port.y}
                      r={3.2}
                    />
                  ))}
                  {Array.from({ length: PACKET_COUNT }, (_, index) => (
                    <g
                      key={`packet-${index}`}
                      ref={(el) => {
                        packetRefs.current[index] = el
                      }}
                      className={s.packet}
                    >
                      <line x1={-TRAIL_PX} y1={0} x2={-4.5} y2={0} />
                      <circle cx={0} cy={0} r={3.2} />
                    </g>
                  ))}
                </>
              ) : null}
            </svg>

            <div className={s.request} ref={requestRef}>
              <p className={s.reqMeta}>
                <FileText size={14} aria-hidden="true" />
                <span className={s.reqLabel}>{copy.docLabel}</span>
              </p>
              <p key={activeRequest.prompt} className={s.reqPrompt}>
                {activeRequest.prompt}
              </p>
              <p className={s.reqFile}>{activeRequest.file}</p>
              <span className={s.progress} aria-hidden="true">
                <i ref={progressBarRef} />
              </span>
            </div>

            <ol className={s.nodes}>
              {STEP_KEYS.map((key, index) => {
                const step = copy.steps[key]
                const Icon = STEP_ICONS[key]
                const on = litAt(key, index)
                return (
                  <li key={key} className={s.nodeItem}>
                    <button
                      type="button"
                      ref={(el) => {
                        nodeRefs.current[index] = el
                      }}
                      className={s.node}
                      data-lit={on ? 'true' : 'false'}
                      aria-pressed={selected === key}
                      onClick={() => setSelected((current) => (current === key ? null : key))}
                      onPointerEnter={onNodeEnter(key)}
                      onPointerLeave={onNodeLeave(key)}
                      onFocus={onNodeFocus(key)}
                      onBlur={onNodeBlur(key)}
                    >
                      <span className={s.nodeTop} aria-hidden="true">
                        <span className={s.nodeIcon}>
                          <Icon size={18} strokeWidth={2} />
                        </span>
                        <span className={s.nodeNum}>{String(index + 1).padStart(2, '0')}</span>
                      </span>
                      <span className={s.nodeText}>
                        <span className={s.nodeTitle}>{step.title}</span>
                        <span className={s.nodeLabel}>{step.label}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>

            <p className={s.outcome} ref={outcomeRef}>
              <span className={s.outcomeMark} aria-hidden="true">
                <Check size={16} strokeWidth={2} />
              </span>
              <span>{copy.outcome}</span>
            </p>
          </div>

          <div className={s.foot}>
            <div className={s.readout} aria-live="polite" aria-atomic="true">
              {selectedStep && SelectedIcon ? (
                <div className={s.readoutBody}>
                  <span className={s.readoutIcon} aria-hidden="true">
                    <SelectedIcon size={16} strokeWidth={2} />
                  </span>
                  <div>
                    <p className={s.readoutTitle}>{selectedStep.title}</p>
                    <p className={s.readoutDesc}>{selectedStep.desc}</p>
                  </div>
                </div>
              ) : (
                <p className={s.readoutHint}>{copy.hint}</p>
              )}
            </div>
            {!reduced && (
              <button
                type="button"
                className={s.toggle}
                onClick={() => setManualPaused((value) => !value)}
                aria-label={manualPaused ? copy.play : copy.pause}
              >
                {manualPaused ? (
                  <Play size={16} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Pause size={16} strokeWidth={2} aria-hidden="true" />
                )}
                <span>{manualPaused ? copy.playText : copy.pauseText}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
