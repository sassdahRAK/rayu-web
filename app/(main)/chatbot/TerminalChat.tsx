'use client'

import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  type KeyboardEvent,
} from 'react'
import Glyph from '../_home/Glyph'
import s from './chatbot.module.css'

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

function lineClass(line: string): string | undefined {
  if (line.startsWith('+')) return s.ok
  if (line.startsWith('-')) return s.bad
  if (line.startsWith('$')) return s.cmd
  if (line.startsWith('✓')) return s.ok
  if (line.startsWith('✗')) return s.bad
  return undefined
}

function ToolBlock({ tc }: { tc: ToolCall }) {
  return (
    <div className={s.tool}>
      <div className={s.toolHead}>
        <span className={`${s.dot}${tc.done ? '' : ` ${s.run}`}`} aria-hidden="true" />
        <span className={s.toolName}>{tc.label}</span>
        {!tc.done && <span className={s.running}>running…</span>}
      </div>
      {tc.body.length > 0 && (
        <div className={s.toolBody}>
          {tc.body.map((line, i) => (
            <div key={i} className={lineClass(line)}>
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
    <div className={s.user}>
      <span className={s.p} aria-hidden="true">&gt;</span>
      <span className={s.t}>{msg.text}</span>
    </div>
  )
}

function AssistantBubble({ msg }: { msg: Msg }) {
  return (
    <div className={s.reply}>
      {/* tool calls first */}
      {msg.toolCalls?.map((tc, i) => <ToolBlock key={i} tc={tc} />)}
      {/* text */}
      {(msg.text || msg.streaming) && (
        <div className={s.say}>
          <span className={s.p} aria-hidden="true">✦</span>
          <span className={s.t}>
            {msg.text}
            {msg.streaming && <span className={s.caret} aria-hidden="true" />}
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
    /* scroll the log itself, not the window: the chat now sits inside the page */
    const el = containerRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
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
    <div className={`c ${s.page}`}>
      <div className={s.head}>
        <span className="label"><Glyph />Terminal demo</span>
        <h1 className="d-lg">Chat with <em className="s">Rayu</em></h1>
      </div>

      <div className={s.win}>
        {/* ── window chrome ── */}
        <div className={s.bar}>
          <i aria-hidden="true" />
          <i aria-hidden="true" />
          <i aria-hidden="true" />
          <span className={s.ttl}>rayu<span>~/project</span></span>
          <span className="tag g">claude-sonnet-4-6</span>
        </div>

        <div className={s.term} onClick={focusInput}>
          {/* ── messages area ── */}
          <div
            ref={containerRef}
            className={s.log}
            role="log"
            aria-live="polite"
            aria-busy={busy}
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
              <div className={s.thinking}>
                <span className={`${s.dot} ${s.run}`} aria-hidden="true" />
                <span>thinking…</span>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* ── status bar ── */}
          <div className={s.status}>
            <span className={`${s.g} ${s.wide}`} aria-hidden="true">✦</span>
            <span className={s.wide}>claude-sonnet-4-6</span>
            <span className={`${s.sep} ${s.wide}`} aria-hidden="true">│</span>
            <span>tokens: {tokenCount.toLocaleString()}</span>
            <span className={s.sep} aria-hidden="true">│</span>
            <span>cost: {costStr}</span>
            <span className={s.fill} />
            <span className={s.hint}>↑↓ history</span>
            <span className={`${s.sep} ${s.hint}`} aria-hidden="true">│</span>
            <span className={s.hint}>Enter to send</span>
          </div>

          {/* ── prompt input ── */}
          <div
            className={`${s.prompt}${busy ? ` ${s.busy}` : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            <span className={s.p} aria-hidden="true">&gt;</span>
            <input
              ref={inputRef}
              autoFocus
              disabled={busy}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={busy ? '' : 'Message Rayu… (/help /model /connect /clear)'}
              aria-label="Message Rayu"
              className={s.input}
            />
            {busy && (
              <span className={s.working}>
                <span className={s.spin} aria-hidden="true" />
                working…
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
