'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { HOME_PATH, hasStoredSession, homeLink } from '@/lib/homeNavigation'
import s from './auth.module.css'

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

const ICONS = {
  check: <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />,
  alert: <><path d="M8 4.5v4.2" /><path d="M8 11.2v.3" /></>,
  link: <><path d="M6.5 9.5 9.5 6.5" /><path d="M7 4.5 8.2 3.3a2.8 2.8 0 0 1 4 4L11 8.5" /><path d="M9 11.5 7.8 12.7a2.8 2.8 0 0 1-4-4L5 7.5" /></>,
  user: <><circle cx="8" cy="5.5" r="2.5" /><path d="M3 13.5c.8-2.4 2.7-3.5 5-3.5s4.2 1.1 5 3.5" /></>,
  gift: <><rect x="2.5" y="6" width="11" height="7.5" rx="1.5" /><path d="M2.5 8.5h11M8 6v7.5M8 6S6.8 2.8 5 3.4C3.6 3.9 4.6 6 8 6Zm0 0s1.2-3.2 3-2.6C12.4 3.9 11.4 6 8 6Z" /></>,
} as const

export function Icon({ name, size = 16 }: { name: keyof typeof ICONS; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  )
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
