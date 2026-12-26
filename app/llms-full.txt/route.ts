import { docLinks } from '@/lib/docLinks'
import { llmsFullText } from '@/lib/llmsText'
import { loadPublicFacts } from '@/lib/publicFacts'

/** The same facts as /llms.txt, followed by the text of the docs. */
export const dynamic = 'force-static'
export const revalidate = 300

export async function GET(): Promise<Response> {
  const [facts, docs] = await Promise.all([loadPublicFacts(), docLinks()])
  return new Response(llmsFullText(facts, docs, new Date()), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
