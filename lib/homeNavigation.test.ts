jest.mock('next-auth/react', () => ({ signOut: jest.fn() }))

import { DASHBOARD_PATH, HOME_PATH, homeLink } from './homeNavigation'

describe('home navigation', () => {
  it('uses the canonical homepage URL for every logo link', () => {
    expect(homeLink()).toBe(HOME_PATH)
    expect(homeLink()).toBe('/')
    expect(homeLink()).not.toContain('stay')
    expect(HOME_PATH).toBe('/')
    expect(DASHBOARD_PATH).toBe('/dashboard')
  })
})
