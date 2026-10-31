import { parseOpenAiSse, type ChatEvent } from './stream'

function makeStream(parts: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder()
  let i = 0
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (i < parts.length) controller.enqueue(encoder.encode(parts[i++]))
      else controller.close()
    },
  })
}

async function collect(parts: string[]): Promise<ChatEvent[]> {
  const events: ChatEvent[] = []
  for await (const event of parseOpenAiSse(makeStream(parts))) events.push(event)
  return events
}

describe('parseOpenAiSse', () => {
  it('buffers across chunk splits that land mid-line', async () => {
    const events = await collect([
      'data: {"choices":[{"delta":{"content":"Hel',
      'lo"}}]}\n\ndata: {"choices":[{"delta":{"content":" world"}}]}\n',
      '\ndata: [DONE]\n\n',
    ])
    expect(events).toEqual([
      { type: 'delta', text: 'Hello' },
      { type: 'delta', text: ' world' },
    ])
  })

  it('stops at [DONE] and ignores lines after it', async () => {
    const events = await collect([
      'data: {"choices":[{"delta":{"content":"before"}}]}\n\n',
      'data: [DONE]\n\n',
      'data: {"choices":[{"delta":{"content":"after"}}]}\n\n',
    ])
    expect(events).toEqual([{ type: 'delta', text: 'before' }])
  })

  it('skips malformed JSON and SSE comments/fields', async () => {
    const events = await collect([
      ': keep-alive\n',
      'event: message\nid: 1\nretry: 1000\n',
      'data: {not json}\n\n',
      'data: {"choices":[{"delta":{"content":"ok"}}]}\n\n',
    ])
    expect(events).toEqual([{ type: 'delta', text: 'ok' }])
  })

  it('ignores reasoning_content and empty deltas', async () => {
    const events = await collect([
      'data: {"choices":[{"delta":{"reasoning_content":"thinking..."}}]}\n\n',
      'data: {"choices":[{"delta":{"content":""}}]}\n\n',
      'data: {"choices":[{"delta":{"reasoning_content":"more","content":"answer"}}]}\n\n',
    ])
    expect(events).toEqual([{ type: 'delta', text: 'answer' }])
  })

  it('accepts a non-streaming message shape', async () => {
    const events = await collect([
      'data: {"choices":[{"message":{"content":"whole answer"}}]}\n\n',
    ])
    expect(events).toEqual([{ type: 'delta', text: 'whole answer' }])
  })

  it('handles a final line without a trailing newline', async () => {
    const events = await collect(['data: {"choices":[{"delta":{"content":"tail"}}]}'])
    expect(events).toEqual([{ type: 'delta', text: 'tail' }])
  })
})
