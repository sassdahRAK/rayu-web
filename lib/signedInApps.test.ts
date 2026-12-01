/**
 * Tests for the "Signed-in apps" display helpers. Stored `client` values
 * include the legacy `studio` (Desktop) and must still read as the right app.
 */
import { deviceSummary, parseSignedInApps, productName } from './signedInApps'

describe('productName', () => {
  it('names each product, including legacy ids', () => {
    expect(productName('cli')).toBe('Rayu CLI')
    expect(productName('vscode')).toBe('RayuCode for VS Code')
    expect(productName('desktop')).toBe('RayuCode Desktop')
    expect(productName('studio')).toBe('RayuCode Desktop')
  })

  it('shows an unknown id as-is rather than mislabeling it', () => {
    expect(productName('jetbrains')).toBe('jetbrains')
  })
})

describe('deviceSummary', () => {
  it('joins label and OS, skipping blanks', () => {
    expect(deviceSummary({ deviceLabel: 'work-laptop', osName: 'macOS' })).toBe('work-laptop \u00b7 macOS')
    expect(deviceSummary({ deviceLabel: ' ', osName: 'Linux' })).toBe('Linux')
    expect(deviceSummary({ deviceLabel: null, osName: null })).toBe('Unknown device')
  })
})

describe('parseSignedInApps', () => {
  it('keeps well-formed rows and drops the rest', () => {
    const rows = parseSignedInApps({
      sessions: [
        { id: 'a', client: 'cli', current: true },
        { id: 7, client: 'cli' },
        null,
      ],
    })
    expect(rows.map((r) => r.id)).toEqual(['a'])
  })

  it('returns an empty list for an unexpected body', () => {
    expect(parseSignedInApps(null)).toEqual([])
    expect(parseSignedInApps({ sessions: 'nope' })).toEqual([])
  })
})
