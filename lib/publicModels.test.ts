import { parsePublicModelCatalog } from './publicModels'

const MODEL = {
  id: 'rayu-code-1',
  name: 'Rayu Code One',
  description: 'Credit-aware coding model.',
  updatedAt: '2026-09-14T00:00:00.000Z',
  creditChargePer1M: { input: 100, output: 500, cacheRead: 10, cacheWrite: 125 },
  pricingVersion: 2,
  contextWindow: 200_000,
  capabilities: { reasoning: true, image: false, tools: true },
}

describe('public model catalog contract', () => {
  test('preserves backend order without adding provider metadata', () => {
    const result = parsePublicModelCatalog({ models: [MODEL, { ...MODEL, id: 'rayu-code-2' }] })
    expect(result.models.map((model) => model.id)).toEqual(['rayu-code-1', 'rayu-code-2'])
    expect(result.models[0]).not.toHaveProperty('provider')
  })

  test('rejects incomplete credit pricing instead of rendering misleading data', () => {
    expect(() => parsePublicModelCatalog({
      models: [{ ...MODEL, creditChargePer1M: { input: 100, output: 500 } }],
    })).toThrow('Invalid model catalog entry')
  })

  test('accepts a null description and context window', () => {
    const result = parsePublicModelCatalog({
      models: [{ ...MODEL, description: null, contextWindow: null }],
    })
    expect(result.models[0]?.description).toBeNull()
    expect(result.models[0]?.contextWindow).toBeNull()
  })
})
