import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const resolveModule = createRequire(import.meta.url).resolve
const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.VERCEL ? undefined : 'standalone',
  experimental: {
    cpus: 1,
    webpackMemoryOptimizations: true,
  },
  webpack: (config, { isServer, dev, webpack }) => {
    // Map @/lib/* and @/components/* to shared package, and ~ to studio
    config.resolve.alias = {
      ...config.resolve.alias,
      '~': path.resolve(__dirname, 'studio'),
      '@/lib': path.resolve(__dirname, '../../packages/shared/src/lib'),
      '@/components': path.resolve(__dirname, '../../packages/shared/src/components'),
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
  async headers() {
    return [
      {
        source: '/studio/:path*',
        headers: [
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
          { key: 'Cross-Origin-Embedder-Policy', value: 'credentialless' },
        ],
      },
    ]
  },
}

export default nextConfig
