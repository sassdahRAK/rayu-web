'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { isDevMockSessionEnabled } from '@/lib/devMockSession'
import { readStoredRayuSession } from '@/lib/homeNavigation'

/**
 * "Who is signed in" — one answer for every chrome component that has to show
 * an account control (the marketing/console nav and the docs pill).
 *
 * # Why this is a hook and not copy-pasted
 *
 * NextAuth is only ONE of the two ways a browser holds a Rayu session. A real
 * email/password user, the local demo entry, and anyone the CLI has signed in
 * on this machine hold `localStorage['rayu_session']` and NO NextAuth cookie.
 * The marketing nav learned this the hard way; the docs pill did not, so it
 * showed "Sign in" to people who were plainly signed in on the page next door.
 * Keeping the rule in one place is what stops that drifting apart again.
 *
 * # Why the stored read is post-mount
 *
 * The server cannot see localStorage, so reading it during render would
 * disagree with the SSR HTML and trip a hydration mismatch. Until the effect
 * runs the hook reports whatever NextAuth knows, which is exactly what the nav
 * rendered before the fallback existed. Deliberately NOT keyed off
 * `status === 'loading'`: a stored viewer is real local state, not a guess, so
 * it renders during NextAuth's loading frame instead of flashing "Sign in".
 */

/** The fields an account control renders, from either session source. */
export interface Viewer {
  name: string | null
  email: string | null
  /** A remote avatar URL, when the provider supplied one. */
  image: string | null
}

/**
 * This browser's Rayu session as a Viewer, or null when there is none.
 *
 * Deliberately separate from `useSession()`: `localStorage['rayu_session']` is
 * the credential the console itself trusts. Call AFTER mount only.
 */
export function viewerFromStoredSession(): Viewer | null {
  const stored = readStoredRayuSession()
  if (!stored) return null
  const raw = (stored as { user?: unknown }).user
  if (!raw || typeof raw !== 'object') return { name: null, email: null, image: null }
  const user = raw as Record<string, unknown>
  const pick = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v : null)
  return {
    name: pick(user.displayName),
    email: pick(user.email),
    // avatarUrl is commonly null for email/password accounts; the menu falls
    // back to the name's initial.
    image: pick(user.avatarUrl),
  }
}

/**
 * The current viewer: NextAuth wins when it has a user, otherwise a stored
 * Rayu session (resolved after mount). Null means signed out.
 */
export function useViewer(): Viewer | null {
  const { data: session } = useSession()
  const [stored, setStored] = useState<Viewer | null>(null)

  useEffect(() => {
    // Client-only read; see the hydration note above.
    setStored(viewerFromStoredSession())
  }, [])

  // Local preview: the fixed mock identity wins over any real NextAuth user and
  // never reads localStorage.
  if (isDevMockSessionEnabled()) return viewerFromStoredSession()

  if (session?.user) {
    return {
      name: session.user.name ?? null,
      email: session.user.email ?? null,
      image: session.user.image ?? null,
    }
  }
  return stored
}
