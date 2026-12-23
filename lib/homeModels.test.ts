import {
  arrangeModels,
  filterModels,
  sortModels,
  type HomeModel,
  type ModelFilter,
} from '../app/(main)/_home/data'

/** A model with sensible defaults; each test overrides only what it asserts. */
function model(over: Partial<HomeModel> & { id: string }): HomeModel {
  return {
    name: over.id,
    inp: 1000,
    out: 1000,
    read: 100,
    ctx: 128_000,
    image: false,
    tools: true,
    reasoning: true,
    ...over,
  }
}

const JOB = { i: 1_000_000, o: 0 }

describe('filterModels', () => {
  const models = [
    model({ id: 'both', tools: true, image: true }),
    model({ id: 'tools-only', tools: true, image: false }),
    model({ id: 'vision-only', tools: false, image: true }),
    model({ id: 'neither', tools: false, image: false, reasoning: false }),
  ]

  it('returns everything, in order, when no chip is active', () => {
    expect(filterModels(models, []).map((m) => m.id)).toEqual([
      'both',
      'tools-only',
      'vision-only',
      'neither',
    ])
  })

  it('keeps only models that have the capability', () => {
    expect(filterModels(models, ['tools']).map((m) => m.id)).toEqual(['both', 'tools-only'])
    expect(filterModels(models, ['vision']).map((m) => m.id)).toEqual(['both', 'vision-only'])
    expect(filterModels(models, ['reasoning']).map((m) => m.id)).toEqual([
      'both',
      'tools-only',
      'vision-only',
    ])
  })

  it('ANDs multiple chips instead of taking the union', () => {
    // "Tools" + "Vision" must leave models with BOTH, not three models.
    expect(filterModels(models, ['tools', 'vision']).map((m) => m.id)).toEqual(['both'])
  })

  it('can return an empty list, which the UI renders as a clear-filters state', () => {
    const none: ModelFilter[] = ['tools', 'vision', 'reasoning']
    expect(filterModels([model({ id: 'x', tools: false, image: false, reasoning: false })], none)).toEqual([])
  })

  it('never mutates the input array', () => {
    const before = models.map((m) => m.id)
    filterModels(models, ['tools'])
    expect(models.map((m) => m.id)).toEqual(before)
  })
})

describe('sortModels', () => {
  const models = [
    model({ id: 'pricy', inp: 5000 }),
    model({ id: 'cheap', inp: 100 }),
    model({ id: 'middle', inp: 1000 }),
  ]

  it('preserves the catalog order by default', () => {
    expect(sortModels(models, 'catalog', JOB).map((m) => m.id)).toEqual(['pricy', 'cheap', 'middle'])
  })

  it('sorts by the credits of the SELECTED job, ascending', () => {
    expect(sortModels(models, 'credits-asc', JOB).map((m) => m.id)).toEqual(['cheap', 'middle', 'pricy'])
  })

  it('sorts by the credits of the SELECTED job, descending', () => {
    expect(sortModels(models, 'credits-desc', JOB).map((m) => m.id)).toEqual(['pricy', 'middle', 'cheap'])
  })

  it('prices the actual token mix, not the 1M-token rate', () => {
    // Output-heavy models lose when a job is mostly output.
    const a = model({ id: 'in-heavy', inp: 100, out: 10_000 })
    const b = model({ id: 'out-heavy', inp: 1000, out: 100 })
    expect(sortModels([a, b], 'credits-asc', { i: 1_000_000, o: 0 }).map((m) => m.id)).toEqual([
      'in-heavy',
      'out-heavy',
    ])
    expect(sortModels([a, b], 'credits-asc', { i: 0, o: 1_000_000 }).map((m) => m.id)).toEqual([
      'out-heavy',
      'in-heavy',
    ])
  })

  it('sorts by context window, treating an unset window as zero', () => {
    const list = [
      model({ id: 'small', ctx: 128_000 }),
      model({ id: 'big', ctx: 1_000_000 }),
      model({ id: 'unset', ctx: null }),
    ]
    expect(sortModels(list, 'context', JOB).map((m) => m.id)).toEqual(['big', 'small', 'unset'])
  })

  it('breaks price ties by name so rows cannot swap between renders', () => {
    const list = [model({ id: 'b-model', name: 'B', inp: 500 }), model({ id: 'a-model', name: 'A', inp: 500 })]
    // The tie-break is by NAME in both directions, so a price tie renders in the
    // same order whichever way the credits are sorted.
    expect(sortModels(list, 'credits-asc', JOB).map((m) => m.id)).toEqual(['a-model', 'b-model'])
    expect(sortModels(list, 'credits-desc', JOB).map((m) => m.id)).toEqual(['a-model', 'b-model'])
    // The input is untouched either way.
    expect(list.map((m) => m.id)).toEqual(['b-model', 'a-model'])
  })
})

describe('arrangeModels', () => {
  const models = [
    model({ id: 'fast-cheap', inp: 100, tools: true }),
    model({ id: 'slow-expensive', inp: 5000, tools: false }),
    model({ id: 'fast-expensive', inp: 4000, tools: true }),
  ]

  it('filters first, then sorts the survivors', () => {
    expect(arrangeModels(models, ['tools'], 'credits-desc', JOB).map((m) => m.id)).toEqual([
      'fast-expensive',
      'fast-cheap',
    ])
  })

  it('is the identity with no filters and the default sort', () => {
    expect(arrangeModels(models, [], 'catalog', JOB).map((m) => m.id)).toEqual(models.map((m) => m.id))
  })

  it('keeps 100% discounted zero-rate models and sorts them cheapest cleanly', () => {
    const withFree = [
      model({ id: 'paid', inp: 1000, out: 1000 }),
      model({ id: 'free-a', inp: 0, out: 0, read: 0, discountPercent: 100 }),
      model({ id: 'free-b', inp: 0, out: 0, read: 0, discountPercent: 100 }),
    ]
    expect(arrangeModels(withFree, [], 'credits-asc', JOB).map((m) => m.id)).toEqual([
      'free-a',
      'free-b',
      'paid',
    ])
    expect(arrangeModels(withFree, [], 'credits-desc', JOB).map((m) => m.id)).toEqual([
      'paid',
      'free-a',
      'free-b',
    ])
  })
})
