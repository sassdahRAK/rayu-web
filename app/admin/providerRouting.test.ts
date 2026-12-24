import {
  buildAddProviderKeyPayload,
  buildUpdateProviderKeyPayload,
  createModel,
  MAX_KEY_CONCURRENCY,
  parseMaxConcurrencyInput,
  patchModel,
} from './modelApi'
import { blankModel } from './modelRoutes'

function mockFetch() {
  const calls: Array<{ path: string; method: string; body: Record<string, unknown> }> = []
  const fn = async (path: string, init?: RequestInit) => {
    calls.push({
      path,
      method: init?.method ?? 'GET',
      body: init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {},
    })
    return new Response(JSON.stringify({ ok: true }), { status: 200 })
  }
  return { fn, calls }
}

describe('Provider Fusion and upstream key concurrency serializers', () => {
  test('blankModel defaults providerFusion to false and modelApi serializes it explicitly', async () => {
    const { fn, calls } = mockFetch()
    const base = blankModel()
    expect(base.providerFusion).toBe(false)

    await createModel(fn, 7, {
      ...base,
      code: 'test-model',
      routes: [
        {
          id: 0,
          providerId: 7,
          upstreamModelId: 'upstream-a',
          inputCostMicroCentsPer1M: null,
          outputCostMicroCentsPer1M: null,
          cacheReadCostMicroCentsPer1M: null,
          cacheWriteCostMicroCentsPer1M: null,
          inputCreditsPer1M: null,
          outputCreditsPer1M: null,
          cacheReadCreditsPer1M: null,
          cacheWriteCreditsPer1M: null,
          priority: 1,
          enabled: true,
        },
      ],
    })
    expect(calls[0]!.body.providerFusion).toBe(false)

    await patchModel(
      fn,
      'test-model',
      {
        ...base,
        providerFusion: true,
        routes: [
          {
            id: 1,
            providerId: 7,
            upstreamModelId: 'upstream-a',
            inputCostMicroCentsPer1M: null,
            outputCostMicroCentsPer1M: null,
            cacheReadCostMicroCentsPer1M: null,
            cacheWriteCostMicroCentsPer1M: null,
            inputCreditsPer1M: null,
            outputCreditsPer1M: null,
            cacheReadCreditsPer1M: null,
            cacheWriteCreditsPer1M: null,
            priority: 1,
            enabled: true,
          },
        ],
      },
      true,
    )
    expect(calls[1]!.body.providerFusion).toBe(true)

    await patchModel(
      fn,
      'test-model',
      {
        ...base,
        providerFusion: undefined,
        routes: [
          {
            id: 1,
            providerId: 7,
            upstreamModelId: 'upstream-a',
            inputCostMicroCentsPer1M: null,
            outputCostMicroCentsPer1M: null,
            cacheReadCostMicroCentsPer1M: null,
            cacheWriteCostMicroCentsPer1M: null,
            inputCreditsPer1M: null,
            outputCreditsPer1M: null,
            cacheReadCreditsPer1M: null,
            cacheWriteCreditsPer1M: null,
            priority: 1,
            enabled: true,
          },
        ],
      },
      true,
    )
    expect(calls[2]!.body).not.toHaveProperty('providerFusion')
  })

  test('parseMaxConcurrencyInput accepts blank (null) and positive integers, rejects invalid and badInput', () => {
    expect(parseMaxConcurrencyInput('')).toEqual({ ok: true, value: null })
    expect(parseMaxConcurrencyInput('   ')).toEqual({ ok: true, value: null })
    expect(parseMaxConcurrencyInput('1')).toEqual({ ok: true, value: 1 })
    expect(parseMaxConcurrencyInput(' 24 ')).toEqual({ ok: true, value: 24 })
    expect(parseMaxConcurrencyInput(String(MAX_KEY_CONCURRENCY))).toEqual({
      ok: true,
      value: MAX_KEY_CONCURRENCY,
    })

    // HTML <input type="number"> reports value === "" with validity.badInput === true
    // for malformed text like "1e", "--", or "abc". Must NOT be treated as blank/clear.
    expect(parseMaxConcurrencyInput('', true).ok).toBe(false)
    expect(parseMaxConcurrencyInput('12', true).ok).toBe(false)

    for (const bad of ['0', '-1', '1.5', '1e2', 'abc', String(MAX_KEY_CONCURRENCY + 1)]) {
      expect(parseMaxConcurrencyInput(bad).ok).toBe(false)
    }
  })

  test('provider key payloads serialize null to clear, retain when omitted, and include positive ints', () => {
    expect(buildAddProviderKeyPayload({ key: 'sk-12345678', maxConcurrency: null })).toEqual({
      key: 'sk-12345678',
      label: undefined,
      maxConcurrency: null,
    })
    expect(
      buildAddProviderKeyPayload({ key: 'sk-12345678', label: ' primary ', maxConcurrency: 8 }),
    ).toEqual({
      key: 'sk-12345678',
      label: 'primary',
      maxConcurrency: 8,
    })

    expect(buildUpdateProviderKeyPayload({ enabled: false })).toEqual({ enabled: false })
    expect(buildUpdateProviderKeyPayload({ maxConcurrency: null })).toEqual({ maxConcurrency: null })
    expect(buildUpdateProviderKeyPayload({ maxConcurrency: 12 })).toEqual({ maxConcurrency: 12 })
  })
})
