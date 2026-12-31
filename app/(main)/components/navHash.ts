import type { MouseEvent as ReactMouseEvent } from 'react'

/**
 * `<Link>` updates a same-route hash with history.pushState, which does not
 * fire `hashchange`. Pages that select content from the hash (for example
 * `/download#studio` or `/dashboard/plan#billing-history`) listen for that
 * event, so emit it once the URL updates.
 */
export function notifySamePageHash(e: ReactMouseEvent<HTMLAnchorElement>, href: string) {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  if (!href.includes('#')) return
  const target = new URL(href, window.location.href)
  if (target.pathname !== window.location.pathname || target.hash === window.location.hash) return
  // Next commits the URL inside a transition after this click handler returns.
  const started = Date.now()
  const dispatch = () => {
    if (window.location.pathname === target.pathname && window.location.hash === target.hash) {
      window.dispatchEvent(new HashChangeEvent('hashchange'))
      return
    }
    if (Date.now() - started < 1500) window.setTimeout(dispatch, 16)
  }
  window.setTimeout(dispatch, 0)
}
