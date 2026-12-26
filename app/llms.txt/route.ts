import { docLinks } from '@/lib/docLinks'
import { llmsText } from '@/lib/llmsText'
import { loadPublicFacts } from '@/lib/publicFacts'

/** Facts about RayuCode for AI assistants, see https://llmstxt.org. */
export const dynamic = 'force-static'
export const revalidate = 300

export async function GET(): Promise<Response> {
  const [facts, docs] = await Promise.all([loadPublicFacts(), docLinks()])
  return new Response(llmsText(facts, docs, new Date()), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
