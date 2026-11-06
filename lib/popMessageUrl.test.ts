import { isSafePopMessageUrl } from './popMessageUrl'

// `it.each` is untyped in this repo (types/jest.d.ts shadows the richer
// ItFunction with a plain function declaration), so both groups loop over a
// typed array inside one `it` instead.
const ACCEPTED: string[] = [
  'https://rayucode.com',
  'https://example.com/path/to/page?x=1#section',
  'HTTPS://Example.com/docs',
  'https://studio.rayucode.com',
  '/',
  '/pricing',
  '/admin/pop-messages?tab=1',
  '/docs/getting-started#install',
]

const REJECTED: Array<string | null | undefined> = [
  // Not a usable value at all.
  null,
  undefined,
  '',
  '   ',
  // Off-origin / executable schemes.
  'http://example.com',
  'HTTP://example.com',
  'javascript:alert(1)',
  'JavaScript:alert(1)',
  'data:text/html;base64,PHNjcmlwdD4=',
  'mailto:someone@example.com',
  'ftp://example.com',
  // Protocol-relative and parser-confusing relative forms.
  '//evil.example.com',
  '/\\evil.example.com',
  '\\evil.example.com',
  '/\\',
  // Absolute forms without a real https origin.
  'https://',
  'https:/evil.example.com',
  'https:evil.example.com',
  // Whitespace / control characters.
  ' /pricing',
  '/pricing ',
  '/path with space',
  '/path\twith\ttab',
  '/path\nnewline',
  // Bare relative paths need a leading slash.
  'relative/path',
  'popup.html',
]

describe('isSafePopMessageUrl', () => {
  it('accepts safe urls', () => {
    for (const url of ACCEPTED) expect(isSafePopMessageUrl(url)).toBe(true)
  })

  it('rejects unsafe urls', () => {
    for (const url of REJECTED) expect(isSafePopMessageUrl(url)).toBe(false)
  })
})
