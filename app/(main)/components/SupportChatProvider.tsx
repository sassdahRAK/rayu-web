'use client'

import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import type { ChatEvent } from '@/lib/supportBot/stream'
import { useRelayLang, type RelayLang } from './relayLang'

export type Source = { title: string; url: string }

export interface Msg {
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

/**
 * One conversation shared by every view of the assistant.
 *
 * The widget and the full `/chatbot` page used to keep separate threads, so
 * expanding the widget started over. The provider sits in `SiteChrome`, which
 * wraps both, so the two views — and site navigation in between — read and
 * write the same thread.
 */

/** Shown as soon as the chat opens. Client-side only — it costs no credits. */
export const GREETING =
  "Hello — I'm the RayuCode AI assistant. How can I help you today? What are you looking for?"

/** Khmer greeting, swapped at render time by the shared EN/ខ្មែរ preference. */
export const GREETING_KM =
  'សួស្តី — ខ្ញុំជាជំនួយការ AI របស់ RayuCode។ ថ្ងៃនេះខ្ញុំអាចជួយអ្នកដោយរបៀបណា? តើអ្នកកំពុងស្វែងរកអ្វី?'

/**
 * Maps the route's error code to a friendly line. Raw error fields are never
 * shown: the exact upstream text stays on the server.
 */
function friendly(code: string | undefined, lang: RelayLang): string {
  const km = lang === 'km'
  switch (code) {
    case 'rate_limited':
      return km
        ? 'អ្នកផ្ញើសារលឿនពេក — សូមរង់ចាំបន្តិចទៀត ហើយព្យាយាមម្តងទៀត។'
        : "You're sending messages too quickly — try again in a moment."
    case 'not_configured':
    case 'upstream':
    case 'upstream_auth':
    case 'capacity':
    case 'busy':
      return km
        ? 'ជំនួយការមិនអាចប្រើបាននៅពេលនេះទេ។ សូមមើល /docs។'
        : 'The assistant is unavailable right now; see /docs.'
    default:
      return km
        ? 'មានបញ្ហាកើតឡើង។ សូមព្យាយាមម្តងទៀត។'
        : 'Something went wrong. Please try again.'
  }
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

interface SupportChat {
  messages: Msg[]
  input: string
  busy: boolean
  error: string | null
  setInput: (value: string) => void
  send: (text?: string) => void
  retry: () => void
  stop: () => void
}

const SupportChatContext = createContext<SupportChat | null>(null)

export function SupportChatProvider({
  children,
}: {
  children: React.ReactNode
}): React.ReactElement {
  const [messages, setMessages] = useState<Msg[]>([
    { id: 'greeting', role: 'assistant', content: GREETING, status: 'done', local: true },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lang] = useRelayLang()

  const abortRef = useRef<AbortController | null>(null)
  const seqRef = useRef(0)

  const nextId = useCallback(() => `m${(seqRef.current += 1)}`, [])

  /** Streams one answer for `base`, which must end with the user's turn. */
  const run = useCallback(async (base: Msg[]) => {
    const payload = toPayload(base)
    if (payload.length === 0 || payload[payload.length - 1].role !== 'user') return

    const assistantId = nextId()
    setMessages([...base, { id: assistantId, role: 'assistant', content: '', status: 'streaming' }])
    setBusy(true)
    setError(null)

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
        const message = friendly(code, lang)
        patch((m) => ({ ...m, status: 'error', error: message }))
        setError(message)
        return
      }

      if (!res.body) {
        const message = friendly('upstream', lang)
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
          const message = friendly(event.code, lang)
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
        const message = friendly('upstream', lang)
        patch((m) => ({ ...m, status: 'error', error: message }))
        setError(message)
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setBusy(false)
    }
  }, [nextId, lang])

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

  const value = useMemo<SupportChat>(
    () => ({ messages, input, busy, error, setInput, send, retry, stop }),
    [messages, input, busy, error, send, retry, stop],
  )

  return <SupportChatContext.Provider value={value}>{children}</SupportChatContext.Provider>
}

export function useSupportChat(): SupportChat {
  const context = useContext(SupportChatContext)
  if (!context) {
    throw new Error('useSupportChat must be used inside <SupportChatProvider>')
  }
  return context
}
