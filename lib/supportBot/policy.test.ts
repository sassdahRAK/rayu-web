import fs from 'node:fs'
import path from 'node:path'
import {
  LOCAL_PAYMENT_TERMS_EFFECTIVE_DATE,
  LOCAL_PAYMENT_TERMS_PATH,
  LOCAL_PAYMENT_TERMS_SECTIONS,
  LOCAL_PAYMENT_TERMS_TITLE,
  LOCAL_PAYMENT_TERMS_VERSION,
} from '@/lib/terms'
import { setDocsSourceForTests } from '@/lib/docsSource'
import { retrieveDocs } from './docs'

const LOCAL_POLICY_DOC = path.join(process.cwd(), '..', 'RayuCode-Docs', '21-policies.md')
const REMOTE_POLICY_URL = 'https://raw.githubusercontent.com/Rayu-Code/RayuCode-Docs/main/21-policies.md'

async function loadCanonicalPolicyDoc(): Promise<string | null> {
  if (fs.existsSync(LOCAL_POLICY_DOC)) {
    return fs.readFileSync(LOCAL_POLICY_DOC, 'utf8')
  }
  try {
    const res = await fetch(REMOTE_POLICY_URL, {
      headers: { 'User-Agent': 'rayu-web-policy-test' },
      signal: AbortSignal.timeout(8_000),
    })
    if (res.ok) {
      return await res.text()
    }
    if (process.env.DOCS_OFFLINE !== '1') {
      throw new Error(`Failed to fetch ${REMOTE_POLICY_URL}: HTTP ${res.status}`)
    }
  } catch (err) {
    if (process.env.DOCS_OFFLINE !== '1') {
      throw err
    }
  }
  return null
}

/**
 * Drift guard for the support bot's policy knowledge against canonical
 * `Rayu-Code/RayuCode-Docs/21-policies.md`.
 */
describe('support bot policy corpus', () => {
  let doc: string | null = null

  beforeAll(async () => {
    doc = await loadCanonicalPolicyDoc()
    if (doc) {
      setDocsSourceForTests({
        files: new Map([['21-policies', doc]]),
        readme: null,
        changelog: null,
        manifest: undefined,
        fetchedAt: Date.now(),
      })
    }
  })

  afterAll(() => {
    setDocsSourceForTests(null)
  })

  it('matches the published terms version and effective date', () => {
    if (!doc) return
    expect(doc).toContain(LOCAL_PAYMENT_TERMS_VERSION)
    expect(doc).toContain(LOCAL_PAYMENT_TERMS_EFFECTIVE_DATE)
  })

  it('points at the binding terms page', () => {
    if (!doc) return
    expect(doc).toContain(LOCAL_PAYMENT_TERMS_TITLE)
    expect(doc).toContain(LOCAL_PAYMENT_TERMS_PATH)
  })

  it('covers every section of the terms page', () => {
    if (!doc) return
    for (const section of LOCAL_PAYMENT_TERMS_SECTIONS) {
      expect(doc).toContain(section)
    }
  })

  it('is retrievable for refund and cancellation questions', async () => {
    if (!doc) return
    const chunks = await retrieveDocs('what is the refund and cancellation policy?')
    expect(chunks.some((chunk) => chunk.slug === '21-policies')).toBe(true)
  })

  it('does not invent a fixed refund window', () => {
    if (!doc) return
    expect(doc.toLowerCase()).not.toMatch(/\b(7|14|30)[- ]day refund/)
  })
})
