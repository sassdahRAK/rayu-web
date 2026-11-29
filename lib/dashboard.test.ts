import { isPremiumPlan, overviewPhase } from './dashboard'

/**
 * The paid/free label is a property of the PLAN, never of the credit balance.
 * The Free plan grants a monthly credit allowance (the backend's free-plan
 * monthly renewal), so a rule keyed on "has credits" mislabelled every Free
 * user as "Paid plan" on the dashboard.
 */
describe('isPremiumPlan', () => {
  it('never labels the Free plan as paid, even though Free grants credits', () => {
    expect(isPremiumPlan('free')).toBe(false)
  })

  it('labels every paid personal tier as paid', () => {
    for (const code of ['basic', 'pro', 'pro_plus', 'max']) {
      expect(isPremiumPlan(code)).toBe(true)
    }
  })

  it('labels every team tier as paid', () => {
    for (const code of ['team', 'team_plus', 'team_max']) {
      expect(isPremiumPlan(code)).toBe(true)
    }
  })

  it('labels enterprise as paid even though it sits outside the ladder', () => {
    expect(isPremiumPlan('enterprise')).toBe(true)
  })

  it('treats an absent plan code as not paid', () => {
    expect(isPremiumPlan(null)).toBe(false)
    expect(isPremiumPlan(undefined)).toBe(false)
    expect(isPremiumPlan('')).toBe(false)
  })

  it('treats an unknown (admin-created) plan code as paid, never as the free tier', () => {
    expect(isPremiumPlan('custom_paid_tier')).toBe(true)
  })
})

/**
 * The overview's five reads are independent and each swallows its own failure,
 * so "still loading" and "everything failed" are both sets of nulls. Rendering
 * four `None` KPIs in either state is the bug these cases pin down.
 */
describe('overviewPhase', () => {
  const allNull = [null, null, null, null, null]

  it('is loading until the first batch settles, even with no data yet', () => {
    expect(overviewPhase({ settled: false, results: allNull })).toBe('loading')
  })

  it('is loading while the batch is still in flight, whatever previous data exists', () => {
    // A retry must not drop back to a phase the page renders as empty stats.
    expect(overviewPhase({ settled: false, results: [{ plan: 'pro' }, null] })).toBe('loading')
  })

  it('is failed when the settled batch produced nothing at all', () => {
    expect(overviewPhase({ settled: true, results: allNull })).toBe('failed')
  })

  it('is failed when the settled batch is empty of reads', () => {
    expect(overviewPhase({ settled: true, results: [] })).toBe('failed')
  })

  it('is ready when every read succeeded', () => {
    expect(overviewPhase({ settled: true, results: [{}, {}, {}, {}, []] })).toBe('ready')
  })

  it('is ready on a PARTIAL failure, so only the failed section hides', () => {
    expect(overviewPhase({ settled: true, results: [null, { subscription: {} }, null, null, null] })).toBe(
      'ready',
    )
  })

  it('counts an empty activity array as data, not as a failure', () => {
    // A brand-new account legitimately has zero ledger rows.
    expect(overviewPhase({ settled: true, results: [null, null, null, null, []] })).toBe('ready')
  })
})
