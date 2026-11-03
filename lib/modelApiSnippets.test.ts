/**
 * Contract tests for the shared API example snippets.
 *
 * The model catalog and the docs both render these snippets, so the exact
 * language order, model-id interpolation, base URL and shell escaping are part
 * of what users copy. A drift here ships broken sample code to every model page.
 */
import {
  buildModelApiSnippets,
  MODEL_API_BASE_URL,
  type ApiSnippet,
  type SnippetLang,
} from './modelApiSnippets'

function byLang(snippets: ApiSnippet[], lang: SnippetLang): ApiSnippet {
  const found = snippets.find((snippet) => snippet.lang === lang)
  if (!found) throw new Error(`missing ${lang} snippet`)
  return found
}

/** The model id as it actually lands in the snippet, independent of the source label. */
function interpolatedId(snippet: ApiSnippet): string {
  const pattern =
    snippet.lang === 'python'
      ? /model="([^"]*)"/
      : snippet.lang === 'node'
        ? /model: "([^"]*)"/
        : /"model":"([^"]*)"/
  const match = pattern.exec(snippet.code)
  if (!match) throw new Error(`no model id in ${snippet.lang} snippet`)
  return match[1] ?? ''
}

describe('buildModelApiSnippets', () => {
  it('returns exactly the three languages in a fixed order with stable labels', () => {
    const snippets = buildModelApiSnippets('rayu-code-1')
    expect(snippets.map((snippet) => snippet.lang)).toEqual(['python', 'node', 'curl'])
    expect(snippets.map((snippet) => snippet.label)).toEqual(['Python', 'Node.js', 'cURL'])
  })

  it('interpolates the exact model id into every snippet', () => {
    for (const id of ['us.anthropic.claude-sonnet-4-6', 'deepseek-v4.1-flash-cloud']) {
      const snippets = buildModelApiSnippets(id)
      for (const snippet of snippets) {
        expect(snippet.code).toContain(id)
        expect(interpolatedId(snippet)).toBe(id)
      }
    }
  })

  it('uses the given base URL for every language and normalises trailing slashes', () => {
    const snippets = buildModelApiSnippets('rayu-code-1', 'https://example.test/')
    expect(byLang(snippets, 'python').code).toContain('base_url="https://example.test/v1"')
    expect(byLang(snippets, 'node').code).toContain('baseURL: "https://example.test/v1"')
    expect(byLang(snippets, 'curl').code).toContain(
      'curl https://example.test/v1/chat/completions',
    )
    expect(byLang(snippets, 'curl').code).toContain(
      'Authorization: Bearer $RAYU_API_KEY',
    )
    for (const snippet of snippets) {
      expect(snippet.code).not.toContain('//v1')
    }
  })

  it('treats a base URL with or without trailing slashes identically', () => {
    const bare = buildModelApiSnippets('rayu-code-1', 'https://example.test')
    const slashed = buildModelApiSnippets('rayu-code-1', 'https://example.test///')
    expect(slashed).toEqual(bare)
  })

  it('keeps backslash line continuations in the cURL snippet', () => {
    const curl = byLang(buildModelApiSnippets('rayu-code-1', 'https://example.test'), 'curl')
    expect(curl.code).toContain('\\\n')
    // One continuation per header/body line: request line plus three argument lines.
    expect(curl.code.match(/\\\n/g)).toHaveLength(3)
  })

  it('keeps the cURL JSON body parseable with the exact model id', () => {
    const curl = byLang(
      buildModelApiSnippets('deepseek-v4.1-flash-cloud', 'https://example.test'),
      'curl',
    )
    const body = /-d '([^']+)'/.exec(curl.code)
    expect(body).not.toBeNull()
    const parsed = JSON.parse(body![1]!) as { model: string; messages: unknown[] }
    expect(parsed.model).toBe('deepseek-v4.1-flash-cloud')
    expect(Array.isArray(parsed.messages)).toBe(true)
  })

  it('strips unsafe characters from a model id instead of emitting broken literals', () => {
    const unsafe = 'bad"id\';rm -rf'
    const snippets = buildModelApiSnippets(unsafe)

    for (const snippet of snippets) {
      expect(snippet.code).not.toContain(unsafe)
      const id = interpolatedId(snippet)
      // Only catalog-safe id characters survive.
      expect(id).toMatch(/^[A-Za-z0-9._:-]+$/)
      expect(id).not.toMatch(/["';\s]/)
      // The safe part of the id remains.
      expect(id).toContain('badid')
      expect(id).toContain('rm')
      expect(id).toContain('-rf')
    }
  })

  it('defaults to an https gateway URL with no trailing slash', () => {
    const saved = process.env.NEXT_PUBLIC_RAYU_GATEWAY_URL
    delete process.env.NEXT_PUBLIC_RAYU_GATEWAY_URL
    try {
      jest.resetModules()
      const fresh = require('./modelApiSnippets') as typeof import('./modelApiSnippets')
      expect(fresh.MODEL_API_BASE_URL).toBe('https://gateway.rayucode.com')
      expect(fresh.MODEL_API_BASE_URL.startsWith('https://')).toBe(true)
      expect(fresh.MODEL_API_BASE_URL.endsWith('/')).toBe(false)
    } finally {
      if (saved === undefined) delete process.env.NEXT_PUBLIC_RAYU_GATEWAY_URL
      else process.env.NEXT_PUBLIC_RAYU_GATEWAY_URL = saved
      jest.resetModules()
    }
  })

  it('exposes the same base URL the snippets are built against by default', () => {
    expect(MODEL_API_BASE_URL).not.toMatch(/\/$/)
    expect(MODEL_API_BASE_URL.startsWith('https://')).toBe(true)
    const snippets = buildModelApiSnippets('rayu-code-1')
    expect(snippets).toEqual(buildModelApiSnippets('rayu-code-1', MODEL_API_BASE_URL))
  })
})
