/**
 * Tests for the loopback login helpers behind /cli-login.
 *
 * Each RayuCode product signs in on its own, so the page must mint the one-time
 * code at that product's exchange endpoint. Old CLI links carry no `client` and
 * must keep resolving to the CLI.
 */
import { buildLoopbackRedirect, clientDisplayName, exchangePathFor, parseCliLoginParams } from './cliLogin'

const q = (s: string) => new URLSearchParams(s)

describe('parseCliLoginParams', () => {
  it('treats a link without client as the CLI', () => {
    expect(parseCliLoginParams(q('port=4321&state=abcdefgh'))).toEqual({
      port: 4321,
      state: 'abcdefgh',
      client: 'cli',
    })
  })

  for (const client of ['vscode', 'desktop', 'DESKTOP', ' cli ']) {
    it(`accepts client=${client}`, () => {
      const parsed = parseCliLoginParams(q(`port=4321&state=abcdefgh&client=${encodeURIComponent(client)}`))
      expect(parsed?.client).toBe(client.trim().toLowerCase())
    })
  }

  it('rejects an unknown product instead of guessing', () => {
    expect(parseCliLoginParams(q('port=4321&state=abcdefgh&client=studio'))).toBeNull()
    expect(parseCliLoginParams(q('port=4321&state=abcdefgh&client=admin'))).toBeNull()
  })

  it('still rejects bad port or state', () => {
    expect(parseCliLoginParams(q('port=0&state=abcdefgh'))).toBeNull()
    expect(parseCliLoginParams(q('port=4321&state=short'))).toBeNull()
  })
})

describe('exchangePathFor', () => {
  it('maps each product to its own exchange endpoint', () => {
    expect(exchangePathFor('cli')).toBe('/cli/exchange')
    expect(exchangePathFor('vscode')).toBe('/vscode/exchange')
    expect(exchangePathFor('desktop')).toBe('/desktop/exchange')
  })
})

describe('clientDisplayName', () => {
  it('names the product that asked to sign in', () => {
    expect(clientDisplayName('desktop')).toBe('RayuCode Desktop')
    expect(clientDisplayName('vscode')).toBe('RayuCode for VS Code')
    expect(clientDisplayName('cli')).toBe('Rayu CLI')
  })
})

describe('buildLoopbackRedirect', () => {
  it('targets the loopback callback with code and state', () => {
    expect(buildLoopbackRedirect(4321, 'c0de', 'abcdefgh')).toBe(
      'http://127.0.0.1:4321/callback?code=c0de&state=abcdefgh',
    )
  })
})
