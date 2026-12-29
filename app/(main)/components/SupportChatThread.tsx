'use client'

import React, { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { ArrowRight, ArrowUp, Link2, RotateCcw, Square } from 'lucide-react'
import { useSupportChat } from './SupportChatProvider'
import { useRelayLang, type RelayLang } from './relayLang'
import s from './supportChat.module.css'

/**
 * Conversational starter questions shown until the visitor asks something.
 * `question` is what the reader sees (localized); `text` is the full English
 * question sent, so the docs-grounded assistant receives the same prompt in
 * both languages. The first STARTER_COUNT stay visible, the rest sit behind
 * the "More topics" disclosure.
 */
const SUGGESTIONS: {
  question: Record<RelayLang, string>
  text: string
}[] = [
  {
    question: { en: 'How do I install the CLI?', km: 'តើខ្ញុំដំឡើង CLI ដោយរបៀបណា?' },
    text: 'How do I install the CLI?',
  },
  {
    question: { en: 'How do I create an API key?', km: 'តើខ្ញុំបង្កើតកូនសោ API ដោយរបៀបណា?' },
    text: 'How do I create an API key?',
  },
  {
    question: { en: 'Which plan includes API access?', km: 'តើកញ្ចប់ណាដែលរួមបញ្ចូលសិទ្ធិប្រើ API?' },
    text: 'Which plan includes API access?',
  },
  {
    question: { en: 'Hosted vs BYOK — what is the difference?', km: 'Hosted និង BYOK ខុសគ្នាដូចម្តេច?' },
    text: 'Hosted vs BYOK — what is the difference?',
  },
  {
    question: {
      en: 'How do I call the Rayu API from my own code?',
      km: 'តើខ្ញុំហៅ Rayu API ពីកូដរបស់ខ្ញុំដោយរបៀបណា?',
    },
    text: 'How do I call the Rayu API from my own code?',
  },
  {
    question: { en: 'Can one API key use multiple models?', km: 'តើកូនសោ API មួយអាចប្រើម៉ូដែលច្រើនបានទេ?' },
    text: 'Can one API key use multiple models?',
  },
  {
    question: {
      en: 'How do I install the VS Code extension?',
      km: 'តើខ្ញុំដំឡើងផ្នែកបន្ថែម VS Code ដោយរបៀបណា?',
    },
    text: 'How do I install the VS Code extension?',
  },
  {
    question: { en: 'How do the models differ?', km: 'តើម៉ូដែលនីមួយៗខុសគ្នាដូចម្តេច?' },
    text: 'How do the models differ?',
  },
]

const STARTER_COUNT = 4

const KHMER_RE = /[\u1780-\u17FF]/

const THREAD_TEXT = {
  en: {
    title: 'Rayu',
    greeting: 'Hi — ask about installing RayuCode, API keys, models, or plans.',
    typing: 'Rayu is typing',
    stopped: 'Stopped.',
    errorFallback: 'Something went wrong. Please try again.',
    retry: 'Retry',
    opensInNewTab: 'opens in a new tab',
    placeholder: 'Ask about RayuCode…',
    messageAria: 'Message Rayu',
    stopAria: 'Stop',
    sendAria: 'Send',
    keyboardHint: 'Enter to send · Shift+Enter for a new line',
    moreTopics: 'More topics',
    fewerTopics: 'Show fewer',
  },
  km: {
    title: 'រាយុកូដ',
    greeting: 'សួស្តី — សួរខ្ញុំអំពីការដំឡើង RayuCode កូនសោ API ម៉ូដែល ឬកញ្ចប់តម្លៃ។',
    typing: 'Rayu កំពុងវាយបញ្ចូល',
    stopped: 'បានបញ្ឈប់។',
    errorFallback: 'មានបញ្ហាកើតឡើង។ សូមព្យាយាមម្តងទៀត។',
    retry: 'ព្យាយាមម្តងទៀត',
    opensInNewTab: 'បើកក្នុងផ្ទាំងថ្មី',
    placeholder: 'សួរអំពី RayuCode…',
    messageAria: 'ផ្ញើសារទៅ Rayu',
    stopAria: 'បញ្ឈប់',
    sendAria: 'ផ្ញើ',
    keyboardHint: 'ចុច Enter ដើម្បីផ្ញើ · Shift+Enter សម្រាប់បន្ទាត់ថ្មី',
    moreTopics: 'ប្រធានបទផ្សេងទៀត',
    fewerTopics: 'បង្ហាញតិចជាង',
  },
} as const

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

function TypingDots({ label, km }: { label: string; km: boolean }) {
  return (
    <span
      className={s.dots}
      aria-label={label}
      role="status"
      {...(km ? { lang: 'km' as const } : {})}
    >
      <i /><i /><i />
    </span>
  )
}

/** The unavailable message mentions `/docs`; turn that into a real link. */
function ErrorMessage({ text }: { text: string }) {
  const parts = text.split(/(\/docs)/g)
  return (
    <p className={s.errorText}>
      {parts.map((part, i) =>
        part === '/docs'
          ? <Link key={i} href="/docs" className={s.errorLink}>/docs</Link>
          : <React.Fragment key={i}>{part}</React.Fragment>,
      )}
    </p>
  )
}

export default function SupportChatThread({
  variant,
}: {
  variant: 'widget' | 'page'
}): React.ReactElement {
  const { messages, input, setInput, busy, error, send, retry, stop } = useSupportChat()
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const kmProps = km ? { lang: 'km' as const } : {}
  const t = THREAD_TEXT[lang]
  const awaiting = messages.every((m) => m.role !== 'user')
  const [showAll, setShowAll] = useState(false)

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

  const visible = showAll ? SUGGESTIONS : SUGGESTIONS.slice(0, STARTER_COUNT)
  const hasMore = SUGGESTIONS.length > STARTER_COUNT
  const hintId = `support-chat-keys-${variant}`

  return (
    <div className={`${s.thread}${variant === 'page' ? ` ${s.page}` : ''}`}>
      {variant === 'page' && (
        <header className={s.head}>
          <Image
            className={s.mark}
            src="/brand/Fox.svg"
            width={30}
            height={30}
            alt=""
            aria-hidden="true"
            unoptimized
          />
          <h2 className={s.title} {...kmProps}>{t.title}</h2>
        </header>
      )}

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
            <div
              className={s.user}
              {...(KHMER_RE.test(message.content) ? { lang: 'km' as const } : {})}
            >
              {message.content}
            </div>
          </div>
        ) : (
          <div key={message.id} className={s.aRow}>
            <div className={s.aBody}>
              {message.content ? (
                <div
                  className={s.md}
                  {...(km && (message.local || KHMER_RE.test(message.content))
                    ? { lang: 'km' as const }
                    : {})}
                >
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={MARKDOWN_COMPONENTS}>
                    {message.local ? t.greeting : message.content}
                  </ReactMarkdown>
                  {message.status === 'streaming' && <span className={s.caret} aria-hidden="true" />}
                </div>
              ) : message.status === 'streaming' ? (
                <TypingDots label={t.typing} km={km} />
              ) : null}

              {message.stopped && <p className={s.stopped} {...kmProps}>{t.stopped}</p>}

              {message.status === 'error' && (
                <div className={s.errorBlock} role="alert" {...kmProps}>
                  <ErrorMessage text={message.error ?? t.errorFallback} />
                  <button type="button" className={s.retry} onClick={retry} disabled={busy}>
                    <RotateCcw size={13} strokeWidth={1.8} aria-hidden="true" /> {t.retry}
                  </button>
                </div>
              )}

              {message.sources && message.sources.length > 0 && (
                <div className={s.sources}>
                  {message.sources.map((source) => (
                    <a
                      key={`${source.url}-${source.title}`}
                      className={s.sourceLink}
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`${source.title} (${t.opensInNewTab})`}
                    >
                      <Link2 size={12} strokeWidth={1.8} aria-hidden="true" />
                      <span className={s.sourceText}>{source.title}</span>
                      <span className={s.srOnly}> ({t.opensInNewTab})</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {awaiting && (
          <div className={s.starters} {...kmProps}>
            <ul className={s.starterList}>
              {visible.map((item) => (
                <li key={item.text}>
                  <button
                    type="button"
                    className={s.starter}
                    onClick={() => send(item.text)}
                  >
                    <span className={s.starterText}>{item.question[lang]}</span>
                    <ArrowRight
                      className={s.starterArrow}
                      size={16}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
            {hasMore && (
              <button
                type="button"
                className={s.moreTopics}
                aria-expanded={showAll}
                onClick={() => setShowAll((value) => !value)}
              >
                {showAll ? t.fewerTopics : t.moreTopics}
              </button>
            )}
          </div>
        )}
      </div>

      <div className={s.composer} {...kmProps}>
        <div className={s.inputRow}>
          <textarea
            ref={textareaRef}
            className={s.textarea}
            rows={1}
            maxLength={2000}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder={t.placeholder}
            aria-label={t.messageAria}
            aria-describedby={hintId}
            disabled={busy}
          />
          {busy ? (
            <button
              type="button"
              className={`${s.send} ${s.stop}`}
              onClick={stop}
              aria-label={t.stopAria}
              title={t.stopAria}
            >
              <Square size={13} strokeWidth={2} fill="currentColor" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className={s.send}
              onClick={() => send()}
              disabled={!input.trim()}
              aria-label={t.sendAria}
              title={t.sendAria}
            >
              <ArrowUp size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
        <p id={hintId} className={s.srOnly}>{t.keyboardHint}</p>
        {error && <p className={s.srOnly} role="alert">{error}</p>}
      </div>
    </div>
  )
}
