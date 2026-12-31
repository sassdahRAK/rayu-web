import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

// CJS on purpose: next.config.mjs imports this exact module.
const previewMode = require('./previewMode.js')
const {
  ISOLATED_DEMO_BUILD_ENV,
  isIsolatedDemoPreviewEnv,
  isolatedDemoBuildEnv,
} = previewMode

type Env = Record<string, string | undefined>

const CLEAN_ENV_KEYS = [
  'VERCEL',
  'VERCEL_ENV',
  'VERCEL_GIT_COMMIT_REF',
  'NODE_ENV',
  'RAYU_ISOLATED_DEMO_BUILD',
  'NEXT_PUBLIC_RAYU_MOCK',
  'NEXT_PUBLIC_RAYU_API_URL',
  'NEXT_PUBLIC_RAYU_GATEWAY_URL',
]

const FORCED_ENV = {
  NEXT_PUBLIC_RAYU_MOCK: '1',
  NEXT_PUBLIC_RAYU_API_URL: '/api/dev-mock',
  NEXT_PUBLIC_RAYU_GATEWAY_URL: '/api/dev-mock',
  RAYU_ISOLATED_DEMO_BUILD: '1',
}

function previewEnv(overrides: Env = {}): Env {
  return {
    VERCEL: '1',
    VERCEL_ENV: 'preview',
    VERCEL_GIT_COMMIT_REF: 'mock-preview',
    ...overrides,
  }
}

type ConfigProbe = {
  env: Record<string, string>
  distDir: string | null
  processEnv: Record<string, string | undefined>
}

function probeNextConfig(overrides: Env): ConfigProbe {
  const env: NodeJS.ProcessEnv = { ...process.env }
  for (const key of CLEAN_ENV_KEYS) delete env[key]
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined) env[key] = value
  }
  const configUrl = pathToFileURL(path.join(process.cwd(), 'next.config.mjs')).href
  const script = `
    const { default: config } = await import(${JSON.stringify(configUrl)})
    process.stdout.write(JSON.stringify({
      env: config.env,
      distDir: config.distDir ?? null,
      processEnv: Object.fromEntries(${JSON.stringify(CLEAN_ENV_KEYS)}.map((key) => [key, process.env[key]])),
    }))
  `
  const output = execFileSync(process.execPath, ['--input-type=module', '--eval', script], {
    cwd: process.cwd(),
    encoding: 'utf8',
    env,
  })
  return JSON.parse(output) as ConfigProbe
}

describe('isIsolatedDemoPreviewEnv', () => {
  it('accepts only the exact isolated mock preview triple', () => {
    expect(isIsolatedDemoPreviewEnv(previewEnv())).toBe(true)
  })

  it('rejects every non-matching deployment condition', () => {
    expect(isIsolatedDemoPreviewEnv(previewEnv({ VERCEL: undefined }))).toBe(false)
    expect(isIsolatedDemoPreviewEnv(previewEnv({ VERCEL: '0' }))).toBe(false)
    expect(isIsolatedDemoPreviewEnv(previewEnv({ VERCEL_ENV: 'production' }))).toBe(false)
    expect(isIsolatedDemoPreviewEnv(previewEnv({ VERCEL_ENV: 'development' }))).toBe(false)
    expect(isIsolatedDemoPreviewEnv(previewEnv({ VERCEL_ENV: undefined }))).toBe(false)
    expect(isIsolatedDemoPreviewEnv(previewEnv({ VERCEL_GIT_COMMIT_REF: 'main' }))).toBe(false)
    expect(isIsolatedDemoPreviewEnv(previewEnv({ VERCEL_GIT_COMMIT_REF: undefined }))).toBe(false)
  })
})

describe('isolatedDemoBuildEnv', () => {
  it('forces the mock flag, both URLs and the compiled constant', () => {
    expect(isolatedDemoBuildEnv(previewEnv())).toEqual(FORCED_ENV)
  })

  it('returns null outside the isolated preview', () => {
    expect(isolatedDemoBuildEnv(previewEnv({ VERCEL_ENV: 'production' }))).toBeNull()
    expect(isolatedDemoBuildEnv(previewEnv({ VERCEL_GIT_COMMIT_REF: 'main' }))).toBeNull()
    expect(isolatedDemoBuildEnv({})).toBeNull()
  })
})

describe('next.config isolated preview wiring', () => {
  it('compiles the forced mock env over pre-set Vercel public URLs', () => {
    const probe = probeNextConfig({
      ...previewEnv(),
      NODE_ENV: 'production',
      NEXT_PUBLIC_RAYU_MOCK: '0',
      NEXT_PUBLIC_RAYU_API_URL: 'https://api.rayucode.com/api',
      NEXT_PUBLIC_RAYU_GATEWAY_URL: 'https://gateway.rayucode.com',
    })
    expect(probe.env).toEqual(FORCED_ENV)
    expect(probe.processEnv).toMatchObject(FORCED_ENV)
    expect(probe.distDir).toBeNull()
  })

  it('compiles the constant to 0 and leaves env alone on production and other branches', () => {
    const production = probeNextConfig({
      VERCEL: '1',
      VERCEL_ENV: 'production',
      VERCEL_GIT_COMMIT_REF: 'mock-preview',
      NODE_ENV: 'production',
      NEXT_PUBLIC_RAYU_MOCK: '1',
      NEXT_PUBLIC_RAYU_API_URL: '/api/dev-mock',
      NEXT_PUBLIC_RAYU_GATEWAY_URL: '/api/dev-mock',
    })
    expect(production.env).toEqual({ [ISOLATED_DEMO_BUILD_ENV]: '0' })
    expect(production.processEnv[ISOLATED_DEMO_BUILD_ENV]).toBe('0')

    const otherBranch = probeNextConfig({
      ...previewEnv({ VERCEL_GIT_COMMIT_REF: 'main' }),
      NODE_ENV: 'production',
      [ISOLATED_DEMO_BUILD_ENV]: '1',
      NEXT_PUBLIC_RAYU_API_URL: 'https://api.rayucode.com/api',
    })
    expect(otherBranch.env).toEqual({ [ISOLATED_DEMO_BUILD_ENV]: '0' })
    expect(otherBranch.processEnv[ISOLATED_DEMO_BUILD_ENV]).toBe('0')
    expect(otherBranch.processEnv.NEXT_PUBLIC_RAYU_API_URL).toBe('https://api.rayucode.com/api')
  })

  it('keeps the local dev:mock distDir and compiles the constant to 0', () => {
    const probe = probeNextConfig({
      NODE_ENV: 'development',
      NEXT_PUBLIC_RAYU_MOCK: '1',
      NEXT_PUBLIC_RAYU_API_URL: '/api/dev-mock',
      NEXT_PUBLIC_RAYU_GATEWAY_URL: '/api/dev-mock',
    })
    expect(probe.distDir).toBe('.next/mock')
    expect(probe.env).toEqual({ [ISOLATED_DEMO_BUILD_ENV]: '0' })
  })
})
