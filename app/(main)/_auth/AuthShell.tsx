'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import AuroraField from '../_home/AuroraField'
import { useRelayLang } from '../components/relayLang'
import s from './auth.module.css'
import { Check, CircleAlert, Gift, Link2, UserRound } from 'lucide-react'

const AUTH_TEXT = {
  en: {
    homeAria: 'Rayu Code home',
    terms: 'Terms',
    docs: 'Docs',
    support: 'Support',
    loading: 'Loading…',
    progress: 'Progress',
    done: ' (done)',
  },
  km: {
    homeAria: 'ទំព័រដើម Rayu Code',
    terms: 'លក្ខខណ្ឌ',
    docs: 'ឯកសារ',
    support: 'ជំនួយ',
    loading: 'កំពុងផ្ទុក…',
    progress: 'វឌ្ឍនភាព',
    done: ' (រួចរាល់)',
  },
} as const

/**
 * Presentational frame shared by /sign-in, /sign-up, /cli-login, /vscode-login
 * and /studio-login. SiteChrome renders the outer `.rs` root for these routes
 * but no nav or footer, so this draws the Blue Aurora field, the wordmark
 * lockup, the 440px raised card and the footer line. The page root carries
 * `.rs.rs-blue` so the Blue Aurora tokens (blue-aurora.css + blue-home.css)
 * drive both themes. It holds no auth logic: every page keeps its own signIn
 * calls, exchanges and redirects, and passes finished markup in as children.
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
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const kmProps = km ? { lang: 'km' as const } : {}
  const t = AUTH_TEXT[lang]
  const pageRef = useRef<HTMLDivElement>(null)

  /* Cursor-following highlight for the primary actions (buttons and the
     hand-back anchors), delegated from the page root so every route that
     shares this shell gets it with no extra handlers. Writes --a-px/--a-py;
     the CSS fades a radial highlight in on hover / focus-visible. One frame
     per move, off for touch, coarse pointers and prefers-reduced-motion. */
  useEffect(() => {
    const root = pageRef.current
    if (!root) return
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const coarseQuery = window.matchMedia('(hover: none), (pointer: coarse)')
    let raf = 0
    let target: HTMLElement | null = null
    let x = 0
    let y = 0
    const flush = () => {
      raf = 0
      if (!target) return
      target.style.setProperty('--a-px', `${x.toFixed(1)}px`)
      target.style.setProperty('--a-py', `${y.toFixed(1)}px`)
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || coarseQuery.matches || motionQuery.matches) return
      const el = event.target instanceof Element ? event.target.closest<HTMLElement>(`.${s.primary}, .${s.action}`) : null
      if (!el || el.matches(':disabled')) return
      const rect = el.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      target = el
      x = event.clientX - rect.left
      y = event.clientY - rect.top
      if (!raf) raf = window.requestAnimationFrame(flush)
    }
    root.addEventListener('pointermove', onMove)
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      root.removeEventListener('pointermove', onMove)
      if (target) {
        target.style.removeProperty('--a-px')
        target.style.removeProperty('--a-py')
      }
    }
  }, [])

  return (
    <div ref={pageRef} className={`rs rs-blue ${s.page}`}>
      <AuroraField variant="section" intensity={0.4} />
      <header className={s.top}>
        <Link className={s.brand} href="/" aria-label={t.homeAria} {...kmProps}>
          <Image className={s.logo} src="/rayu-fox.png" width={30} height={30} alt="" priority />
          <span className={s.wordmark} lang={km ? 'en' : undefined}>Rayu Code</span>
        </Link>
      </header>

      <main className={s.center} {...kmProps}>
        <section className={s.card} aria-labelledby="auth-title">
          {eyebrow && <div className={s.eyebrow}>{eyebrow}</div>}
          <h1 id="auth-title" className={s.title}>{title}</h1>
          {intro && <p className={s.intro}>{intro}</p>}
          {children && <div className={s.body}>{children}</div>}
        </section>
      </main>

      <footer className={s.foot}>
        <span>© {new Date().getFullYear()} Rayu Code</span>
        <Link href="/terms" {...kmProps}>{t.terms}</Link>
        <Link href="/docs" {...kmProps}>{t.docs}</Link>
        <a href="https://t.me/rayucode" {...kmProps}>{t.support}</a>
      </footer>
    </div>
  )
}

export { s as authStyles }

/* ---------- Small presentational pieces used inside the card ---------- */

const ICONS = { check: Check, alert: CircleAlert, link: Link2, user: UserRound, gift: Gift } as const

export function Icon({ name, size = 16 }: { name: keyof typeof ICONS; size?: number }) {
  const C = ICONS[name]
  return <C size={size} strokeWidth={2} aria-hidden="true" />
}

/** The client being paired (terminal, VS Code, Studio): a graphite app chip. */
export function ClientCard({ icon, name, meta }: { icon: React.ReactNode; name: string; meta: React.ReactNode }) {
  return (
    <div className={s.client}>
      <div className={s.clientIcon} aria-hidden="true">{icon}</div>
      <div className={s.clientText}>
        <div className={s.clientName}>{name}</div>
        <div className={s.clientMeta}>{meta}</div>
      </div>
    </div>
  )
}

export type StepState = 'todo' | 'current' | 'done'

/** Progress list for the device and Studio handoffs, drawn as one 2px trace. */
export function Steps({ items }: { items: { label: string; state: StepState }[] }) {
  const [lang] = useRelayLang()
  const t = AUTH_TEXT[lang]
  return (
    <ol className={s.steps} aria-label={t.progress} {...(lang === 'km' ? { lang: 'km' as const } : {})}>
      {items.map((it, i) => (
        <li key={it.label} className={s.step} data-state={it.state} aria-current={it.state === 'current' ? 'step' : undefined}>
          <span className={s.stepDot} aria-hidden="true">
            {it.state === 'done' ? <Icon name="check" size={16} /> : i + 1}
          </span>
          <span>
            {it.label}
            {it.state === 'done' && <span className="sr-only">{t.done}</span>}
          </span>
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
        {tone === 'loading' ? <span className={s.spinner} /> : tone === 'ok' ? <Icon name="check" size={16} /> : tone === 'error' ? <Icon name="alert" size={16} /> : <Icon name="link" size={16} />}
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
  const [lang] = useRelayLang()
  const t = AUTH_TEXT[lang]
  return (
    <AuthShell title={title}>
      <Status tone="loading" title={t.loading} />
    </AuthShell>
  )
}
