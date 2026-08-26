'use client'

import React, { useState, useRef, useEffect, useCallback, type KeyboardEvent } from 'react'

type ToolKind = 'bash' | 'read' | 'write' | 'edit' | 'glob' | 'grep'

interface ToolCall {
  kind: ToolKind
  label: string
  body: string[]
  done: boolean
}

interface Msg {
  id: string
  role: 'user' | 'assistant'
  text: string
  toolCalls?: ToolCall[]
  streaming?: boolean
}

const TOOL_COLOR: Record<ToolKind, string> = {
  bash: '#e5c07b',
  read: '#61afef',
  write: '#00FF88',
  edit: '#ff5f57',
  glob: '#c678dd',
  grep: '#56b6c2',
}

function rid() { return Math.random().toString(36).slice(2, 9) }

const BOOT: Msg[] = [
  { id: 'b1', role: 'user', text: 'rayu "fix the auth bug"' },
  {
    id: 'b2', role: 'assistant', text: 'Done. Fixed token expiry check on line 47.',
    toolCalls: [
      { kind: 'read', label: 'Read(src/auth.ts)', body: ['Reading src/auth.ts…', '142 lines read'], done: true },
      { kind: 'edit', label: 'Edit(src/auth.ts)', body: ['- if (now > expires) {', '+ if (now < expires) {'], done: true },
      { kind: 'bash', label: 'Bash(bun test)', body: ['$ bun test', '✓ 12 tests passed in 0.41s'], done: true },
    ],
  },
]

function pickResponse(input: string): { text: string; toolCalls?: ToolCall[] } {
  const s = input.toLowerCase()
  if (s === '/help' || s === 'help')
    return { text: '/fix  /build  /test  /list\nOr describe your task naturally.' }
  if (s === '/model' || s === 'model')
    return { text: 'Model: claude-sonnet-4-6\nRun /connect to switch providers.' }
  if (s === '/connect')
    return { text: 'Run  $ rayu /connect  then paste your API key.' }
  if (s === '/clear') return { text: '__CLEAR__' }
  if (s.includes('fix') || s.includes('bug') || s.includes('error'))
    return {
      text: 'Fixed. Token expiry check was inverted on line 47.',
      toolCalls: [
        { kind: 'read', label: 'Read(src/auth.ts)', body: ['142 lines read'], done: true },
        { kind: 'edit', label: 'Edit(src/auth.ts)', body: ['- if (now > expires) {', '+ if (now < expires) {'], done: true },
        { kind: 'bash', label: 'Bash(bun test auth)', body: ['$ bun test src/auth.test.ts', '✓ 12 tests passed in 0.41 s'], done: true },
      ],
    }
  if (s.includes('build'))
    return {
      text: 'Build complete.',
      toolCalls: [{ kind: 'bash', label: 'Bash(bun run build)', body: ['$ bun run build', '▸ rayu.js  4.2 MB', '✓ Build successful'], done: true }],
    }
  if (s.includes('test'))
    return {
      text: 'Ran full suite.',
      toolCalls: [{ kind: 'bash', label: 'Bash(bun test)', body: ['$ bun test', '✓ 47 tests passed in 2.3 s'], done: true }],
    }
  if (s.includes('list') || s.includes('files'))
    return {
      text: 'Here are the TypeScript files:',
      toolCalls: [{ kind: 'glob', label: 'Glob(**/*.ts)', body: ['src/main.tsx', 'src/utils/auth.ts', 'src/utils/config.ts', '…38 more'], done: true }],
    }
  if (s.includes('hello') || s.includes('hi'))
    return { text: "Hey! I'm Rayu. Tell me what to build, fix, or ship." }
  return { text: "On it. Use /help to see what I can do." }
}

function lineColor(line: string): string {
  if (line.startsWith('+')) return '#00FF88'
  if (line.startsWith('-')) return '#ff5f57'
  if (line.startsWith('$')) return '#e5c07b'
  if (line.startsWith('✓')) return '#00FF88'
  return '#4a5568'
}

function ToolBlock({ tc }: { tc: ToolCall }) {
  const color = TOOL_COLOR[tc.kind]
  return (
    <div className="my-0.5 ml-3">
      <div className="flex items-center gap-1.5">
        <span className="text-[0.78rem]" style={{ color }}>●</span>
        <span className="font-mono text-[0.82rem]" style={{ color }}>{tc.label}</span>
        {!tc.done && <span className="text-[#4a5568] text-[0.72rem] animate-[htPulse_0.8s_infinite]">running…</span>}
      </div>
      {tc.body.length > 0 && (
        <div className="ml-4 border-l-2 border-[rgba(255,255,255,0.06)] pl-2.5 mt-0.5">
          {tc.body.map((line, i) => (
            <div key={i} className="font-mono text-[0.78rem] whitespace-pre" style={{ color: lineColor(line) }}>{line}</div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function HeroTerminal() {
  const [messages, setMessages] = useState<Msg[]>(BOOT)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [histIdx, setHistIdx] = useState(-1)
  const [userActive, setUserActive] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const autoRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const userActiveRef = useRef(false)
  const busyRef = useRef(false)

  useEffect(() => { userActiveRef.current = userActive }, [userActive])
  useEffect(() => { busyRef.current = busy }, [busy])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages])

  const DEMO_INPUTS = ['fix the auth bug', 'build the project', 'run the tests', 'list files']
  const demoIdxRef = useRef(0)

  const runDemoLoop = useCallback(async () => {
    const sleep = (ms: number) => new Promise<void>(r => { autoRef.current = setTimeout(r, ms) })

    while (!userActiveRef.current) {
      await sleep(2200)
      if (userActiveRef.current || busyRef.current) return

      const prompt = DEMO_INPUTS[demoIdxRef.current % DEMO_INPUTS.length]
      demoIdxRef.current++

      // type char by char
      for (let i = 1; i <= prompt.length; i++) {
        if (userActiveRef.current) return
        setInput(prompt.slice(0, i))
        await sleep(65)
      }

      await sleep(500)
      if (userActiveRef.current || busyRef.current) { setInput(''); return }

      // submit
      setInput('')
      setHistory(h => [prompt, ...h.slice(0, 49)])
      setBusy(true)
      setMessages(prev => [...prev, { id: rid(), role: 'user', text: prompt }])
      await sleep(250)

      const { text: reply, toolCalls } = pickResponse(prompt)
      const aid = rid()
      setMessages(prev => [...prev, { id: aid, role: 'assistant', text: '', toolCalls: toolCalls?.map(tc => ({ ...tc, done: false })), streaming: true }])

      if (toolCalls) {
        for (let t = 0; t < toolCalls.length; t++) {
          if (userActiveRef.current) break
          await sleep(300 + toolCalls[t].body.length * 60)
          setMessages(prev => prev.map(m => {
            if (m.id !== aid) return m
            const tcs = [...(m.toolCalls ?? [])]
            tcs[t] = { ...tcs[t], done: true }
            return { ...m, toolCalls: tcs }
          }))
        }
        await sleep(150)
      }

      // stream text
      for (let i = 1; i <= reply.length; i++) {
        if (userActiveRef.current) break
        await sleep(10)
        setMessages(prev => prev.map(m => m.id === aid ? { ...m, text: reply.slice(0, i) } : m))
      }
      setMessages(prev => prev.map(m => m.id === aid ? { ...m, text: reply, streaming: false } : m))
      busyRef.current = false
      setBusy(false)
    }
  }, [])

  useEffect(() => {
    runDemoLoop()
    return () => { if (autoRef.current) clearTimeout(autoRef.current) }
  }, [])

  const streamText = useCallback(async (id: string, full: string) => {
    for (let i = 1; i <= full.length; i++) {
      await new Promise<void>(r => setTimeout(r, 10))
      setMessages(prev => prev.map(m => m.id === id ? { ...m, text: full.slice(0, i) } : m))
    }
  }, [])

  const handleSend = useCallback(async () => {
    const text = input.trim()
    if (!text || busy) return
    if (autoRef.current) clearTimeout(autoRef.current)
    setInput(''); setHistIdx(-1)
    setHistory(h => [text, ...h.slice(0, 49)])
    setBusy(true)
    setMessages(prev => [...prev, { id: rid(), role: 'user', text }])
    await new Promise(r => setTimeout(r, 250))
    const { text: reply, toolCalls } = pickResponse(text)
    if (reply === '__CLEAR__') {
      setMessages(BOOT); setBusy(false); return
    }
    const aid = rid()
    setMessages(prev => [...prev, { id: aid, role: 'assistant', text: '', toolCalls: toolCalls?.map(tc => ({ ...tc, done: false })), streaming: true }])
    if (toolCalls) {
      for (let t = 0; t < toolCalls.length; t++) {
        await new Promise(r => setTimeout(r, 300 + toolCalls[t].body.length * 60))
        setMessages(prev => prev.map(m => {
          if (m.id !== aid) return m
          const tcs = [...(m.toolCalls ?? [])]
          tcs[t] = { ...tcs[t], done: true }
          return { ...m, toolCalls: tcs }
        }))
      }
      await new Promise(r => setTimeout(r, 150))
    }
    await streamText(aid, reply)
    setMessages(prev => prev.map(m => m.id === aid ? { ...m, streaming: false } : m))
    setBusy(false)
  }, [input, busy, streamText])

  const handleKeyDown = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    setUserActive(true)
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); return }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHistIdx(i => { const n = Math.min(i + 1, history.length - 1); if (history[n]) setInput(history[n]); return n })
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHistIdx(i => { const n = Math.max(i - 1, -1); setInput(n === -1 ? '' : history[n] ?? ''); return n })
    }
  }, [handleSend, history])

  return (
    <>
      <style>{`
        @keyframes htBlink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes htPulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
      `}</style>
      <div
        className="bg-[var(--bg3)] border border-[var(--border-bright)] rounded-xl overflow-hidden font-['DM_Mono',monospace] text-[0.88rem] w-full max-w-[520px] flex flex-col h-[340px] [box-shadow:0_20px_40px_rgba(0,0,0,0.6),0_0_30px_rgba(0,255,136,0.03)]"
        onClick={() => { setUserActive(true); inputRef.current?.focus() }}
      >
        {/* Title bar */}
        <div className="bg-[rgba(255,255,255,0.02)] border-b border-[var(--border)] px-3.5 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex gap-[7px]">
            <div className="w-3 h-3 rounded-full bg-[#ff5f57]" />
            <div className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
            <div className="w-3 h-3 rounded-full bg-[#27c93f]" />
          </div>
          <span className="text-[var(--muted)] text-[0.78rem]">rayu — ~/my-project</span>
          <span className="text-[var(--green)] text-[0.72rem] border border-[rgba(0,255,136,0.2)] px-2 py-0.5 rounded bg-[rgba(0,255,136,0.05)]">
            claude-sonnet-5
          </span>
        </div>

        {/* Messages */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-0.5 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:bg-[#1a1f2e] [&::-webkit-scrollbar-thumb]:rounded-sm"
        >
          {messages.map(msg => msg.role === 'user' ? (
            <div key={msg.id} className="flex gap-2 mt-1.5 mb-0.5">
              <span className="text-[var(--green)] font-bold">&gt;</span>
              <span className="text-white whitespace-pre-wrap">{msg.text}</span>
            </div>
          ) : (
            <div key={msg.id} className="my-0.5 mb-1.5">
              {msg.toolCalls?.map((tc, i) => <ToolBlock key={i} tc={tc} />)}
              {(msg.text || msg.streaming) && (
                <div className="flex gap-2 mt-1">
                  <span className="text-[var(--green)] text-[0.82rem]">✦</span>
                  <span className="text-[var(--text)] whitespace-pre-wrap text-[0.85rem]">
                    {msg.text}
                    {msg.streaming && <span className="inline-block w-[0.45em] h-[0.9em] bg-[var(--text)] ml-px align-text-bottom animate-[htBlink_1s_step-end_infinite]" />}
                  </span>
                </div>
              )}
            </div>
          ))}
          {busy && messages[messages.length - 1]?.role === 'user' && (
            <span className="text-[#4a5568] text-[0.8rem] animate-[htPulse_0.8s_infinite] ml-4">thinking…</span>
          )}
        </div>

        {/* Input */}
        <div className="flex items-center gap-2 pt-2 pb-2.5 px-3.5 border-t border-[var(--border)] bg-[var(--bg3)] shrink-0" onClick={e => e.stopPropagation()}>
          <span className="font-bold" style={{ color: busy ? '#4a5568' : 'var(--green)' }}>&gt;</span>
          <input
            ref={inputRef}
            disabled={busy}
            value={input}
            onChange={e => { setUserActive(true); setInput(e.target.value) }}
            onKeyDown={handleKeyDown}
            onFocus={() => setUserActive(true)}
            placeholder={busy ? '' : userActive ? 'Try: fix the bug, /help, /model…' : ''}
            className="flex-1 bg-transparent border-none text-white font-[inherit] text-[0.88rem] p-0 outline-none placeholder:text-[#4a5568]"
            style={{ caretColor: userActive ? 'var(--green)' : 'transparent' }}
          />
          {!userActive && !busy && !input && (
            <span className="text-[var(--green)] animate-[htBlink_1s_step-end_infinite] -ml-1">▒</span>
          )}
          {busy && <span className="text-[#4a5568] text-[0.75rem] animate-[htPulse_0.8s_infinite]">working…</span>}
        </div>
      </div>
    </>
  )
}
