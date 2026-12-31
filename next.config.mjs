import cachePolicy from './lib/cachePolicy.js'
import previewMode from './lib/previewMode.js'

// `npm run dev:mock` builds into its own directory so it can run beside the
// regular dev server without contending for the `.next/dev` lock. Only the
// exact dev mock opt-in (development build + mock flag + both mock URLs) gets it.
const isDevMock =
  process.env.NODE_ENV === 'development' &&
  process.env.NEXT_PUBLIC_RAYU_MOCK === '1' &&
  process.env.NEXT_PUBLIC_RAYU_API_URL === '/api/dev-mock' &&
  process.env.NEXT_PUBLIC_RAYU_GATEWAY_URL === '/api/dev-mock'

// Isolated Vercel preview of `mock-preview`: force the mock env via Next's
// DefinePlugin (`env` wins over pre-set NEXT_PUBLIC_* for client and server
// bundles). Every other build compiles the isolated constant to '0'.
const buildEnv = previewMode.isolatedDemoBuildEnv(process.env) ?? {
  [previewMode.ISOLATED_DEMO_BUILD_ENV]: '0',
}
Object.assign(process.env, buildEnv)

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: buildEnv,
  ...(isDevMock ? { distDir: '.next/mock' } : {}),
  output: 'standalone',
  experimental: {
    cpus: 1,
    proxyClientMaxBodySize: '64kb',
    webpackMemoryOptimizations: true,
    // Dynamic routes (every console page is `force-dynamic`) are NOT cached in
    // the browser's Router Cache by default since Next 15: `staleTimes.dynamic`
    // defaults to 0, so re-visiting a sidebar section you just left re-renders
    // from the server. 30s makes a fast tab round-trip an in-memory hit while a
    // refresh or an explicit router.refresh() still goes to the server.
    staleTimes: { dynamic: 30 },
  },
  outputFileTracingIncludes: {
    '/install': ['./public/install.sh', './public/install.ps1'],
    '/desktop': ['./public/install-desktop.sh', './public/install-desktop.ps1'],
  },
  async redirects() {
    return [
      // Docs were renumbered/renamed; keep the old URLs alive.
      // permanent: true → 308 (per next.config redirects docs).
      { source: '/docs/14-api-keys', destination: '/docs/15-api-keys', permanent: true },
      { source: '/docs/credits-and-limits', destination: '/docs/19-credits-and-limits', permanent: true },
      { source: '/docs/how-token-credit-charge', destination: '/docs/20-how-token-credit-charge', permanent: true },
      // Stale aliases for pages that no longer exist; send readers to the docs index.
      { source: '/docs/12-specialist-swarm', destination: '/docs', permanent: true },
      { source: '/docs/12-image-generation', destination: '/docs', permanent: true },
      { source: '/docs/13-binaries', destination: '/docs', permanent: true },
      { source: '/docs/15-telegram-bot', destination: '/docs', permanent: true },
      // Removed developer docs: preserve inbound links instead of returning 404.
      { source: '/docs/08-mcp', destination: '/docs', permanent: true },
      { source: '/docs/09-diagnostics-privacy', destination: '/docs', permanent: true },
      { source: '/docs/11-knowledge-graph', destination: '/docs', permanent: true },
      { source: '/docs/12-orchestrator', destination: '/docs', permanent: true },
      { source: '/docs/13-image-generation', destination: '/docs', permanent: true },
      { source: '/docs/14-binaries', destination: '/docs', permanent: true },
      { source: '/docs/16-telegram-bot', destination: '/docs', permanent: true },
      { source: '/docs/deploy-coolify', destination: '/docs', permanent: true },
      // External & legacy route aliases referenced by CLI / README / docs.
      { source: '/docs/cli', destination: '/docs/06-cli-reference', permanent: true },
      { source: '/pricing', destination: '/plans', permanent: true },
      { source: '/account', destination: '/dashboard', permanent: true },
      // Dedicated Swarm product page retired; orchestration now lives in the docs.
      { source: '/product/swarm', destination: '/docs/28-subagents-and-orchestrator', permanent: true },
      // Typo-tolerant aliases for legacy installer scripts.
      { source: '/install-rayu-lagacy.sh', destination: '/install-rayu-legacy.sh', permanent: true },
      { source: '/install-rayu-lagacy.ps1', destination: '/install-rayu-legacy.ps1', permanent: true },
      // Desktop installer script aliases.
      { source: '/desktop.sh', destination: '/install-desktop.sh', permanent: true },
      { source: '/desktop.ps1', destination: '/install-desktop.ps1', permanent: true },
      { source: '/install-desktop', destination: '/desktop', permanent: true },
    ];
  },
  async headers() {
    // Every HTML route states an explicit Cache-Control. The two tiers, the
    // route lists, and the reasoning live in lib/cachePolicy.js, which the test
    // suite reads too, so this config cannot drift from the policy.
    //
    // Deployment note (see node_modules/next/dist/docs/01-app/02-guides/
    // cdn-caching.md): the CDN must include the `_rsc` search parameter in its
    // cache key. It distinguishes an HTML response from an RSC payload for the
    // same path, and a CDN that strips query strings would serve HTML to the
    // client router.
    //
    // `Vary` is not set here: Next already emits
    // `Vary: rsc, next-router-state-tree, next-router-prefetch,
    // next-router-segment-prefetch, Accept-Encoding` on page responses, which
    // supplies Accept-Encoding.
    return [
      // Site-wide security headers (audit finding S-4). First so later rows can
      // still override per-route keys. The CSP is REPORT-ONLY: the layout relies on
      // inline bootstrap scripts, so enforcing needs per-request nonces first.
      // `frame-ancestors` is enforced separately through X-Frame-Options.
      // `/miniapp` is excluded from the framing denial: Telegram Web renders mini
      // apps inside an iframe, so DENY there would break the bot's web app.
      {
        source: '/((?!miniapp).*)',
        headers: [{ key: 'X-Frame-Options', value: 'DENY' }],
      },
      {
        source: '/:path*',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
          {
            key: 'Content-Security-Policy-Report-Only',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' https://telegram.org https://challenges.cloudflare.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https:",
              "font-src 'self' data:",
              "connect-src 'self' https://*.rayucode.com wss://*.rayucode.com",
              "frame-ancestors 'self' https://web.telegram.org",
              "base-uri 'self'",
              "form-action 'self' https://accounts.google.com",
              "object-src 'none'",
            ].join('; '),
          },
        ],
      },
      // Tier 2 (private) first, tier 1 (public) last: Next applies every matching
      // row and the last match wins per header key, so the more permissive rule
      // loses if the lists ever overlap. They do not overlap today.
      ...cachePolicy.buildCacheHeaderRoutes(),
      {
        // Installer scripts are readable, short-lived cacheable text responses.
        // Not in either tier: they are route handlers that set their own policy.
        source: '/install.:ext(sh|ps1)',
        headers: [
          { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
          { key: 'Cache-Control', value: 'public, max-age=300, must-revalidate' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
      {
        source: '/install-desktop.:ext(sh|ps1)',
        headers: [
          { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
          { key: 'Cache-Control', value: 'public, max-age=300, must-revalidate' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
      {
        source: '/install-rayu-legacy.:ext(sh|ps1)',
        headers: [
          { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
          { key: 'Cache-Control', value: 'public, max-age=300, must-revalidate' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ];
  },
};

export default nextConfig;
