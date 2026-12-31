import { DEV_MOCK_SESSION, isDevMockSessionEnabled } from './devMockSession'

const originalEnv = process.env

const CLEANED_ENV_KEYS = [
  'VERCEL',
  'VERCEL_ENV',
  'VERCEL_GIT_COMMIT_REF',
  'RAYU_ISOLATED_DEMO_BUILD',
]

function setMockEnv(overrides: Record<string, string | undefined> = {}): void {
  const next: Record<string, string | undefined> = {
    ...originalEnv,
    NODE_ENV: 'development',
    NEXT_PUBLIC_RAYU_MOCK: '1',
    NEXT_PUBLIC_RAYU_API_URL: '/api/dev-mock',
    NEXT_PUBLIC_RAYU_GATEWAY_URL: '/api/dev-mock',
  }
  for (const key of CLEANED_ENV_KEYS) delete next[key]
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

it('enables the isolated Vercel preview build under production NODE_ENV', () => {
  setMockEnv({
    NODE_ENV: 'production',
    RAYU_ISOLATED_DEMO_BUILD: '1',
    VERCEL: '1',
    VERCEL_ENV: 'preview',
  })
  expect(isDevMockSessionEnabled()).toBe(true)
})

it('stays disabled on real production builds even with the public mock flag', () => {
  setMockEnv({ NODE_ENV: 'production' })
  expect(isDevMockSessionEnabled()).toBe(false)

  setMockEnv({
    NODE_ENV: 'production',
    VERCEL: '1',
    VERCEL_ENV: 'production',
    VERCEL_GIT_COMMIT_REF: 'mock-preview',
  })
  expect(isDevMockSessionEnabled()).toBe(false)
})

it('requires the compiled constant and both mock endpoints', () => {
  setMockEnv({ NODE_ENV: 'production', RAYU_ISOLATED_DEMO_BUILD: '1' })
  expect(isDevMockSessionEnabled()).toBe(true)

  setMockEnv({
    NODE_ENV: 'production',
    RAYU_ISOLATED_DEMO_BUILD: '1',
    NEXT_PUBLIC_RAYU_API_URL: 'https://api.rayucode.com/api',
  })
  expect(isDevMockSessionEnabled()).toBe(false)

  setMockEnv({
    NODE_ENV: 'production',
    RAYU_ISOLATED_DEMO_BUILD: '1',
    NEXT_PUBLIC_RAYU_GATEWAY_URL: 'https://gateway.rayucode.com',
  })
  expect(isDevMockSessionEnabled()).toBe(false)

  setMockEnv({ NODE_ENV: 'production', RAYU_ISOLATED_DEMO_BUILD: '0' })
  expect(isDevMockSessionEnabled()).toBe(false)
})

it('fails closed when the isolated preview is promoted to production', () => {
  setMockEnv({
    NODE_ENV: 'production',
    RAYU_ISOLATED_DEMO_BUILD: '1',
    VERCEL: '1',
    VERCEL_ENV: 'production',
  })
  expect(isDevMockSessionEnabled()).toBe(false)
})

it('exposes the fixed mock customer identity', () => {
  expect(DEV_MOCK_SESSION.accessToken).toBe('mock-customer')
  expect(DEV_MOCK_SESSION.user).toMatchObject({
    id: 10001,
    displayName: 'Alex Morgan (Demo)',
    email: 'alex@example.test',
  })
})
