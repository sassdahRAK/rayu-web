'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LogIn } from 'lucide-react'
import AccountMenu from '../components/AccountMenu'
import { useViewer } from '@/components/app/useViewer'
import s from './docs.module.css'

/**
 * Right side of the docs top bar: the account control, then one primary action.
 * (The theme toggle lives beside this in `.topTools`, before the divider, so it
 * is not part of the account control.)
 *
 * THREE fixes live here, all about matching the marketing nav:
 *
 * 1. Signed-in detection is `useViewer()`, not `useSession()`. NextAuth is only
 *    one of two ways a browser holds a Rayu session; CLI, demo and
 *    email/password sign-ins live in `localStorage['rayu_session']` and have no
 *    cookie, so the old code showed "Sign in" above a page that was plainly
 *    signed in. Same hook as SiteNav, so the two cannot drift again.
 * 2. There is exactly ONE account control when signed in. The old markup
 *    rendered the menu AND the "Get started" button, so a signed-in reader was
 *    offered a sign-up CTA.
 * 3. The primary action matches the session: `Install` when signed in, `Get
 *    started` when not. Marketing always shows Install, but a signed-out reader
 *    on a docs page has no reason to be sent at an installer before they have an
 *    account, and asking them to sign up is the action that actually unblocks
 *    them. Signed-in readers already have the account, so they get the install
 *    path.
 */
export default function DocsAccount() {
  const viewer = useViewer()
  // Same rule SiteNav uses, so `aria-current` means the same thing in both bars.
  const pathname = usePathname()
  const installActive = pathname === '/download' || pathname?.startsWith('/download/')

  return (
    <div className={s.account}>
      {viewer ? <AccountMenu user={viewer} className={s.acct} /> : (
        <Link href="/sign-in" className={`hbtn hbtn-white ${s.signIn}`}>
          <LogIn size={15} strokeWidth={1.75} aria-hidden="true" className={s.signInIcon} />
          <span>Sign in</span>
        </Link>
      )}
      {/* Rightmost slot: the one primary action. Rendered after the account
          control so it is last in DOM and tab order, matching the marketing bar
          where Install follows the account button. */}
      {viewer ? (
        <Link
          href="/download"
          className={`hbtn hbtn-primary ${s.cta}`}
          aria-current={installActive ? 'page' : undefined}
        >
          Install
        </Link>
      ) : (
        <Link href="/sign-up" className={`hbtn hbtn-primary ${s.getStarted}`}>Get started</Link>
      )}
    </div>
  )
}
