'use client'

import { useEffect } from 'react'

/** Scrolls the docs sidebar so the current page's link is in view, without moving the window. */
export default function SidebarFocus({ slug }: { slug: string }) {
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>('[data-docs-sidenav]')
    const link = nav?.querySelector<HTMLElement>('[aria-current="page"]')
    // Measured from rects: the link is positioned inside the list wrapper, so
    // offsetTop values would not share an offsetParent with the scroll box.
    if (!nav || !link || link.closest('[inert]')) return
    const box = nav.getBoundingClientRect()
    const row = link.getBoundingClientRect()
    const top = row.top - box.top + nav.scrollTop
    if (top < nav.scrollTop + 24 || top + row.height > nav.scrollTop + nav.clientHeight - 40) {
      nav.scrollTo({ top: top - nav.clientHeight / 3, behavior: 'instant' })
    }
  }, [slug])
  return null
}
