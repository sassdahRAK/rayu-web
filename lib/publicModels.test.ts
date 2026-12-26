import { autoCompactTokens, parsePublicModelCatalog } from './publicModels'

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

  test('accepts optional maxInputTokens and maxOutputTokens', () => {
    const result = parsePublicModelCatalog({
      models: [
        { ...MODEL, maxInputTokens: 180_000, maxOutputTokens: 64_000 },
        { ...MODEL, id: 'rayu-code-2', maxInputTokens: null, maxOutputTokens: null },
      ],
    })
    expect(result.models[0]?.maxInputTokens).toBe(180_000)
    expect(result.models[0]?.maxOutputTokens).toBe(64_000)
    expect(result.models[1]?.maxInputTokens).toBeNull()
    expect(result.models[1]?.maxOutputTokens).toBeNull()

    expect(() =>
      parsePublicModelCatalog({
        models: [{ ...MODEL, maxOutputTokens: '64000' }],
      }),
    ).toThrow('Invalid model catalog entry')
  })

  test('drops a model the payload marks disabled, keeping backend order', () => {
    const result = parsePublicModelCatalog({
      models: [
        { ...MODEL, id: 'a', enabled: true },
        { ...MODEL, id: 'b', enabled: false },
        { ...MODEL, id: 'c', status: 'disabled' },
        { ...MODEL, id: 'd' }, // older payload: no flag = listed
        { ...MODEL, id: 'e', available: false },
      ],
    })
    expect(result.models.map((model) => model.id)).toEqual(['a', 'd'])
  })

  test('an all-disabled catalog is empty, not an error', () => {
    const result = parsePublicModelCatalog({
      models: [{ ...MODEL, enabled: false }],
    })
    expect(result.models).toEqual([])
  })

  test('a malformed entry still throws even next to a disabled one', () => {
    expect(() => parsePublicModelCatalog({
      models: [
        { ...MODEL, enabled: false },
        { ...MODEL, creditChargePer1M: { input: 100 } },
      ],
    })).toThrow('Invalid model catalog entry')
  })

  test('accepts optional integer discountPercent 0..100 and zero effective credit rates', () => {
    const result = parsePublicModelCatalog({
      models: [
        { ...MODEL, id: 'missing-discount' },
        { ...MODEL, id: 'zero-discount', discountPercent: 0 },
        { ...MODEL, id: 'partial-discount', discountPercent: 20, creditChargePer1M: { input: 80, output: 400, cacheRead: 8, cacheWrite: 100 } },
        { ...MODEL, id: 'free-model', discountPercent: 100, creditChargePer1M: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } },
      ],
    })
    expect(result.models.map((m) => m.id)).toEqual([
      'missing-discount',
      'zero-discount',
      'partial-discount',
      'free-model',
    ])
    expect(result.models[0]?.discountPercent).toBeUndefined()
    expect(result.models[1]?.discountPercent).toBe(0)
    expect(result.models[2]?.discountPercent).toBe(20)
    expect(result.models[2]?.creditChargePer1M.input).toBe(80)
    expect(result.models[3]?.discountPercent).toBe(100)
    expect(result.models[3]?.creditChargePer1M).toEqual({ input: 0, output: 0, cacheRead: 0, cacheWrite: 0 })

    for (const bad of [-1, 101, 12.5, '20']) {
      expect(() =>
        parsePublicModelCatalog({ models: [{ ...MODEL, discountPercent: bad }] }),
      ).toThrow('Invalid model catalog entry')
    }
  })
})

describe('the size at which Rayu compacts a chat by itself', () => {
  const size = (contextWindow: number | null, priceStepTokens?: number | null, maxInputTokens?: number) =>
    autoCompactTokens({ contextWindow, maxInputTokens, priceStepTokens })

  test('is what the CLI shows with /autocompact', () => {
    expect(size(1_000_000, null)).toBe(400_000)
    expect(size(256_000, null)).toBe(204_800)
    expect(size(200_000, null)).toBe(160_000)
    expect(size(128_000, null)).toBe(102_400)
    // GPT-6.3 Astra, Claude Haiku 5.5, MiniMax M3.
    expect(size(1_000_000, 272_000)).toBe(245_000)
    expect(size(1_000_000, 100_000)).toBe(90_000)
    expect(size(1_000_000, 512_000)).toBe(400_000)
    // The window ends before the model costs more.
    expect(size(1_000_000, 272_000, 272_000)).toBe(217_600)
    expect(size(1_000_000, 2_000_000)).toBe(400_000)
  })

  test('is not shown while the backend does not say from when on the model costs more', () => {
    expect(size(1_000_000)).toBeNull()
    expect(size(null, null)).toBeNull()
  })

  test('comes from a number in the catalog, or from null', () => {
    const parse = (priceStepTokens: unknown) => parsePublicModelCatalog({ models: [{ ...MODEL, priceStepTokens }] })
    expect(parse(272_000).models[0]?.priceStepTokens).toBe(272_000)
    expect(parse(null).models[0]?.priceStepTokens).toBeNull()
    expect(() => parse('272K')).toThrow('Invalid model catalog entry')
  })
})
