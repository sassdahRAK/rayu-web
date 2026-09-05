import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'

const resolveModule = createRequire(import.meta.url).resolve
const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  experimental: {
    cpus: 1,
    webpackMemoryOptimizations: true,
  },
  webpack: (config, { isServer, dev, webpack }) => {
    const studioDir = path.resolve(__dirname, 'studio')
    const hasStudio = fs.existsSync(studioDir)

    config.resolve.alias = {
      ...config.resolve.alias,
      ...(hasStudio ? { '~': studioDir } : {}),
      '~/lib/stores/theme-key': path.resolve(__dirname, 'lib/stores/theme-key.ts'),
      '@/lib': path.resolve(__dirname, 'lib'),
      '@/components': path.resolve(__dirname, 'components'),
    }

    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        child_process: false,
        buffer: resolveModule('buffer/'),
        stream: resolveModule('stream-browserify'),
        util: resolveModule('util/'),
        path: resolveModule('path-browserify'),
        crypto: resolveModule('crypto-browserify'),
        process: resolveModule('process/browser'),
      }
      config.plugins.push(
        new webpack.ProvidePlugin({
          Buffer: ['buffer', 'Buffer'],
          process: 'process/browser',
        }),
      )
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/^node:/, (resource) => {
          resource.request = resource.request.replace(/^node:/, '')
        }),
      )
    }
    config.plugins.push(
      new webpack.DefinePlugin({
        'import.meta.hot': 'undefined',
        'import.meta.env': JSON.stringify({
          DEV: dev,
          PROD: !dev,
          SSR: isServer,
          VITE_LOG_LEVEL: process.env.NEXT_PUBLIC_STUDIO_LOG_LEVEL ?? (dev ? 'debug' : 'info'),
          VITE_DISABLE_PERSISTENCE: process.env.NEXT_PUBLIC_STUDIO_DISABLE_PERSISTENCE ?? '',
          VITE_APP_VERSION: process.env.NEXT_PUBLIC_STUDIO_VERSION ?? '',
          VITE_GIT_BRANCH: process.env.NEXT_PUBLIC_STUDIO_GIT_BRANCH ?? '',
          VITE_GIT_COMMIT: process.env.NEXT_PUBLIC_STUDIO_GIT_COMMIT ?? '',
        }),
      }),
    )
    return config
  },
  serverExternalPackages: ['jose', '@webcontainer/api'],
  // `output: 'standalone'` only copies the public files Next's tracer can see
  // referenced from server code. app/install/route.ts reads public/install.sh,
  // so that one gets traced — but public/install.ps1 is served purely as a
  // static file and would be MISSING from a standalone-only deployment, making
  // `irm https://rayucode.com/install.ps1 | iex` 404 for every Windows user.
  // The Dockerfile copies all of public/, but this makes the installer
  // endpoints correct for any deployment of .next/standalone on its own.
  outputFileTracingIncludes: {
    '/install': ['./public/install.sh', './public/install.ps1'],
  },
  async headers() {
    return [
      {
        source: '/studio/:path*',
        headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
        ],
      },
      {
        // Installer scripts live in public/. Serve them as plain text so they
        // render in a browser (people should be able to read a script before
        // piping it into a shell) instead of triggering a file download, and
        // keep the cache short so fixes propagate quickly.
        //   curl -fsSL https://rayucode.com/install | bash
        //   irm https://rayucode.com/install.ps1 | iex
        source: '/install.:ext(sh|ps1)',
        headers: [
          { key: 'Content-Type', value: 'text/plain; charset=utf-8' },
          { key: 'Cache-Control', value: 'public, max-age=300, must-revalidate' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ]
  },
}

export default nextConfig
