/**
 * Tests for the shared blob-download helper.
 *
 * The point is not that a click happens, but the ORDER: append-to-DOM before the
 * click (Firefox ignores a detached anchor) and revoke after it (the navigation
 * has already been queued). A future refactor that reorders these would still
 * "work" in Chrome and silently break downloads in Firefox, so the sequence is
 * asserted explicitly.
 */
import { saveBlob } from './download'

interface FakeAnchor {
  href: string
  download: string
  click: () => void
  remove: () => void
}

describe('saveBlob · synthetic anchor download', () => {
  const order: string[] = []
  const createObjectURL = jest.fn<string, [Blob]>(() => {
    order.push('createObjectURL')
    return 'blob:mock-url'
  })
  const revokeObjectURL = jest.fn<void, [string]>(() => {
    order.push('revokeObjectURL')
  })
  let anchor: FakeAnchor

  beforeEach(() => {
    order.length = 0
    createObjectURL.mockClear()
    revokeObjectURL.mockClear()
    anchor = {
      href: '',
      download: '',
      click: () => order.push('click'),
      remove: () => order.push('remove'),
    }
    ;(URL as unknown as { createObjectURL: unknown }).createObjectURL = createObjectURL
    ;(URL as unknown as { revokeObjectURL: unknown }).revokeObjectURL = revokeObjectURL
    ;(globalThis as unknown as { document: unknown }).document = {
      createElement: jest.fn(() => anchor),
      body: {
        appendChild: jest.fn(() => {
          order.push('appendChild')
        }),
      },
    }
  })

  it('mints a URL, clicks a DOM-attached anchor, then revokes it', () => {
    saveBlob(new Blob(['%PDF-1.4'], { type: 'application/pdf' }), 'receipt-7.pdf')

    expect(createObjectURL).toHaveBeenCalledTimes(1)
    expect(anchor.href).toBe('blob:mock-url')
    expect(anchor.download).toBe('receipt-7.pdf')
    // Append BEFORE click; revoke AFTER. Order is asserted, not just occurrence.
    expect(order).toEqual([
      'createObjectURL',
      'appendChild',
      'click',
      'remove',
      'revokeObjectURL',
    ])
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })
})
