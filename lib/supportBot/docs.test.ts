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
    const chunks = retrieveDocs('deepseek-v4-flash')
    expect(chunks.length).toBeGreaterThan(0)
    expect(chunks[0].slug).toBe('04-models')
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
