/**
 * Server-only Khmer search index built from the reviewed article translations.
 * Heading ids follow the English headings by order, matching DocsRenderer, so
 * a Khmer result deep-links to the same anchor as the English page.
 */
import { extractDocIntro, extractHeadings, plainDocText, stripTitleKhan, type DocItem } from './docText'
import {
  docGroup,
  docGroupKm,
  docIconName,
  docTitle,
  docTitleKm,
  type NavGroup,
  type SearchEntry,
} from './docsNav'
import { getKhmerDoc } from './kmDocs'

export function buildKhmerSearchEntries(
  files: ReadonlyMap<string, string>,
  docs: DocItem[],
  manifest: NavGroup[] | undefined,
): SearchEntry[] {
  const out: SearchEntry[] = []

  for (const doc of docs) {
    const km = getKhmerDoc(doc.slug)
    if (!km) continue
    const lines = km.split('\n')
    const title = stripTitleKhan(docTitleKm(doc.slug, docTitle(doc.slug, doc.title, manifest)))
    const group = stripTitleKhan(docGroupKm(docGroup(doc.slug, manifest)))
    const icon = docIconName(doc.slug, manifest)
    const heads = extractHeadings(km)
    const en = files.get(doc.slug)
    const enHeads = en ? extractHeadings(en) : []
    out.push({ slug: doc.slug, title, group, icon, heading: null, id: null, text: extractDocIntro(km) })

    heads.forEach((h, index) => {
      if (h.depth !== 2 && h.depth !== 3) return
      const end = heads[index + 1]?.line ?? lines.length + 1
      const body = plainDocText(lines.slice(h.line, end - 1).join(' ')).slice(0, 140)
      out.push({
        slug: doc.slug,
        title,
        group,
        icon,
        heading: h.text,
        id: enHeads[index]?.id ?? h.id,
        text: body,
      })
    })
  }

  return out
}
