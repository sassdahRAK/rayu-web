/**
 * OpenAI-style SSE -> ChatEvent parsing.
 *
 * Upstream sends `data: {...}` lines (and a final `data: [DONE]`). This parser
 * buffers across arbitrary network chunk splits, ignores SSE comments /
 * `event:` / `id:` fields and malformed JSON, and yields only text deltas — the
 * route appends sources, done and error events.
 */

export type ChatEvent =
  | { type: 'sources'; sources: { title: string; url: string }[] }
  | { type: 'delta'; text: string }
  | { type: 'done' }
  | { type: 'error'; code: 'upstream' | 'not_configured' | 'busy' | 'invalid_request'; message?: string }

type LineResult =
  | { kind: 'event'; event: ChatEvent }
  | { kind: 'done' }
  | null

function parseDataLine(line: string): LineResult {
  const trimmed = line.trim()
  if (!trimmed) return null
  // SSE comments and non-data fields carry nothing we need.
  if (trimmed.startsWith(':')) return null
  if (
    trimmed.startsWith('event:') ||
    trimmed.startsWith('id:') ||
    trimmed.startsWith('retry:')
  ) {
    return null
  }
  if (!trimmed.startsWith('data:')) return null

  const payload = trimmed.slice(5).trim()
  if (!payload) return null
  if (payload === '[DONE]') return { kind: 'done' }

  let json: unknown
  try {
    json = JSON.parse(payload)
  } catch {
    // A malformed line must never abort the stream.
    return null
  }

  const choice = (json as { choices?: unknown })?.choices
  if (!Array.isArray(choice) || !choice.length) return null
  const first = choice[0] as {
    delta?: { content?: unknown }
    message?: { content?: unknown }
  }

  const delta = first?.delta?.content
  if (typeof delta === 'string' && delta.length > 0) {
    return { kind: 'event', event: { type: 'delta', text: delta } }
  }

  // Some compatible servers answer a "stream" request with one non-streaming
  // object instead of deltas; accept that shape too.
  const message = first?.message?.content
  if (typeof message === 'string' && message.length > 0) {
    return { kind: 'event', event: { type: 'delta', text: message } }
  }

  // `reasoning_content` and tool-call deltas are intentionally ignored.
  return null
}

export async function* parseOpenAiSse(
  stream: ReadableStream<Uint8Array>,
): AsyncGenerator<ChatEvent> {
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const consume = (line: string): LineResult => parseDataLine(line)

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      let newline: number
      while ((newline = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, newline)
        buffer = buffer.slice(newline + 1)
        const result = consume(line)
        if (result?.kind === 'done') return
        if (result?.kind === 'event') yield result.event
      }
    }

    // Flush the decoder and any final line that did not end with a newline.
    buffer += decoder.decode()
    const result = consume(buffer)
    if (result?.kind === 'event') yield result.event
  } finally {
    reader.releaseLock()
  }
}
