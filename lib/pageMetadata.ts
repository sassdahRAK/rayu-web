import type { Metadata } from 'next'
import { OG_IMAGE, PRODUCT_NAME, SITE_URL } from './site'

/**
 * What all link previews have in common. The layout sets this for pages without
 * their own metadata. It has no title and no description on purpose: then Next
 * fills in the ones of the page.
 */
export const SHARED_PREVIEW = {
  openGraph: { type: 'website', locale: 'en_US', siteName: PRODUCT_NAME, images: [OG_IMAGE] },
  twitter: { card: 'summary_large_image', site: '@rayucode', images: [OG_IMAGE.url] },
} satisfies Metadata

/**
 * Metadata of one public page: the title, description and address that search
 * results, link previews and AI answers show for it.
 *
 * Next replaces `openGraph` and `twitter` as a whole when a page sets them, and
 * passes the ones of the layout on when it does not. So a page that sets only some
 * fields loses the others, like its picture. This sets all of them.
 */
export function pageMetadata({
  title,
  description,
  path,
  fullTitle = false,
}: {
  title: string
  description: string
  /** From the root of the site, e.g. `/plans`. */
  path: string
  /** Use the title as it is, without the name of the site after it. */
  fullTitle?: boolean
}): Metadata {
  const url = path === '/' ? SITE_URL : `${SITE_URL}${path}`
  const shared = fullTitle ? title : `${title} | ${PRODUCT_NAME}`
  return {
    title: fullTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url },
    openGraph: { ...SHARED_PREVIEW.openGraph, url, title: shared, description },
    twitter: { ...SHARED_PREVIEW.twitter, title: shared, description },
  }
}
