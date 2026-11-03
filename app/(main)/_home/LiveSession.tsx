'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Glyph from './Glyph'
import { cost, fmt, pickAgentRoles, type HomeModel } from './data'
import { ArrowUp, ChartColumn, ChevronUp, Cpu, MessagesSquare, Plus, RotateCcw } from 'lucide-react'

/**
 * The hero's scripted session. One model plans, the chosen subagent model does
 * the edits, and a receipt compares that mix with running everything on the
 * planner. Every number is computed from the catalog rates passed in.
 */

// Token budget for the scripted task.
const PLAN = { i: 60_000, o: 8_000 }
const EDIT = { i: 220_000, o: 30_000 }
const PLAN_CREDITS = 50_000
const START_BALANCE = 31_240

type Line =
  | { k: 'prompt'; text: string }
  | { k: 'who'; name: string }
  | { k: 'step'; pill: string; label: string; body: React.ReactNode; aside?: string }
  | { k: 'plan' }
  | { k: 'handoff'; id: string }
  | { k: 'receipt'; plan: number; edit: number; all: number; planner: string; editor: string }

const PROMPT = '/orchestrator add rate limiting to the API and cover it with tests'

export default function LiveSession({ models }: { models: HomeModel[] }) {
  const { main, subagent } = pickAgentRoles(models)
  const [editId, setEditId] = useState(subagent.id)
  const [lines, setLines] = useState<Line[]>([])
  const [typed, setTyped] = useState('')
  const [spent, setSpent] = useState(0)
  const [chip, setChip] = useState(main)
  const [open, setOpen] = useState(false)
  const [bars, setBars] = useState(false)
  const run = useRef(0)
  const pickerRef = useRef<HTMLDivElement>(null)
  const chipRef = useRef<HTMLButtonElement>(null)

  const play = useCallback(
    async (editorId: string) => {
      const my = ++run.current
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const alive = () => my === run.current
      const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, reduced ? 0 : ms))
      const editor = models.find((m) => m.id === editorId) ?? subagent
      const planCost = cost(main, PLAN.i, PLAN.o)
      const editCost = cost(editor, EDIT.i, EDIT.o)
      const allCost = cost(main, PLAN.i + EDIT.i, PLAN.o + EDIT.o)
      const push = (l: Line) => alive() && setLines((xs) => [...xs, l])
      const tick = async (from: number, to: number, ms: number) => {
        const steps = reduced ? 1 : 18
        for (let k = 1; k <= steps; k++) {
          if (!alive()) return
          setSpent(from + ((to - from) * k) / steps)
          await sleep(ms / steps)
        }
      }

      setLines([]); setSpent(0); setBars(false); setChip(main)
      if (reduced) setTyped(PROMPT)
      else for (let k = 1; k <= PROMPT.length; k++) { if (!alive()) return; setTyped(PROMPT.slice(0, k)); await sleep(18) }
      if (!alive()) return
      push({ k: 'prompt', text: PROMPT }); setTyped('')
      await sleep(350); push({ k: 'who', name: main.name })
      await sleep(500); push({ k: 'step', pill: 'p-think', label: 'Thinking', body: 'Read 6 files, planned 3 steps' })
      await sleep(450); push({ k: 'plan' })
      await tick(0, planCost, 700); if (!alive()) return
      await sleep(350); push({ k: 'handoff', id: editor.id }); setChip(editor)
      await sleep(450); push({ k: 'step', pill: 'p-grep', label: 'Grepping', body: <><code>rateLimit</code> in 4 files</> })
      await sleep(420); push({ k: 'step', pill: 'p-edit', label: 'Editing', body: 'middleware/limit.ts, 3 routes', aside: '+48 −9' })
      await tick(planCost, planCost + editCost * 0.7, 650); if (!alive()) return
      await sleep(380); push({ k: 'step', pill: 'p-read', label: 'Testing', body: <code>bun test</code> })
      await sleep(520); push({ k: 'step', pill: 'p-done', label: 'Done', body: '24/24 tests pass' })
      await tick(planCost + editCost * 0.7, planCost + editCost, 450); if (!alive()) return
      await sleep(380)
      push({ k: 'receipt', plan: planCost, edit: editCost, all: allCost, planner: main.name, editor: editor.name })
      requestAnimationFrame(() => alive() && setBars(true))
    },
    [models, main, subagent],
  )

  useEffect(() => {
    const runs = run
    void play(subagent.id)
    // Bumping the counter makes any in-flight script stop at its next step.
    return () => { runs.current++ }
  }, [play, subagent.id])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (!pickerRef.current?.contains(t) && !chipRef.current?.contains(t)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const choose = (id: string) => { setEditId(id); setOpen(false); void play(id) }
  const balance = START_BALANCE - spent
  const isPremium = (m: HomeModel) => m.id === main.id
  // The true cheapest model, which is NOT necessarily the subagent default:
  // several free models tie at 0 credits, while the recommended subagent is a
  // small PAID model the demo can actually assign work to.
  const cheapestModel = models.reduce(
    (cheapest, m) => (cost(m, 1, 1) < cost(cheapest, 1, 1) ? m : cheapest),
    models[0],
  )

  return (
    <div className="app" aria-label={`A Rayu Code session in Orchestrator mode: ${main.name} plans, cheaper subagents do the edits, and a receipt shows the cost`}>
      <div className="app-top">
        <i /><i /><i /><span className="ttl">Rayu Code · shop-api</span>
        <button className="replay" type="button" onClick={() => void play(editId)}>
          <RotateCcw size={13} strokeWidth={1.75} aria-hidden="true" />
          Replay
        </button>
      </div>
      <div className="app-body">
        <aside className="side">
          <div className="ws">
            <Image className="logo" src="/rayu-fox.png" width={28} height={28} alt="" />
            <div>shop-api<small>main · 3 changes</small></div>
          </div>
          <div className="search">Search <kbd>⌘K</kbd></div>
          <div className="srow new">
            <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
            New session
          </div>
          <div className="srow on"><MessagesSquare size={14} strokeWidth={1.6} aria-hidden="true" />Sessions</div>
          <div className="srow"><Cpu size={14} strokeWidth={1.6} aria-hidden="true" />Models</div>
          <div className="srow"><ChartColumn size={14} strokeWidth={1.6} aria-hidden="true" />Usage</div>
          <div className="side-lbl">Recent</div>
          <div className="srow">Add rate limiting</div>
          <div className="srow">Fix token refresh</div>
          <div className="srow">Migrate tests to Bun</div>
          <div className="bal">
            <div className="small">Pro plan credits</div>
            <div className="n">{fmt(balance)} cr</div>
            <div className="bar"><i style={{ width: `${(balance / PLAN_CREDITS) * 100}%` }} /></div>
            <div className="small" style={{ marginTop: 8 }}>of {fmt(PLAN_CREDITS)} this month</div>
          </div>
        </aside>

        <div className="main">
          <div className="thread" aria-live="polite">
            {typed && <div className="bubble">{typed}<span className="caret" /></div>}
            {lines.map((l, i) => <SessionLine key={i} line={l} bars={bars} />)}
          </div>
          <div className="composer">
            <div className="ph">Ask Rayu to change something…</div>
            <div className="comp-row">
              <button ref={chipRef} className="chip-model" type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
                <span className={`mdot${isPremium(chip) ? ' premium' : ''}`} />
                <span>{chip.name}</span>
                <ChevronUp size={13} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <span className="est">session <b>{fmt(spent)}</b> cr</span>
              <span className="send" aria-hidden="true">
                <ArrowUp size={14} strokeWidth={1.9} />
              </span>
            </div>
            <div ref={pickerRef} className="picker" role="listbox" aria-label="Subagent model" hidden={!open}>
              <div className="picker-h"><span>Subagent model</span><span>credits / 1M in · out</span></div>
              {models.map((m) => (
                <button key={m.id} className="opt" type="button" role="option" aria-selected={m.id === editId} onClick={() => choose(m.id)}>
                  <span className="ck" />
                  <span className="nm">{m.name}<small>{m.id}</small></span>
                  <span className="pr">
                    {fmt(m.inp)} · {fmt(m.out)}
                    {m.id === subagent.id && <span className="tag g">Subagent default</span>}
                    {m.id === cheapestModel.id && <span className="tag">Lowest cost</span>}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function SessionLine({ line, bars }: { line: Line; bars: boolean }) {
  switch (line.k) {
    case 'prompt':
      return <div className="bubble">{line.text}</div>
    case 'who':
      return <div className="who"><span className="mdot premium" /><b>{line.name}</b> is planning</div>
    case 'step':
      return (
        <div className="tl-r">
          <span className={`pill ${line.pill}`}>{line.label}</span>{line.body}
          {line.aside && <span className="cr">{line.aside}</span>}
        </div>
      )
    case 'plan':
      return (
        <ol className="plan">
          <li>Move rate limits into middleware</li>
          <li>Use it in 3 route files</li>
          <li>Add tests for burst and reset</li>
        </ol>
      )
    case 'handoff':
      return <div className="handoff"><span>/subagent_model {line.id}</span><i /><b>3 subagents</b></div>
    case 'receipt': {
      const total = line.plan + line.edit
      const saved = Math.max(0, 1 - total / line.all)
      return (
        <div className="receipt">
          <div className="rl"><span>Plan · {line.planner}</span><span>{fmt(line.plan)} cr</span></div>
          <div className="rl"><span>Subagents · {line.editor}</span><span>{fmt(line.edit)} cr</span></div>
          <div className="rl tot"><span>This session</span><span>{fmt(total)} cr</span></div>
          <div className="cmp you"><span>Your mix</span><span className="tr"><i style={{ width: bars ? `${(total / line.all) * 100}%` : 0 }} /></span><span>{fmt(total)}</span></div>
          <div className="cmp"><span>All on {line.planner}</span><span className="tr"><i style={{ width: bars ? '100%' : 0 }} /></span><span>{fmt(line.all)}</span></div>
          {saved > 0.01
            ? <div className="save"><Glyph kind="check" />{Math.round(saved * 100)}% less than running it all on {line.planner}</div>
            : <div className="small" style={{ marginTop: 10 }}>Pick a cheaper subagent model to see the difference.</div>}
        </div>
      )
    }
  }
}
