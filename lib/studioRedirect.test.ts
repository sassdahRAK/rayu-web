import { studioRedirectTarget } from './studioRedirect'

describe('legacy Studio redirects', () => {
  it('preserves the standalone path and query', () => {
    expect(studioRedirectTarget('/studio/remote', '?session=123').toString())
      .toBe('https://studio.rayucode.com/remote?session=123')
  })

  it('never changes the target host for a network-path-looking suffix', () => {
    const target = studioRedirectTarget('/studio//untrusted.example/path', '?x=1')
    expect(target.origin).toBe('https://studio.rayucode.com')
    expect(target.pathname).toBe('//untrusted.example/path')
  })
})
