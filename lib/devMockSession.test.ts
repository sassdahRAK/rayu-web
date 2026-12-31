import { DEV_MOCK_SESSION, isDevMockSessionEnabled } from './devMockSession'

const originalEnv = process.env

function setMockEnv(overrides: Record<string, string | undefined> = {}): void {
  const next: Record<string, string | undefined> = {
    ...originalEnv,
    NODE_ENV: 'development',
    NEXT_PUBLIC_RAYU_MOCK: '1',
    NEXT_PUBLIC_RAYU_API_URL: '/api/dev-mock',
    NEXT_PUBLIC_RAYU_GATEWAY_URL: '/api/dev-mock',
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete next[key]
    else next[key] = value
  }
  process.env = next as NodeJS.ProcessEnv
}

beforeEach(() => {
  setMockEnv()
})

afterAll(() => {
  process.env = originalEnv
})

it('enables the preview session only for the exact dev mock opt-in', () => {
  expect(isDevMockSessionEnabled()).toBe(true)

  setMockEnv({ NODE_ENV: 'production' })
  expect(isDevMockSessionEnabled()).toBe(false)
  setMockEnv({ NODE_ENV: 'test' })
  expect(isDevMockSessionEnabled()).toBe(false)

  setMockEnv({ NEXT_PUBLIC_RAYU_MOCK: undefined })
  expect(isDevMockSessionEnabled()).toBe(false)
  setMockEnv({ NEXT_PUBLIC_RAYU_MOCK: '0' })
  expect(isDevMockSessionEnabled()).toBe(false)

  setMockEnv({ NEXT_PUBLIC_RAYU_API_URL: 'https://api.rayucode.com/api' })
  expect(isDevMockSessionEnabled()).toBe(false)

  setMockEnv({ NEXT_PUBLIC_RAYU_GATEWAY_URL: 'https://gateway.rayucode.com' })
  expect(isDevMockSessionEnabled()).toBe(false)
})

it('exposes the fixed mock customer identity', () => {
  expect(DEV_MOCK_SESSION.accessToken).toBe('mock-customer')
  expect(DEV_MOCK_SESSION.user).toMatchObject({
    id: 10001,
    displayName: 'Alex Morgan',
    email: 'alex@example.test',
  })
})
