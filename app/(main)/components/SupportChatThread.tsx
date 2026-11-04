'use client'

import React, { useEffect, useRef } from 'react'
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
import { useSupportChat } from './SupportChatProvider'
import s from './supportChat.module.css'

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
  const { messages, input, setInput, busy, error, send, retry, stop } = useSupportChat()
  const awaiting = messages.every((m) => m.role !== 'user')

  const logRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const stickRef = useRef(true)

  // Grow the textarea with its content, up to five lines.
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`
  }, [input])

  // Follow new tokens only while the reader is at the bottom of the log, but
  // always snap to the bottom when the visitor asks a new question.
  useEffect(() => {
    const el = logRef.current
    if (!el) return
    if (messages[messages.length - 1]?.role === 'user') stickRef.current = true
    if (stickRef.current) el.scrollTop = el.scrollHeight
  }, [messages, busy])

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
