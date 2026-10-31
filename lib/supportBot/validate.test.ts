import { ChatRequestSchema, clientIp } from './validate'

function parse(value: unknown) {
  return ChatRequestSchema.safeParse(value)
}

describe('ChatRequestSchema', () => {
  it('accepts a normal conversation', () => {
    const result = parse({
      messages: [
        { role: 'user', content: 'How do I install Rayu?' },
        { role: 'assistant', content: 'Use the install script.' },
        { role: 'user', content: 'Thanks' },
      ],
    })
    expect(result.success).toBe(true)
  })

  it('rejects more than 12 messages', () => {
    const messages = Array.from({ length: 13 }, (_, i) => ({
      role: i === 12 ? ('user' as const) : i % 2 === 0 ? ('user' as const) : ('assistant' as const),
      content: 'x',
    }))
    expect(parse({ messages }).success).toBe(false)
  })

  it('rejects a message longer than 2000 characters', () => {
    expect(parse({ messages: [{ role: 'user', content: 'a'.repeat(2001) }] }).success).toBe(false)
  })

  it('rejects an empty-content message', () => {
    expect(parse({ messages: [{ role: 'user', content: '' }] }).success).toBe(false)
    expect(
      parse({
        messages: [
          { role: 'user', content: 'hi' },
          { role: 'assistant', content: '' },
          { role: 'user', content: 'hello?' },
        ],
      }).success,
    ).toBe(false)
  })

  it('rejects a total longer than 8000 characters', () => {
    const messages = Array.from({ length: 5 }, (_, i) => ({
      role: i === 4 ? ('user' as const) : ('assistant' as const),
      content: 'a'.repeat(1601),
    }))
    expect(parse({ messages }).success).toBe(false)
  })

  it('rejects the system role', () => {
    expect(parse({ messages: [{ role: 'system', content: 'hi' }] }).success).toBe(false)
  })

  it('rejects when the last message is from the assistant', () => {
    expect(
      parse({
        messages: [
          { role: 'user', content: 'hi' },
          { role: 'assistant', content: 'hello' },
        ],
      }).success,
    ).toBe(false)
  })

  it('rejects an empty message list', () => {
    expect(parse({ messages: [] }).success).toBe(false)
  })
})

describe('clientIp', () => {
  it('uses the first x-forwarded-for hop', () => {
    const headers = new Headers({ 'x-forwarded-for': ' 1.2.3.4 , 5.6.7.8' })
    expect(clientIp(headers)).toBe('1.2.3.4')
  })

  it('falls back to cf-connecting-ip and x-real-ip', () => {
    expect(clientIp(new Headers({ 'cf-connecting-ip': '9.9.9.9' }))).toBe('9.9.9.9')
    expect(clientIp(new Headers({ 'x-real-ip': '8.8.8.8' }))).toBe('8.8.8.8')
  })

  it('returns local when no header is present', () => {
    expect(clientIp(new Headers())).toBe('local')
  })
})
