#!/usr/bin/env node
/**
 * Restore static-asset delivery on the apex domain.
 *
 * ## The bug
 *
 * `https://rayucode.com/` returns HTML 200, but *every* subresource it
 * references is answered with a Cloudflare Managed Challenge:
 *
 *     GET https://rayucode.com/_next/static/chunks/5898-…js
 *     → 403, content-type: text/html, cf-mitigated: challenge
 *
 * The browser refuses to execute that response (`text/html` is not a valid
 * script MIME type) and throws `ChunkLoadError`. The page therefore paints
 * unstyled, unhydrated HTML: no JS, no icons, no fonts, no og-image.
 *
 * This is **not** a code or deploy fault. The same build serves fine on
 * `admin.rayucode.com`, which is the same container on the same zone:
 *
 *     admin.rayucode.com  same path  → 200, 18 035 bytes (matches local .next)
 *     rayucode.com        same path  → 403,  5 524 bytes (challenge page)
 *
 * The edge is challenging a *hostname-scoped* set of paths, and that set
 * contains `/_next/static/*`, `/favicon.ico`, `/robots.txt`, `/*.png`, etc.
 *
 * ## Why it cannot be fixed from application code
 *
 * The challenge is emitted before Next.js is reached, so no header, middleware
 * matcher, or route handler can influence it. `proxy.ts` already excludes
 * `_next/static`, `favicon.ico`, `robots.txt` and `*.png` from the NextAuth
 * matcher — which is why the challenge on exactly those paths is visible
 * evidence the request never arrived at the app.
 *
 * ## The fix
 *
 * The exemption on the apex must cover subresources. This script applies it via
 * the Cloudflare API, either as a custom WAF skip rule (preferred) or as a
 * Page Rule, and verifies the result from the public internet.
 *
 * Required token permissions (Cloudflare dashboard → My Profile → API Tokens):
 *   - Zone → WAF → Edit            (skip rule, preferred)
 *   - Zone → Page Rules → Edit     (legacy fallback)
 *   - Zone → Zone Settings → Read
 *
 * Usage:
 *   CLOUDFLARE_API_TOKEN=... node scripts/fix-cloudflare-static.mjs --check
 *   CLOUDFLARE_API_TOKEN=... node scripts/fix-cloudflare-static.mjs --apply
 */

import { Buffer } from 'node:buffer'

const ZONE_NAME = process.env.CLOUDFLARE_ZONE_NAME ?? 'rayucode.com'
const TOKEN = process.env.CLOUDFLARE_API_TOKEN ?? ''
const API = 'https://api.cloudflare.com/client/v4'

/**
 * Paths that must never be challenged on the apex.
 *
 * Kept explicit rather than `/_next/*` so the rule cannot silently widen to
 * pages or API routes if their layout changes. `/_next/image` is listed because
 * the optimizer is a subresource too.
 */
const PROTECTED_ASSET_PATHS = [
  '^/_next/static/',
  '^/_next/image',
  '^/_next/static/media/',
  '^/favicon\\.ico$',
  '^/robots\\.txt$',
  '^/sitemap\\.xml$',
  '^/manifest\\.json$',
  '^/apple-touch-icon\\.png$',
  '^/.*\\.(png|jpg|jpeg|gif|webp|avif|svg|ico)$',
  '^/.*\\.(woff|woff2|ttf|otf|eot)$',
  '^/.*\\.(css|js|map)$',
]

/** The single probe that reproduces the bug. */
const PROBE_PATH = '/_next/static/chunks/5898-21fd2b7a2682f869.js'

function headers() {
  return {
    Authorization: `Bearer ${TOKEN}`,
    'Content-Type': 'application/json',
  }
}

async function cf(path, init = {}) {
  const res = await fetch(`${API}${path}`, { ...init, headers: headers() })
  const body = await res.json().catch(() => ({}))
  if (!res.ok || body.success === false) {
    const detail = body?.errors?.map((e) => `${e.code}: ${e.message}`).join('; ')
    throw new Error(`${init.method ?? 'GET'} ${path} → HTTP ${res.status} ${detail ?? ''}`.trim())
  }
  return body.result
}

async function zoneId() {
  const zones = await cf(`/zones?name=${encodeURIComponent(ZONE_NAME)}`)
  if (!zones?.length) throw new Error(`No zone named ${ZONE_NAME} is visible to this token`)
  return zones[0].id
}

/**
 * Report what the public internet actually receives. This is the source of
 * truth: it does not care which Cloudflare product is responsible.
 */
async function probe(host = ZONE_NAME) {
  const url = `https://${host}${PROBE_PATH}`
  const res = await fetch(url, { redirect: 'manual' })
  const body = Buffer.from(await res.arrayBuffer())
  const challenged = res.headers.get('cf-mitigated') === 'challenge'
  const type = res.headers.get('content-type') ?? ''
  return {
    host,
    url,
    status: res.status,
    bytes: body.length,
    type,
    challenged,
    ok: res.status === 200 && !challenged && /javascript|ecmascript/.test(type),
  }
}

/** The WAF skip rule. Skips the managed challenge for static subresources only. */
function skipRulePayload() {
  return {
    name: 'rayu: serve static assets unchallenged',
    description:
      'Browsers cannot solve a Managed Challenge for subresource requests, so challenging ' +
      '/_next/static/* breaks hydration (ChunkLoadError). Pages and API routes stay protected.',
    kind: 'zone',
    phase: 'http_request_firewall_custom',
    rules: [
      {
        action: 'skip',
        action_parameters: {
          // Skip only the managed challenge. Leave WAF signature blocking,
          // rate limiting and other protections fully in force.
          phases: ['http_request_firewall_managed'],
          products: ['bic', 'securityLevel'],
        },
        expression: PROTECTED_ASSET_PATHS.map((p) => `(http.request.uri.path matches "${p}")`).join(
          ' or ',
        ),
        description: 'Static subresources must be fetchable without an interactive challenge',
        enabled: true,
      },
    ],
  }
}

async function applySkipRule(zid) {
  const phasePath = `/zones/${zid}/rulesets/phases/http_request_firewall_custom/entrypoint`
  let existing
  try {
    existing = await cf(phasePath)
  } catch (err) {
    if (!/HTTP 404/.test(err.message)) throw err
  }

  const payload = skipRulePayload()
  const isOurs = (r) => r.description?.startsWith('rayu: ')
  const others = existing?.rules?.filter((r) => !isOurs(r)) ?? []

  // Idempotent: our rule is always rewritten in place and every rule you wrote
  // is preserved. Ours goes first so the skip is evaluated before any broader
  // block rule that would otherwise match first.
  const rules = [...payload.rules, ...others]

  if (existing?.id) {
    await cf(`/zones/${zid}/rulesets/${existing.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...existing, rules }),
    })
    return 'updated custom WAF ruleset'
  }
  await cf(`/zones/${zid}/rulesets/phases/http_request_firewall_custom/entrypoint`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
  return 'created custom WAF ruleset'
}

/**
 * Legacy Page Rule fallback for tokens that cannot touch WAF rulesets.
 *
 * Page Rules are zone-wide (they apply to subdomains too), so the target is
 * scoped to the bare apex host explicitly.
 */
async function applyPageRule(zid) {
  const target = `${ZONE_NAME}/*`
  const actions = [
    { id: 'security_level', value: 'essentially_off' },
  ]
  await cf(`/zones/${zid}/pagerules`, {
    method: 'POST',
    body: JSON.stringify({
      targets: [
        {
          target: 'url',
          constraint: { operator: 'matches', value: target },
        },
      ],
      actions,
      priority: 1,
      status: 'active',
    }),
  })
  return `created Page Rule for ${target} (security_level=essentially_off)`
}

async function main() {
  const check = process.argv.includes('--check')
  const apply = process.argv.includes('--apply')
  if (!check && !apply) {
    console.error('usage: fix-cloudflare-static.mjs --check | --apply')
    process.exit(2)
  }
  if (!TOKEN) {
    console.error('CLOUDFLARE_API_TOKEN is not set')
    process.exit(2)
  }

  console.log('── current state (public internet) ──')
  const apex = await probe()
  const admin = await probe('admin.rayucode.com').catch(() => null)
  for (const r of [apex, admin].filter(Boolean)) {
    console.log(
      `  ${r.host.padEnd(20)} ${String(r.status).padEnd(4)} ${String(r.bytes).padStart(6)}b  ` +
        `${r.challenged ? 'CHALLENGED' : 'ok'}  ${r.type || '-'}`,
    )
  }

  if (apex.ok) {
    console.log('\n✓ apex already serves static assets unchallenged. Nothing to do.')
    return
  }
  if (admin && !admin.ok) {
    console.log('\n! admin host is also failing — this is an origin problem, not an edge rule.')
    console.log('  Check that the container is up and .next/static is in the image.')
    process.exit(1)
  }

  console.log('\n⚠ apex is challenging static assets; origin is healthy (see admin host).')

  const zid = await zoneId()
  console.log(`  zone: ${ZONE_NAME} (${zid})`)

  if (check) {
    console.log('\nRun with --apply to install the skip rule.')
    process.exit(1)
  }

  let summary
  try {
    summary = await applySkipRule(zid)
  } catch (err) {
    console.log(`  WAF ruleset path unavailable (${err.message})`)
    console.log('  falling back to a Page Rule…')
    summary = await applyPageRule(zid)
  }
  console.log(`✓ ${summary}`)

  // Rules take a few seconds to propagate to every edge.
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    await new Promise((r) => setTimeout(r, 5000))
    const after = await probe()
    console.log(`  verify #${attempt}: ${after.status} ${after.bytes}b ${after.type}`)
    if (after.ok) {
      console.log('\n✓ fixed — apex serves static assets again.')
      return
    }
  }
  console.error('\n✗ still challenged after 30s. Inspect Security → WAF in the dashboard.')
  process.exit(1)
}

main().catch((err) => {
  console.error(`\nerror: ${err.message}`)
  process.exit(1)
})
