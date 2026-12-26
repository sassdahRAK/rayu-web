import { serializeJsonLd } from '@/lib/structured-data'

/** Structured data in the HTML itself, for search engines and AI crawlers. */
export default function JsonLd({ schema }: { schema: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }} />
}
