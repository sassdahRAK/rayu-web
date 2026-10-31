/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  experimental: {
    cpus: 1,
    webpackMemoryOptimizations: true,
  },
  outputFileTracingIncludes: {
    '/install': ['./public/install.sh', './public/install.ps1'],
    '/api/support-chat': ['./public/docs/**/*.md'],
  },
  async redirects() {
    return [
      // Docs were renumbered/renamed; keep the old URLs alive.
      // permanent: true → 308 (per next.config redirects docs).
      { source: '/docs/12-specialist-swarm', destination: '/docs/12-orchestrator', permanent: true },
      { source: '/docs/12-image-generation', destination: '/docs/13-image-generation', permanent: true },
      { source: '/docs/13-binaries', destination: '/docs/14-binaries', permanent: true },
      { source: '/docs/14-api-keys', destination: '/docs/15-api-keys', permanent: true },
      { source: '/docs/15-telegram-bot', destination: '/docs/16-telegram-bot', permanent: true },
      { source: '/docs/credits-and-limits', destination: '/docs/19-credits-and-limits', permanent: true },
      { source: '/docs/how-token-credit-charge', destination: '/docs/20-how-token-credit-charge', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        // Installer scripts are readable, short-lived cacheable text responses.
        source: '/install.:ext(sh|ps1)',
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
