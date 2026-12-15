/**
 * POST /api/support-chat — anonymous, docs-grounded RayuCode support bot.
 *
 * The browser never sees the gateway key: this route holds it server-side,
 * retrieves the most relevant `RayuCode-Docs` sections via `lib/docsSource.ts`, asks the gateway for a
 * streaming completion, and relays typed NDJSON events (see ChatEvent).
 *
 * Security posture:
 * - Origin check + per-IP and process-wide daily limits (in-memory).
 * - The API key is read from a non-public env var, never logged, never echoed.
 * - Upstream failures log only the status and a truncated message.
 */

import { GATEWAY_BASE_URL } from '@/lib/config'
import { retrieveDocs } from '@/lib/supportBot/docs'
import { isAllowedOrigin } from '@/lib/supportBot/origin'
import { buildMessages, buildRetrievalQuery } from '@/lib/supportBot/prompt'
import { consumeIp } from '@/lib/supportBot/rateLimit'
import { consumeSharedQuota } from '@/lib/supportBot/sharedQuota'
import { readSmallJson, takeSupportSlot, allowWebsiteRequest } from '@/lib/server/requestProtection'
import type { LimitResult } from '@/lib/supportBot/rateLimit'
import { parseOpenAiSse } from '@/lib/supportBot/stream'
import type { ChatEvent } from '@/lib/supportBot/stream'
import { ChatRequestSchema, clientIp } from '@/lib/supportBot/validate'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

const UPSTREAM_TIMEOUT_MS = 45_000
const MAX_SOURCES = 4
const MAX_LOG_CHARS = 200

type ErrorCode =
  | 'invalid_request'
  | 'forbidden_origin'
  | 'rate_limited'
  | 'not_configured'
  | 'upstream_auth'
  | 'capacity'
  | 'busy'
  | 'upstream'

function truncate(value: unknown, max = MAX_LOG_CHARS): string {
  let text: string
  if (typeof value === 'string') text = value
  else if (value instanceof Error) text = value.message
  else text = String(value ?? '')
  text = text.replace(/\s+/g, ' ').trim()
  return text.length > max ? `${text.slice(0, max)}...` : text
}

function errorJson(
  status: number,
  error: ErrorCode,
  message?: string,
  extraHeaders?: Record<string, string>,
): Response {
  const payload: { error: ErrorCode; message?: string } = { error }
  if (message) payload.message = message
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...extraHeaders,
    },
  })
}

/** Read the first usable positive integer env var, with the same fallbacks as lib/supportBot/rateLimit. */
function intEnv(names: string[], fallback: number): number {
  for (const name of names) {
    const raw = process.env[name]
    if (raw === undefined || raw === '') continue
    const parsed = Number.parseInt(raw, 10)
    if (Number.isFinite(parsed)) return Math.max(1, parsed)
  }
  return fallback
}

function rateLimited(result: LimitResult, limit: number): Response {
  return errorJson(429, 'rate_limited', 'Too many requests. Please try again later.', {
    'retry-after': String(result.retryAfterSec),
    'x-ratelimit-limit': String(limit),
    'x-ratelimit-remaining': String(result.remaining),
    'x-ratelimit-reset': String(Math.ceil(result.resetAt / 1000)),
  })
}

function discardBody(response: Response): void {
  try {
    const body = response.body
    if (body) void body.cancel().catch(() => {})
  } catch {
    /* already consumed or locked */
  }
}

let warnedMissingKey = false

async function handlePost(request: Request): Promise<Response> {
  // 1. JSON only. (Next.js handles non-POST methods with 405 + Allow.)
  const contentType = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase()
  if (contentType !== 'application/json') {
    return errorJson(415, 'invalid_request', 'Content-Type must be application/json.')
  }

  // 3. Same-origin (or explicitly allowlisted) only.
  const headers = request.headers
  const allowed = isAllowedOrigin(
    headers.get('origin'),
    headers.get('host'),
    headers.get('x-forwarded-host'),
    process.env.RAYU_BOT_ALLOWED_ORIGINS,
  )
  if (!allowed) {
    return errorJson(403, 'forbidden_origin', 'Origin is not allowed.')
  }

  // 4. Rate limits: per-IP first so an abuser never consumes global budget.
  const ipResult = consumeIp(clientIp(headers))
  if (!ipResult.ok) {
    return rateLimited(ipResult, intEnv(['RAYU_BOT_IP_WINDOW_LIMIT'], 6))
  }
  // 2. Parse and validate the conversation.
  let payload: unknown
  try {
    payload = await readSmallJson(request)
  } catch (error) {
    return errorJson(error instanceof RangeError ? 413 : 400, 'invalid_request', 'Request body is invalid or too large.')
  }

  const parsed = ChatRequestSchema.safeParse(payload)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]?.message
    return errorJson(400, 'invalid_request', issue ?? 'Invalid request.')
  }
  const { messages } = parsed.data

  // 5. Server-only key.
  const apiKey = process.env.RAYU_BOT_API_KEY?.trim()
  if (!apiKey) {
    if (!warnedMissingKey) {
      warnedMissingKey = true
      console.warn(
        '[support-chat] RAYU_BOT_API_KEY is not configured; support chat is disabled.',
      )
    }
    return errorJson(503, 'not_configured', 'Support chat is not configured.')
  }

  let sharedQuota: LimitResult
  try { sharedQuota = await consumeSharedQuota(clientIp(request.headers)) }
  catch { return errorJson(503, 'capacity', 'The support service is temporarily unavailable.', { 'retry-after': '1' }) }
  if (!sharedQuota.ok) return rateLimited(sharedQuota, intEnv(['RAYU_BOT_GLOBAL_DAILY_LIMIT', 'RAYU_BOT_DAILY_LIMIT'], 500))

  // 6. Retrieve docs and assemble the prompt. The query includes the previous
  //    user turn so a follow-up ("and with Claude?") still searches the topic
  //    the conversation is about, not just the words in the last line.
  const retrievalQuery =
    buildRetrievalQuery(messages) || messages[messages.length - 1].content
  const chunks = await retrieveDocs(retrievalQuery)
  const upstreamMessages = buildMessages({ messages, chunks })

  // 7. Call the gateway.
  const base = (
    process.env.RAYU_BOT_GATEWAY_URL?.trim() || GATEWAY_BASE_URL
  ).replace(/\/+$/, '')
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)])

  let upstream: Response
  try {
    upstream = await fetch(`${base}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
        accept: 'text/event-stream',
      },
      body: JSON.stringify({
        // A real catalog id, not the retired `deepseek-v4-flash` alias: the gateway
        // answers an unknown model with 403 and the whole chat would go dark.
        model: process.env.RAYU_BOT_MODEL?.trim() || 'deepseek-v4.1-flash-cloud',
        messages: upstreamMessages,
        temperature: 0.2,
        // API answers carry a base URL, an auth header and one or two fenced
        // requests, which overran 700 and got cut mid-link.
        max_tokens: 900,
        stream: true,
        stream_options: { include_usage: true },
      }),
      signal,
      cache: 'no-store',
    })
  } catch (error) {
    if (!request.signal.aborted) {
      console.error('[support-chat] upstream request failed:', truncate(error))
    }
    return errorJson(502, 'upstream', 'The support service is unavailable.')
  }

  // 8. Map upstream failures before any streaming bytes are sent.
  if (!upstream.ok) {
    console.error(
      '[support-chat] upstream responded with status',
      upstream.status,
      truncate(upstream.statusText),
    )
    discardBody(upstream)

    if (upstream.status === 401 || upstream.status === 403) {
      // 403 also covers "model not available on your plan", which is what a stale
      // RAYU_BOT_MODEL produces: the id was renamed or retired upstream. Say so,
      // because the symptom (every answer fails) looks like an auth outage.
      console.error(
        '[support-chat] check RAYU_BOT_MODEL and RAYU_BOT_API_KEY: model',
        process.env.RAYU_BOT_MODEL?.trim() || 'deepseek-v4.1-flash-cloud',
        'must appear in GET /v1/models for that key',
      )
      return errorJson(502, 'upstream_auth', 'The support service rejected the request.')
    }
    if (upstream.status === 402) {
      return errorJson(503, 'capacity', 'The support service has no capacity right now.')
    }
    if (upstream.status === 429) {
      const retryAfter = upstream.headers.get('retry-after')
      return errorJson(429, 'busy', 'The support service is busy. Please try again shortly.',
        retryAfter ? { 'retry-after': retryAfter } : undefined)
    }
    return errorJson(502, 'upstream', 'The support service is unavailable.')
  }

  if (!upstream.body) {
    return errorJson(502, 'upstream', 'The support service returned no data.')
  }

  // 9. Stream NDJSON: sources, deltas, done.
  const seen = new Set<string>()
  const sources: { title: string; url: string }[] = []
  for (const chunk of chunks) {
    if (sources.length >= MAX_SOURCES) break
    if (!chunk.url || seen.has(chunk.url)) continue
    seen.add(chunk.url)
    sources.push({
      title: chunk.heading ? `${chunk.title} — ${chunk.heading}` : chunk.title,
      url: chunk.url,
    })
  }

  const encoder = new TextEncoder()
  const encodeEvent = (event: ChatEvent): Uint8Array =>
    encoder.encode(`${JSON.stringify(event)}\n`)

  const iterator = parseOpenAiSse(upstream.body)
  let sentSources = false
  let finished = false
  let cancelled = false

  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (finished) return
      try {
        if (!sentSources) {
          sentSources = true
          controller.enqueue(encodeEvent({ type: 'sources', sources }))
          return
        }

        const next = await iterator.next()
        if (next.done) {
          controller.enqueue(encodeEvent({ type: 'done' }))
          finished = true
          controller.close()
          return
        }
        controller.enqueue(encodeEvent(next.value))
      } catch (error) {
        finished = true
        if (cancelled || request.signal.aborted) {
          // The client went away; not an error worth logging.
          try {
            controller.close()
          } catch {
            /* already closed */
          }
          return
        }
        console.error('[support-chat] upstream stream failed:', truncate(error))
        try {
          controller.enqueue(encodeEvent({ type: 'error', code: 'upstream' }))
        } catch {
          /* consumer gone */
        }
        try {
          controller.close()
        } catch {
          /* already closed */
        }
      }
    },
    cancel() {
      cancelled = true
      finished = true
      const closing = iterator.return(undefined)
      void closing.catch(() => {})
    },
  })

  return new Response(stream, {
    status: 200,
    headers: {
      'content-type': 'application/x-ndjson; charset=utf-8',
      'cache-control': 'no-store, no-transform',
      'x-accel-buffering': 'no',
      connection: 'keep-alive',
    },
  })
}

/** The slot covers upstream establishment and the complete returned stream. */
export async function POST(request: Request): Promise<Response> {
  if (!allowWebsiteRequest(request.headers)) return errorJson(429, 'rate_limited', 'Please retry shortly.', { 'retry-after': '1' })
  const release = takeSupportSlot()
  if (!release) return errorJson(503, 'capacity', 'The support service is busy.', { 'retry-after': '1' })
  try {
    const response = await handlePost(request)
    if (response.status !== 200 || !response.body) { release(); return response }
    const reader = response.body.getReader()
    const deadline = setTimeout(() => { release(); void reader.cancel().catch(() => {}) }, 60_000)
    const finish = () => { clearTimeout(deadline); release() }
    const body = new ReadableStream<Uint8Array>({
      async pull(controller) {
        try { const next = await reader.read(); if (next.done) { finish(); controller.close() } else controller.enqueue(next.value) }
        catch (error) { finish(); controller.error(error) }
      },
      async cancel() { finish(); await reader.cancel() },
    })
    return new Response(body, { status: response.status, headers: response.headers })
  } catch (error) { release(); throw error }
}
