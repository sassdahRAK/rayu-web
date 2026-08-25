/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.VERCEL ? undefined : 'standalone',
  experimental: {
    cpus: 1,
  },
}

export default nextConfig
