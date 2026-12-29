import DocsLayout from '../DocsLayout'
import DocsNotFoundNotice from '../DocsNotFoundNotice'
import { getDocsState } from '../getDocs'

/** Docs-scoped 404 for an unknown article slug; renders inside the docs shell. */
export default async function DocNotFound() {
  const { docs, manifest, source, searchFallback } = await getDocsState()

  return (
    <DocsLayout
      docs={docs}
      activeSlug="__not-found"
      manifest={manifest}
      source={source}
      searchFallback={searchFallback}
      titleOverride="Document not found"
      titleOverrideKm="រកមិនឃើញឯកសារ"
      hideCopy
      hidePager
    >
      <DocsNotFoundNotice />
    </DocsLayout>
  )
}
