import { buildNav, readingOrder } from '@/app/(main)/docs/docsNav'
import { getDocsState } from '@/app/(main)/docs/getDocs'
import { docSummary } from './docSummary'
import type { DocLink } from './llmsText'

/** Every page of the docs in reading order. Empty if the docs cannot be read right now. */
export async function docLinks(): Promise<(DocLink & { markdown: string })[]> {
  const { docs, files, manifest } = await getDocsState()
  const nav = buildNav(docs, manifest)
  const titles = new Map(nav.flatMap((group) => group.items.map((item) => [item.slug, item.title] as const)))
  return readingOrder(nav).flatMap((slug) => {
    const markdown = files.get(slug)
    return markdown ? [{ slug, title: titles.get(slug) ?? slug, intro: docSummary(markdown), markdown }] : []
  })
}
