'use client'

import Link from 'next/link'
import { useSession } from 'next-auth/react'
import { LogIn } from 'lucide-react'
import AccountMenu from '../components/AccountMenu'
import s from './docs.module.css'

/**
 * Right side of the docs top bar: the reader's avatar and account menu when
 * signed in, otherwise "Sign in" and "Get started". Renders an empty slot
 * while the session loads so the bar does not jump.
 */
export default function DocsAccount() {
  const { data: session, status } = useSession()

  if (status === 'loading') return <div className={s.account} aria-hidden="true" />

  if (status === 'authenticated' && session?.user) {
    return <div className={s.account}><AccountMenu user={session.user} className={s.acct} /></div>
  }

  return (
    <div className={s.account}>
      <Link href="/sign-in" className={`hbtn hbtn-white ${s.signIn}`}>
        <LogIn size={15} strokeWidth={1.75} aria-hidden="true" className={s.signInIcon} />
        <span>Sign in</span>
      </Link>
      <Link href="/sign-up" className={`hbtn hbtn-primary ${s.getStarted}`}>Get started</Link>
    </div>
  )
}
