import { isAllowedOrigin } from './origin'

describe('isAllowedOrigin', () => {
  it('allows a same-host origin', () => {
    expect(isAllowedOrigin('https://rayucode.com', 'rayucode.com', null)).toBe(true)
  })

  it('rejects a mismatched host', () => {
    expect(isAllowedOrigin('https://evil.example', 'rayucode.com', null)).toBe(false)
  })

  it('allows a missing origin', () => {
    expect(isAllowedOrigin(null, 'rayucode.com', null)).toBe(true)
    expect(isAllowedOrigin('', 'rayucode.com', null)).toBe(true)
  })

  it('honours the extra allowlist', () => {
    expect(
      isAllowedOrigin('https://preview.example', 'rayucode.com', null, 'https://other.example, https://preview.example'),
    ).toBe(true)
    expect(isAllowedOrigin('https://preview.example', 'rayucode.com', null, 'https://other.example')).toBe(false)
  })

  it('accounts for default https and http ports', () => {
    expect(isAllowedOrigin('https://rayucode.com', 'rayucode.com:443', null)).toBe(true)
    expect(isAllowedOrigin('http://rayucode.com', 'rayucode.com:80', null)).toBe(true)
    expect(isAllowedOrigin('https://rayucode.com', 'rayucode.com:8443', null)).toBe(false)
  })

  it('uses the first forwarded host value', () => {
    expect(isAllowedOrigin('https://rayucode.com', 'internal:3000', 'rayucode.com, proxy.local')).toBe(true)
  })

  it('rejects malformed origins and missing host headers', () => {
    expect(isAllowedOrigin('not a url', 'rayucode.com', null)).toBe(false)
    expect(isAllowedOrigin('https://rayucode.com', null, null)).toBe(false)
  })
})
