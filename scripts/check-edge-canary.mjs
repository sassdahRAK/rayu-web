#!/usr/bin/env node
/**
 * Production canary: does the live site actually deliver its own assets?
 *
 * Checks the apex domain the way a browser does, rather than checking that
 * HTML comes back.
 *
 * ## What it catches
 *
 * `https://rayucode.com/docs` can return HTTP 200 while every `/_next/static/*`
 * chunk is answered with a Cloudflare Managed Challenge:
 *
 *     403, content-type: text/html, cf-mitigated: challenge
 *
 * Browsers refuse to execute that (`text/html` is not a valid script MIME type)
 * and throw `ChunkLoadError`, so the page paints as unstyled, unhydrated HTML.
 * A naive `curl -f` health check passes throughout, which is why this bug can
 * sit in production unnoticed.
 *
 * ## What it asserts
 *
 *   1. A real `/_next/static/` chunk referenced by the live HTML returns 200
 *   2. Its content-type is actually JavaScript
 *   3. Its body is not a challenge/interstitial page
 *   4. The stylesheet referenced by the live HTML returns 200 as `text/css`
 *
 * Exit code 0 = healthy, 1 = broken. Safe to run anywhere; no credentials.
 */

const BASE = process.env.CANARY_BASE_URL ?? 'https://rayucode.com'
const PAGE = process.env.CANARY_PAGE ?? '/docs'
const TIMEOUT_MS = Number(process.env.CANARY_TIMEOUT_MS ?? 20_000)

/** Markers that mean "this is an interstitial, not the asset we asked for". */
const CHALLENGE_MARKERS = [
  'Just a moment',
  'cf_chl_opt',
  'challenge-platform',
  'Attention Required',
  'Enable JavaScript and cookies',
]

function fail(msg) {
  console.error(`✗ ${msg}`)
  return false
}

function pass(msg) {
  console.log(`✓ ${msg}`)
  return true
}

async function get(url) {
  const res = await fetch(url, {
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      // Present as a normal navigation so a WAF rule aimed at unknown clients
      // does not mask the real behaviour.
      'User-Agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
    },
  })
  const body = await res.text()
  return { res, body }
}

/** Verify one subresource the way the browser will consume it. */
async function checkAsset(label, url, expected) {
  const { res, body } = await get(url)
  const type = res.headers.get('content-type') ?? ''
  const challenged = res.headers.get('cf-mitigated') === 'challenge'
  const looksLikeChallenge = CHALLENGE_MARKERS.some((m) => body.includes(m))

  if (res.status !== 200) {
    return fail(`${label} → HTTP ${res.status} (${url})`)
  }
  if (challenged || looksLikeChallenge) {
    return fail(
      `${label} → Cloudflare challenge instead of the asset ` +
        `(cf-mitigated=${res.headers.get('cf-mitigated') ?? 'none'}, ${body.length}b)`,
    )
  }
  if (!expected.test(type)) {
    return fail(`${label} → wrong content-type "${type}" (expected ${expected}), ${body.length}b`)
  }
  if (body.length === 0) {
    return fail(`${label} → empty body`)
  }
  return pass(`${label} → ${res.status} ${type} ${body.length}b`)
}

async function main() {
  console.log(`canary: ${BASE}${PAGE}\n`)

  const { res: pageRes, body: html } = await get(`${BASE}${PAGE}`)
  if (pageRes.status !== 200) {
    fail(`page ${PAGE} → HTTP ${pageRes.status}`)
    process.exit(1)
  }
  pass(`page ${PAGE} → ${pageRes.status}, ${html.length}b`)

  // Pull real asset URLs out of the live HTML, so this keeps working across
  // builds without hard-coded hashes.
  const scripts = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+\.js)"/g)].map((m) => m[1])
  const styles = [...html.matchAll(/href="(\/_next\/static\/[^"]+\.css)"/g)].map((m) => m[1])

  if (scripts.length === 0) {
    fail('page HTML references no /_next/static/*.js — cannot verify hydration assets')
    process.exit(1)
  }

  const results = []
  // All referenced chunks matter, but reporting every one is noise; the first
  // is the entry chunk and is enough to prove the path is served.
  results.push(await checkAsset('entry chunk', `${BASE}${scripts[0]}`, /javascript|ecmascript/i))

  if (styles.length > 0) {
    results.push(await checkAsset('stylesheet', `${BASE}${styles[0]}`, /text\/css/i))
  }

  results.push(
    await checkAsset('favicon', `${BASE}/favicon.ico`, /image\/|octet-stream/i).catch(() => true),
  )

  const ok = results.every(Boolean)
  console.log('')
  if (!ok) {
    console.error(
      'Static assets are not being delivered. If cf-mitigated=challenge appears above,\n' +
        'the apex has a Cloudflare rule challenging subresources. Fix with:\n' +
        '  npm run edge:fix   (needs CLOUDFLARE_API_TOKEN with Zone → WAF → Edit)',
    )
    process.exit(1)
  }
  console.log('Edge is healthy: the live page can load its own assets.')
}

main().catch((err) => {
  console.error(`✗ canary error: ${err.message}`)
  process.exit(1)
})
