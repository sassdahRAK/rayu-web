jest.mock('./publicModels', () => ({ fetchPublicModelCatalogCached: jest.fn() }))

import { fetchPublicPlansCached, loadPublicFacts, loadPublicPlans } from './publicFacts'
import { fetchPublicModelCatalogCached } from './publicModels'

const models = fetchPublicModelCatalogCached as jest.MockedFunction<typeof fetchPublicModelCatalogCached>
const PLANS = [
  { code: 'pro', name: 'Pro', tier: 2, priceCents: 500, availability: 'active' },
  { code: 'free', name: 'Free', tier: 0, priceCents: 0, availability: 'active' },
  { code: 'later', name: 'Later', tier: 3, priceCents: 900, availability: 'coming_soon' },
  { code: 'ours', name: 'Ours', tier: 4, priceCents: 100, availability: 'active', visibility: 'private' },
  { name: 'broken' },
]
const PAYG = { enabled: true, creditsPerDollar: 19_000, minTopupCents: 100, description: null, addonDescription: null }

const answer = (body: unknown, ok = true) => ({ ok, json: async () => body }) as Response
const originalFetch = global.fetch
const originalEnv = process.env

/** Answers by the end of the address. What is not listed fails. */
function backend(answers: Record<string, () => Response>) {
  global.fetch = (async (url: string) => {
    const path = Object.keys(answers).find((end) => String(url).endsWith(end))
    if (!path) throw new Error('unreachable')
    return answers[path]()
  }) as typeof fetch
}

beforeEach(() => {
  process.env = { ...originalEnv }
  models.mockReset()
  models.mockResolvedValue({ models: [{ id: 'm' }] } as never)
})
afterAll(() => {
  global.fetch = originalFetch
  process.env = originalEnv
})

it('has the plans that everyone can buy, in order, and what a dollar buys', async () => {
  backend({ '/plans': () => answer(PLANS), '/plans/payg': () => answer(PAYG) })
  const facts = await loadPublicFacts()
  expect(facts.plans?.map(({ code }) => code)).toEqual(['free', 'pro'])
  expect(facts.payg?.creditsPerDollar).toBe(19_000)
  expect(facts.models).toHaveLength(1)
})

const PROBLEMS: [string, Record<string, () => Response>][] = [
  ['cannot be reached', {}],
  ['answers with an error', { '/plans': () => answer({}, false) }],
  ['answers with something else', { '/plans': () => answer({ message: 'x' }) }],
  ['has no plans', { '/plans': () => answer([]) }],
]
for (const [problem, answers] of PROBLEMS) {
  describe(`when the backend ${problem}`, () => {
    beforeEach(() => backend(answers))

    it('keeps the last good page on the live server', async () => {
      Object.assign(process.env, { NODE_ENV: 'production', NEXT_PHASE: 'phase-production-server' })
      await expect(loadPublicFacts()).rejects.toThrow('The live plans cannot be read right now.')
      await expect(loadPublicPlans()).rejects.toThrow('The live plans cannot be read right now.')
      // The home page also works without them.
      await expect(fetchPublicPlansCached()).resolves.toBeNull()
    })

    it('goes on without them in the build and on a local server', async () => {
      for (const env of [{ NODE_ENV: 'production', NEXT_PHASE: 'phase-production-build' }, { NODE_ENV: 'development' }]) {
        Object.assign(process.env, env)
        await expect(loadPublicPlans()).resolves.toBeNull()
        await expect(loadPublicFacts()).resolves.toMatchObject({ plans: null, payg: null })
      }
    })
  })
}

it('keeps the last good page without a list of models, too', async () => {
  backend({ '/plans': () => answer(PLANS) })
  Object.assign(process.env, { NODE_ENV: 'production', NEXT_PHASE: 'phase-production-server' })
  models.mockRejectedValue(new Error('down'))
  await expect(loadPublicFacts()).rejects.toThrow('The live models cannot be read right now.')
})
