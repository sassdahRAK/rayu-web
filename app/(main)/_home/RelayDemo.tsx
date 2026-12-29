'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Pause, Play, RotateCcw } from 'lucide-react'
import { pickAgentRoles, type HomeModel } from './data'
import { useRelayLang } from '../components/relayLang'

/**
 * The Relay hero stage: one illustrative request traced from the prompt through
 * the orchestrator to scoped tasks and back as a single reviewed diff.
 *
 * Everything here is a self-contained mock (no network, no live session). The
 * visual diagram is aria-hidden; the live status line and the transcript carry
 * the same story as text, and a <noscript> block renders the final frame
 * without JavaScript.
 */

type Mode = 'team' | 'solo'
type Phase = 'idle' | 'request' | 'plan' | 'delegate' | 'review' | 'done'
type LaneState = 'queued' | 'working' | 'done'

const END = 2000

/** Storyboard timing from the brief: 0–180, 180–620, 620–1200, 1200–2000ms. */
const STEPS: { at: number; phase: Phase; reached: number }[] = [
  { at: 0, phase: 'request', reached: 1 },
  { at: 180, phase: 'plan', reached: 2 },
  { at: 620, phase: 'delegate', reached: 3 },
  { at: 1200, phase: 'review', reached: 4 },
  { at: END, phase: 'done', reached: 5 },
]

const READ_FILES = ['src/auth/refresh.ts', 'src/auth/session.ts', 'src/auth/refresh.test.ts']

interface TaskDef {
  tag: string
  title: string
  files: string[]
  note: string
}

const TEAM_TASKS: TaskDef[] = [
  {
    tag: 'Task A',
    title: 'Fix refresh drift',
    files: ['src/auth/refresh.ts'],
    note: 'Adds a 60-second drift allowance to the expiry check, so a token that was just refreshed is not treated as already expired.',
  },
  {
    tag: 'Task B',
    title: 'Add expiry test',
    files: ['src/auth/refresh.test.ts'],
    note: 'Adds a regression test for a token that expires inside the drift window: the session should stay signed in.',
  },
]

const TEAM_TASKS_KM: TaskDef[] = [
  {
    tag: 'ការងារ A',
    title: 'កែការខុសគ្នានៃការផ្លាស់ថ្មី',
    files: ['src/auth/refresh.ts'],
    note: 'បន្ថែមការអនុញ្ញាតខុសគ្នា 60 វិនាទីទៅការត្រួតពិនិត្យផុតកំណត់ ដូច្នេះ token ដែលទើបផ្លាស់ថ្មីមិនត្រូវបានចាត់ទុកថាផុតកំណត់ហើយ។',
  },
  {
    tag: 'ការងារ B',
    title: 'បន្ថែមតេស្តផុតកំណត់',
    files: ['src/auth/refresh.test.ts'],
    note: 'បន្ថែមតេស្តត្រួតពិនិត្យការត្រឡប់សម្រាប់ token ដែលផុតកំណត់ក្នុងរយៈពេលខុសគ្នា 60 វិនាទី៖ session គួរតែនៅចូលគណនីដដែល។',
  },
]

const SOLO_TASK: TaskDef = {
  tag: 'Solo session',
  title: 'Fix drift and add test',
  files: ['src/auth/refresh.ts', 'src/auth/refresh.test.ts'],
  note: 'One agent edits both files, then hands the same reviewed diff to the same review gate. Small, focused edits usually fit one session.',
}

const SOLO_TASK_KM: TaskDef = {
  tag: 'Session តែមួយ',
  title: 'កែភាពខុសគ្នា និងបន្ថែមតេស្ត',
  files: ['src/auth/refresh.ts', 'src/auth/refresh.test.ts'],
  note: 'ភ្នាក់ងារមួយកែឯកសារទាំងពីរ បន្ទាប់មកបញ្ជូន diff ដែលបានពិនិត្យដូចគ្នាទៅច្រកពិនិត្យដូចគ្នា។ ការកែតូចតាច ផ្តោតលើចំណុចតែមួយ ជាធម្មតាសម្រាប់ session តែមួយ។',
}

const TRANSCRIPT: Record<Mode, string[]> = {
  team: [
    'Request received: users are signed out right after a token refresh. Fix that and add a test.',
    'Orchestrator reads src/auth/refresh.ts, src/auth/session.ts and src/auth/refresh.test.ts.',
    'Scopes two tasks: fix drift in src/auth/refresh.ts (Task A) and add the regression test in src/auth/refresh.test.ts (Task B). The planner stays on the orchestrator.',
    'Two workers edit separate files; each returns its change.',
    'Work returns as one diff: const drift = 60_000; return now > exp + drift. Tests pass.',
  ],
  solo: [
    'Request received: users are signed out right after a token refresh. Fix that and add a test.',
    'Orchestrator reads src/auth/refresh.ts, src/auth/session.ts and src/auth/refresh.test.ts.',
    'Work fits one session: one agent edits both files. Small, focused edits usually fit one session; split the work when it divides cleanly.',
    'One agent edits src/auth/refresh.ts and src/auth/refresh.test.ts.',
    'Work returns through the same review gate: const drift = 60_000; return now > exp + drift. Tests pass.',
  ],
}

const TRANSCRIPT_KM: Record<Mode, string[]> = {
  team: [
    'ទទួលបានសំណើ៖ អ្នកប្រើចាកចេញពីគណនីភ្លាមៗបន្ទាប់ពី token ផ្លាស់ថ្មី។ កែបញ្ហានេះ ហើយបន្ថែមតេស្តមួយ។',
    'Orchestrator អាន src/auth/refresh.ts, src/auth/session.ts និង src/auth/refresh.test.ts។',
    'បែងចែកការងារពីរ៖ កែភាពខុសគ្នាក្នុង src/auth/refresh.ts (ការងារ A) និងបន្ថែមតេស្តត្រួតពិនិត្យការត្រឡប់ក្នុង src/auth/refresh.test.ts (ការងារ B)។ អ្នករៀបចំផែនការនៅតែជា orchestrator។',
    'Worker ពីរកែឯកសារដាច់ដោយឡែកពីគ្នា ហើយម្នាក់ៗបញ្ជូនការផ្លាស់ប្តូររបស់ខ្លួនត្រឡប់មកវិញ។',
    'ការងារត្រឡប់មកវិញជា diff តែមួយ៖ const drift = 60_000; return now > exp + drift។ តេស្តជាប់។',
  ],
  solo: [
    'ទទួលបានសំណើ៖ អ្នកប្រើចាកចេញពីគណនីភ្លាមៗបន្ទាប់ពី token ផ្លាស់ថ្មី។ កែបញ្ហានេះ ហើយបន្ថែមតេស្តមួយ។',
    'Orchestrator អាន src/auth/refresh.ts, src/auth/session.ts និង src/auth/refresh.test.ts។',
    'ការងារសម្រាប់ session តែមួយ៖ ភ្នាក់ងារមួយកែឯកសារទាំងពីរ។ ការកែតូចតាច ផ្តោតលើចំណុចតែមួយ ជាធម្មតាសម្រាប់ session តែមួយ ហើយបែងចែកការងារនៅពេលវាបែងចែកបានស្អាត។',
    'ភ្នាក់ងារមួយកែ src/auth/refresh.ts និង src/auth/refresh.test.ts។',
    'ការងារត្រឡប់មកវិញតាមច្រកពិនិត្យដូចគ្នា៖ const drift = 60_000; return now > exp + drift។ តេស្តជាប់។',
  ],
}

function announcement(mode: Mode, phase: Phase, paused: boolean, km: boolean): string {
  const solo = mode === 'solo'
  let message: string
  if (km) {
    switch (phase) {
      case 'idle':
        message = 'លំហូរការងារឧទាហរណ៍។ ចុច Run relay ដើម្បីតាមដានសំណើមួយរហូតដល់ diff ដែលបានពិនិត្យ។'
        break
      case 'request':
        message = 'ទទួលបានសំណើ។'
        break
      case 'plan':
        message = solo
          ? 'Orchestrator អានឯកសារបី ហើយរៀបចំ session តែមួយ។'
          : 'Orchestrator អានឯកសារបី ហើយរៀបចំការងារពីរដាច់ដោយឡែក។'
        break
      case 'delegate':
        message = solo
          ? 'ភ្នាក់ងារមួយកំពុងកែឯកសារទាំងពីរ។'
          : 'Worker ពីរកំពុងកែឯកសារដាច់ដោយឡែកពីគ្នា។'
        break
      case 'done':
        message = 'Relay បានបញ្ចប់។ ការងារត្រឡប់មកវិញជា diff មួយដែលបានពិនិត្យ ហើយតេស្តជាប់។'
        break
      default:
        message = 'ការងារត្រឡប់មកវិញ៖ diff មួយដែលបានពិនិត្យ ហើយតេស្តជាប់។'
    }
    return paused ? `${message} ផ្អាក។` : message
  }
  switch (phase) {
    case 'idle':
      message = 'Illustrative workflow. Press Run relay to trace one request to a reviewed diff.'
      break
    case 'request':
      message = 'Request received.'
      break
    case 'plan':
      message = solo
        ? 'Orchestrator read three files and planned one session.'
        : 'Orchestrator read three files and planned two scoped tasks.'
      break
    case 'delegate':
      message = solo ? 'One agent is editing both files.' : 'Two workers are editing separate files.'
      break
    case 'done':
      message = 'Relay complete. Work returned as one reviewed diff and tests passed.'
      break
    default:
      message = 'Work returned: one reviewed diff and tests passed.'
  }
  return paused ? `${message} Paused.` : message
}

function orchestratorLabel(mode: Mode, phase: Phase, km: boolean): string {
  const solo = mode === 'solo'
  if (km) {
    switch (phase) {
      case 'idle':
        return 'រង់ចាំ'
      case 'request':
        return 'បានទទួល'
      case 'plan':
        return solo ? 'Session មួយ' : 'បានបែងចែក 2 ការងារ'
      case 'delegate':
        return solo ? 'កំពុងកែ' : '2 ផ្លូវកំពុងដំណើរការ'
      case 'review':
        return 'កំពុងពិនិត្យ'
      case 'done':
        return 'រួចរាល់'
    }
  }
  switch (phase) {
    case 'idle':
      return 'Ready'
    case 'request':
      return 'Received'
    case 'plan':
      return solo ? 'One session' : '2 tasks scoped'
    case 'delegate':
      return solo ? 'Editing' : '2 lanes working'
    case 'review':
      return 'Reviewing'
    case 'done':
      return 'Done'
  }
}

/** Status-mark: a ring that fills while working and draws a check when done. */
function StatusMark({ state }: { state: LaneState }) {
  return (
    <svg className="rd-mark" viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
      <circle cx="7" cy="7" r="5.4" />
      {state === 'working' ? <circle className="rd-mark-dot" cx="7" cy="7" r="2.5" /> : null}
      {state === 'done' ? <path className="rd-mark-check" d="M4.3 7.3l1.8 1.8 3.6-3.9" /> : null}
    </svg>
  )
}

/**
 * Static final frame for the no-JavaScript case. Kept as raw HTML because a
 * browser parses <noscript> children as text when scripting is enabled, so
 * React nodes inside it would never render as markup.
 */
const STATIC_SUMMARY = `<div class="rd-nojs">
  <p><b>Static relay summary.</b> JavaScript is off, so the timed demo cannot run. Illustrative workflow:</p>
  <ol>
    <li>Request: &ldquo;Users get signed out right after a token refresh. Fix that and add a test.&rdquo;</li>
    <li>Orchestrator reads src/auth/refresh.ts, src/auth/session.ts and src/auth/refresh.test.ts, then scopes two tasks. A solo session sends the same work to one agent.</li>
    <li>Task A fixes refresh drift in src/auth/refresh.ts; Task B adds the test in src/auth/refresh.test.ts.</li>
    <li>Review gate returns one diff: remove &ldquo;return now &gt; exp&rdquo;, add &ldquo;const drift = 60_000&rdquo; and &ldquo;return now &gt; exp + drift&rdquo;. Tests pass.</li>
  </ol>
</div>`

export default function RelayDemo({ models }: { models: HomeModel[] }) {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const { main, subagent } = pickAgentRoles(models)

  const [mode, setMode] = useState<Mode>('team')
  const [phase, setPhase] = useState<Phase>('idle')
  const [reached, setReached] = useState(0)
  const [running, setRunning] = useState(false)
  const [paused, setPaused] = useState(false)
  const [reduce, setReduce] = useState(false)
  const [tab, setTab] = useState(0)
  const [expanded, setExpanded] = useState(false)

  const stageRef = useRef<HTMLElement | null>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])
  const startedAtRef = useRef(0)
  const elapsedRef = useRef(0)
  const liveRef = useRef({ running: false, paused: false })
  liveRef.current = { running, paused }

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => clearTimeout(timer))
    timersRef.current = []
  }, [])

  const finish = useCallback(() => {
    clearTimers()
    elapsedRef.current = END
    setRunning(false)
    setPaused(false)
    setPhase('done')
    setReached(5)
  }, [clearTimers])

  const start = useCallback(
    (from: number) => {
      clearTimers()
      if (from >= END) {
        finish()
        return
      }
      elapsedRef.current = from
      startedAtRef.current = performance.now() - from
      const due = STEPS.filter((step) => step.at <= from)
      const last = due[due.length - 1]
      if (last) {
        setPhase(last.phase)
        setReached(last.reached)
      }
      setRunning(true)
      setPaused(false)
      STEPS.filter((step) => step.at > from).forEach((step) => {
        timersRef.current.push(
          setTimeout(() => {
            setPhase(step.phase)
            setReached(step.reached)
            if (step.at === END) {
              elapsedRef.current = END
              setRunning(false)
              setPaused(false)
            }
          }, step.at - from),
        )
      })
    },
    [clearTimers, finish],
  )

  const pause = useCallback(() => {
    if (!liveRef.current.running || liveRef.current.paused) return
    clearTimers()
    elapsedRef.current = Math.max(0, Math.min(END, performance.now() - startedAtRef.current))
    setPaused(true)
  }, [clearTimers])

  const resume = useCallback(() => {
    if (!liveRef.current.running || !liveRef.current.paused) return
    if (reduce) {
      finish()
      return
    }
    start(elapsedRef.current)
  }, [finish, reduce, start])

  /** Reset to frame 0, then run once (or jump to the final frame under reduced motion). */
  const restart = useCallback(() => {
    clearTimers()
    setExpanded(false)
    if (reduce) {
      finish()
      return
    }
    elapsedRef.current = 0
    startedAtRef.current = performance.now()
    setPhase('idle')
    setReached(0)
    setRunning(true)
    setPaused(false)
    timersRef.current.push(
      setTimeout(() => {
        start(0)
      }, 40),
    )
  }, [clearTimers, finish, reduce, start])

  // Reduced motion: skip the timeline and show the final frame + transcript.
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => {
      setReduce(query.matches)
      if (query.matches) finish()
    }
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [finish])

  // Cancel pending timers on unmount.
  useEffect(() => clearTimers, [clearTimers])

  // Pause when the stage leaves the viewport or the tab is hidden; never auto-resume.
  useEffect(() => {
    const el = stageRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) pause()
        })
      },
      { threshold: 0.2 },
    )
    observer.observe(el)
    const onVisibility = () => {
      if (document.hidden) pause()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [pause])

  const solo = mode === 'solo'
  const tasks = km
    ? solo
      ? [SOLO_TASK_KM]
      : TEAM_TASKS_KM
    : solo
      ? [SOLO_TASK]
      : TEAM_TASKS
  const selected = tasks[Math.min(tab, tasks.length - 1)]
  const laneState: LaneState = reached >= 4 ? 'done' : reached >= 3 ? 'working' : 'queued'
  const laneLabel =
    laneState === 'done'
      ? km
        ? 'រួចរាល់'
        : 'Done'
      : laneState === 'working'
        ? km
          ? 'កំពុងធ្វើ'
          : 'Working'
        : km
          ? 'ក្នុងជួរ'
          : 'Queued'
  const orchMark: LaneState = reached >= 5 ? 'done' : reached >= 1 ? 'working' : 'queued'
  const orchLabel = orchestratorLabel(mode, phase, km)
  const transcript = (km ? TRANSCRIPT_KM : TRANSCRIPT)[mode]

  const primaryLabel = running
    ? paused
      ? km
        ? 'បន្ត'
        : 'Resume'
      : km
        ? 'ផ្អាក'
        : 'Pause'
    : phase === 'idle'
      ? km
        ? 'ដំណើរការ relay'
        : 'Run relay'
      : km
        ? 'ចាក់ម្តងទៀត'
        : 'Replay'

  function onPrimary() {
    if (running) {
      if (paused) resume()
      else pause()
      return
    }
    restart()
  }

  function chooseMode(next: Mode) {
    if (next === mode) return
    setMode(next)
    setTab(0)
    restart()
  }

  function onTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = tasks.length
    let next = -1
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = (index + 1) % count
        break
      case 'ArrowLeft':
      case 'ArrowUp':
        next = (index - 1 + count) % count
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = count - 1
        break
      default:
        return
    }
    event.preventDefault()
    setTab(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <figure
      className="rd"
      ref={stageRef}
      data-mode={mode}
      data-phase={phase}
      data-reached={reached}
      aria-labelledby="relay-demo-title"
    >
      <div className="rd-bar">
        <div className="rd-title" id="relay-demo-title">
          <span className="rd-dot" aria-hidden="true" />
          {km ? 'លំហូរការងារឧទាហរណ៍' : 'Illustrative workflow'}
          <span className="rd-sub">{km ? 'ការបង្ហាញ Relay' : 'Relay demo'}</span>
        </div>
        <div className="rd-mode" role="group" aria-label={km ? 'ម៉ូដបង្ហាញ' : 'Demo mode'}>
          <button type="button" aria-pressed={!solo} onClick={() => chooseMode('team')}>
            {km ? 'ក្រុម' : 'Team'}
          </button>
          <button type="button" aria-pressed={solo} onClick={() => chooseMode('solo')}>
            {km ? 'Session តែមួយ' : 'Solo session'}
          </button>
        </div>
      </div>

      <div className="rd-canvas">
        <div className="rd-req" aria-hidden="true">
          <div className="rd-req-top">
            <span>{km ? 'សំណើ' : 'Request'}</span>
            <span>{km ? 'អ្នក → រាយុកូដ' : 'you → Rayu Code'}</span>
          </div>
          <p>
            {km
              ? '«អ្នកប្រើចាកចេញពីគណនីភ្លាមៗបន្ទាប់ពី token ផ្លាស់ថ្មី។ កែបញ្ហានេះ ហើយបន្ថែមតេស្តមួយ។»'
              : '\u201cUsers get signed out right after a token refresh. Fix that and add a test.\u201d'}
          </p>
        </div>

        <div className="rd-trace rd-trace-1" aria-hidden="true">
          <svg viewBox="0 0 540 18" preserveAspectRatio="none">
            <path d="M270 0V18" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="rd-packet rd-packet-1" />
        </div>

        <div className="rd-orch" aria-hidden="true">
          <svg className="rd-orch-glyph" viewBox="0 0 40 40" width="34" height="34">
            <circle cx="20" cy="20" r="15.5" />
            <circle cx="20" cy="20" r="8" />
            <path d="M20 0.8V6.5M20 33.5V39.2M0.8 20H6.5M33.5 20H39.2" />
            <rect className="rd-orch-core" x="16.6" y="16.6" width="6.8" height="6.8" transform="rotate(45 20 20)" />
          </svg>
          <div className="rd-orch-txt">
            <b>{km ? 'Orchestrator' : 'Orchestrator'}</b>
            <span>{main.name}</span>
          </div>
          <span className={`rd-status is-${orchMark}`}>
            <StatusMark state={orchMark} />
            {orchLabel}
          </span>
        </div>

        <div className="rd-plan" data-lit={reached >= 2} aria-hidden="true">
          <div className="rd-plan-head">
            <span>{km ? 'អានមុនពេលរៀបផែនការ' : 'Reads before planning'}</span>
            <span className="rd-plan-sum">
              {km
                ? solo
                  ? 'សម្រាប់ session តែមួយ'
                  : 'បែងចែកពីរការងារ'
                : solo
                  ? 'Fits one session'
                  : 'Scopes two tasks'}
            </span>
          </div>
          <ul className="rd-files">
            {READ_FILES.map((file, index) => (
              <li key={file} style={{ ['--i' as string]: index }}>
                <span className="rd-file-dot" />
                <code>{file}</code>
              </li>
            ))}
          </ul>
        </div>

        <div className="rd-trace rd-trace-fork" aria-hidden="true">
          <svg viewBox="0 0 540 34" preserveAspectRatio="none">
            <path className="rd-p-team" d="M270 0V6Q270 14 262 14H140Q133 14 133 21V34" vectorEffect="non-scaling-stroke" />
            <path className="rd-p-team" d="M270 0V6Q270 14 278 14H400Q407 14 407 21V34" vectorEffect="non-scaling-stroke" />
            <path className="rd-p-solo" d="M270 0V34" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="rd-packet rd-packet-fl" />
          <span className="rd-packet rd-packet-fr" />
          <span className="rd-packet rd-packet-fs" />
        </div>

        <div
          className="rd-lanes"
          role="tablist"
          aria-label={
            km
              ? solo
                ? 'ការងារក្នុង session តែមួយ'
                : 'ការងារដែលបានបែងចែក'
              : solo
                ? 'Solo session task'
                : 'Scoped tasks'
          }
        >
          {tasks.map((task, index) => (
            <button
              key={task.tag}
              ref={(el) => {
                tabRefs.current[index] = el
              }}
              type="button"
              role="tab"
              id={`relay-tab-${mode}-${index}`}
              aria-selected={tab === index}
              aria-controls="relay-task-panel"
              tabIndex={tab === index ? 0 : -1}
              data-state={laneState}
              className="rd-chip"
              onClick={() => setTab(index)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              <span className="rd-chip-top">
                <span className="rd-chip-tag">{task.tag}</span>
                <span className={`rd-chip-state is-${laneState}`}>
                  <StatusMark state={laneState} />
                  {laneLabel}
                </span>
              </span>
              <span className="rd-chip-title">{task.title}</span>
              <span className="rd-chip-files">
                {task.files.map((file) => (
                  <code key={file}>{file}</code>
                ))}
              </span>
              <span className="rd-chip-model">{solo ? main.name : subagent.name}</span>
            </button>
          ))}
        </div>

        <div className="rd-trace rd-trace-merge" aria-hidden="true">
          <svg viewBox="0 0 540 34" preserveAspectRatio="none">
            <path className="rd-p-team" d="M133 0V13Q133 20 140 20H262Q270 20 270 28V34" vectorEffect="non-scaling-stroke" />
            <path className="rd-p-team" d="M407 0V13Q407 20 400 20H278Q270 20 270 28V34" vectorEffect="non-scaling-stroke" />
            <path className="rd-p-solo" d="M270 0V34" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="rd-packet rd-packet-ml" />
          <span className="rd-packet rd-packet-mr" />
          <span className="rd-packet rd-packet-ms" />
        </div>

        <div className="rd-review">
          <div className="rd-rev-head" aria-hidden="true">
            <span className="rd-rev-tag">{km ? 'ច្រកពិនិត្យ' : 'Review gate'}</span>
            <code className="rd-rev-file">src/auth/refresh.ts</code>
            <span className={`rd-rev-tests${reached >= 4 ? ' ok' : ''}`}>
              {reached >= 4 ? (
                <>
                  <Check size={12} strokeWidth={2.4} aria-hidden="true" />{' '}
                  {km ? 'តេស្តជាប់' : 'tests pass'}
                </>
              ) : (
                km ? 'កំពុងរង់ចាំតេស្ត' : 'tests pending'
              )}
            </span>
          </div>

          {expanded ? (
            <div
              className="rd-hunk rd-full"
              id="relay-full-diff"
              role="group"
              aria-label={
                km
                  ? 'diff ឧទាហរណ៍សម្រាប់ src/auth/refresh.ts'
                  : 'Illustrative diff for src/auth/refresh.ts'
              }
              tabIndex={0}
            >
              <div className="rd-line ctx">
                <i> </i>
                <code>export function isExpired(exp: number, now: number) {'{'}</code>
              </div>
              <div className="rd-line del">
                <i>-</i>
                <code>  return now &gt; exp</code>
              </div>
              <div className="rd-line add">
                <i>+</i>
                <code>  const drift = 60_000</code>
              </div>
              <div className="rd-line add">
                <i>+</i>
                <code>  return now &gt; exp + drift</code>
              </div>
              <div className="rd-line ctx">
                <i> </i>
                <code>{'}'}</code>
              </div>
            </div>
          ) : (
            <div className="rd-hunk" aria-hidden="true">
              <div className="rd-line del">
                <i>-</i>
                <code>return now &gt; exp</code>
              </div>
              <div className="rd-line add" style={{ ['--l' as string]: 0 }}>
                <i>+</i>
                <code>const drift = 60_000</code>
              </div>
              <div className="rd-line add" style={{ ['--l' as string]: 1 }}>
                <i>+</i>
                <code>return now &gt; exp + drift</code>
              </div>
              {reached < 4 ? (
                <div className="rd-line wait">
                  <i>·</i>
                  <span>{km ? 'ការងារត្រឡប់មកទីនេះជា diff មួយ។' : 'Work returns here as one diff.'}</span>
                </div>
              ) : null}
            </div>
          )}

          <div className="rd-rev-foot">
            {reached >= 4 ? (
              <button
                type="button"
                className="rd-link-btn"
                aria-expanded={expanded}
                aria-controls={expanded ? 'relay-full-diff' : undefined}
                onClick={() => setExpanded((value) => !value)}
              >
                {expanded
                  ? km
                    ? 'បិទ diff'
                    : 'Hide diff'
                  : km
                    ? 'ពិនិត្យ diff'
                    : 'Review diff'}
                <ChevronDown size={13} aria-hidden="true" className={expanded ? 'flip' : undefined} />
              </button>
            ) : (
              <span className="rd-rev-note">
                {km ? 'diff នឹងបង្ហាញនៅទីនេះនៅពេលការងារត្រឡប់មកវិញ។' : 'The diff appears here when work returns.'}
              </span>
            )}
            <span className="rd-rev-legend" aria-hidden="true">
              {km ? 'diff ឧទាហរណ៍' : 'Illustrative diff'}
            </span>
          </div>
        </div>
      </div>

      <div className="rd-task" id="relay-task-panel" role="tabpanel" aria-labelledby={`relay-tab-${mode}-${tab}`}>
        <span className="rd-task-tag">{selected.tag}</span>
        <p>{selected.note}</p>
      </div>

      <div className="rd-foot">
        <p className="rd-live" role="status">
          {announcement(mode, phase, paused, km)}
        </p>
        <div className="rd-actions">
          <button type="button" className="rd-btn rd-btn-primary" onClick={onPrimary}>
            {running && !paused ? (
              <Pause size={14} aria-hidden="true" />
            ) : running || phase === 'idle' ? (
              <Play size={14} aria-hidden="true" />
            ) : (
              <RotateCcw size={14} aria-hidden="true" />
            )}
            {primaryLabel}
          </button>
          <button
            type="button"
            className="rd-btn rd-btn-icon"
            onClick={restart}
            aria-label={km ? 'ចាប់ផ្តើមបង្ហាញឡើងវិញ' : 'Restart demo'}
            title={km ? 'ចាប់ផ្តើមបង្ហាញឡើងវិញ' : 'Restart demo'}
            disabled={phase === 'idle'}
          >
            <RotateCcw size={15} aria-hidden="true" />
          </button>
          <details className="rd-log">
            <summary>{km ? 'បញ្ជីសន្ទនា' : 'Transcript'}</summary>
            <ol>
              {transcript.map((line, index) => (
                <li key={line} className={index < reached ? 'is-on' : undefined}>
                  {line}
                </li>
              ))}
            </ol>
          </details>
        </div>
      </div>

      <noscript dangerouslySetInnerHTML={{ __html: STATIC_SUMMARY }} />
    </figure>
  )
}
