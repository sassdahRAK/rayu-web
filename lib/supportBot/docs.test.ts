import { retrieveDocs } from './docs'

describe('retrieveDocs', () => {
  it('finds the API key doc first', () => {
    const chunks = retrieveDocs('How do I create and use an API key?')
    expect(chunks.length).toBeGreaterThan(0)
    expect(chunks[0].slug).toBe('15-api-keys')
  })

  it('finds the installation doc first', () => {
    const chunks = retrieveDocs('how do I install the CLI?')
    expect(chunks.length).toBeGreaterThan(0)
    expect(chunks[0].slug).toBe('01-installation')
  })

  it('finds the VS Code extension doc first', () => {
    const chunks = retrieveDocs('what is the VS Code extension id?')
    expect(chunks.length).toBeGreaterThan(0)
    expect(chunks[0].slug).toBe('17-vscode-extension')
  })

  it('finds the models doc for a model id', () => {
    // A bare model id that only the models page documents. Ids that also have a
    // per-model API example in 15-api-keys legitimately rank that page first.
    const chunks = retrieveDocs('grok-4.7')
    expect(chunks.length).toBeGreaterThan(0)
    expect(chunks[0].slug).toBe('04-models')
  })

  it('finds the programmatic API section when asked to call it from code', () => {
    const chunks = retrieveDocs('How do I call the Rayu API from my own code?')
    expect(chunks.length).toBeGreaterThan(0)
    expect(chunks[0].slug).toBe('15-api-keys')
    expect(chunks[0].id).toBe('call-rayu-from-your-own-code')
  })

  it('finds the one-key-many-models section for a multi-model question', () => {
    const chunks = retrieveDocs('Can one API key use multiple models?')
    expect(chunks[0].slug).toBe('15-api-keys')
    expect(chunks[0].id).toBe('one-key-many-models')
  })

  it('finds the 429 reason table when the question names a reason code', () => {
    const chunks = retrieveDocs('What does error 429 api_key_rpm_limit mean?')
    expect(chunks[0].slug).toBe('15-api-keys')
    expect(chunks[0].id).toBe('429-limit-reasons')
  })

  it('links a model id to its own runnable example', () => {
    const chunks = retrieveDocs('deepseek-v4.1-flash-cloud example', 4)
    expect(chunks.some((c) => c.url === '/docs/15-api-keys#deepseek-v41-flash-cloud')).toBe(true)
  })

  it('returns nothing for unrelated queries', () => {
    expect(retrieveDocs('best pizza in Phnom Penh')).toEqual([])
  })

  it('honours a zero limit', () => {
    expect(retrieveDocs('install the CLI', 0)).toEqual([])
  })

  it('respects the limit and the total size budget', () => {
    const chunks = retrieveDocs('plan credits billing limits', 5)
    expect(chunks.length).toBeLessThanOrEqual(5)
    const total = chunks.reduce((n, c) => n + c.text.length, 0)
    expect(total).toBeLessThanOrEqual(6000)
    for (const chunk of chunks) {
      expect(chunk.text.length).toBeLessThanOrEqual(1800)
      expect(chunk.url).not.toMatch(/#$/)
      expect(chunk.url.startsWith('/docs/')).toBe(true)
    }
  })
})
