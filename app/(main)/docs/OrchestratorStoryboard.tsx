'use client'

import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { Pause, Play, RotateCcw } from 'lucide-react'
import type { Lesson } from './lessons'
import type { LessonBrief } from './lessonBriefs'
import { RichText } from './lessonUi'
import LessonChapterRail from './LessonChapterRail'
import s from './docs.module.css'

export const STORYBOARD_TOTAL_MS = 8000

type State = 'idle' | 'active' | 'done'

/** Node timeline (ms): request -> orchestrator -> three workers -> review -> diff. */
const NODES = [
  { id: 'request', from: 'user', to: 'orchestrator', startMs: 0, durationMs: 800 },
  { id: 'orchestrator', from: 'request', to: 'workers', startMs: 0, durationMs: 1800 },
  { id: 'worker-module', from: 'orchestrator', to: 'review', startMs: 800, durationMs: 2400 },
  { id: 'worker-file', from: 'orchestrator', to: 'review', startMs: 800, durationMs: 2400 },
  { id: 'worker-verification', from: 'orchestrator', to: 'review', startMs: 800, durationMs: 2400 },
  { id: 'review', from: 'workers', to: 'diff', startMs: 3200, durationMs: 1000 },
  { id: 'diff', from: 'review', to: 'user', startMs: 4200, durationMs: 600 },
] as const

/** Path timeline (ms), matching the connectors drawn in the SVG. */
const PATHS = [
  { id: 'request-orchestrator', from: 'request', to: 'orchestrator', startMs: 0, durationMs: 800 },
  { id: 'orchestrator-module', from: 'orchestrator', to: 'worker-module', startMs: 800, durationMs: 2400 },
  { id: 'orchestrator-file', from: 'orchestrator', to: 'worker-file', startMs: 800, durationMs: 2400 },
  { id: 'orchestrator-verification', from: 'orchestrator', to: 'worker-verification', startMs: 800, durationMs: 2400 },
  { id: 'module-review', from: 'worker-module', to: 'review', startMs: 3200, durationMs: 1000 },
  { id: 'file-review', from: 'worker-file', to: 'review', startMs: 3200, durationMs: 1000 },
  { id: 'verification-review', from: 'worker-verification', to: 'review', startMs: 3200, durationMs: 1000 },
  { id: 'review-diff', from: 'review', to: 'diff', startMs: 4200, durationMs: 600 },
] as const

const SVG_PATHS: { id: (typeof PATHS)[number]['id']; d: string }[] = [
  { id: 'request-orchestrator', d: 'M120 160 H160' },
  { id: 'orchestrator-module', d: 'M332 160 C 366 160 366 60 400 60' },
  { id: 'orchestrator-file', d: 'M332 160 H400' },
  { id: 'orchestrator-verification', d: 'M332 160 C 366 160 366 260 400 260' },
  { id: 'module-review', d: 'M598 60 C 624 60 624 160 642 160' },
  { id: 'file-review', d: 'M598 160 H642' },
  { id: 'verification-review', d: 'M598 260 C 624 260 624 160 642 160' },
  { id: 'review-diff', d: 'M758 160 H796' },
]

/** Lane progress fills between 1.8s and 3.2s, staggered per worker. */
const LANES = [
  { id: 'worker-module', title: 'Module worker', y: 24, startMs: 1800, durationMs: 900 },
  { id: 'worker-file', title: 'File worker', y: 124, startMs: 2050, durationMs: 900 },
  { id: 'worker-verification', title: 'Verification worker', y: 224, startMs: 2300, durationMs: 900 },
] as const

const CHAPTER_START_MS = [0, 800, 1800, 3200] as const

const PHASES = [
  {
    id: 'plan',
    at: 0,
    end: 800,
    short: 'Plan the work',
    caption: 'Request “Fix the auth refresh race” enters the orchestrator — Plan the work.',
  },
  {
    id: 'fanout',
    at: 800,
    end: 1800,
    short: 'Fan out to workers',
    caption: 'Fan out to three illustrative lanes: module, file, and verification workers.',
  },
  {
    id: 'work',
    at: 1800,
    end: 3200,
    short: 'Workers edit owned files',
    caption: 'Workers edit owned files while each lane fills its own progress bar.',
  },
  {
    id: 'review',
    at: 3200,
    end: 4800,
    short: 'Review and land the diff',
    caption: 'Lanes join at review — /review or /judge — and one reviewed diff lands.',
  },
  {
    id: 'recap',
    at: 4800,
    end: 8000,
    short: 'Recap',
    caption: 'One coordinator, parallel workers, review pass. Next: Hooks.',
  },
] as const

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

function stateAt(time: number, startMs: number, durationMs: number): State {
  if (time < startMs) return 'idle'
  if (time >= startMs + durationMs) return 'done'
  return 'active'
}

function nodeState(time: number, id: string): State {
  const spec = NODES.find((node) => node.id === id)
  return spec ? stateAt(time, spec.startMs, spec.durationMs) : 'idle'
}

function pathState(time: number, id: string): State {
  const spec = PATHS.find((path) => path.id === id)
  return spec ? stateAt(time, spec.startMs, spec.durationMs) : 'idle'
}

function pathClass(state: State): string {
  if (state === 'active') return s.sbPathActive
  if (state === 'done') return s.sbPathDone
  return s.sbPathIdle
}

function stateText(state: State): string {
  if (state === 'active') return 'Working'
  if (state === 'done') return 'Done'
  return 'Queued'
}

function phaseAt(time: number): number {
  let index = 0
  PHASES.forEach((phase, i) => {
    if (time >= phase.at) index = i
  })
  return index
}

function chapterAt(time: number): number {
  let index = 0
  CHAPTER_START_MS.forEach((at, i) => {
    if (time >= at) index = i
  })
  return index
}

function timeRange(startMs: number, endMs: number): string {
  return `${(startMs / 1000).toFixed(1)}–${(endMs / 1000).toFixed(1)}s`
}

export default function OrchestratorStoryboard({
  lesson,
  brief,
}: {
  lesson: Lesson
  brief?: LessonBrief
}) {
  const baseId = useId()
  const [time, setTime] = useState(STORYBOARD_TOTAL_MS)
  const timeRef = useRef(STORYBOARD_TOTAL_MS)
  const [playing, setPlaying] = useState(false)
  const [motion, setMotion] = useState<'unknown' | 'ok' | 'reduced'>('unknown')
  const motionOK = motion === 'ok'

  // Server/no-JS renders the final frame. After mount, readers who allow motion
  // get the idle first frame and the Play/Pause/Replay controls; reduced-motion
  // readers keep the final frame plus the phase list below the stage.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      const reduced = mq.matches
      setPlaying(false)
      setMotion(reduced ? 'reduced' : 'ok')
      if (reduced) {
        timeRef.current = STORYBOARD_TOTAL_MS
        setTime(STORYBOARD_TOTAL_MS)
      } else {
        timeRef.current = 0
        setTime(0)
      }
    }
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const delta = now - last
      last = now
      const next = Math.min(STORYBOARD_TOTAL_MS, timeRef.current + delta)
      timeRef.current = next
      setTime(next)
      if (next >= STORYBOARD_TOTAL_MS) {
        setPlaying(false)
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  const seek = useCallback((ms: number) => {
    const next = Math.max(0, Math.min(STORYBOARD_TOTAL_MS, ms))
    timeRef.current = next
    setTime(next)
  }, [])

  const togglePlay = () => {
    if (!motionOK) return
    if (playing) {
      setPlaying(false)
      return
    }
    if (timeRef.current >= STORYBOARD_TOTAL_MS) seek(0)
    setPlaying(true)
  }

  const replay = () => {
    if (!motionOK) return
    seek(0)
    setPlaying(true)
  }

  const scrub = (ms: number) => {
    setPlaying(false)
    seek(ms)
  }

  const selectChapter = (index: number) => {
    scrub(CHAPTER_START_MS[index] ?? 0)
  }

  const phaseIndex = phaseAt(time)
  const phase = PHASES[phaseIndex]
  const chapterActive = chapterAt(time)
  const diffOffset = (1 - clamp01((time - 4200) / 600)) * 10
  const requestProgress = clamp01(time / 800)
  const completed = time >= STORYBOARD_TOTAL_MS

  return (
    <div className={s.lessonBody}>
      <div className={s.sbRoot} data-playing={playing ? 'true' : 'false'} data-time-ms={Math.round(time)}>
        <div
          id={`${baseId}-panel`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${chapterActive}`}
        >
          <div className={s.stage}>
            <div className={s.stageBar}>
              <span className={s.stageKind}>Storyboard</span>
              <span className={s.stageLabel}>{lesson.title}</span>
              <span className={s.stageBadge}>Illustrative</span>
              <span className={s.stageCount}>
                {motionOK ? `${(time / 1000).toFixed(1)}s / 8.0s` : 'Final frame'}
              </span>
            </div>

            <div className={s.sbStage}>
              <svg
                className={s.sbSvg}
                viewBox="0 0 920 320"
                role="img"
                aria-label="Illustrative storyboard: one orchestrator plans the work, fans out to three workers editing owned files, joins at review, and lands one reviewed diff."
              >
                <g aria-hidden="true">
                  {SVG_PATHS.map((path) => {
                    const spec = PATHS.find((item) => item.id === path.id)
                    if (!spec) return null
                    const state = pathState(time, path.id)
                    return (
                      <g key={path.id}>
                        <path d={path.d} className={s.sbPathBase} vectorEffect="non-scaling-stroke" />
                        <path
                          d={path.d}
                          data-path={path.id}
                          data-state={state}
                          data-start-ms={spec.startMs}
                          data-duration-ms={spec.durationMs}
                          className={`${s.sbPath} ${pathClass(state)}`}
                          vectorEffect="non-scaling-stroke"
                        />
                      </g>
                    )
                  })}
                  <circle
                    cx={124 + 34 * requestProgress}
                    cy={160}
                    r={3.6}
                    className={s.sbPacket}
                    data-state={nodeState(time, 'request')}
                  />
                </g>

                <g
                  className={s.sbNode}
                  data-node="request"
                  data-state={nodeState(time, 'request')}
                  data-start-ms={0}
                  data-duration-ms={800}
                  transform="translate(8 128)"
                >
                  <rect width="112" height="64" rx="12" className={s.sbCard} />
                  <text x="12" y="19" className={s.sbBadge}>REQUEST</text>
                  <text x="12" y="37" className={s.sbTitle}>Fix the auth</text>
                  <text x="12" y="51" className={s.sbTitle}>refresh race</text>
                </g>

                <g
                  className={s.sbNode}
                  data-node="orchestrator"
                  data-state={nodeState(time, 'orchestrator')}
                  data-start-ms={0}
                  data-duration-ms={1800}
                  transform="translate(160 106)"
                >
                  <rect width="172" height="108" rx="14" className={s.sbCard} />
                  <text x="14" y="24" className={s.sbBadge}>ORCHESTRATOR</text>
                  <text x="14" y="52" className={s.sbTitleLg}>Plan the work</text>
                  <text x="14" y="76" className={s.sbSub}>One shared plan</text>
                  <rect x="14" y="90" width="144" height="1" className={s.sbRule} />
                  <text x="158" y="102" textAnchor="end" className={s.sbStateText}>
                    {stateText(nodeState(time, 'orchestrator'))}
                  </text>
                </g>

                {LANES.map((lane) => {
                  const state = nodeState(time, lane.id)
                  const progress = clamp01((time - lane.startMs) / lane.durationMs)
                  return (
                    <g
                      key={lane.id}
                      className={s.sbNode}
                      data-node={lane.id}
                      data-state={state}
                      data-start-ms={800}
                      data-duration-ms={2400}
                      transform={`translate(400 ${lane.y})`}
                    >
                      <rect width="198" height="72" rx="12" className={s.sbCard} />
                      <text x="14" y="19" className={s.sbBadge}>WORKER</text>
                      <text x="184" y="19" textAnchor="end" className={s.sbStateText}>
                        {stateText(state)}
                      </text>
                      <text x="14" y="39" className={s.sbTitle}>{lane.title}</text>
                      <rect x="14" y="52" width="170" height="4" rx="2" className={s.sbBarTrack} />
                      <rect
                        x="14"
                        y="52"
                        width={170 * progress}
                        height="4"
                        rx="2"
                        className={s.sbBarFill}
                        data-progress={progress.toFixed(2)}
                        data-start-ms={lane.startMs}
                        data-duration-ms={lane.durationMs}
                      />
                    </g>
                  )
                })}

                <g
                  className={s.sbNode}
                  data-node="review"
                  data-state={nodeState(time, 'review')}
                  data-start-ms={3200}
                  data-duration-ms={1000}
                  transform="translate(642 116)"
                >
                  <rect width="116" height="88" rx="12" className={s.sbCard} />
                  <text x="12" y="20" className={s.sbBadge}>REVIEW</text>
                  <text x="12" y="42" className={s.sbTitle}>Review pass</text>
                  <text x="12" y="60" className={s.sbCode}>/review</text>
                  <text x="12" y="74" className={s.sbCode}>/judge</text>
                </g>

                <g
                  className={s.sbNode}
                  data-node="diff"
                  data-state={nodeState(time, 'diff')}
                  data-start-ms={4200}
                  data-duration-ms={600}
                  transform={`translate(${796 + diffOffset} 116)`}
                >
                  <rect width="116" height="88" rx="12" className={s.sbCard} />
                  <text x="12" y="20" className={s.sbBadge}>RESULT</text>
                  <text x="12" y="42" className={s.sbTitle}>Reviewed</text>
                  <text x="12" y="56" className={s.sbTitle}>diff</text>
                  <text x="12" y="74" className={s.sbCode}>Landed</text>
                </g>
              </svg>

              <div className={s.sbStack} aria-hidden="true">
                <div className={s.sbStackCard} data-state={nodeState(time, 'orchestrator')}>
                  <span className={s.sbBadgeMono}>ORCHESTRATOR</span>
                  <strong>Plan the work</strong>
                  <span className={s.sbStackMeta}>Fix the auth refresh race</span>
                </div>
                <span className={s.sbStackLink} data-state={pathState(time, 'orchestrator-module')} />
                <div className={s.sbStackLanes}>
                  {LANES.map((lane) => {
                    const state = nodeState(time, lane.id)
                    const progress = clamp01((time - lane.startMs) / lane.durationMs)
                    return (
                      <div key={lane.id} className={s.sbStackCard} data-state={state}>
                        <span className={s.sbStackRow}>
                          <span className={s.sbBadgeMono}>WORKER</span>
                          <span className={s.sbStackStatus}>{stateText(state)}</span>
                        </span>
                        <strong>{lane.title}</strong>
                        <span className={s.sbStackBar}>
                          <i style={{ width: `${progress * 100}%` }} />
                        </span>
                      </div>
                    )
                  })}
                </div>
                <span className={s.sbStackLink} data-state={pathState(time, 'module-review')} />
                <div className={s.sbStackCard} data-state={nodeState(time, 'review')}>
                  <span className={s.sbBadgeMono}>REVIEW</span>
                  <strong>Review pass</strong>
                  <span className={s.sbStackMeta}>/review or /judge</span>
                </div>
                <span className={s.sbStackLink} data-state={pathState(time, 'review-diff')} />
                <div className={s.sbStackCard} data-state={nodeState(time, 'diff')}>
                  <span className={s.sbBadgeMono}>RESULT</span>
                  <strong>Reviewed diff</strong>
                  <span className={s.sbStackMeta}>Landed</span>
                </div>
              </div>
            </div>
          </div>

          <div className={s.stageFoot}>
            <p className={s.stageCaption} aria-live="polite">{phase.caption}</p>
            {brief && <span className={s.stageVisualText}><RichText text={brief.visual} /></span>}
          </div>

          {motionOK ? (
            <div className={s.sbControls}>
              <button
                type="button"
                className={s.sbBtn}
                onClick={togglePlay}
                aria-label={playing ? 'Pause storyboard' : completed ? 'Replay storyboard' : 'Play storyboard'}
              >
                {playing
                  ? <Pause size={14} strokeWidth={1.9} aria-hidden="true" />
                  : <Play size={14} strokeWidth={1.9} aria-hidden="true" />}
                <span>{playing ? 'Pause' : completed ? 'Replay' : 'Play'}</span>
              </button>
              <button
                type="button"
                className={s.sbBtn}
                onClick={replay}
                aria-label="Replay storyboard from the start"
              >
                <RotateCcw size={14} strokeWidth={1.9} aria-hidden="true" />
                <span>Replay</span>
              </button>
              <input
                className={s.sbRange}
                type="range"
                min={0}
                max={STORYBOARD_TOTAL_MS}
                step={100}
                value={Math.round(time / 100) * 100}
                onChange={(event) => scrub(Number(event.target.value))}
                aria-label="Storyboard timeline"
                aria-valuetext={`${(time / 1000).toFixed(1)} seconds: ${phase.short}`}
              />
              <span className={s.sbClock} aria-hidden="true">
                {(time / 1000).toFixed(1)}s / 8.0s
              </span>
            </div>
          ) : motion === 'reduced' ? (
            <p className={s.reducedNote}>
              Reduced motion — storyboard frames stay static. Choose a chapter or step to
              inspect each state.
            </p>
          ) : null}

          <ol className={s.sbPhases} aria-label="Storyboard steps">
            {PHASES.map((item, index) => {
              const content = (
                <>
                  <span className={s.sbPhaseTime}>{timeRange(item.at, item.end)}</span>
                  <span className={s.sbPhaseText}>{item.caption}</span>
                </>
              )
              return (
                <li
                  key={item.id}
                  className={s.sbPhase}
                  data-current={index === phaseIndex ? '' : undefined}
                >
                  <button
                    type="button"
                    className={s.sbPhaseBtn}
                    onClick={() => scrub(item.at)}
                    aria-current={index === phaseIndex ? 'step' : undefined}
                  >
                    {content}
                  </button>
                </li>
              )
            })}
          </ol>
        </div>
      </div>

      <LessonChapterRail
        steps={lesson.steps}
        active={chapterActive}
        onSelect={selectChapter}
        baseId={baseId}
      />

      <div className={s.sbRecap}>
        <span className={s.sbRecapText}>One coordinator, parallel workers, review pass.</span>
        <span className={s.sbRecapLinks}>
          <Link href="/docs/28-subagents-and-orchestrator">Subagents &amp; orchestrator</Link>
          <Link href="/docs/29-hooks">Next: Hooks</Link>
        </span>
      </div>

      {brief && (
        <div className={s.actionRow}>
          <span className={s.actionLabel}>Try it</span>
          <span className={s.actionText}><RichText text={brief.task} /></span>
          <span className={s.actionArrow} aria-hidden="true">→</span>
          <span className={s.actionText}><RichText text={brief.check} /></span>
        </div>
      )}
    </div>
  )
}
