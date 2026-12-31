'use client'

/**
 * Authenticated dashboard frame for app/(app).
 *
 * The dashboard is part of the public RayuCode website, not a separate app:
 * app/(app)/layout.tsx wraps this shell in the same SiteChrome header,
 * Blue Aurora blue theme and BlueHomeFooter as the landing page. This
 * component only owns the session gate and the centered 1200px content column
 * — there is no sidebar, mobile nav strip, second header, or duplicate theme
 * and account controls.
 *
 * Auth gating lives here (not in each page): the shell renders a skeleton
 * while the session resolves, a "Sign in to continue" surface when there is
 * no token, and an error surface when the Rayu exchange failed. It never
 * auto-redirects: the sign-in link carries the protected pathname with its
 * query and hash as an encoded `next` parameter so sign-in returns to the
 * same dashboard page. Never gate on NextAuth status: an email/password user
 * holds a Rayu token with no NextAuth cookie.
 */
import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useSearchParams } from 'next/navigation'
import { ArrowRight } from 'lucide-react'
import { useCustomer } from '@/lib/useCustomer'
import { Skeleton } from './ui'

/** A protected app-group path: exact /dashboard or any child route. */
function isProtectedReturnPath(value: string): boolean {
  return /^\/dashboard(?:[/?#]|$)/.test(value)
}

/**
 * The full current location, including query and hash. The query comes from
 * the router so client-side search changes update the gate link; the hash
 * never reaches the server, so it is read after mount and on hashchange.
 */
function useReturnPath(pathname: string | null): string {
  const searchParams = useSearchParams()
  const search = searchParams.toString()
  const [hash, setHash] = useState('')

  useEffect(() => {
    const read = () => setHash(window.location.hash)
    read()
    window.addEventListener('hashchange', read)
    return () => window.removeEventListener('hashchange', read)
  }, [pathname, search])

  const path = pathname ?? ''
  return `${path}${search ? `?${search}` : ''}${hash}`
}

/* ------------------------------------------------------------------ gating */

function ShellSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      <Skeleton h={10} w={72} />
      <Skeleton h={30} w={240} />
      <Skeleton h={14} w={440} className="max-w-full" />
      <Skeleton h={168} />
      <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(200px,1fr))]">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} h={104} />
        ))}
      </div>
    </div>
  )
}

function Gate({
  title,
  body,
  detail,
  returnPath,
}: {
  title: string
  body: string
  detail?: string
  returnPath?: string | null
}) {
  const signInHref =
    returnPath && isProtectedReturnPath(returnPath)
      ? `/sign-in?next=${encodeURIComponent(returnPath)}`
      : '/sign-in'
  return (
    <div className="rc-gate" role="region" aria-label={title}>
      <div className="rc-gate-inner mx-auto flex max-w-[880px] flex-col items-center justify-center px-2 py-14 text-center sm:px-6">
        <Link href="/" aria-label="RayuCode home" className="flex items-center gap-2.5 rounded-lg">
          <Image className="block h-9 w-9" src="/rayu-fox.png" width={36} height={36} alt="" />
          <span className="rc-gate-title text-[20px] text-[var(--ink-strong)]">Rayu Code</span>
        </Link>

        <h1 className="rc-gate-title mt-10 max-w-[20ch] text-balance text-[clamp(36px,6vw,60px)] leading-[1.06] text-[var(--ink-strong)]">
          Your dashboard is ready when you are.
        </h1>
        <p className="mt-5 max-w-[52ch] text-[15px] leading-[1.65] text-[var(--body)]">
          {body}
        </p>
        <div className="mt-8">
          <Link href={signInHref} className="rc-gate-cta">
            Sign in to continue
            <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--mute)]">
          {detail ?? 'Your session continues where it left off'}
        </p>

        <SessionPreview />
      </div>
    </div>
  )
}

/** Static preview of the dashboard: structure, never invented balances. */
function SessionPreview() {
  return (
    <div className="mt-12 w-full max-w-[680px]">
      <div
        className="gate-demo"
        role="img"
        aria-label="Dashboard preview: plan and credits at a glance with one usage meter and four dashboard tiles."
      >
        <div className="gate-demo-bar" aria-hidden="true">
          <span className="gate-demo-brand">
            {/* eslint-disable-next-line @next/next/no-img-element -- 16px static mark */}
            <img src="/rayu-fox.png" alt="" width={16} height={16} className="block" />
            Rayu Code
          </span>
          <span>Dashboard</span>
        </div>
        <div className="gate-demo-body" aria-hidden="true">
          <div className="gate-demo-title">Plan and credits at a glance</div>
          <div className="gate-demo-sub">One meter traces the month from used to resets.</div>
          <div className="gate-demo-meter">
            <span />
          </div>
          <div className="gate-demo-stops">
            <span>Used</span>
            <span>Remaining</span>
            <span>Resets</span>
          </div>
          <div className="gate-demo-grid">
            <div className="gate-demo-tile">
              <b>Usage</b>
              <span>Daily credits and requests</span>
            </div>
            <div className="gate-demo-tile">
              <b>Credits</b>
              <span>Top up and history</span>
            </div>
            <div className="gate-demo-tile">
              <b>API keys</b>
              <span>Secret keys for your apps</span>
            </div>
            <div className="gate-demo-tile">
              <b>Plan</b>
              <span>Subscription and receipts</span>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-[11.5px] text-[var(--mute)]">
        Preview of the dashboard — your own plan, credits, and usage appear after you sign in.
      </p>
    </div>
  )
}

/* -------------------------------------------------------------------- shell */

export default function CustomerShell({ children }: { children: ReactNode }) {
  const { token, ready, authError } = useCustomer()
  const pathname = usePathname()
  const returnPath = useReturnPath(pathname)

  const content = !ready ? (
    <ShellSkeleton />
  ) : authError ? (
    <Gate
      title="Sign-in problem"
      body={authError}
      detail="Authentication error"
      returnPath={returnPath}
    />
  ) : !token ? (
    <Gate
      title="Sign in to continue"
      returnPath={returnPath}
      body="The dashboard shows your usage, credits, plan, API keys, and team. Nothing here loads until you have a Rayu session."
    />
  ) : (
    children
  )

  return (
    <div className="rc">
      <div className="rc-page">{content}</div>
    </div>
  )
}
