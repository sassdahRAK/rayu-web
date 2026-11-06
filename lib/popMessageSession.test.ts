import {
  POP_SEEN_COOKIE,
  markSeen,
  parseSeen,
  readSeenCookie,
  serializeSeen,
} from './popMessageSession'

type FakeDocument = {
  cookie: string
  location: { protocol: string }
}

function installDocument(initialCookie = '', protocol = 'https:'): { writes: string[]; doc: FakeDocument } {
  const writes: string[] = []
  // A real `document.cookie` returns only the name=value pair, never the
  // attributes, so the fake mirrors that after a write.
  const state = { cookie: initialCookie }
  const doc = {
    get cookie(): string {
      return state.cookie
    },
    set cookie(value: string) {
      writes.push(value)
      state.cookie = value.split(';')[0]
    },
    location: { protocol },
  }
  ;(globalThis as unknown as { document?: unknown }).document = doc
  return { writes, doc }
}

afterEach(() => {
  delete (globalThis as unknown as { document?: unknown }).document
})

describe('parseSeen', () => {
  it('parses dot-separated ids in order', () => {
    expect(Array.from(parseSeen('12.44.9'))).toEqual([12, 44, 9])
  })

  it('dedupes ids', () => {
    const seen = parseSeen('1.1.2.2.3')
    expect(seen.size).toBe(3)
    expect(Array.from(seen).sort((a, b) => a - b)).toEqual([1, 2, 3])
  })

  it('ignores garbage tokens and keeps the rest', () => {
    expect(Array.from(parseSeen('abc..-1.0.3.4x.2.1e3. 7.99999999999999999999'))).toEqual([3, 2])
  })

  it('returns an empty set for missing or empty input', () => {
    expect(parseSeen(null).size).toBe(0)
    expect(parseSeen(undefined).size).toBe(0)
    expect(parseSeen('').size).toBe(0)
    expect(parseSeen('...').size).toBe(0)
  })

  it('caps an over-long raw value at the newest 50 ids', () => {
    const raw = Array.from({ length: 60 }, (_, i) => i + 1).join('.')
    const seen = Array.from(parseSeen(raw))
    expect(seen).toHaveLength(50)
    expect(seen[0]).toBe(11)
    expect(seen[seen.length - 1]).toBe(60)
  })
})

describe('serializeSeen', () => {
  it('round-trips through parseSeen', () => {
    const value = serializeSeen([12, 44, 9])
    expect(value).toBe('12.44.9')
    expect(Array.from(parseSeen(value))).toEqual([12, 44, 9])
  })

  it('dedupes while preserving first-seen order for unique ids', () => {
    expect(serializeSeen([5, 3, 4])).toBe('5.3.4')
    expect(serializeSeen([1, 2, 2, 3, 1, 3])).toBe('2.1.3')
  })

  it('skips values that are not positive integers', () => {
    expect(serializeSeen([Number.NaN, -4, 0, 2.5, 7, Number.POSITIVE_INFINITY])).toBe('7')
  })

  it('keeps only the newest 50 ids', () => {
    const ids = Array.from({ length: 60 }, (_, i) => i + 1)
    const value = serializeSeen(ids)
    expect(value).toBe(ids.slice(-50).join('.'))
    expect(value.split('.')).toHaveLength(50)
  })

  it('treats a repeated id as the newest occurrence', () => {
    expect(serializeSeen([1, 2, 3, 1])).toBe('2.3.1')
  })

  it('drops the oldest distinct id when the cap overflows', () => {
    const ids = Array.from({ length: 50 }, (_, i) => i + 1)
    // 51 distinct ids now: id 1 and the new id 51 are newest, so id 2 falls off.
    const value = serializeSeen([...ids, 1, 51])
    expect(value.split('.')).toHaveLength(50)
    expect(value.split('.').includes('2')).toBe(false)
    expect(value.endsWith('.1.51')).toBe(true)
  })
})

describe('readSeenCookie', () => {
  it('extracts the value from a multi-cookie string', () => {
    expect(Array.from(readSeenCookie('foo=bar; rayu_pop_seen=12.44.9; other=x=y'))).toEqual([12, 44, 9])
  })

  it('returns an empty set when the cookie is absent or empty', () => {
    expect(readSeenCookie('foo=bar; other=1').size).toBe(0)
    expect(readSeenCookie('rayu_pop_seen=').size).toBe(0)
    expect(readSeenCookie('not_rayu_pop_seen=1.2').size).toBe(0)
    expect(readSeenCookie('').size).toBe(0)
  })

  it('reads document.cookie when no string is supplied', () => {
    installDocument(`${POP_SEEN_COOKIE}=7.8; session=abc`)
    expect(Array.from(readSeenCookie())).toEqual([7, 8])
  })

  it('is empty without a document', () => {
    expect(readSeenCookie().size).toBe(0)
  })
})

describe('markSeen', () => {
  it('merges with the existing cookie and writes a session cookie', () => {
    const { writes, doc } = installDocument(`session=abc; ${POP_SEEN_COOKIE}=1.2`)
    markSeen([3])

    expect(writes).toHaveLength(1)
    const value = writes[0]
    expect(value.startsWith(`${POP_SEEN_COOKIE}=1.2.3;`)).toBe(true)
    expect(value).toContain('path=/')
    expect(value).toContain('SameSite=Lax')
    expect(value).toContain('; Secure')
    expect(value.toLowerCase()).not.toContain('max-age')
    expect(value.toLowerCase()).not.toContain('expires')

    expect(Array.from(readSeenCookie(doc.cookie))).toEqual([1, 2, 3])
  })

  it('omits Secure on plain http', () => {
    const { writes } = installDocument('', 'http:')
    markSeen([4])
    expect(writes[0]).not.toContain('Secure')
    expect(writes[0]).toContain('SameSite=Lax')
  })

  it('caps the merged value at the newest 50 ids', () => {
    const existing = Array.from({ length: 50 }, (_, i) => i + 1).join('.')
    const { doc } = installDocument(`${POP_SEEN_COOKIE}=${existing}`)

    markSeen([51])
    const tokens = readSeenCookie(doc.cookie)
    expect(tokens.size).toBe(50)
    expect(tokens.has(1)).toBe(false)
    expect(tokens.has(51)).toBe(true)
    expect(tokens.has(2)).toBe(true)
  })

  it('ignores invalid ids', () => {
    const { writes } = installDocument('')
    markSeen([Number.NaN, -1, 0, 2.5, 7])
    expect(writes[0].startsWith(`${POP_SEEN_COOKIE}=7;`)).toBe(true)
  })

  it('is a no-op without a document', () => {
    expect(() => markSeen([1])).not.toThrow()
  })
})
