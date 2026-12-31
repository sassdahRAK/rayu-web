import fs from 'node:fs'
import path from 'node:path'
// CJS on purpose: this is the same module next.config.mjs reads, so the test
// cannot pass against a copy of the policy that the build does not use.
const cachePolicy = require('../cachePolicy.js')

const { PUBLIC_HTML_CACHE_CONTROL, PRIVATE_CACHE_CONTROL, CONSOLE_CACHE_CONTROL, cacheControlFor } = cachePolicy
const { buildCacheHeaderRoutes } = cachePolicy

/**
 * The Cache-Control policy, asserted at two levels.
 *
 *  1. RESOLUTION. `cacheControlFor` replays Next's own rule loop over the real
 *     route list, so a representative of each tier must resolve to that tier's
 *     exact string. These are the values an intermediary sees.
 *
 *  2. BUILD OUTPUT. When `.next/routes-manifest.json` exists (it does after any
 *     `npm run build`), the rows Next compiled are compared with what the policy
 *     declares. That catches a `headers()` regression that unit resolution
 *     cannot see, for example a rule dropped by Next's route validation.
 */
describe('Cache-Control policy', () => {
  describe('resolution mirrors Next rule precedence', () => {
    it('gives public marketing HTML the shared TTL', () => {
      const paths = [
        '/',
        '/download',
        '/product',
        '/product/cli',
        '/product/vscode',
        '/product/desktop',
        '/plans',
        '/docs',
        '/docs/01-installation',
        '/api/docs-search',
        '/models',
        '/models/claude-haiku-5.5',
        '/about',
        '/changelog',
        '/social',
        '/privacy',
        '/terms',
        '/refund-policy',
        '/chatbot',
        '/faq',
        '/llms.txt',
        '/llms-full.txt',
        '/robots.txt',
        '/sitemap.xml',
      ]
      for (const pathname of paths) {
        expect({ pathname, policy: cacheControlFor(pathname, 'rayucode.com') })
          .toEqual({ pathname, policy: PUBLIC_HTML_CACHE_CONTROL })
      }
    })

    it('gives per-user and session-bearing routes an explicit private policy', () => {
      const paths = [
        '/admin',
        '/admin/plans',
        '/admin/sign-in',
        '/sign-in',
        '/sign-up',
        '/cli-login',
        '/vscode-login',
        '/studio-login',
        '/billing',
        '/billing/invoices/42',
        '/credits',
        '/concept',
        '/api/auth/session',
        '/api/support-chat',
      ]
      for (const pathname of paths) {
        expect({ pathname, policy: cacheControlFor(pathname, 'rayucode.com') })
          .toEqual({ pathname, policy: PRIVATE_CACHE_CONTROL })
      }
    })

    it('gives the console trees a bfcache-friendly private policy', () => {
      // Same privacy as tier 2, but not `no-store`: that directive also evicts
      // the page from Chrome's back/forward cache.
      const paths = [
        '/dashboard',
        '/dashboard/plan',
        '/dashboard/team/demo/invite/token',
        '/miniapp',
      ]
      for (const pathname of paths) {
        expect({ pathname, policy: cacheControlFor(pathname, 'rayucode.com') })
          .toEqual({ pathname, policy: CONSOLE_CACHE_CONTROL })
      }
    })

    it('never shares public HTML on the admin domain', () => {
      // The admin host rewrites `/plans` to `/admin/plans`, but headers() sees
      // the original path. Without the host guards `/plans` would be public here.
      expect(cacheControlFor('/plans', 'admin.rayucode.com')).toBe(PRIVATE_CACHE_CONTROL)
      expect(cacheControlFor('/', 'admin.rayucode.com')).toBe(PRIVATE_CACHE_CONTROL)
      expect(cacheControlFor('/download', 'admin.rayucode.com')).toBe(PRIVATE_CACHE_CONTROL)
      expect(cacheControlFor('/product', 'admin.rayucode.com')).toBe(PRIVATE_CACHE_CONTROL)
      expect(cacheControlFor('/product/cli', 'admin.rayucode.com')).toBe(PRIVATE_CACHE_CONTROL)
      expect(cacheControlFor('/admin/sign-in', 'admin.rayucode.com')).toBe(PRIVATE_CACHE_CONTROL)
      // The console tier is guarded by PUBLIC_HOST too, so the admin host's
      // catch-all still wins for these paths.
      expect(cacheControlFor('/dashboard', 'admin.rayucode.com')).toBe(PRIVATE_CACHE_CONTROL)
      expect(cacheControlFor('/dashboard/plan', 'admin.rayucode.com')).toBe(PRIVATE_CACHE_CONTROL)
      expect(cacheControlFor('/miniapp', 'admin.rayucode.com')).toBe(PRIVATE_CACHE_CONTROL)
      // Hashed assets are excluded from the admin catch-all so they keep their
      // immutable caching from Next's static handler.
      expect(cacheControlFor('/_next/static/chunk.js', 'admin.rayucode.com')).toBeUndefined()
      // The public host still gets the public policy.
      expect(cacheControlFor('/plans', 'rayucode.com')).toBe(PUBLIC_HTML_CACHE_CONTROL)
    })

    it('leaves installer handlers to their own policy', () => {
      // Not in either tier: /install and /desktop set their own headers in the
      // route handler. A tier entry here would silently override them.
      expect(cacheControlFor('/install', 'rayucode.com')).toBeUndefined()
      expect(cacheControlFor('/desktop', 'rayucode.com')).toBeUndefined()
      expect(cacheControlFor('/healthz', 'rayucode.com')).toBeUndefined()
    })

    it('does not treat a lookalike path as public', () => {
      expect(cacheControlFor('/docsfoo', 'rayucode.com')).toBeUndefined()
      expect(cacheControlFor('/models-archive', 'rayucode.com')).toBeUndefined()
      expect(cacheControlFor('/about-us', 'rayucode.com')).toBeUndefined()
      // Studio is an external host; there is no /product/studio route, and the
      // product entries are exact rather than a /product/:path* prefix.
      expect(cacheControlFor('/product/studio', 'rayucode.com')).toBeUndefined()
      // The retired Swarm product page redirects instead of rendering HTML.
      expect(cacheControlFor('/product/swarm', 'rayucode.com')).toBeUndefined()
      expect(cacheControlFor('/products', 'rayucode.com')).toBeUndefined()
    })

    it('tier 2 is emitted before tier 1 so the permissive rule loses a tie', () => {
      type PolicyRow = { source: string; has?: unknown[]; headers: { key: string; value: string }[] }
      const rows = buildCacheHeaderRoutes() as PolicyRow[]
      const values = rows.map((row: PolicyRow) => row.headers[0].value)
      const firstPublic = values.indexOf(PUBLIC_HTML_CACHE_CONTROL)
      const lastPrivate = values.lastIndexOf(PRIVATE_CACHE_CONTROL)
      expect(lastPrivate).toBeLessThan(firstPublic)
      // The admin catch-all comes first so the host-specific rows below it are
      // what ultimately decide the value on each domain.
      expect(rows[0].source).toBe(cachePolicy.ADMIN_DOMAIN_CATCH_ALL)
      expect(rows[0].has).toBeTruthy()
    })

    it('never gives a private route a shared-cacheable value', () => {
      for (const source of cachePolicy.TIER2_SOURCES) {
        // A concrete path for the pattern, enough to exercise the rule.
        const sample = source.replace('/:path*', '/sample')
        const policy = cacheControlFor(sample, 'rayucode.com')
        expect({ source, policy }).toEqual({ source, policy: PRIVATE_CACHE_CONTROL })
        // The same route on the admin host must also stay private.
        expect({ source, policy: cacheControlFor(sample, 'admin.rayucode.com') })
          .toEqual({ source, policy: PRIVATE_CACHE_CONTROL })
      }
      for (const source of cachePolicy.CONSOLE_SOURCES) {
        const sample = source.replace('/:path*', '/sample')
        const policy = cacheControlFor(sample, 'rayucode.com')
        expect({ source, policy }).toEqual({ source, policy: CONSOLE_CACHE_CONTROL })
        // The admin host catch-all is `no-store` and must keep winning here.
        expect({ source, policy: cacheControlFor(sample, 'admin.rayucode.com') })
          .toEqual({ source, policy: PRIVATE_CACHE_CONTROL })
      }
    })
  })

  describe('the compiled app agrees with the policy', () => {
    const distDir = path.join(process.cwd(), '.next')
    const appRoutesPath = path.join(distDir, 'app-path-routes-manifest.json')
    const routesManifestPath = path.join(distDir, 'routes-manifest.json')
    const hasManifest = fs.existsSync(appRoutesPath) && fs.existsSync(routesManifestPath)

    /**
     * Route handlers that set their own Cache-Control in code.
     *
     * A `headers()` row here would OVERRIDE the handler (config headers are
     * applied before the handler runs), which is why these are deliberately in
     * neither tier. `/healthz` is a liveness probe and must stay `no-store`.
     */
    const SELF_MANAGED = new Set(['/install', '/desktop', '/healthz'])

    /**
     * Every app route Next built, as a concrete pathname.
     *
     * Read from the build rather than a hand-written list, so adding a page
     * without giving it a tier fails here instead of shipping headerless. A
     * dynamic segment is substituted with a sample value; the policy rules are
     * segment-agnostic, so the substitution exercises the same code path.
     */
    function appRoutes() {
      const manifest = JSON.parse(fs.readFileSync(appRoutesPath, 'utf8'))
      return Object.values(manifest as Record<string, string>)
        .filter((route) => !route.startsWith('/_'))
        .map((route) => route.replace(/\[[^\]]+\]/g, 'sample'))
    }

    it('gives every built route an explicit policy', () => {
      if (!hasManifest) return // build output absent; resolution tests still ran.
      const uncovered = appRoutes().filter((route) => {
        if (SELF_MANAGED.has(route)) return false
        const policy = cacheControlFor(route, 'rayucode.com')
        return (
          policy !== PUBLIC_HTML_CACHE_CONTROL &&
          policy !== PRIVATE_CACHE_CONTROL &&
          policy !== CONSOLE_CACHE_CONTROL
        )
      })
      expect(uncovered).toEqual([])
    })

    it('never marks a per-user route as shared-cacheable', () => {
      if (!hasManifest) return
      const leaked = appRoutes().filter((route) =>
        /^\/(dashboard|admin|miniapp)\b/.test(route) && cacheControlFor(route, 'rayucode.com') === PUBLIC_HTML_CACHE_CONTROL,
      )
      expect(leaked).toEqual([])
    })

    it('emits the declared rows in the compiled manifest', () => {
      if (!hasManifest) return
      type CompiledHeader = { key: string; value: string }
      type CompiledRow = { source: string; headers?: CompiledHeader[] }
      const manifest = JSON.parse(fs.readFileSync(routesManifestPath, 'utf8')) as { headers?: CompiledRow[] }
      const compiled = (manifest.headers ?? []).map((row: CompiledRow) => ({
        source: row.source,
        cacheControl: (row.headers ?? []).find((header: CompiledHeader) => header.key.toLowerCase() === 'cache-control')?.value,
      })).filter((row: { cacheControl?: string }) => row.cacheControl)
      type PolicyRow = { source: string; has?: unknown[]; headers: { key: string; value: string }[] }
      const declared = (buildCacheHeaderRoutes() as PolicyRow[])
        .map((row: PolicyRow) => ({ source: row.source, cacheControl: row.headers[0].value }))
      for (const row of declared) {
        expect(compiled).toContainEqual(row)
      }
    })
  })
})
