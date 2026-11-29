'use client'

import { useRef } from 'react'
import { useServerInsertedHTML } from 'next/navigation'

/**
 * Emits a raw inline `<script>` into the server-rendered `<head>` WITHOUT putting
 * the `<script>` in React's client tree.
 *
 * Why this exists: the theme script must execute during HTML parse, before the
 * first paint, so it cannot be `next/script` with any strategy (that flushes to
 * the end of `<body>`; measured, it produced a real light->dark flash). But a
 * literal `<script dangerouslySetInnerHTML>` inside a rendered component makes
 * React 19 log "Encountered a script tag while rendering React component" in
 * development, because React knows it cannot execute a script it manages.
 *
 * `useServerInsertedHTML` is the escape hatch Next documents for exactly this
 * (node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md,
 * "Themes"): the node is rendered straight into the HTML stream before
 * `</head>` (see createHeadInsertionTransform in stream-ops), so timing is
 * identical to the raw tag, while the client render returns null and React has
 * no script element to complain about. On the client the hook is a no-op (no
 * provider), so this costs nothing at runtime.
 *
 * The `useRef` guard matters because the insertion callback runs on every flush,
 * not once per document; without it a late flush would append a second copy.
 */
export default function InlineScript({ html }: { html: string }) {
  const inserted = useRef(false)

  useServerInsertedHTML(() => {
    if (inserted.current) return null
    inserted.current = true
    return <script dangerouslySetInnerHTML={{ __html: html }} />
  })

  return null
}
