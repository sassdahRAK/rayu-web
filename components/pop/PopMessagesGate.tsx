'use client'

/**
 * Dashboard mount: reads the ONE app-shell session instance and hands the live
 * token to <PopMessages>. Signed-out dashboard visitors still get anonymous
 * announcements, so a ready session with no token renders with `token={null}`.
 */
import { useCustomer } from '@/lib/useCustomer'
import { PopMessages } from './PopMessages'

export function PopMessagesGate() {
  const { token, ready } = useCustomer()
  if (!ready) return null
  return <PopMessages token={token} />
}
