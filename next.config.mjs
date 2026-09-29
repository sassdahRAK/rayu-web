/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  experimental: {
    cpus: 1,
    webpackMemoryOptimizations: true,
  },
  outputFileTracingIncludes: {
    '/install': ['./public/install.sh', './public/install.ps1'],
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
