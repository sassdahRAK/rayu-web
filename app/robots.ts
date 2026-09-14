import type { MetadataRoute } from 'next'

/** Keep account and application surfaces out of search while allowing public SEO pages. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/billing/',
        '/chatbot/',
        '/cli-login/',
        '/credits/',
        '/dashboard/',
        '/miniapp/',
        '/sign-in/',
        '/sign-up/',
        '/studio/',
        '/vscode-login/',
      ],
    },
    sitemap: 'https://rayucode.com/sitemap.xml',
    host: 'https://rayucode.com',
  }
}
