import { isPremiumPlan } from './dashboard'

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
