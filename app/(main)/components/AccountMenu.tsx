'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Session } from 'next-auth'
import { ChevronDown, CreditCard, Globe, KeyRound, LayoutDashboard, LogOut, Users } from 'lucide-react'
import { signOutToLanding } from '@/lib/homeNavigation'
import { useConfirmSignOut } from '@/components/app/ConfirmSignOut'

/**
 * The signed-in account button and its menu, shared by the site nav and the
 * docs top bar. Closes on route change, outside click and Escape.
 */
export default function AccountMenu({ user, className = '' }: { user: NonNullable<Session['user']>; className?: string }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  // Close the menu first, THEN show the confirm, so the two overlays are never
  // on screen together. The dialog portals to <body>, so its clicks are not
  // "outside the menu" in any meaningful sense once the menu is gone.
  const { requestSignOut, signOutDialog } = useConfirmSignOut(signOutToLanding)

  useEffect(() => { setOpen(false) }, [pathname])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const initial = (user.name?.[0] ?? user.email?.[0] ?? 'R').toUpperCase()

  return (
    <div ref={wrap} className={`acct${className ? ` ${className}` : ''}`}>
      <button className="hbtn hbtn-white" type="button" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((o) => !o)}>
        {user.image
          // eslint-disable-next-line @next/next/no-img-element -- remote avatar from the OAuth provider
          ? <img className="avatar" src={user.image} alt="" width={20} height={20} referrerPolicy="no-referrer" />
          : <span className="avatar">{initial}</span>}
        <span className="acct-name">{user.name?.split(' ')[0] ?? 'Account'}</span>
        <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" />
      </button>
      {open && (
        <div className="acct-menu" role="menu">
          <div className="acct-who">
            <b>{user.name ?? 'Rayu account'}</b>
            {user.email && <small>{user.email}</small>}
          </div>
          <Link role="menuitem" href="/dashboard"><LayoutDashboard size={15} strokeWidth={1.6} aria-hidden="true" />Dashboard</Link>
          <Link role="menuitem" href="/dashboard/api-keys"><KeyRound size={15} strokeWidth={1.6} aria-hidden="true" />API keys</Link>
          <Link role="menuitem" href="/dashboard/team"><Users size={15} strokeWidth={1.6} aria-hidden="true" />Team</Link>
          <Link role="menuitem" href="/dashboard/plan"><CreditCard size={15} strokeWidth={1.6} aria-hidden="true" />Plan and billing</Link>
          <a role="menuitem" href="https://studio.rayucode.com"><Globe size={15} strokeWidth={1.6} aria-hidden="true" />Rayu Studio</a>
          <button role="menuitem" type="button" onClick={() => { setOpen(false); requestSignOut() }}><LogOut size={15} strokeWidth={1.6} aria-hidden="true" />Sign out</button>
        </div>
      )}
      {signOutDialog}
    </div>
  )
}
