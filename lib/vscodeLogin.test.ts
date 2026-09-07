import { buildVscodeRedirect, parseVscodeLoginParams } from '@/lib/vscodeLogin'

/** A stand-in for URLSearchParams that mirrors what Next's useSearchParams gives. */
function search(params: Record<string, string>): { get(k: string): string | null } {
  return { get: (k) => params[k] ?? null }
}

describe('parseVscodeLoginParams', () => {
  it('accepts a plausible state', () => {
    expect(parseVscodeLoginParams(search({ state: 'deadbeefcafe' }))).toEqual({
      state: 'deadbeefcafe',
    })
  })

  it('requires no port, unlike the CLI bridge', () => {
    // The extension receives the code through a vscode:// URI, so there is no
    // loopback server and therefore no port to validate.
    expect(parseVscodeLoginParams(search({ state: 'deadbeefcafe' }))).not.toBeNull()
  })

  it('rejects a missing state', () => {
    expect(parseVscodeLoginParams(search({}))).toBeNull()
  })

  it('rejects an empty state', () => {
    expect(parseVscodeLoginParams(search({ state: '' }))).toBeNull()
  })

  it('rejects a state that is too short to be a real CSRF nonce', () => {
    expect(parseVscodeLoginParams(search({ state: 'abc' }))).toBeNull()
  })

  it('rejects an absurdly long state', () => {
    expect(parseVscodeLoginParams(search({ state: 'a'.repeat(257) }))).toBeNull()
  })

  it('accepts the boundary lengths', () => {
    expect(parseVscodeLoginParams(search({ state: 'a'.repeat(8) }))).not.toBeNull()
    expect(parseVscodeLoginParams(search({ state: 'a'.repeat(256) }))).not.toBeNull()
  })
})

describe('buildVscodeRedirect', () => {
  it('targets the extension’s registered URI handler', () => {
    const url = new URL(buildVscodeRedirect('the-code', 'the-state'))
    expect(url.protocol).toBe('vscode:')
    expect(url.host).toBe('rayu-dev.rayucode')
    expect(url.pathname).toBe('/auth')
  })

  it('carries the code and state', () => {
    const url = new URL(buildVscodeRedirect('the-code', 'the-state'))
    expect(url.searchParams.get('code')).toBe('the-code')
    expect(url.searchParams.get('state')).toBe('the-state')
  })

  it('is not influenced by anything the caller could smuggle in', () => {
    // The authority is hardcoded. A `state` containing URL syntax must be encoded
    // into the query, never able to change the target — otherwise this page would
    // be an open redirect carrying a valid one-time code.
    const hostile = 'x&code=stolen#/evil'
    const url = new URL(buildVscodeRedirect('real-code', hostile))
    expect(url.host).toBe('rayu-dev.rayucode')
    expect(url.searchParams.get('code')).toBe('real-code')
    expect(url.searchParams.get('state')).toBe(hostile)
  })

  it('does not accept a redirect target as input at all', () => {
    // Documented as a test because it is the security property: the signature has
    // no target parameter, so there is nothing to validate and nothing to get
    // wrong. If a future change adds one, this test should be revisited
    // deliberately rather than silently.
    expect(buildVscodeRedirect.length).toBe(2)
  })
})
