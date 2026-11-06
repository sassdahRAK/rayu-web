import fs from 'node:fs'
import path from 'node:path'
import {
  LOCAL_PAYMENT_TERMS_EFFECTIVE_DATE,
  LOCAL_PAYMENT_TERMS_PATH,
  LOCAL_PAYMENT_TERMS_SECTIONS,
  LOCAL_PAYMENT_TERMS_TITLE,
  LOCAL_PAYMENT_TERMS_VERSION,
} from '@/lib/terms'
import { retrieveDocs } from './docs'

const POLICY_DOC = path.join(process.cwd(), 'public', 'docs', '21-policies.md')

/**
 * Drift guard for the support bot's policy knowledge.
 *
 * `public/docs/21-policies.md` is part of the retrieval corpus, but it is
 * hand-written. These tests fail when the published terms constants or section
 * list change without the bot doc being updated, so the assistant cannot quote
 * an old version or miss a policy section.
 */
describe('support bot policy corpus', () => {
  const doc = fs.readFileSync(POLICY_DOC, 'utf8')

  it('matches the published terms version and effective date', () => {
    expect(doc).toContain(LOCAL_PAYMENT_TERMS_VERSION)
    expect(doc).toContain(LOCAL_PAYMENT_TERMS_EFFECTIVE_DATE)
  })

  it('points at the binding terms page', () => {
    expect(doc).toContain(LOCAL_PAYMENT_TERMS_TITLE)
    expect(doc).toContain(LOCAL_PAYMENT_TERMS_PATH)
  })

  it('covers every section of the terms page', () => {
    for (const section of LOCAL_PAYMENT_TERMS_SECTIONS) {
      expect(doc).toContain(section)
    }
  })

  it('is retrievable for refund and cancellation questions', () => {
    const chunks = retrieveDocs('what is the refund and cancellation policy?')
    expect(chunks.some((chunk) => chunk.slug === '21-policies')).toBe(true)
  })

  it('does not invent a fixed refund window', () => {
    expect(doc.toLowerCase()).not.toMatch(/\b(7|14|30)[- ]day refund/)
  })
})
