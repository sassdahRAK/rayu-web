'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { HOME_PATH, hasStoredSession, homeLink } from '@/lib/homeNavigation'
import s from './auth.module.css'
import { Check, CircleAlert, Gift, Link2, UserRound } from 'lucide-react'

/**
 * Presentational frame shared by /sign-in, /sign-up, /cli-login, /vscode-login
 * and /studio-login. SiteChrome renders the `.rs` token root for these routes
 * but no nav or footer, so this draws the logo, the centred card and a footer
 * line. It holds no auth logic: every page keeps its own signIn calls,
 * exchanges and redirects, and passes finished markup in as children.
 */
export default function AuthShell({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow?: string
  title: React.ReactNode
  intro?: React.ReactNode
  children?: React.ReactNode
}) {
  // Same rule as the site nav logo: canonical "/" unless this browser holds a
  // session, where "/" would bounce to the dashboard.
  const [home, setHome] = useState(HOME_PATH)
  useEffect(() => {
    if (hasStoredSession()) setHome(homeLink())
  }, [])

  return (
    <div className={s.page}>
      <header className={s.top}>
        <Link className={s.brand} href={home} aria-label="Rayu Code home">
          <Image className={s.logo} src="/rayu-fox.png" width={32} height={32} alt="" priority />
          Rayu Code
        </Link>
      </header>

      <main className={s.center}>
        <section className={s.card} aria-labelledby="auth-title">
          {eyebrow && <div className={`label ${s.eyebrow}`}>{eyebrow}</div>}
          <h1 id="auth-title" className={s.title}>{title}</h1>
          {intro && <p className={s.intro}>{intro}</p>}
          {children && <div className={s.body}>{children}</div>}
        </section>
      </main>

      <footer className={s.foot}>
        <span>© {new Date().getFullYear()} Rayu Code</span>
        <Link href="/terms">Terms</Link>
        <Link href="/docs">Docs</Link>
        <a href="https://t.me/rayucode">Support</a>
      </footer>
    </div>
  )
}

export { s as authStyles }

/* ---------- Small presentational pieces used inside the card ---------- */

const ICONS = { check: Check, alert: CircleAlert, link: Link2, user: UserRound, gift: Gift } as const

export function Icon({ name, size = 16 }: { name: keyof typeof ICONS; size?: number }) {
  const C = ICONS[name]
  return <C size={size} strokeWidth={1.6} aria-hidden="true" />
}

/** The client being paired (terminal, VS Code, Studio). */
export function ClientCard({ icon, name, meta }: { icon: React.ReactNode; name: string; meta: React.ReactNode }) {
  return (
    <div className={s.client}>
      <div className={s.clientIcon}>{icon}</div>
      <div>
        <div className={s.clientName}>{name}</div>
        <div className={s.clientMeta}>{meta}</div>
      </div>
    </div>
  )
}

export type StepState = 'todo' | 'current' | 'done'

/** Numbered progress list for the device and Studio handoffs. */
export function Steps({ items }: { items: { label: string; state: StepState }[] }) {
  return (
    <ol className={s.steps} aria-label="Progress">
      {items.map((it, i) => (
        <li key={it.label} className={s.step} data-state={it.state} aria-current={it.state === 'current' ? 'step' : undefined}>
          <span className={s.stepDot} aria-hidden="true">
            {it.state === 'done' ? <Icon name="check" size={12} /> : i + 1}
          </span>
          {it.label}
          {it.state === 'done' && <span className="sr-only"> (done)</span>}
        </li>
      ))}
    </ol>
  )
}

/** One status panel: loading, success, error or neutral notice. */
export function Status({
  tone = 'neutral',
  title,
  children,
  detail,
}: {
  tone?: 'neutral' | 'loading' | 'ok' | 'error'
  title: React.ReactNode
  children?: React.ReactNode
  detail?: React.ReactNode
}) {
  const live = tone === 'error' ? 'alert' : 'status'
  return (
    <div className={s.status} data-tone={tone} role={live} aria-live={tone === 'error' ? 'assertive' : 'polite'}>
      <span className={s.statusIcon} aria-hidden="true">
        {tone === 'loading' ? <span className={s.spinner} /> : tone === 'ok' ? <Icon name="check" size={14} /> : tone === 'error' ? <Icon name="alert" size={14} /> : <Icon name="link" size={14} />}
      </span>
      <div>
        <div className={s.statusTitle}>{title}</div>
        {children && <div className={s.statusText}>{children}</div>}
        {detail && <div className={s.statusDetail}>{detail}</div>}
      </div>
    </div>
  )
}

/** Suspense fallback shared by every auth page. */
export function AuthLoading({ title }: { title: string }) {
  return (
    <AuthShell title={title}>
      <Status tone="loading" title="Loading…" />
    </AuthShell>
  )
}
