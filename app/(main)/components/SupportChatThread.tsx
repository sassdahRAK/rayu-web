'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  ArrowUp,
  Braces,
  Code2,
  Cpu,
  CreditCard,
  KeyRound,
  Link2,
  Repeat2,
  RotateCcw,
  Square,
  Terminal,
} from 'lucide-react'
import type { ChatEvent } from '@/lib/supportBot/stream'
import s from './supportChat.module.css'

type Source = { title: string; url: string }

interface Msg {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
  status: 'streaming' | 'done' | 'error'
  stopped?: boolean
  error?: string
  /** The greeting: shown locally, never sent upstream. */
  local?: boolean
}

/** Shown as soon as the chat opens. Client-side only — it costs no credits. */
const GREETING =
  "Hello — I'm the RayuCode AI assistant. How can I help you today? What are you looking for?"

/**
 * Shown under the greeting until the visitor asks something. `label` keeps the
 * chip short enough for a two-column grid; `text` is the full question sent.
 */
const SUGGESTIONS: { label: string; text: string; icon: typeof KeyRound }[] = [
  { label: 'Create an API key', text: 'How do I create an API key?', icon: KeyRound },
  { label: 'Call the API', text: 'How do I call the Rayu API from my own code?', icon: Braces },
  { label: 'One key, many models', text: 'Can one API key use multiple models?', icon: Cpu },
  { label: 'Install the CLI', text: 'How do I install the CLI?', icon: Terminal },
  { label: 'VS Code extension', text: 'How do I install the VS Code extension?', icon: Code2 },
  { label: 'Hosted vs BYOK', text: 'Hosted vs BYOK — what is the difference?', icon: Repeat2 },
  { label: 'API access plans', text: 'Which plan includes API access?', icon: CreditCard },
  { label: 'Compare models', text: 'How do the models differ?', icon: Cpu },
]

/**
 * Maps the route's error code to a friendly line. Raw error fields are never
 * shown: the exact upstream text stays on the server.
 */
function friendly(code?: string): string {
  switch (code) {
    case 'rate_limited':
      return "You're sending messages too quickly — try again in a moment."
    case 'not_configured':
    case 'upstream':
    case 'upstream_auth':
    case 'capacity':
    case 'busy':
      return 'The assistant is unavailable right now; see /docs.'
    default:
      return 'Something went wrong. Please try again.'
  }
}

const MARKDOWN_COMPONENTS: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
  ),
  // Never render remote images returned by the model.
  img: () => null,
  // Keep real table layout (columns fill the width) and scroll wide tables
  // inside their own container instead of the whole chat log.
  table: ({ children }) => (
    <div className={s.tableWrap}>
      <table>{children}</table>
    </div>
  ),
}

/**
 * Builds the request body: the last 12 turns, each capped at 2000 characters,
 * trimmed from the front until the 8000-character total fits. Local messages
 * (the greeting) and interrupted answers are excluded. The last turn is always
 * the user's, as `/api/support-chat` requires.
 */
function toPayload(messages: Msg[]): { role: 'user' | 'assistant'; content: string }[] {
  const turns = messages
    .filter((m) => !m.local)
    .filter((m) => m.content.trim().length > 0 && !m.stopped)
    .filter((m) => m.role === 'user' || m.status === 'done')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }))

  while (turns.length > 0 && turns[turns.length - 1].role !== 'user') turns.pop()

  let sliced = turns.slice(-12)
  let total = sliced.reduce((n, m) => n + m.content.length, 0)
  while (sliced.length > 1 && total > 8000) {
    total -= sliced[0].content.length
    sliced = sliced.slice(1)
  }
  return sliced
}

function FoxAvatar({ size }: { size: number }) {
  return (
    <Image
      className={s.aAvatar}
      src="/rayu-fox.png"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
    />
  )
}

function TypingDots() {
  return (
    <span className={s.dots} aria-label="Rayu is typing" role="status">
      <i /><i /><i />
    </span>
  )
}

export default function SupportChatThread({
  variant,
}: {
  variant: 'widget' | 'page'
}): React.ReactElement {
  const [messages, setMessages] = useState<Msg[]>([
    { id: 'greeting', role: 'assistant', content: GREETING, status: 'done', local: true },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const abortRef = useRef<AbortController | null>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const stickRef = useRef(true)
  const seqRef = useRef(0)

  const nextId = useCallback(() => `m${(seqRef.current += 1)}`, [])
  const awaiting = messages.every((m) => m.role !== 'user')

  /** Streams one answer for `base`, which must end with the user's turn. */
  const run = useCallback(async (base: Msg[]) => {
    const payload = toPayload(base)
    if (payload.length === 0 || payload[payload.length - 1].role !== 'user') return

    const assistantId = nextId()
    setMessages([...base, { id: assistantId, role: 'assistant', content: '', status: 'streaming' }])
    setBusy(true)
    setError(null)
    stickRef.current = true

    const controller = new AbortController()
    abortRef.current = controller

    const patch = (fn: (m: Msg) => Msg) => {
      setMessages((prev) => prev.map((m) => (m.id === assistantId ? fn(m) : m)))
    }

    try {
      const res = await fetch('/api/support-chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ messages: payload }),
        signal: controller.signal,
      })

      if (!res.ok) {
        let code: string | undefined
        try {
          const body = (await res.json()) as { error?: string }
          code = body?.error
        } catch {
          /* non-JSON error body */
        }
        // Fall back to the status when the body carries no code.
        if (!code) {
          if (res.status === 429) code = 'rate_limited'
          else if (res.status === 502 || res.status === 503) code = 'upstream'
          else if (res.status === 400) code = 'invalid_request'
        }
        const message = friendly(code)
        patch((m) => ({ ...m, status: 'error', error: message }))
        setError(message)
        return
      }

      if (!res.body) {
        const message = friendly('upstream')
        patch((m) => ({ ...m, status: 'error', error: message }))
        setError(message)
        return
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let failed = false

      const handle = (line: string) => {
        const trimmed = line.trim()
        if (!trimmed) return
        let parsed: unknown
        try {
          parsed = JSON.parse(trimmed)
        } catch {
          return
        }
        if (!parsed || typeof parsed !== 'object') return
        const event = parsed as ChatEvent
        if (event.type === 'sources') {
          patch((m) => ({ ...m, sources: event.sources }))
        } else if (event.type === 'delta') {
          patch((m) => ({ ...m, content: m.content + event.text }))
        } else if (event.type === 'done') {
          patch((m) => ({ ...m, status: 'done' }))
        } else if (event.type === 'error') {
          failed = true
          const message = friendly(event.code)
          patch((m) => ({ ...m, status: 'error', error: message }))
          setError(message)
        }
      }

      try {
        while (!failed) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          let newline = buffer.indexOf('\n')
          while (newline !== -1) {
            handle(buffer.slice(0, newline))
            buffer = buffer.slice(newline + 1)
            if (failed) {
              await reader.cancel().catch(() => {})
              break
            }
            newline = buffer.indexOf('\n')
          }
        }
        if (!failed) {
          buffer += decoder.decode()
          if (buffer.trim()) handle(buffer)
        }
      } finally {
        reader.releaseLock()
      }

      if (!failed) patch((m) => (m.status === 'streaming' ? { ...m, status: 'done' } : m))
    } catch {
      if (controller.signal.aborted) {
        // Stop keeps the partial answer and notes that it was cut short.
        patch((m) => ({ ...m, status: 'done', stopped: true }))
      } else {
        const message = friendly('upstream')
        patch((m) => ({ ...m, status: 'error', error: message }))
        setError(message)
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setBusy(false)
    }
  }, [nextId])

  const send = useCallback((text?: string) => {
    const body = (text ?? input).trim()
    if (!body || busy) return
    const user: Msg = { id: nextId(), role: 'user', content: body, status: 'done' }
    setInput('')
    setError(null)
    void run([...messages, user])
  }, [busy, input, messages, nextId, run])

  /** Re-sends the history up to the last user turn, dropping the failed answer. */
  const retry = useCallback(() => {
    if (busy) return
    const base = messages.filter(
      (m) => !(m.role === 'assistant' && (m.status === 'error' || m.status === 'streaming')),
    )
    while (base.length > 0 && base[base.length - 1].role !== 'user') base.pop()
    if (base.length === 0) return
    setError(null)
    void run(base)
  }, [busy, messages, run])

  const stop = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  // Grow the textarea with its content, up to five lines.
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`
  }, [input])

  // Follow new tokens only while the reader is at the bottom of the log.
  useEffect(() => {
    const el = logRef.current
    if (el && stickRef.current) el.scrollTop = el.scrollHeight
  }, [messages, busy])

  useEffect(() => () => abortRef.current?.abort(), [])

  const onScroll = () => {
    const el = logRef.current
    if (!el) return
    stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      send()
    }
  }

  return (
    <div className={`${s.thread}${variant === 'page' ? ` ${s.page}` : ''}`}>
      {variant === 'page' && (
        <header className={s.head}>
          <span className={s.avatarTile}>
            <Image src="/rayu-fox.png" width={26} height={26} alt="" aria-hidden="true" />
          </span>
          <div className={s.headText}>
            <h2 className={s.title}>Rayu</h2>
            <p className={s.sub}>
              <span className={s.onlineDot} aria-hidden="true" />
              RayuCode support · answers from the official docs
            </p>
          </div>
        </header>
      )}

      <div className={s.logWrap}>
        <div
          ref={logRef}
          className={s.log}
          role="log"
          aria-live="polite"
          aria-busy={busy}
          onScroll={onScroll}
        >
          {messages.map((message) => message.role === 'user' ? (
            <div key={message.id} className={s.uRow}>
              <div className={s.user}>{message.content}</div>
            </div>
          ) : (
            <div key={message.id} className={s.aRow}>
              <FoxAvatar size={22} />
              <div className={s.aBody}>
                {message.content ? (
                  <div className={s.md}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={MARKDOWN_COMPONENTS}>
                      {message.content}
                    </ReactMarkdown>
                    {message.status === 'streaming' && <span className={s.caret} aria-hidden="true" />}
                  </div>
                ) : message.status === 'streaming' ? (
                  <TypingDots />
                ) : null}

                {message.stopped && <p className={s.stopped}>Stopped.</p>}

                {message.status === 'error' && (
                  <>
                    <p className={s.errorText}>{message.error}</p>
                    <button type="button" className={s.retry} onClick={retry} disabled={busy}>
                      <RotateCcw size={12} strokeWidth={1.8} aria-hidden="true" /> Retry
                    </button>
                  </>
                )}

                {message.sources && message.sources.length > 0 && (
                  <div className={s.sources}>
                    {message.sources.map((source) => (
                      <a
                        key={`${source.url}-${source.title}`}
                        className={s.sourcePill}
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Link2 size={11} strokeWidth={1.8} aria-hidden="true" />
                        <span className={s.sourceText}>{source.title}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {awaiting && (
            <div className={s.chips}>
              {SUGGESTIONS.map(({ label, text, icon: Icon }) => (
                <button
                  key={label}
                  type="button"
                  className={s.chip}
                  onClick={() => send(text)}
                  aria-label={text}
                >
                  <Icon size={14} strokeWidth={1.7} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className={s.fade} aria-hidden="true" />
      </div>

      <div className={s.composer}>
        <div className={s.inputRow}>
          <textarea
            ref={textareaRef}
            className={s.textarea}
            rows={1}
            maxLength={2000}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ask about RayuCode…"
            aria-label="Message Rayu"
            disabled={busy}
          />
          {busy ? (
            <button type="button" className={`${s.send} ${s.stop}`} onClick={stop} aria-label="Stop">
              <Square size={12} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className={s.send} onClick={() => send()} disabled={!input.trim()} aria-label="Send">
              <ArrowUp size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
        <p className={s.hint}>
          {variant === 'page'
            ? 'Answers are generated from rayucode.com/docs · Enter to send'
            : 'Enter to send · Shift+Enter for a new line'}
        </p>
        {error && <p className={s.srOnly} role="alert">{error}</p>}
      </div>
    </div>
  )
}
