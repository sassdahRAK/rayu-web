import { getChapterFlows } from './fieldGuide'
import FlowPicker from './FlowPicker'

/**
 * Server entry point for a docs chapter's diagram flows. Loads the chapter's
 * flows on the server and hands them to the client picker/player. Renders
 * nothing when a chapter has no authored flows.
 */
export default function ChapterFlows({ slug }: { slug: string }) {
  const flows = getChapterFlows(slug)
  if (flows.length === 0) return null
  return <FlowPicker slug={slug} flows={flows} />
}
