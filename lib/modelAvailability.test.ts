/**
 * Tests for the one rule that decides whether a model is listed.
 *
 * Wrong direction here is visible to customers: hiding a working model empties a
 * public page, and showing a disabled one advertises a model nobody can call.
 */
import { isModelAvailable } from './modelAvailability'

describe('isModelAvailable', () => {
  test('a payload with no availability fields keeps the model (older backends)', () => {
    expect(isModelAvailable({})).toBe(true)
    expect(isModelAvailable({ enabled: null, available: null, status: null })).toBe(true)
  })

  test('explicit false hides it, in both boolean and 0 forms', () => {
    expect(isModelAvailable({ enabled: false })).toBe(false)
    expect(isModelAvailable({ enabled: 0 })).toBe(false)
    expect(isModelAvailable({ available: false })).toBe(false)
    expect(isModelAvailable({ available: 0 })).toBe(false)
  })

  test('explicit true keeps it', () => {
    expect(isModelAvailable({ enabled: true })).toBe(true)
    expect(isModelAvailable({ enabled: 1, available: true })).toBe(true)
  })

  test('known-bad statuses hide it, case and whitespace insensitive', () => {
    for (const status of ['disabled', 'Disabled', ' unavailable ', 'OFFLINE', 'deprecated', 'coming_soon', 'maintenance']) {
      expect(isModelAvailable({ status })).toBe(false)
    }
  })

  test('an unknown status does not hide a model', () => {
    for (const status of ['active', 'enabled', 'beta', 'preview']) {
      expect(isModelAvailable({ status })).toBe(true)
    }
  })

  test('one off-field is enough, even if another says on', () => {
    expect(isModelAvailable({ enabled: true, available: false })).toBe(false)
    expect(isModelAvailable({ enabled: false, status: 'active' })).toBe(false)
  })
})
