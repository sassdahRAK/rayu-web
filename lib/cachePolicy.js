/**
 * The site's Cache-Control policy, in one place.
 *
 * Every HTML route states a deliberate policy. There are three tiers, and the
 * distinction is not "is this page interesting" but "can the same bytes be
 * served to two different people".
 *
 *   TIER 1 - PUBLIC. The HTML is identical for a signed-in and an anonymous
 *   visitor. Identity is resolved in the browser (see the note in proxy.ts), so
 *   a shared cache may store the response.
 *
 *     public, max-age=0, s-maxage=300, stale-while-revalidate=86400, stale-if-error=86400
 *
 *   `max-age=0` keeps the browser revalidating, so a deploy shows up on the next
 *   reload; `s-maxage=300` lets a CDN serve repeat visitors for five minutes;
 *   `stale-while-revalidate=86400` lets it answer a day of traffic from the stale
 *   copy while it refreshes. `stale-if-error=86400` lets it keep serving the
 *   cached page for a day when the origin is down or overloaded (a flood that
 *   takes the VPS out no longer takes the public site out with it).
 *
 *   TIER 2 - PRIVATE. Per-user or session-bearing: the admin panel, the login
 *   hand-backs, the proxied APIs, and the (main) pages that read `searchParams`
 *   to redirect. These are already `force-dynamic`; the header is repeated here
 *   so no intermediary has to guess, and so nothing at a shared layer can ever
 *   store one user's response and hand it to another.
 *
 *     private, no-store, max-age=0
 *
 *   TIER 3 - CONSOLE. The `/dashboard` and `/miniapp` trees: just as private as
 *   tier 2, but with one behaviour traded away deliberately.
 *
 *     private, max-age=0, must-revalidate
 *
 *   `no-store` also tells Chrome's back/forward cache to throw the page away, so
 *   Back on a console page re-ran the whole RSC render. `private, max-age=0,
 *   must-revalidate` keeps every intermediary out and still forces browser
 *   revalidation, so allowing bfcache is the only behaviour that changes.
 *
 * This module is CommonJS on purpose: `next.config.mjs` (ESM) and the Jest suite
 * (CJS) must both read the same lists, and neither may re-declare them. When you
 * add a page, add it here; `lib/server/cacheHeaders.test.ts` fails if a page
 * under app/ has no tier.
 */

/** Shared-cacheable public HTML. See the header comment. */
const PUBLIC_HTML_CACHE_CONTROL = 'public, max-age=0, s-maxage=300, stale-while-revalidate=86400, stale-if-error=86400'

/** Never stored by a shared cache, never revalidated by the browser. */
const PRIVATE_CACHE_CONTROL = 'private, no-store, max-age=0'

/**
 * Never stored by a shared cache, and revalidated by the browser on every use,
 * but not so hostile that it disqualifies the page from the back/forward cache.
 */
const CONSOLE_CACHE_CONTROL = 'private, max-age=0, must-revalidate'

/**
 * Public routes under app/(main) that render the same HTML for everyone.
 *
 * Each was checked server-side: none imports `auth`/`getServerSession`, and none
 * calls `cookies()`, `headers()`, or reads `searchParams`. Verified with:
 *   grep -rn -E "cookies\(|headers\(|auth\(|getServerSession|searchParams" app/"(main)"
 *
 * `/robots.txt`, `/sitemap.xml` and the two texts for AI assistants are for
 * crawlers, and the proxy matcher already skips them; they are listed so their
 * shared TTL is explicit too.
 */
const TIER1_SOURCES = [
  '/',
  '/about',
  '/brand',
  '/brand/mascot',
  '/brand/typography',
  '/changelog',
  '/chatbot',
  '/download',
  '/faq',
  '/plans',
  '/privacy',
  // Product family. Studio stays external (studio.rayucode.com), so there is
  // no /product/studio route and the entries stay exact, not /product/:path*.
  // The dedicated Swarm page is retired and redirects into the docs.
  '/product',
  '/product/cli',
  '/product/desktop',
  '/product/vscode',
  '/refund-policy',
  '/social',
  '/terms',
  '/docs',
  '/docs/:path*',
  '/api/docs-search',
  '/models',
  '/models/:path*',
  '/llms.txt',
  '/llms-full.txt',
  '/robots.txt',
  '/sitemap.xml',
]

/**
 * Everything that must never be shared between visitors.
 *
 * `/billing` and `/credits` are (main) redirects that read `searchParams` and
 * forward to the console, so they are private by the same rule as the console.
 * The login hand-back pages (sign-in, sign-up and the three CLI/VS Code/Studio
 * bridges) drive NextAuth's sign-in flow and carry its Set-Cookie.
 * `/concept` is the internal, noindex concept preview; it is not part of the
 * public site and must never be shared by a cache.
 *
 * Not listed, because each handler already sets its own explicit policy:
 * `/install`, `/desktop` (installer text, `public, max-age=300, must-revalidate`)
 * and `/healthz` (`no-store`).
 */
const TIER2_SOURCES = [
  '/api/:path*',
  '/admin',
  '/admin/:path*',
  '/billing',
  '/billing/:path*',
  '/credits',
  '/credits/:path*',
  '/concept',
  '/sign-in',
  '/sign-up',
  '/cli-login',
  '/studio-login',
  '/vscode-login',
]

/**
 * The authenticated console trees. Private like tier 2, but allowed into the
 * browser's back/forward cache so Back does not re-run the RSC render.
 */
const CONSOLE_SOURCES = ['/dashboard', '/dashboard/:path*', '/miniapp', '/miniapp/:path*']

/**
 * Never hand public HTML to the admin domain.
 *
 * `headers()` matches the ORIGINAL pathname, before the proxy rewrites
 * admin.rayucode.com's `/plans` into `/admin/plans`. Without this guard the
 * admin host would inherit the public rule for `/plans` and a CDN could cache an
 * admin panel under a shared key.
 */
const PUBLIC_HOST = {
  type: 'host',
  value: '^(?!(?:admin|.*\\.admin)\\.).*$',
}

/** The mirror of PUBLIC_HOST: only the admin subdomain matches. */
const ADMIN_HOST = {
  type: 'host',
  value: '^(?:admin|.*\\.admin)\\..*$',
}

/**
 * The admin domain serves a different app from every path, and `headers()`
 * matches the ORIGINAL pathname, before the proxy rewrites it into /admin/*.
 * So a path like `/plans` on admin.rayucode.com is an admin page that happens to
 * share a name with a public one. This catch-all states the policy for all of
 * them instead of leaving it to Next's rendering default, and it excludes
 * `_next/` so hashed assets keep their immutable caching.
 */
const ADMIN_DOMAIN_CATCH_ALL = '/((?!_next/).*)'

/**
 * Rows for `headers()` in next.config.mjs.
 *
 * Next applies every matching row and the LAST match wins per header key, so
 * tier 2 is emitted first, then the console rules, then the public rules last.
 * The lists never overlap; the ordering just makes the more permissive rule lose
 * if they ever do.
 */
function buildCacheHeaderRoutes() {
  return [
    // Admin domain: everything private, whatever its pathname looks like. The
    // host guard means this never touches the public site.
    {
      source: ADMIN_DOMAIN_CATCH_ALL,
      has: [ADMIN_HOST],
      headers: [{ key: 'Cache-Control', value: PRIVATE_CACHE_CONTROL }],
    },
    ...TIER2_SOURCES.map((source) => ({
      source,
      headers: [{ key: 'Cache-Control', value: PRIVATE_CACHE_CONTROL }],
    })),
    ...CONSOLE_SOURCES.map((source) => ({
      source,
      has: [PUBLIC_HOST],
      headers: [{ key: 'Cache-Control', value: CONSOLE_CACHE_CONTROL }],
    })),
    ...TIER1_SOURCES.map((source) => ({
      source,
      has: [PUBLIC_HOST],
      headers: [{ key: 'Cache-Control', value: PUBLIC_HTML_CACHE_CONTROL }],
    })),
  ]
}

/**
 * Resolve the Cache-Control a request would get, mirroring Next's rule loop:
 * every matching row applies, last match wins. Used by the tests so the policy is
 * exercised as data, not re-typed as expectations.
 *
 * `path-to-regexp` is Next's own compiled copy, so the patterns compile exactly
 * as they do at build time. Required lazily: the config only needs the rows.
 */
function cacheControlFor(pathname, host) {
  const { pathToRegexp } = require('next/dist/compiled/path-to-regexp')
  const hostname = (host || '').split(':')[0].toLowerCase()
  let value
  for (const route of buildCacheHeaderRoutes()) {
    const regex = pathToRegexp(route.source, [], { strict: true, sensitive: false, delimiter: '/' })
    if (!regex.test(pathname)) continue
    if (route.has) {
      const hostRule = route.has.find((item) => item.type === 'host')
      // Wrapped exactly as Next's matchHas does, so a value anchored at both
      // ends (all of ours) behaves identically here and at request time.
      if (hostRule && !new RegExp(`^${hostRule.value}$`).test(hostname)) continue
    }
    for (const header of route.headers) value = header.value
  }
  return value
}

/**
 * Is this pathname one of the shared-cacheable public pages?
 *
 * `proxy.ts` uses this to skip NextAuth, and the suite uses the same call to
 * prove the two agree. This is plain string work, not a compiled pattern: the
 * proxy bundle must not pull in Next's internal regexp parser just to answer a
 * yes/no question. Source strings are expanded the way Next's `:path*` compiles,
 * so `'/docs/:path*'` covers `/docs` and `/docs/01-installation`.
 *
 * A single trailing slash is tolerated because the proxy can see a pathname
 * before Next's own trailing-slash redirect runs.
 */
function isTier1PublicPath(pathname) {
  const exact = []
  const prefixes = []
  for (const source of TIER1_SOURCES) {
    if (source.endsWith('/:path*')) prefixes.push(source.slice(0, -'/:path*'.length))
    else exact.push(source)
  }
  const path = pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname
  if (exact.includes(path)) return true
  return prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))
}

module.exports = {
  PUBLIC_HTML_CACHE_CONTROL,
  PRIVATE_CACHE_CONTROL,
  CONSOLE_CACHE_CONTROL,
  TIER1_SOURCES,
  TIER2_SOURCES,
  CONSOLE_SOURCES,
  PUBLIC_HOST,
  ADMIN_HOST,
  ADMIN_DOMAIN_CATCH_ALL,
  buildCacheHeaderRoutes,
  cacheControlFor,
  isTier1PublicPath,
}
