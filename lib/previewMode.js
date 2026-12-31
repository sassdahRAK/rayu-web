/**
 * Isolated demo preview detection for Vercel.
 *
 * Only the `mock-preview` branch's Vercel preview build gets the forced mock
 * env; every other deployment (including production with public mock flags
 * already set) stays on its normal environment. Shared by next.config.mjs and
 * the Jest suite so both read the same predicate and values.
 */

const ISOLATED_DEMO_PREVIEW_BRANCH = 'mock-preview'
const ISOLATED_DEMO_BUILD_ENV = 'RAYU_ISOLATED_DEMO_BUILD'

/** True only for the exact Vercel preview build of the `mock-preview` branch. */
function isIsolatedDemoPreviewEnv(env = process.env) {
  return (
    env.VERCEL === '1' &&
    env.VERCEL_ENV === 'preview' &&
    env.VERCEL_GIT_COMMIT_REF === ISOLATED_DEMO_PREVIEW_BRANCH
  )
}

/** Forced build env for that preview, or null for every other deployment. */
function isolatedDemoBuildEnv(env = process.env) {
  if (!isIsolatedDemoPreviewEnv(env)) return null
  return {
    NEXT_PUBLIC_RAYU_MOCK: '1',
    NEXT_PUBLIC_RAYU_API_URL: '/api/dev-mock',
    NEXT_PUBLIC_RAYU_GATEWAY_URL: '/api/dev-mock',
    [ISOLATED_DEMO_BUILD_ENV]: '1',
  }
}

module.exports = {
  ISOLATED_DEMO_BUILD_ENV,
  isIsolatedDemoPreviewEnv,
  isolatedDemoBuildEnv,
}
