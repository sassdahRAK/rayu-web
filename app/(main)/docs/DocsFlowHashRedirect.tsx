'use client'

import { useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'

/**
 * `/docs#<flow-id>` deep links: a flow id is not a section of the docs home, so
 * forward to the chapter that owns the flow, keeping the hash for the stage.
 * Hashes that match real content on this page (#guides, chapter groups, ...) or
 * no flow at all are left to the browser.
 */
export default function DocsFlowHashRedirect({ index }: { index: Record<string, string> }) {
  const router = useRouter()
  const lookup = useMemo(() => {
    const map = new Map<string, string>()
    for (const [id, slug] of Object.entries(index)) map.set(id.toLowerCase(), slug)
    return map
  }, [index])

  useEffect(() => {
    const resolve = () => {
      const raw = window.location.hash.replace(/^#/, '')
      if (!raw) return
      let id = raw
      try {
        id = decodeURIComponent(raw)
      } catch {
        /* keep the raw hash when percent-encoding is invalid */
      }
      if (!id || document.getElementById(id)) return
      const slug = lookup.get(id.toLowerCase())
      if (!slug) return
      router.replace(`/docs/${slug}#${encodeURIComponent(id)}`)
    }
    resolve()
    window.addEventListener('hashchange', resolve)
    return () => window.removeEventListener('hashchange', resolve)
  }, [lookup, router])

  return null
}
