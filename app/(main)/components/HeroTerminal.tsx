'use client'

import React, { useState, useRef, useEffect, useCallback, type KeyboardEvent } from 'react'
import { useRelayLang } from './relayLang'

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
  write: '#895ef6',
  edit: '#ff5f57',
  glob: '#c678dd',
  grep: '#56b6c2',
}

function rid() { return Math.random().toString(36).slice(2, 9) }

function boot(km: boolean): Msg[] {
  return [
    { id: 'b1', role: 'user', text: 'rayu "fix the auth bug"' },
    {
      id: 'b2',
      role: 'assistant',
      text: km
        ? 'រួចរាល់។ បានកែការត្រួតពិនិត្យ token ផុតកំណត់នៅបន្ទាត់ 47។'
        : 'Done. Fixed token expiry check on line 47.',
      toolCalls: [
        {
          kind: 'read',
          label: 'Read(src/auth.ts)',
          body: km ? ['កំពុងអាន src/auth.ts…', 'បានអាន 142 បន្ទាត់'] : ['Reading src/auth.ts…', '142 lines read'],
          done: true,
        },
        { kind: 'edit', label: 'Edit(src/auth.ts)', body: ['- if (now > expires) {', '+ if (now < expires) {'], done: true },
        {
          kind: 'bash',
          label: 'Bash(bun test)',
          body: ['$ bun test', km ? '✓ តេស្ត 12 ជាប់ក្នុង 0.41s' : '✓ 12 tests passed in 0.41s'],
          done: true,
        },
      ],
    },
  ]
}

function pickResponse(input: string, km: boolean): { text: string; toolCalls?: ToolCall[] } {
  const s = input.toLowerCase()
  if (s === '/help' || s === 'help')
    return {
      text: km
        ? '/fix  /build  /test  /list\nឬពិពណ៌នាការងាររបស់អ្នកជាភាសាធម្មតា។'
        : '/fix  /build  /test  /list\nOr describe your task naturally.',
    }
  if (s === '/model' || s === 'model')
    return {
      text: km
        ? 'ម៉ូដែល៖ rayu-5-pro\nដំណើរការ /model ដើម្បីជ្រើសមួយផ្សេង ឬ /effort ដើម្បីប្តូរកម្រិតវែកញែក។'
        : 'Model: rayu-5-pro\nRun /model to pick another, or /effort to change reasoning depth.',
    }
  if (s === '/login' || s === '/connect')
    return {
      text: km
        ? 'ចូលគណនី Rayu ឬកំណត់ RAYU_API_KEY។ បន្ទាប់មកដំណើរការ /model ដើម្បីជ្រើសមួយ។'
        : 'Sign in to Rayu, or set RAYU_API_KEY. Then run /model to choose one.',
    }
  if (s === '/clear') return { text: '__CLEAR__' }
  if (
    s.includes('fix') ||
    s.includes('bug') ||
    s.includes('error') ||
    s.includes('ជួសជុល') ||
    s.includes('កែ')
  )
    return {
      text: km
        ? 'បានជួសជុល។ ការត្រួតពិនិត្យ token ផុតកំណត់ត្រូវបានដាក់បញ្ច្រាសនៅបន្ទាត់ 47។'
        : 'Fixed. Token expiry check was inverted on line 47.',
      toolCalls: [
        {
          kind: 'read',
          label: 'Read(src/auth.ts)',
          body: [km ? 'បានអាន 142 បន្ទាត់' : '142 lines read'],
          done: true,
        },
        { kind: 'edit', label: 'Edit(src/auth.ts)', body: ['- if (now > expires) {', '+ if (now < expires) {'], done: true },
        {
          kind: 'bash',
          label: 'Bash(bun test auth)',
          body: [
            '$ bun test src/auth.test.ts',
            km ? '✓ តេស្ត 12 ជាប់ក្នុង 0.41 s' : '✓ 12 tests passed in 0.41 s',
          ],
          done: true,
        },
      ],
    }
  if (s.includes('build') || s.includes('សាងសង់'))
    return {
      text: km ? 'សាងសង់រួចរាល់។' : 'Build complete.',
      toolCalls: [
        {
          kind: 'bash',
          label: 'Bash(bun run build)',
          body: ['$ bun run build', '▸ rayu.js  4.2 MB', km ? '✓ សាងសង់បានជោគជ័យ' : '✓ Build successful'],
          done: true,
        },
      ],
    }
  if (s.includes('test') || s.includes('តេស្ត'))
    return {
      text: km ? 'បានដំណើរការតេស្តទាំងអស់។' : 'Ran full suite.',
      toolCalls: [
        {
          kind: 'bash',
          label: 'Bash(bun test)',
          body: ['$ bun test', km ? '✓ តេស្ត 47 ជាប់ក្នុង 2.3 s' : '✓ 47 tests passed in 2.3 s'],
          done: true,
        },
      ],
    }
  if (s.includes('list') || s.includes('files') || s.includes('ឯកសារ'))
    return {
      text: km ? 'នេះជាឯកសារ TypeScript៖' : 'Here are the TypeScript files:',
      toolCalls: [
        {
          kind: 'glob',
          label: 'Glob(**/*.ts)',
          body: ['src/main.tsx', 'src/utils/auth.ts', 'src/utils/config.ts', km ? '…38 ទៀត' : '…38 more'],
          done: true,
        },
      ],
    }
  if (s.includes('hello') || s.includes('hi') || s.includes('សួស្តី'))
    return {
      text: km
        ? 'សួស្តី! ខ្ញុំជា Rayu។ ប្រាប់ខ្ញុំពីអ្វីដែលអ្នកចង់សាងសង់ ជួសជុល ឬចេញផ្សាយ។'
        : "Hey! I'm Rayu. Tell me what to build, fix, or ship.",
    }
  return {
    text: km
      ? 'កំពុងធ្វើ។ ប្រើ /help ដើម្បីមើលអ្វីដែលខ្ញុំអាចធ្វើបាន។'
      : 'On it. Use /help to see what I can do.',
  }
}

function lineColor(line: string): string {
  if (line.startsWith('+')) return '#00d992'
  if (line.startsWith('-')) return '#ff5f57'
  if (line.startsWith('$')) return '#e5c07b'
  if (line.startsWith('✓')) return '#00d992'
  return '#4a5568'
}

function ToolBlock({ tc, km }: { tc: ToolCall; km: boolean }) {
  const color = TOOL_COLOR[tc.kind]
  return (
    <div className="my-0.5 ml-3">
      <div className="flex items-center gap-1.5">
        <span className="text-[0.78rem]" style={{ color }}>●</span>
        <span className="font-mono text-[0.82rem]" style={{ color }}>{tc.label}</span>
        {!tc.done && (
          <span className="text-[#4a5568] text-[0.72rem] animate-[htPulse_0.8s_infinite]">
            {km ? 'កំពុងដំណើរការ…' : 'running…'}
          </span>
        )}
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

const DEMO_INPUTS = ['fix the auth bug', 'build the project', 'run the tests', 'list files']
const DEMO_INPUTS_KM = [
  'ជួសជុល bug auth',
  'សាងសង់គម្រោង',
  'ដំណើរការតេស្ត',
  'បង្ហាញឯកសារ',
]

export default function HeroTerminal() {
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [messages, setMessages] = useState<Msg[]>(() => boot(false))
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
    setMessages(boot(km))
  }, [km])

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages])

  const demoIdxRef = useRef(0)

  const runDemoLoop = useCallback(async () => {
    const inputs = km ? DEMO_INPUTS_KM : DEMO_INPUTS
    const sleep = (ms: number) => new Promise<void>(r => { autoRef.current = setTimeout(r, ms) })

    while (!userActiveRef.current) {
      await sleep(2200)
      if (userActiveRef.current || busyRef.current) return

      const prompt = inputs[demoIdxRef.current % inputs.length]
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

      const { text: reply, toolCalls } = pickResponse(prompt, km)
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
  }, [km])

  useEffect(() => {
    runDemoLoop()
    return () => { if (autoRef.current) clearTimeout(autoRef.current) }
  }, [runDemoLoop])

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
    const { text: reply, toolCalls } = pickResponse(text, km)
    if (reply === '__CLEAR__') {
      setMessages(boot(km)); setBusy(false); return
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
  }, [input, busy, streamText, km])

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

  const [viewMode, setViewMode] = useState<'terminal' | 'diff' | 'mcp'>('terminal')
  const [selectedModel, setSelectedModel] = useState('claude-3.7-sonnet')
  const [modelDropdownOpen, setModelDropdownOpen] = useState(false)

  const models = ['claude-3.7-sonnet', 'deepseek-r1', 'gpt-4o', 'gemini-2.0-flash', 'ollama-local']

  return (
    <>
      <style>{`
        @keyframes htBlink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes htPulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
      `}</style>
      <div
        className="w-full max-w-2xl bg-[#101010] border border-[#3d3a39] rounded-[8px] overflow-hidden font-mono text-xs sm:text-sm flex flex-col h-[420px] sm:h-[460px] shadow-[0_25px_60px_rgba(0,0,0,0.8),0_0_35px_rgba(137,94,246,0.05)] transition-all hover:border-[#895ef6]/40"
        onClick={() => {
          if (viewMode === 'terminal') {
            setUserActive(true)
            inputRef.current?.focus()
          }
        }}
      >
        {/* Title bar */}
        <div className="bg-[#1a1a1a] border-b border-[#3d3a39] px-3.5 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-[#ff5f57]/80 hover:bg-[#ff5f57] transition-colors" />
              <div className="w-3 h-3 rounded-full bg-[#ffbd2e]/80 hover:bg-[#ffbd2e] transition-colors" />
              <div className="w-3 h-3 rounded-full bg-[#895ef6]/80 hover:bg-[#895ef6] transition-colors" />
            </div>
            <span className="text-[#8b949e] text-xs ml-2 hidden sm:inline-flex items-center gap-1.5">
              <span>~/rayu-engine</span>
              <span className="text-[#895ef6]">git:(main)</span>
              <span className="text-[#3d3a39]">&bull;</span>
              <span className="text-[#8b949e]">Node v22.11</span>
            </span>
          </div>

          {/* Model Switcher Badge */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setModelDropdownOpen(!modelDropdownOpen)
              }}
              className="flex items-center gap-1.5 text-[11px] font-mono px-2 py-1 rounded-[4px] bg-[#101010] text-[#895ef6] border border-[#3d3a39] hover:border-[#895ef6]/50 transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#895ef6] animate-pulse" />
              {selectedModel}
              <span className="text-[10px] text-[#895ef6]/60">&darr;</span>
            </button>

            {modelDropdownOpen && (
              <div className="absolute right-0 top-full mt-1.5 z-30 w-44 rounded-[6px] bg-[#1a1a1a] border border-[#3d3a39] shadow-2xl py-1">
                {models.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setSelectedModel(m)
                      setModelDropdownOpen(false)
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs font-mono transition-colors ${
                      selectedModel === m
                        ? 'bg-[#895ef6]/15 text-[#895ef6] font-bold'
                        : 'text-[#bdbdbd] hover:bg-[#101010] hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* View Mode Navigation Tabs */}
        <div className="bg-[#101010] border-b border-[#3d3a39] px-3 flex items-center gap-1 shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setViewMode('terminal')
            }}
            className={`px-3 py-2 text-xs font-mono font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              viewMode === 'terminal'
                ? 'border-[#895ef6] text-[#895ef6] bg-[#1a1a1a]'
                : 'border-transparent text-[#8b949e] hover:text-[#f2f2f2]'
            }`}
          >
            <span>&gt;_</span>
            <span>{km ? 'Terminal CLI' : 'CLI Terminal'}</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setViewMode('diff')
            }}
            className={`px-3 py-2 text-xs font-mono font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              viewMode === 'diff'
                ? 'border-[#895ef6] text-[#895ef6] bg-[#1a1a1a]'
                : 'border-transparent text-[#8b949e] hover:text-[#f2f2f2]'
            }`}
          >
            <span className="text-[#895ef6]">&plusmn;</span>
            <span>{km ? 'Diff ឆ្លាតវៃ' : 'Smart Diff'}</span>
            <span className="text-[10px] px-1 rounded bg-[#895ef6]/20 text-[#895ef6]">+4 -2</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setViewMode('mcp')
            }}
            className={`px-3 py-2 text-xs font-mono font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              viewMode === 'mcp'
                ? 'border-[#895ef6] text-[#895ef6] bg-[#1a1a1a]'
                : 'border-transparent text-[#8b949e] hover:text-[#f2f2f2]'
            }`}
          >
            <span className="text-[#ae8eff]">&curren;</span>
            <span>{km ? 'MCP Traces' : 'MCP Traces'}</span>
            <span className="text-[10px] px-1 rounded bg-[#1a1a1a] border border-[#3d3a39] text-[#895ef6]">RPC</span>
          </button>
        </div>

        {/* View 1: CLI Terminal */}
        {viewMode === 'terminal' && (
          <>
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-1.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:bg-slate-800 [&::-webkit-scrollbar-thumb]:rounded"
            >
              <div className="text-xs text-slate-500 font-mono pb-1 border-b border-white/[0.04] mb-1">
                {km
                  ? '// Rayu Agentic Runtime រួចរាល់ · វាយពាក្យបញ្ជាខាងក្រោម ឬទុកឲ្យ demo ដំណើរការ'
                  : '// Rayu Agentic Runtime ready · Type commands below or let demo run'}
              </div>
              {messages.map(msg => msg.role === 'user' ? (
                <div key={msg.id} className="flex gap-2 mt-1.5 mb-0.5">
                  <span className="text-[#bda2ff] font-bold select-none">&gt;</span>
                  <span className="text-white font-mono whitespace-pre-wrap">{msg.text}</span>
                </div>
              ) : (
                <div key={msg.id} className="my-0.5 mb-1.5">
                  {msg.toolCalls?.map((tc, i) => <ToolBlock key={i} tc={tc} km={km} />)}
                  {(msg.text || msg.streaming) && (
                    <div className="flex gap-2 mt-1">
                      <span className="text-[#bda2ff] text-xs">✦</span>
                      <span className="text-slate-200 whitespace-pre-wrap font-mono text-xs sm:text-sm leading-relaxed">
                        {msg.text}
                        {msg.streaming && <span className="inline-block w-2 h-4 bg-[#bda2ff] ml-1 align-middle animate-[htBlink_1s_step-end_infinite]" />}
                      </span>
                    </div>
                  )}
                </div>
              ))}
              {busy && messages[messages.length - 1]?.role === 'user' && (
                <div className="flex items-center gap-2 text-slate-500 text-xs animate-[htPulse_0.8s_infinite] ml-4 font-mono">
                  <span className="inline-block w-2 h-2 rounded-full bg-[#bda2ff] animate-ping" />
                  <span>{km ? 'កំពុងវិភាគ AST និងបង្កើត patch...' : 'analyzing AST & generating patches...'}</span>
                </div>
              )}
            </div>

            {/* Input Bar */}
            <div
              className="flex items-center gap-2.5 pt-2 pb-2.5 px-3.5 border-t border-[#3d3a39] bg-[#1a1a1a] shrink-0"
              onClick={e => e.stopPropagation()}
            >
              <span className="font-bold font-mono text-sm text-[#895ef6]">&gt;</span>
              <input
                ref={inputRef}
                disabled={busy}
                value={input}
                onChange={e => { setUserActive(true); setInput(e.target.value) }}
                onKeyDown={handleKeyDown}
                onFocus={() => setUserActive(true)}
                placeholder={
                  busy
                    ? ''
                    : userActive
                      ? km
                        ? 'សាកល្បង៖ fix the bug, /help, /model, /run...'
                        : 'Try: fix the bug, /help, /model, /run...'
                      : ''
                }
                className="flex-1 bg-transparent border-none text-white font-mono text-xs sm:text-sm p-0 outline-none placeholder:text-slate-600"
                style={{ caretColor: userActive ? 'var(--green)' : 'transparent' }}
              />
              {!userActive && !busy && !input && (
                <span className="text-[#bda2ff] animate-[htBlink_1s_step-end_infinite] -ml-1 select-none">▒</span>
              )}
              {busy && (
                <span className="text-[#bda2ff]/70 text-xs font-mono animate-[htPulse_0.8s_infinite]">
                  {km ? 'កំពុងដំណើរការ...' : 'executing...'}
                </span>
              )}
            </div>
          </>
        )}

        {/* View 2: Smart Git Diff */}
        {viewMode === 'diff' && (
          <div className="flex-1 overflow-y-auto px-4 py-3 font-mono text-xs sm:text-sm text-slate-300 space-y-2 bg-[#04080f]">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06] text-xs text-slate-400">
              <span className="font-bold text-slate-200">src/auth/jwt_verifier.ts</span>
              <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                {km ? 'បានអនុវត្ត patch និងផ្ទៀងផ្ទាត់ (គ្មាន regression)' : 'Patch Applied & Verified (0 regressions)'}
              </span>
            </div>
            <div className="text-slate-500 text-xs">@@ -42,8 +42,10 @@ export async function verifyToken(req: Request)</div>
            <div className="space-y-0.5 pl-1">
              <div className="text-slate-400">&nbsp;&nbsp;const authHeader = req.headers.get(&apos;authorization&apos;)</div>
              <div className="text-slate-400">&nbsp;&nbsp;if (!authHeader) throw new UnauthorizedError()</div>
              <div className="bg-red-500/15 text-red-300 px-1 -mx-1 rounded-sm">
                -&nbsp;&nbsp;const isValid = legacyVerify(authHeader, process.env.SECRET)
              </div>
              <div className="bg-red-500/15 text-red-300 px-1 -mx-1 rounded-sm">
                -&nbsp;&nbsp;return isValid ? decodePayload(authHeader) : null
              </div>
              <div className="bg-emerald-500/15 text-emerald-300 px-1 -mx-1 rounded-sm">
                +&nbsp;&nbsp;const rawToken = authHeader.replace(/^Bearer\s+/i, &apos;&apos;)
              </div>
              <div className="bg-emerald-500/15 text-emerald-300 px-1 -mx-1 rounded-sm">
                +&nbsp;&nbsp;const verified = await crypto.subtle.verify(ALGORITHM, CRYPTO_KEY, sig, data)
              </div>
              <div className="bg-emerald-500/15 text-emerald-300 px-1 -mx-1 rounded-sm">
                +&nbsp;&nbsp;if (!verified) throw new InvalidSignatureError(&apos;JWT forged&apos;)
              </div>
              <div className="bg-emerald-500/15 text-emerald-300 px-1 -mx-1 rounded-sm">
                +&nbsp;&nbsp;return extractSessionClaims(rawToken)
              </div>
              <div className="text-slate-400">&nbsp;&nbsp;&#125;</div>
            </div>
            <div className="pt-3 border-t border-white/[0.06] text-xs text-slate-400 flex items-center justify-between">
              <span className="text-emerald-400 font-semibold">
                {km
                  ? '✓ តេស្តស្វ័យប្រវត្តិ bun test src/auth.test.ts: ជាប់ 18/18 ក្នុង 0.38s'
                  : '✓ Automated bun test src/auth.test.ts: 18/18 passed in 0.38s'}
              </span>
              <span className="text-slate-500">{km ? 'AST Linter៖ ស្អាត' : 'AST Linter: Clean'}</span>
            </div>
          </div>
        )}

        {/* View 3: MCP Tool Traces */}
        {viewMode === 'mcp' && (
          <div className="flex-1 overflow-y-auto px-4 py-3 font-mono text-xs sm:text-sm text-slate-300 space-y-2.5 bg-[#04080f]">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06] text-xs text-slate-400">
              <span className="text-slate-200 font-bold">
                {km ? 'Bus ផ្ទាល់ Model Context Protocol (MCP)' : 'Model Context Protocol (MCP) Live Bus'}
              </span>
              <span className="text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded border border-purple-500/20">
                JSON-RPC 2.0
              </span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="p-2 rounded bg-[#060e1a] border border-white/[0.06]">
                <div className="text-purple-400 flex items-center justify-between">
                  <span>→ mcp.call(&quot;postgres/execute_query&quot;)</span>
                  <span className="text-emerald-400">200 OK (2.1ms)</span>
                </div>
                <div className="text-slate-400 mt-1 text-[11px]">
                  &#123; &quot;sql&quot;: &quot;SELECT migration_id, status FROM schema_migrations ORDER BY id DESC LIMIT 1&quot; &#125;
                </div>
              </div>
              <div className="p-2 rounded bg-[#060e1a] border border-white/[0.06]">
                <div className="text-sky-400 flex items-center justify-between">
                  <span>→ mcp.call(&quot;filesystem/read_ast_tree&quot;)</span>
                  <span className="text-emerald-400">200 OK (0.8ms)</span>
                </div>
                <div className="text-slate-400 mt-1 text-[11px]">
                  &#123; &quot;entrypoint&quot;: &quot;src/auth/jwt_verifier.ts&quot;, &quot;depth&quot;: 3 &#125;
                </div>
              </div>
              <div className="p-2 rounded bg-[#060e1a] border border-white/[0.06]">
                <div className="text-emerald-400 flex items-center justify-between">
                  <span>→ mcp.call(&quot;git/create_branch_and_commit&quot;)</span>
                  <span className="text-emerald-400">200 OK (14.2ms)</span>
                </div>
                <div className="text-slate-400 mt-1 text-[11px]">
                  &#123; &quot;branch&quot;: &quot;rayu/fix-jwt-crypto&quot;, &quot;commit&quot;: &quot;8a9f31c&quot; &#125;
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-white/[0.06] text-xs text-slate-500 flex items-center justify-between">
              <span>
                {km
                  ? 'ភ្ជាប់ទៅ៖ Postgres MCP • GitHub MCP • Shell Daemon'
                  : 'Connected to: Postgres MCP • GitHub MCP • Shell Daemon'}
              </span>
              <span className="text-purple-400">{km ? 'Socket សកម្ម' : 'Socket Active'}</span>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
