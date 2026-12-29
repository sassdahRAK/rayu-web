/**
 * Whole-cluster splitting for the focus lens.
 *
 * Khmer dependent vowels and coeng subscripts must never be split off as their
 * own lens step, so Khmer clusters are built explicitly: a base character
 * keeps every following combining mark, and a coeng (U+17D2) pulls the next
 * consonant into the same cluster. Latin falls back to Intl.Segmenter when the
 * browser has it, then to code points.
 */
export function clusterText(text: string, lang: 'en' | 'km' | string): string[] {
  if (!text) return []
  if (lang === 'km') return clusterKhmer(text)
  return clusterLatin(text)
}

function clusterLatin(text: string): string[] {
  const Segmenter = (
    Intl as unknown as {
      Segmenter?: new (
        locale?: string,
        options?: { granularity: 'grapheme' },
      ) => { segment(input: string): Iterable<{ segment: string }> }
    }
  ).Segmenter
  if (Segmenter) {
    try {
      const out: string[] = []
      for (const part of new Segmenter('en', { granularity: 'grapheme' }).segment(text)) {
        out.push(part.segment)
      }
      return out
    } catch {
      /* fall through to code points */
    }
  }
  return Array.from(text)
}

const KHMER_COENG = 0x17d2
const JOINERS = new Set(['\u200c', '\u200d'])
const COMBINING = /\p{M}/u

function clusterKhmer(text: string): string[] {
  const out: string[] = []
  let current = ''
  let afterCoeng = false
  for (const ch of Array.from(text)) {
    const code = ch.codePointAt(0) ?? 0
    if (!current) {
      current = ch
      afterCoeng = code === KHMER_COENG
      continue
    }
    if (afterCoeng || COMBINING.test(ch) || JOINERS.has(ch)) {
      current += ch
      afterCoeng = code === KHMER_COENG
      continue
    }
    out.push(current)
    current = ch
    afterCoeng = code === KHMER_COENG
  }
  if (current) out.push(current)
  return out
}

export type SpecimenOrder = { li: number; ci: number }

export function buildSpecimen(text: string, lang: 'en' | 'km' | string) {
  const lines = text.split('\n').map((line) => clusterText(line, lang))
  const order: SpecimenOrder[] = []
  lines.forEach((clusters, li) => {
    clusters.forEach((cluster, ci) => {
      if (cluster.trim() !== '') order.push({ li, ci })
    })
  })
  return { lines, order }
}
