import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

/**
 * The only robots file. Do not add `public/robots.txt`: with both, `next dev`
 * fails, and `next start` and the standalone server each serve a different one.
 *
 * It keeps account and application pages out of search. Everything else is open
 * to every crawler, also to those of AI assistants.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin/',
        '/api/',
        '/billing/',
        '/chatbot/',
        '/cli-login/',
        '/credits/',
        '/dashboard/',
        '/miniapp/',
        '/sign-in/',
        '/sign-up/',
        '/vscode-login/',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
