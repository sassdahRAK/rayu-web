import { fetchTestimonialsCached, parseTestimonials } from './testimonials'

const VALID = {
  id: 1,
  quote: 'Rayu shaved a day off every release.',
  authorName: 'Mara Chen',
  authorRole: 'Staff Engineer',
  rating: 5,
}

describe('public testimonials contract', () => {
  test('keeps a valid array in backend order', () => {
    const result = parseTestimonials([VALID, { ...VALID, id: 2, quote: 'Second quote' }])
    expect(result.map((t) => t.id)).toEqual([1, 2])
    expect(result[0]).toEqual(VALID)
  })

  test('throws when the root is not an array', () => {
    expect(() => parseTestimonials({ testimonials: [VALID] })).toThrow('Invalid testimonials response')
    expect(() => parseTestimonials(null)).toThrow('Invalid testimonials response')
  })

  test('drops entries missing a quote, a name, or a usable id', () => {
    const result = parseTestimonials([
      VALID,
      { ...VALID, id: 2, quote: '' },
      { ...VALID, id: 3, quote: '   ' },
      { ...VALID, id: 4, authorName: null },
      { ...VALID, id: 'not-a-number' },
      'nope',
      null,
    ])
    expect(result).toHaveLength(1)
    expect(result[0].id).toBe(1)
  })

  test('coerces a numeric string id', () => {
    expect(parseTestimonials([{ ...VALID, id: '7' }])[0].id).toBe(7)
  })

  test('drops ratings outside the 1 to 5 integer range', () => {
    for (const rating of [0, 6, 2.5, -1, '4', null]) {
      expect(parseTestimonials([{ ...VALID, rating }])[0].rating).toBeNull()
    }
    expect(parseTestimonials([{ ...VALID, rating: 3 }])[0].rating).toBe(3)
  })

  test('normalizes a missing or blank author role to null', () => {
    expect(parseTestimonials([{ ...VALID, authorRole: undefined }])[0].authorRole).toBeNull()
    expect(parseTestimonials([{ ...VALID, authorRole: '' }])[0].authorRole).toBeNull()
    expect(parseTestimonials([{ ...VALID, authorRole: 42 }])[0].authorRole).toBeNull()
  })
})

describe('cached testimonials fetch', () => {
  const originalFetch = global.fetch

  afterEach(() => {
    global.fetch = originalFetch
  })

  test('requests the public endpoint with a 300s revalidate and no abort signal', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, json: async () => [VALID] })
    global.fetch = fetchMock as unknown as typeof fetch

    await expect(fetchTestimonialsCached()).resolves.toEqual([VALID])

    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toMatch(/\/testimonials$/)
    expect(init).toEqual({ next: { revalidate: 300 } })
  })

  test('rejects on a non-OK response', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 }) as unknown as typeof fetch
    await expect(fetchTestimonialsCached()).rejects.toThrow('Testimonials request failed (503)')
  })
})
