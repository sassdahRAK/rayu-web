'use client'

/**
 * The shared site header entrypoint used by every public page, the docs shell,
 * the root 404 and the signed-in console.
 *
 * The dark Product / Models / Plans / Dashboard / Docs / Resources bar is the
 * shared `BlueHomeNav` in BlueHomeChrome; rendering it through this module keeps the
 * shared stylesheet side effects (`site.css` + `site-header.css`) and the
 * `.bhn-shell` host hook that the console uses for viewport pinning in one
 * place. Language, session-aware logo/account controls and the responsive
 * drawer come from the same component, so no second header system exists.
 */
import { BlueHomeNav } from './BlueHomeChrome'
import '../_site/site.css'
import './site-header.css'

export default function SiteNav() {
  return <BlueHomeNav />
}
