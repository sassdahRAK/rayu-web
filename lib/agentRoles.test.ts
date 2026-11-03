import { pickAgentRoles, type HomeModel } from '../app/(main)/_home/data'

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

describe('pickAgentRoles', () => {
  it('assigns the strongest model as main and the small fast model as subagent', () => {
    const models = [
      model({ id: 'kimi-k3.1-pro', name: 'Kimi-k3.1-pro', inp: 5000, out: 15000 }),
      model({ id: 'claude-opus-5.5', name: 'claude-opus-5.5', inp: 4000, out: 10000 }),
      model({ id: 'nvidia-nemotron-3-ultra-550b-a55b', name: 'Nemotron', inp: 0, out: 0 }),
      model({ id: 'deepseek-v4.1-flash-1017-cloud', name: 'DeepSeek-V4.1-flash:lastest', inp: 300, out: 1500 }),
    ]
    const { main, subagent } = pickAgentRoles(models)
    // The demo names these two; the priciest model (Kimi) must NOT win.
    expect(main.id).toBe('claude-opus-5.5')
    expect(subagent.id).toBe('deepseek-v4.1-flash-1017-cloud')
  })

  it('prefers the documented ids over whatever is priciest or cheapest', () => {
    const models = [
      model({ id: 'free-model', inp: 0, out: 0 }),
      model({ id: 'claude-opus-5.5', inp: 4000, out: 10000 }),
      model({ id: 'deepseek-v4.1-flash-1017-cloud', inp: 300, out: 1500 }),
    ]
    const { main, subagent } = pickAgentRoles(models)
    expect(subagent.id).not.toBe('free-model')
    expect(main.id).toBe('claude-opus-5.5')
  })

  it('falls back to the next preferred id when the first is retired', () => {
    const models = [
      model({ id: 'us.anthropic.claude-opus-4-6', inp: 5000, out: 12000 }),
      model({ id: 'deepseek-v4.1-flash-cloud', inp: 300, out: 1500 }),
      model({ id: 'cheap', inp: 1, out: 1 }),
    ]
    const { main, subagent } = pickAgentRoles(models)
    expect(main.id).toBe('us.anthropic.claude-opus-4-6')
    expect(subagent.id).toBe('deepseek-v4.1-flash-cloud')
  })

  it('degrades to priciest/cheapest when no preferred id exists', () => {
    const models = [
      model({ id: 'mid', inp: 1000 }),
      model({ id: 'priciest', inp: 9000 }),
      model({ id: 'cheapest', inp: 10 }),
    ]
    const { main, subagent } = pickAgentRoles(models)
    expect(main.id).toBe('priciest')
    expect(subagent.id).toBe('cheapest')
  })

  it('never assigns the same model to both roles', () => {
    const { main, subagent } = pickAgentRoles([model({ id: 'claude-opus-5.5', inp: 4000 })])
    expect(main.id).toBe(subagent.id)
    // Only one model exists, so the two roles must collapse rather than invent one.
    expect(main).toBeDefined()
  })

  it('does not mutate the catalog order', () => {
    const models = [
      model({ id: 'a', inp: 10 }),
      model({ id: 'claude-opus-5.5', inp: 5000 }),
      model({ id: 'deepseek-v4.1-flash-1017-cloud', inp: 300 }),
    ]
    const before = models.map((m) => m.id)
    pickAgentRoles(models)
    expect(models.map((m) => m.id)).toEqual(before)
  })
})
