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
        className="w-full max-w-2xl bg-[#060b13] border border-white/10 rounded-2xl overflow-hidden font-mono text-xs sm:text-sm flex flex-col h-[420px] sm:h-[460px] shadow-[0_25px_60px_rgba(0,0,0,0.8),0_0_35px_rgba(0,255,136,0.05)] transition-all hover:border-emerald-500/30"
        onClick={() => {
          if (viewMode === 'terminal') {
            setUserActive(true)
            inputRef.current?.focus()
          }
        }}
      >
        {/* Title bar */}
        <div className="bg-[#030507] border-b border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-[#ff5f57]/80 hover:bg-[#ff5f57] transition-colors" />
              <div className="w-3 h-3 rounded-full bg-[#ffbd2e]/80 hover:bg-[#ffbd2e] transition-colors" />
              <div className="w-3 h-3 rounded-full bg-[#27c93f]/80 hover:bg-[#27c93f] transition-colors" />
            </div>
            <span className="text-slate-400 text-xs ml-2 hidden sm:inline-flex items-center gap-1.5">
              <span>~/rayu-engine</span>
              <span className="text-emerald-400/80">git:(main)</span>
              <span className="text-slate-600">&bull;</span>
              <span className="text-slate-500">Node v22.11</span>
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
              className="flex items-center gap-1.5 text-[11px] font-mono px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20 transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {selectedModel}
              <span className="text-[10px] text-emerald-400/60">&darr;</span>
            </button>

            {modelDropdownOpen && (
              <div className="absolute right-0 top-full mt-1.5 z-30 w-44 rounded-lg bg-[#0a101d] border border-white/10 shadow-2xl py-1">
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
                        ? 'bg-emerald-500/20 text-emerald-400 font-bold'
                        : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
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
        <div className="bg-[#03060a] border-b border-white/[0.06] px-3 flex items-center gap-1 shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setViewMode('terminal')
            }}
            className={`px-3 py-2 text-xs font-mono font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              viewMode === 'terminal'
                ? 'border-emerald-400 text-emerald-400 bg-white/[0.02]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <span>&gt;_</span>
            <span>CLI Terminal</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setViewMode('diff')
            }}
            className={`px-3 py-2 text-xs font-mono font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              viewMode === 'diff'
                ? 'border-emerald-400 text-emerald-400 bg-white/[0.02]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="text-amber-400">&plusmn;</span>
            <span>Smart Diff</span>
            <span className="text-[10px] px-1 rounded bg-emerald-500/20 text-emerald-300">+4 -2</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              setViewMode('mcp')
            }}
            className={`px-3 py-2 text-xs font-mono font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
              viewMode === 'mcp'
                ? 'border-emerald-400 text-emerald-400 bg-white/[0.02]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="text-purple-400">&curren;</span>
            <span>MCP Traces</span>
            <span className="text-[10px] px-1 rounded bg-purple-500/20 text-purple-300">RPC</span>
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
                // Rayu Agentic Runtime v0.1.0 ready &middot; Type commands below or let demo run
              </div>
              {messages.map(msg => msg.role === 'user' ? (
                <div key={msg.id} className="flex gap-2 mt-1.5 mb-0.5">
                  <span className="text-emerald-400 font-bold select-none">&gt;</span>
                  <span className="text-white font-mono whitespace-pre-wrap">{msg.text}</span>
                </div>
              ) : (
                <div key={msg.id} className="my-0.5 mb-1.5">
                  {msg.toolCalls?.map((tc, i) => <ToolBlock key={i} tc={tc} />)}
                  {(msg.text || msg.streaming) && (
                    <div className="flex gap-2 mt-1">
                      <span className="text-emerald-400 text-xs">✦</span>
                      <span className="text-slate-200 whitespace-pre-wrap font-mono text-xs sm:text-sm leading-relaxed">
                        {msg.text}
                        {msg.streaming && <span className="inline-block w-2 h-4 bg-emerald-400 ml-1 align-middle animate-[htBlink_1s_step-end_infinite]" />}
                      </span>
                    </div>
                  )}
                </div>
              ))}
              {busy && messages[messages.length - 1]?.role === 'user' && (
                <div className="flex items-center gap-2 text-slate-500 text-xs animate-[htPulse_0.8s_infinite] ml-4 font-mono">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>analyzing AST &amp; generating patches...</span>
                </div>
              )}
            </div>

            {/* Input Bar */}
            <div
              className="flex items-center gap-2.5 pt-2 pb-2.5 px-3.5 border-t border-white/[0.08] bg-[#03060a] shrink-0"
              onClick={e => e.stopPropagation()}
            >
              <span className="font-bold font-mono text-sm" style={{ color: busy ? '#4a5568' : 'var(--green)' }}>&gt;</span>
              <input
                ref={inputRef}
                disabled={busy}
                value={input}
                onChange={e => { setUserActive(true); setInput(e.target.value) }}
                onKeyDown={handleKeyDown}
                onFocus={() => setUserActive(true)}
                placeholder={busy ? '' : userActive ? 'Try: fix the bug, /help, /model, /connect...' : ''}
                className="flex-1 bg-transparent border-none text-white font-mono text-xs sm:text-sm p-0 outline-none placeholder:text-slate-600"
                style={{ caretColor: userActive ? 'var(--green)' : 'transparent' }}
              />
              {!userActive && !busy && !input && (
                <span className="text-emerald-400 animate-[htBlink_1s_step-end_infinite] -ml-1 select-none">▒</span>
              )}
              {busy && (
                <span className="text-emerald-400/70 text-xs font-mono animate-[htPulse_0.8s_infinite]">
                  executing...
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
                Patch Applied &amp; Verified (0 regressions)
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
              <span className="text-emerald-400 font-semibold">✓ Automated bun test src/auth.test.ts: 18/18 passed in 0.38s</span>
              <span className="text-slate-500">AST Linter: Clean</span>
            </div>
          </div>
        )}

        {/* View 3: MCP Tool Traces */}
        {viewMode === 'mcp' && (
          <div className="flex-1 overflow-y-auto px-4 py-3 font-mono text-xs sm:text-sm text-slate-300 space-y-2.5 bg-[#04080f]">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06] text-xs text-slate-400">
              <span className="text-slate-200 font-bold">Model Context Protocol (MCP) Live Bus</span>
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
              <span>Connected to: Postgres MCP &bull; GitHub MCP &bull; Shell Daemon</span>
              <span className="text-purple-400">Socket Active</span>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
