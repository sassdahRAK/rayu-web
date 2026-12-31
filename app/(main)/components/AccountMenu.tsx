'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Session } from 'next-auth'
import { ChevronDown, Globe, LogOut } from 'lucide-react'
import { signOutToLanding } from '@/lib/homeNavigation'
import { ACCOUNT_MENU, STUDIO_URL } from '@/lib/siteNav'
import { useConfirmSignOut } from '@/components/app/ConfirmSignOut'
import { ACCOUNT_GROUP_TITLE, accountLook } from './accountNav'
import NavAccountSummaryView from './NavAccountSummary'
import { notifySamePageHash } from './navHash'
import { CHROME_TEXT, useRelayLang } from './relayLang'
import { useNavAccountSummary } from './useNavAccountSummary'
import styles from './AccountMenu.module.css'

const ACCOUNT_GROUP_ORDER = ['billing', 'account'] as const

/**
 * The signed-in account button and its menu, shared by the site nav and the
 * docs top bar. Closes on route change, outside press and Escape (returning
 * focus to the trigger). Arrow keys move between items.
 *
 * The sign-out item still routes through the shared confirm dialog; the menu
 * closes first so the two overlays are never on screen together.
 */
export default function AccountMenu({
  user,
  className = '',
}: {
  user: NonNullable<Session['user']>
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const pathname = usePathname()
  const [lang] = useRelayLang()
  const text = CHROME_TEXT[lang]
  const km = lang === 'km'
  const kmProps = km ? { lang: 'km' as const } : {}
  const { requestSignOut, signOutDialog } = useConfirmSignOut(signOutToLanding)
  const menuId = useId()
  const triggerId = useId()
  const summary = useNavAccountSummary(open)
  const look = accountLook(text)
  const groups = ACCOUNT_GROUP_ORDER.map((group) => ({
    id: group,
    title: ACCOUNT_GROUP_TITLE[group](text),
    items: ACCOUNT_MENU.filter((item) => item.group === group),
  }))

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const items = () =>
      Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setOpen(false)
        btnRef.current?.focus()
        return
      }
      const list = items()
      if (list.length === 0) return
      const at = list.indexOf(document.activeElement as HTMLElement)
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        list[(at + 1 + list.length) % list.length]?.focus()
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        list[(at - 1 + list.length) % list.length]?.focus()
      } else if (e.key === 'Home') {
        e.preventDefault()
        list[0]?.focus()
      } else if (e.key === 'End') {
        e.preventDefault()
        list[list.length - 1]?.focus()
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const initial = (user.name?.[0] ?? user.email?.[0] ?? 'R').toUpperCase()

  return (
    <div ref={wrap} className={`acct${className ? ` ${className}` : ''}`}>
      <button
        ref={btnRef}
        id={triggerId}
        className="hbtn hbtn-white"
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault()
            setOpen(true)
            requestAnimationFrame(() => {
              menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
            })
          }
        }}
      >
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote avatar from the OAuth provider
          <img className="avatar" src={user.image} alt="" width={24} height={24} referrerPolicy="no-referrer" />
        ) : (
          <span className="avatar" aria-hidden="true">
            {initial}
          </span>
        )}
        <span className="acct-name" {...(km && !user.name ? kmProps : {})}>
          {user.name?.split(' ')[0] ?? text.account}
        </span>
        <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" />
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          className={`acct-menu ${styles.menu}`}
          role="menu"
          aria-labelledby={triggerId}
        >
          <div className="acct-who">
            <b {...(km && !user.name ? kmProps : {})}>{user.name ?? text.rayuAccount}</b>
            {user.email && <small>{user.email}</small>}
          </div>
          {summary && (
            <NavAccountSummaryView summary={summary} text={text} km={km} className={styles.summarySlot} />
          )}
          {groups.map((group, index) => (
            <div key={group.id} className={styles.group}>
              {index > 0 && <div className={styles.sep} role="separator" />}
              <div className={styles.groupLabel} {...(km ? kmProps : {})}>
                {group.title}
              </div>
              {group.items.map((item) => {
                const { label, Icon } = look[item.key]
                return (
                  <Link
                    key={item.key}
                    role="menuitem"
                    href={item.href}
                    onClick={(e) => {
                      notifySamePageHash(e, item.href)
                      setOpen(false)
                    }}
                    {...(km ? kmProps : {})}
                  >
                    <Icon size={15} strokeWidth={1.6} aria-hidden="true" />
                    {label}
                  </Link>
                )
              })}
            </div>
          ))}
          <div className={styles.sep} role="separator" />
          <a
            role="menuitem"
            href={STUDIO_URL}
            onClick={() => setOpen(false)}
          >
            <Globe size={15} strokeWidth={1.6} aria-hidden="true" />
            Rayu Studio
          </a>
          <button
            role="menuitem"
            type="button"
            className="acct-out"
            {...(km ? kmProps : {})}
            onClick={() => {
              setOpen(false)
              requestSignOut()
            }}
          >
            <LogOut size={15} strokeWidth={1.6} aria-hidden="true" />
            <span {...(km ? kmProps : {})}>{text.signOut}</span>
          </button>
        </div>
      )}
      {signOutDialog}
    </div>
  )
}
