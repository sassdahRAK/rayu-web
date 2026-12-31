'use client'

import { useEffect, useState } from 'react'
import {
  clearNavAccountSummaryCache,
  getNavAccountSummary,
  readCachedNavAccountSummary,
  readNavStoredToken,
  type NavAccountSummary,
} from '@/lib/navAccountSummary'

/**
 * Lazy account summary for the nav popovers. Only reads when `enabled` (a
 * signed-in menu is open), never on page load, and renders nothing when no
 * stored Rayu token or endpoint response is available.
 */
export function useNavAccountSummary(enabled: boolean): NavAccountSummary | null {
  const [state, setState] = useState<{ token: string; summary: NavAccountSummary } | null>(null)

  useEffect(() => {
    if (!enabled) return
    const token = readNavStoredToken()
    if (!token) {
      clearNavAccountSummaryCache()
      setState(null)
      return
    }
    const cached = readCachedNavAccountSummary(token)
    if (cached) {
      setState({ token, summary: cached })
      return
    }
    setState(null)
    let active = true
    void getNavAccountSummary(token).then((summary) => {
      if (active && summary) setState({ token, summary })
    })
    return () => {
      active = false
    }
  }, [enabled])

  return state?.summary ?? null
}
