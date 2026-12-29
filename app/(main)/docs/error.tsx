'use client'

import React from 'react'
import SiteNav from '../components/SiteNav'
import DocsErrorState from './DocsStatePage'

export default function DocsError({ reset }: { reset: () => void }) {
  return (
    <>
      <SiteNav />
      <DocsErrorState onRetry={reset} />
    </>
  )
}
