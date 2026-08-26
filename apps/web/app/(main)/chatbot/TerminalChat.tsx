'use client'

import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  type KeyboardEvent,
} from 'react'

/* ─── types ─────────────────────────────────────────────── */

type ToolKind = 'bash' | 'read' | 'write' | 'edit' | 'glob' | 'grep' | 'agent'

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

/* ─── colour palette (mirrors RAYU CLI) ─────────────────── */
const C = {
  bg: '#030507',
  panel: '#0a0c10',
  border: '#1a1f2e',
  text: '#e6e9ef',
  muted: '#6b7280',
  accent: '#00FF88',
  green: '#00FF88',
  yellow: '#e5c07b',
  red: '#ff5f57',
  cyan: '#56b6c2',
  purple: '#c678dd',
  blue: '#61afef',
}

const TOOL_COLOR: Record<ToolKind, string> = {
  bash: C.yellow,
  read: C.blue,
  write: C.green,
  edit: C.red,
  glob: C.purple,
  grep: C.cyan,
  agent: '#6d7cff',
}

/* ─── mock AI responses ──────────────────────────────────── */

function randomId() {
  return Math.random().toString(36).slice(2, 9)
}

const DEMO_PROMPTS: Record<string, () => Msg['toolCalls']> = {
  default: () => undefined,
  fix: () => [
    {
      kind: 'read',
      label: 'Read(src/auth.ts)',
      body: ['Reading src/auth.ts…', '142 lines read'],
      done: true,
    },
    {
      kind: 'edit',
      label: 'Edit(src/auth.ts)',
      body: ['- if (now > expires) {', '+ if (now < expires) {'],
      done: true,
    },
    {
      kind: 'bash',
      label: 'Bash(bun test auth)',
      body: ['$ bun test src/auth.test.ts', '✓ 12 tests passed in 0.41 s'],
      done: true,
    },
  ],
  build: () => [
    {
      kind: 'bash',
      label: 'Bash(bun run build)',
      body: [
        '$ bun run build',
        'Bundling…',
        '▸ dist/rayu.js  4.2 MB in 1.2 s',
        '✓ Build successful',
      ],
      done: true,
    },
  ],
  test: () => [
    {
      kind: 'bash',
      label: 'Bash(bun test)',
      body: ['$ bun test', '✓ 47 tests passed in 2.3 s', '✗ 2 tests failed'],
      done: true,
    },
    {
      kind: 'read',
      label: 'Read(test/utils.test.ts)',
      body: ['Reading test/utils.test.ts…', '88 lines read'],
      done: true,
    },
  ],
  list: () => [
    {
      kind: 'glob',
      label: 'Glob(**/*.ts)',
      body: [
        'src/main.tsx',
        'src/utils/auth.ts',
        'src/utils/config.ts',
        '…and 38 more',
      ],
      done: true,
    },
  ],
}

function pickResponse(input: string): {
  text: string
  toolCalls?: ToolCall[]
} {
  const lower = input.toLowerCase()
  if (lower.includes('fix') || lower.includes('bug') || lower.includes('error')) {
    return {
      text: `I'll look at the relevant file and patch the bug.\n\nFound it: the token-expiry check was inverted on line 47. Fixed and all tests pass.`,
      toolCalls: DEMO_PROMPTS.fix(),
    }
  }
  if (lower.includes('build')) {
    return {
      text: 'Running the production build now.',
      toolCalls: DEMO_PROMPTS.build(),
    }
  }
  if (lower.includes('test')) {
    return {
      text: `I ran the full suite. Two tests are failing in \`test/utils.test.ts\`. Let me check them.`,
      toolCalls: DEMO_PROMPTS.test(),
    }
  }
  if (lower.includes('list') || lower.includes('files')) {
    return {
      text: 'Here are the TypeScript files in the project:',
      toolCalls: DEMO_PROMPTS.list(),
    }
  }
  if (lower.includes('hello') || lower.includes('hi')) {
    return {
      text: "Hey! I'm Rayu, your AI coding agent. Tell me what you'd like to work on.",
    }
  }
  if (lower === '/help' || lower.includes('help')) {
    return {
      text: `Available commands:\n  /help     — show this message\n  /model    — switch AI model\n  /connect  — add a provider API key\n  /clear    — clear session\n\nOr just describe your task:\n  • Fix bugs or errors\n  • Build or run tests\n  • List or search files\n  • Write new features`,
    }
  }
  if (lower === '/model') {
    return {
      text: 'Current model: claude-sonnet-4-6\n\nAvailable:\n  claude-sonnet-4-6  (default)\n  claude-opus-4-6\n  claude-haiku-4-5\n  gpt-4o\n  gemini-1.5-pro\n\nRun /connect to add a provider.',
    }
  }
  if (lower === '/connect') {
    return {
      text: 'To connect a provider, run:\n\n  $ rayu /connect\n\nThen paste your API key when prompted.\nSupported: Anthropic, OpenAI, Gemini, Groq, Together, Bedrock.',
    }
  }
  if (lower === '/clear') {
    return { text: '__CLEAR__' }
  }
  return {
    text: `Got it. I'll take a look and work on that for you.\n\nUse \`/help\` to see what I can do, or just describe your task naturally.`,
  }
}

/* ─── sub-components ─────────────────────────────────────── */

function lineColor(line: string): string {
  if (line.startsWith('+')) return C.green
  if (line.startsWith('-')) return C.red
  if (line.startsWith('$')) return C.yellow
  if (line.startsWith('✓')) return C.green
  if (line.startsWith('✗')) return C.red
  return C.muted
}

function ToolBlock({ tc }: { tc: ToolCall }) {
  const color = TOOL_COLOR[tc.kind]
  return (
    <div className="my-[0.4rem] ml-[1.2rem]">
      <div className="flex items-center gap-[0.35rem] mb-[0.25rem]">
        <span className="text-[0.8rem]" style={{ color }}>⏺</span>
        <span className="text-[0.82rem] font-mono" style={{ color }}>
          {tc.label}
        </span>
        {!tc.done && (
          <span className="text-[#6b7280] text-[0.75rem] animate-[pulse_1s_infinite]">
            running…
          </span>
        )}
      </div>
      {tc.body.length > 0 && (
        <div className="ml-4 border-l-2 border-[#1a1f2e] pl-3">
          {tc.body.map((line, i) => (
            <div key={i} className="font-mono text-[0.8rem] whitespace-pre" style={{ color: lineColor(line) }}>
              {line}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function UserBubble({ msg }: { msg: Msg }) {
  return (
    <div className="flex gap-[0.6rem] mt-4 mb-1">
      <span className="text-[#00FF88] font-mono font-bold text-base leading-[1.6] select-none">
        &gt;
      </span>
      <span className="text-[#e6e9ef] font-mono text-[0.92rem] leading-[1.6] whitespace-pre-wrap break-words">
        {msg.text}
      </span>
    </div>
  )
}

function AssistantBubble({ msg }: { msg: Msg }) {
  return (
    <div className="mt-2 mb-4">
      {/* tool calls first */}
      {msg.toolCalls?.map((tc, i) => <ToolBlock key={i} tc={tc} />)}
      {/* text */}
      {(msg.text || msg.streaming) && (
        <div className="flex gap-[0.6rem] mt-[0.3rem]">
          <span className="text-[#00FF88] font-mono text-[0.85rem] leading-[1.6] select-none mt-[0.05rem]">
            ✦
          </span>
          <span className="text-[#e6e9ef] font-mono text-[0.88rem] leading-[1.65] whitespace-pre-wrap break-words">
            {msg.text}
            {msg.streaming && (
              <span className="inline-block w-[0.5em] h-[1em] bg-[#e6e9ef] ml-px align-text-bottom animate-[blink_1s_step-end_infinite]" />
            )}
          </span>
        </div>
      )}
    </div>
  )
}

/* ─── main terminal component ────────────────────────────── */

export default function TerminalChat() {
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: "Welcome to Rayu ✦\n\nI'm your AI coding agent. Tell me what to build, fix, or ship.\nType /help for available commands.",
    },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [histIdx, setHistIdx] = useState(-1)
  const [tokenCount, setTokenCount] = useState(0)

  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  /* auto-scroll to bottom */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  /* focus input on click anywhere */
  const focusInput = useCallback(() => inputRef.current?.focus(), [])

  /* streaming typewriter helper */
  const streamText = useCallback(
    async (msgId: string, fullText: string, delay = 12) => {
      for (let i = 1; i <= fullText.length; i++) {
        await new Promise<void>((r) => setTimeout(r, delay))
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId ? { ...m, text: fullText.slice(0, i) } : m,
          ),
        )
      }
    },
    [],
  )

  const handleSend = useCallback(async () => {
    const text = input.trim()
    if (!text || busy) return

    setInput('')
    setHistIdx(-1)
    setHistory((h) => [text, ...h.slice(0, 49)])
    setBusy(true)

    /* add user message */
    const userId = randomId()
    setMessages((prev) => [...prev, { id: userId, role: 'user', text }])

    /* short pause before response */
    await new Promise((r) => setTimeout(r, 280))

    /* pick mock response */
    const { text: reply, toolCalls } = pickResponse(text)

    /* handle /clear */
    if (reply === '__CLEAR__') {
      setMessages([{
        id: randomId(),
        role: 'assistant',
        text: "Session cleared. What would you like to work on?",
      }])
      setBusy(false)
      return
    }

    const assistantId = randomId()

    /* add assistant message skeleton */
    setMessages((prev) => [
      ...prev,
      {
        id: assistantId,
        role: 'assistant',
        text: '',
        toolCalls: toolCalls?.map((tc) => ({ ...tc, done: false })),
        streaming: true,
      },
    ])

    /* animate tool calls appearing */
    if (toolCalls && toolCalls.length > 0) {
      for (let t = 0; t < toolCalls.length; t++) {
        await new Promise((r) => setTimeout(r, 350))
        setMessages((prev) =>
          prev.map((m) => {
            if (m.id !== assistantId) return m
            const tcs = [...(m.toolCalls ?? [])]
            tcs[t] = { ...tcs[t], done: false }
            return { ...m, toolCalls: tcs }
          }),
        )
        await new Promise((r) =>
          setTimeout(r, 300 + toolCalls[t].body.length * 80),
        )
        setMessages((prev) =>
          prev.map((m) => {
            if (m.id !== assistantId) return m
            const tcs = [...(m.toolCalls ?? [])]
            tcs[t] = { ...tcs[t], done: true }
            return { ...m, toolCalls: tcs }
          }),
        )
      }
      await new Promise((r) => setTimeout(r, 200))
    }

    /* stream reply text */
    await streamText(assistantId, reply)

    /* mark done */
    setMessages((prev) =>
      prev.map((m) =>
        m.id === assistantId ? { ...m, streaming: false } : m,
      ),
    )

    setTokenCount((c) => c + Math.floor(text.length / 4) + Math.floor(reply.length / 4))
    setBusy(false)
  }, [input, busy, streamText])

  /* keyboard handling */
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSend()
        return
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        setHistIdx((i) => {
          const next = Math.min(i + 1, history.length - 1)
          if (history[next] !== undefined) setInput(history[next])
          return next
        })
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setHistIdx((i) => {
          const next = Math.max(i - 1, -1)
          setInput(next === -1 ? '' : history[next] ?? '')
          return next
        })
      }
    },
    [handleSend, history],
  )

  /* cost estimate from token count */
  const costStr = tokenCount > 0
    ? `$${((tokenCount / 1000) * 0.003).toFixed(4)}`
    : '$0.0000'

  return (
    <>
      <style>{`
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>

      <div
        className="flex flex-col h-[calc(100vh-56px)] bg-[#030507] font-['SF_Mono','Fira_Code','Fira_Mono','Cascadia_Code',Consolas,monospace]"
        onClick={focusInput}
      >
        {/* ── window chrome ── */}
        <div className="flex items-center gap-[0.6rem] px-4 py-2 bg-[#0a0c10] border-b border-[#1a1f2e] select-none">
          {/* traffic lights */}
          <span className="w-3 h-3 rounded-full bg-[#ff5f57] inline-block" />
          <span className="w-3 h-3 rounded-full bg-[#ffbd2e] inline-block" />
          <span className="w-3 h-3 rounded-full bg-[#28ca42] inline-block" />

          <div className="flex-1 text-center">
            <span className="text-[#6b7280] text-[0.78rem]">
              rayu — ~/project
            </span>
          </div>

          <span className="text-[0.73rem] text-[#00FF88] bg-[rgba(0,255,136,0.08)] border border-[rgba(0,255,136,0.2)] rounded px-[0.45rem] py-[0.1rem]">
            claude-sonnet-4-6
          </span>
        </div>

        {/* ── messages area ── */}
        <div
          ref={containerRef}
          className="flex-1 overflow-y-auto px-6 py-3 flex flex-col [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#232838] [&::-webkit-scrollbar-thumb]:rounded-[3px] [&::-webkit-scrollbar-thumb:hover]:bg-[#3a4060]"
        >
          {messages.map((msg) =>
            msg.role === 'user' ? (
              <UserBubble key={msg.id} msg={msg} />
            ) : (
              <AssistantBubble key={msg.id} msg={msg} />
            ),
          )}

          {/* spinner when processing but no assistant msg yet */}
          {busy && messages[messages.length - 1]?.role === 'user' && (
            <div className="flex gap-2 items-center my-[0.4rem] text-[#6b7280] text-[0.82rem]">
              <span className="animate-[pulse_0.8s_infinite]">⏺</span>
              <span>thinking…</span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* ── status bar ── */}
        <div className="flex items-center gap-4 px-6 py-[0.3rem] bg-[#0a0c10] border-t border-[#1a1f2e] text-[0.72rem] text-[#6b7280] select-none">
          <span className="text-[#00FF88]">✦</span>
          <span>claude-sonnet-4-6</span>
          <span className="text-[#1a1f2e]">│</span>
          <span>tokens: {tokenCount.toLocaleString()}</span>
          <span className="text-[#1a1f2e]">│</span>
          <span>cost: {costStr}</span>
          <span className="flex-1" />
          <span>↑↓ history</span>
          <span className="text-[#1a1f2e]">│</span>
          <span>Enter to send</span>
        </div>

        {/* ── prompt input ── */}
        <div
          className="flex items-center gap-[0.6rem] pt-[0.6rem] pb-3 px-6 bg-[#030507] border-t border-[#1a1f2e]"
          onClick={(e) => e.stopPropagation()}
        >
          <span
            className="font-bold text-base select-none transition-colors duration-200"
            style={{ color: busy ? C.muted : C.green }}
          >
            &gt;
          </span>
          <input
            ref={inputRef}
            autoFocus
            disabled={busy}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={busy ? '' : 'Message Rayu… (/help /model /connect /clear)'}
            className="flex-1 bg-transparent border-none font-[inherit] text-[0.92rem] p-0 outline-none caret-[#00FF88]"
            style={{ color: busy ? C.muted : C.text }}
          />
          {busy && (
            <span className="text-[#6b7280] text-[0.78rem] animate-[pulse_0.8s_infinite]">
              working…
            </span>
          )}
        </div>
      </div>
    </>
  )
}
