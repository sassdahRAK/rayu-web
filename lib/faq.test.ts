import { faqEntries, faqMarkdown, faqPlainText, list } from './faq'
import { llmsFullText, llmsText } from './llmsText'
import { normalizePlan, type Plan } from './plans'
import type { PublicFacts } from './publicFacts'
import type { PublicHostedModel } from './publicModels'
import { getFaqSchema, getOrganizationSchema, getSoftwareApplicationSchema, getWebsiteSchema, serializeJsonLd } from './structured-data'

const plan = (code: string, name: string, tier: number, priceCents: number, credits: number | null, more: object = {}): Plan =>
  normalizePlan({
    code, name, tier, priceCents, availability: 'active', isTeamPlan: false,
    billingOptions: priceCents
      ? [
          { interval: 'monthly', intervalMonths: 1, priceCents, enabled: true },
          { interval: 'yearly', intervalMonths: 12, priceCents: priceCents * 10, enabled: true },
        ]
      : [],
    limits: { creditsPerPeriod: credits, features: { api_access: { enabled: priceCents > 0 } } },
    ...more,
  })!

const model = (id: string, name: string, contextWindow: number | null = 1_000_000): PublicHostedModel => ({
  id, name, description: null, updatedAt: '2026-12-27T00:00:00Z', pricingVersion: 1, contextWindow,
  creditChargePer1M: { input: 1500, output: 2500, cacheRead: 150, cacheWrite: 1500 },
  capabilities: { reasoning: true, image: true, tools: true },
})

const LIVE: PublicFacts = {
  plans: [
    plan('free', 'Starter', 0, 0, 12_000),
    plan('basic', 'Student', 1, 250, 40_000),
    plan('pro', 'Pro', 2, 799, 100_000),
    plan('team', 'Team', 6, 4000, 900_000, { isTeamPlan: true }),
    plan('enterprise', 'Enterprise', 100, 0, null, { contactSales: true }),
    plan('extra', 'Extra', 200, 1000, 300_000, { planKind: 'addon' }),
  ],
  payg: { enabled: true, creditsPerDollar: 19_000, minTopupCents: 100, description: null },
  models: [model('claude-x', 'Claude X'), model('gpt-y', 'GPT Y', 400_000), model('own-z', 'Own Z', null)],
}
const NOTHING: PublicFacts = { plans: null, payg: null, models: null }
const answer = (facts: PublicFacts, id: string) => faqPlainText(faqEntries(facts).find((entry) => entry.id === id)!)

describe('questions and answers', () => {
  it('takes prices, credits and models from the live lists', () => {
    expect(answer(LIVE, 'price')).toContain('There is a free plan with 12,000 credits a month. Plans for one person cost $2.50 or $7.99 a month. Team plans cost $40 a month')
    expect(answer(LIVE, 'price')).toContain('from $1: one dollar is 19,000 credits')
    expect(answer(LIVE, 'models')).toContain('Today 3 models, among them Claude and GPT. The largest can read 1 million tokens at once.')
    expect(answer(LIVE, 'compared-with-others')).toContain('like Claude and GPT, on one credit balance, from $2.50 a month.')
    expect(answer(LIVE, 'api')).toContain('API keys are part of every paid plan.')
  })

  it('names the plans with API keys if not all paid plans have them', () => {
    const plans = LIVE.plans!.map((one) => (one.code === 'basic' ? { ...one, limits: { creditsPerPeriod: 1 } } : one))
    expect(answer({ ...LIVE, plans }, 'api')).toContain('API keys are part of Pro and Team.')
  })

  it('has no price, number of credits or model count when they cannot be read', () => {
    for (const entry of faqEntries(NOTHING)) {
      expect(`${entry.id}: ${faqPlainText(entry)}`).not.toMatch(/\$\d|\d[\d,]* credits|Today \d/)
    }
    expect(answer(NOTHING, 'price')).toContain('There is a free plan')
    expect(answer(NOTHING, 'api')).toContain('See plans')
  })

  it('has a stable address for each question and starts with the answer', () => {
    const entries = faqEntries(LIVE)
    expect(new Set(entries.map(({ id }) => id)).size).toBe(entries.length)
    for (const { id, question, answer: [first] } of entries) {
      expect(id).toMatch(/^[a-z-]+$/)
      expect(question).toMatch(/\?$/)
      expect(first.length).toBeGreaterThan(20)
    }
  })

  it('writes an answer for people, for structured data and for other sites', () => {
    const install = faqEntries(LIVE).find(({ id }) => id === 'install')!
    expect(faqPlainText(install)).toContain('Terminal, macOS and Linux: curl -fsSL https://rayucode.com/install | bash')
    expect(faqPlainText(install)).not.toMatch(/`|\]\(/)
    expect(faqMarkdown(install)).toContain('[Install](https://rayucode.com/download)')
    expect(faqMarkdown(install)).not.toContain('](/')
    expect([list([]), list(['a']), list(['a', 'b']), list(['a', 'b', 'c'], 'or')]).toEqual(['', 'a', 'a and b', 'a, b or c'])
  })
})

describe('structured data', () => {
  it('describes one product with one name', () => {
    for (const schema of [getOrganizationSchema(), getWebsiteSchema(), getSoftwareApplicationSchema(LIVE.plans)]) {
      expect(schema).toMatchObject({ '@context': 'https://schema.org', name: 'RayuCode', alternateName: ['Rayu Code', 'Rayu'], url: 'https://rayucode.com' })
    }
  })

  it('offers the live plans that anyone can buy, and claims no ratings', () => {
    const schema = getSoftwareApplicationSchema(LIVE.plans)
    expect([schema.offers].flat().map(({ price }) => price)).toEqual(['0', '2.50', '7.99', '40.00', '10.00'])
    expect(schema).not.toHaveProperty('aggregateRating')
    expect(getSoftwareApplicationSchema(null).offers).toEqual({ '@type': 'Offer', price: '0', priceCurrency: 'USD' })
  })

  it('cannot end the script element that it is in', () => {
    const json = serializeJsonLd(getFaqSchema([{ question: 'a</script><script>?', text: 'b' }]))
    expect(json).not.toContain('<')
    expect(JSON.parse(json).mainEntity[0].name).toBe('a</script><script>?')
  })
})

describe('/llms.txt', () => {
  const docs = [{ slug: '02-quickstart', title: 'Quickstart', intro: 'From zero to the first task.', markdown: '# Quickstart\n\nText.\n' }]
  const today = new Date('2026-12-27T08:00:00Z')

  it('starts with the name and one sentence, and lists plans, models and docs', () => {
    const text = llmsText(LIVE, docs, today)
    expect(text).toMatch(/^# RayuCode\n\n> RayuCode is an AI coding agent/)
    expect(text).toContain('were current on 2026-12-27')
    expect(text).toContain('- Starter: free, 12,000 credits a month')
    expect(text).toContain('- Student: $2.50 a month or $25 a year, 40,000 credits a month')
    expect(text).toContain('- Pro: $7.99 a month or $79.90 a year')
    expect(text).toContain('- Team (for a team, shared credits): $40 a month or $400 a year')
    expect(text).toContain('- Enterprise: price on request')
    expect(text).toContain('- Extra (add-on): $10 a month')
    expect(text).toContain('- Claude X (`claude-x`): reads up to 1,000,000 tokens; 1,500 credits for 1M input tokens')
    expect(text).toContain('- Own Z (`own-z`): 1,500 credits')
    expect(text).toContain('- [Quickstart](https://rayucode.com/docs/02-quickstart): From zero to the first task.')
    expect(text).not.toMatch(/\]\(\/|undefined|null|NaN/)
  })

  it('points to the pages when the live lists or the docs are missing', () => {
    const text = llmsText(NOTHING, [], today)
    expect(text).toContain('See [plans](https://rayucode.com/plans).')
    expect(text).toContain('See [models](https://rayucode.com/models).')
    expect(text).toContain('- [Documentation](https://rayucode.com/docs)')
  })

  it('puts the live facts before the text of the docs, and says that they count', () => {
    const text = llmsFullText(LIVE, docs, today)
    expect(text.startsWith(llmsText(LIVE, docs, today).trimEnd())).toBe(true)
    expect(text).toContain('the lists above count.\n\n---\n\nSource: https://rayucode.com/docs/02-quickstart\n\n# Quickstart\n\nText.\n')
  })
})
