jest.mock('next-auth/react', () => ({
  useSession: jest.fn(),
  signOut: jest.fn(),
}))

import { DEV_MOCK_SESSION } from './devMockSession'
import {
  getFreshStoredSession,
  persistRayuSession,
  RAYU_SESSION_KEY,
  type RayuSession,
} from './useRayuToken'

const globals = globalThis as unknown as {
  window?: unknown
  localStorage?: unknown
}

const originalEnv = process.env
const originalWindow = globals.window
const originalLocalStorage = globals.localStorage

afterEach(() => {
  process.env = originalEnv
  if (originalWindow === undefined) delete globals.window
  else globals.window = originalWindow
  if (originalLocalStorage === undefined) delete globals.localStorage
  else globals.localStorage = originalLocalStorage
})

it('never reads or writes stored credentials while the mock session is enabled', async () => {
  const touched: string[] = []
  process.env = {
    ...originalEnv,
    NODE_ENV: 'development',
    NEXT_PUBLIC_RAYU_MOCK: '1',
    NEXT_PUBLIC_RAYU_API_URL: '/api/dev-mock',
    NEXT_PUBLIC_RAYU_GATEWAY_URL: '/api/dev-mock',
  }
  globals.window = {}
  globals.localStorage = {
    getItem: (key: string) => {
      touched.push(`get:${key}`)
      throw new Error('mock session read localStorage')
    },
    setItem: (key: string) => {
      touched.push(`set:${key}`)
      throw new Error('mock session wrote localStorage')
    },
    removeItem: (key: string) => {
      touched.push(`remove:${key}`)
      throw new Error('mock session cleared localStorage')
    },
  }

  await expect(getFreshStoredSession()).resolves.toBe(DEV_MOCK_SESSION)
  expect(() => persistRayuSession({ ...DEV_MOCK_SESSION, referralClaimable: true })).not.toThrow()
  expect(touched).toEqual([])
})

it('keeps persisting real sessions when the mock session is disabled', () => {
  const items = new Map<string, string>()
  process.env = {
    ...originalEnv,
    NODE_ENV: 'test',
    NEXT_PUBLIC_RAYU_MOCK: undefined,
    NEXT_PUBLIC_RAYU_API_URL: undefined,
    NEXT_PUBLIC_RAYU_GATEWAY_URL: undefined,
  }
  globals.window = {}
  globals.localStorage = {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  }
  const session: RayuSession = {
    accessToken: 'real-access',
    refreshToken: 'real-refresh',
    expiresAt: Date.now() + 3_600_000,
    user: {
      id: 7,
      email: 'owner@example.test',
      displayName: 'Real Owner',
      avatarUrl: null,
      role: 'user',
    },
  }

  persistRayuSession({ ...session, referralClaimable: true })
  expect(JSON.parse(items.get(RAYU_SESSION_KEY) ?? 'null')).toEqual(session)
})
