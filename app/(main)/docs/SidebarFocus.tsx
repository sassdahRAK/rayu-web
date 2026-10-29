'use client'

import { useEffect } from 'react'

/** Scrolls the docs sidebar so the current page's link is in view, without moving the window. */
export default function SidebarFocus({ slug }: { slug: string }) {
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>('[data-docs-sidenav]')
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    if (!nav || !link) return
    const top = link.offsetTop - nav.offsetTop
    if (top < nav.scrollTop + 24 || top + link.offsetHeight > nav.scrollTop + nav.clientHeight - 40) {
      nav.scrollTo({ top: top - nav.clientHeight / 3, behavior: 'instant' })
    }
  }, [slug])
  return null
}
