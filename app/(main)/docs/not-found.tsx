import React from 'react'
import DocsLayout from './DocsLayout'
import DocsNotFoundNotice from './DocsNotFoundNotice'
import { getDocsState } from './getDocs'

/** 404 inside the docs shell; Next injects the noindex robots meta. */
export default async function DocsNotFound() {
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
