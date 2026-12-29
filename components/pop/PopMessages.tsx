'use client'

/**
 * Admin-authored announcement popup — "the note that lands".
 *
 * Fetches `/pop-messages/active` once per load, keeps only messages whose id is
 * not already in the per-browser-session `rayu_pop_seen` cookie, marks the whole
 * unseen batch seen, and shows them as ONE queued card. Every failure path is
 * silent: a broken announcement endpoint must never disturb the page.
 *
 * Identity: `token === undefined` means "resolve from storage" (public site);
 * a string uses that token; `null` is anonymous.
 *
 * Presentation is deliberately its own shell rather than the shared `Dialog`:
 * this surface needs an entrance/exit animation, a focus trap, scroll locking
 * and a per-tone accent, and none of that belongs in a primitive every admin
 * screen also uses.
 */
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Gift, X } from 'lucide-react'
import { Button } from '@/components/app/ui'
import { apiUrl } from '@/lib/config'
import { isSafePopMessageUrl } from '@/lib/popMessageUrl'
import { markSeen, readSeenCookie } from '@/lib/popMessageSession'
import { getFreshStoredSession } from '@/lib/useRayuToken'
import { useRelayLang } from '@/app/(main)/components/relayLang'
import s from './popMessages.module.css'

export type PopTone = 'info' | 'success' | 'warning' | 'danger'

export interface PopMessageItem {
  id: number
  title: string | null
  body: string
  tone: PopTone
  ctaLabel: string | null
  ctaUrl: string | null
  imageUrl: string | null
}

/** Auth + bridge routes never show the popup (they own their own flow). */
const SKIP_ROUTES = ['/sign-in', '/sign-up', '/cli-login', '/vscode-login', '/studio-login']

const TONES: PopTone[] = ['info', 'success', 'warning', 'danger']

/** Announcements use the brand accent. Status messages use their semantic tone. */
const TONE_THEME: Record<
  PopTone,
  { accent: string; soft: string; glow: string }
> = {
  info: {
    accent: '#895ef6',
    soft: 'rgba(137, 94, 246, 0.12)',
    glow: 'rgba(137, 94, 246, 0.30)',
  },
  success: {
    accent: '#00d992',
    soft: 'rgba(0, 217, 146, 0.12)',
    glow: 'rgba(0, 217, 146, 0.30)',
  },
  warning: {
    accent: '#f5a524',
    soft: 'rgba(245, 165, 36, 0.12)',
    glow: 'rgba(245, 165, 36, 0.32)',
  },
  danger: {
    accent: '#ff4d5e',
    soft: 'rgba(255, 77, 94, 0.12)',
    glow: 'rgba(255, 77, 94, 0.32)',
  },
}

/** How long the exit animation runs before the card unmounts. */
const EXIT_MS = 170

function parseItem(raw: unknown): PopMessageItem | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'number' || !Number.isSafeInteger(r.id) || r.id <= 0) return null
  if (typeof r.body !== 'string' || r.body.trim() === '') return null
  const tone = TONES.includes(r.tone as PopTone) ? (r.tone as PopTone) : 'info'
  return {
    id: r.id,
    body: r.body,
    title: typeof r.title === 'string' ? r.title : null,
    tone,
    ctaLabel: typeof r.ctaLabel === 'string' ? r.ctaLabel : null,
    ctaUrl: typeof r.ctaUrl === 'string' ? r.ctaUrl : null,
    imageUrl: typeof r.imageUrl === 'string' ? r.imageUrl : null,
  }
}

async function requestActive(token: string | null): Promise<Response> {
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  return fetch(apiUrl('/pop-messages/active?product=web'), { cache: 'no-store', headers })
}

async function fetchActive(token: string | null): Promise<PopMessageItem[]> {
  try {
    let res = await requestActive(token)
    // A stale session must still receive anonymous announcements, never an error.
    if (res.status === 401 && token) res = await requestActive(null)
    if (!res.ok) return []
    const data: unknown = await res.json()
    if (!Array.isArray(data)) return []
    return data.map(parseItem).filter((item): item is PopMessageItem => item !== null)
  } catch {
    return []
  }
}

function isSkipped(pathname: string | null): boolean {
  if (!pathname) return false
  return SKIP_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Inline markdown is untrusted: no raw HTML (no rehype-raw) and no remote images. */
const MARKDOWN_COMPONENTS: Components = {
  a: ({ href, children }) =>
    isSafePopMessageUrl(href) ? (
      <a href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      <>{children}</>
    ),
  // The dedicated imageUrl field is the only image surface.
  img: () => null,
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'

export function PopMessages({ token }: { token?: string | null }) {
  const pathname = usePathname()
  const skipped = isSkipped(pathname)
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const [queue, setQueue] = useState<PopMessageItem[]>([])
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const exitTimer = useRef<number | null>(null)
  // Unique per mount: the marketing shell and the dashboard gate never coexist
  // in practice, but duplicate ARIA ids would be invalid if they ever did.
  const uid = useId()
  const titleId = `pop-message-title-${uid}`
  const bodyId = `pop-message-body-${uid}`

  useEffect(() => {
    if (skipped) {
      setOpen(false)
      setClosing(false)
      return
    }
    let cancelled = false

    const run = async () => {
      let effectiveToken: string | null
      if (token === undefined) {
        try {
          const session = await getFreshStoredSession()
          effectiveToken = session?.accessToken ?? null
        } catch {
          effectiveToken = null
        }
      } else {
        effectiveToken = token
      }
      if (cancelled) return

      const items = await fetchActive(effectiveToken)
      if (cancelled) return

      const seen = readSeenCookie()
      const unseen = items.filter((item) => !seen.has(item.id))
      if (unseen.length === 0) return

      // Mark the whole batch before opening so it is delivered exactly once per
      // browser session, even if the tab is closed mid-queue.
      markSeen(unseen.map((item) => item.id))
      setQueue(unseen)
      setIndex(0)
      setClosing(false)
      setOpen(true)
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [token, skipped])

  /** Play the exit animation, then unmount. Reduced motion closes instantly. */
  const requestClose = useCallback(() => {
    if (prefersReducedMotion()) {
      setOpen(false)
      setClosing(false)
      return
    }
    setClosing(true)
    if (exitTimer.current) window.clearTimeout(exitTimer.current)
    exitTimer.current = window.setTimeout(() => {
      setOpen(false)
      setClosing(false)
    }, EXIT_MS)
  }, [])

  useEffect(
    () => () => {
      if (exitTimer.current) window.clearTimeout(exitTimer.current)
    },
    [],
  )

  // Focus management, Escape, and scroll lock while the card is up.
  useEffect(() => {
    if (!open) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const card = cardRef.current
    card?.focus({ preventScroll: true })

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        requestClose()
        return
      }
      if (event.key !== 'Tab' || !card) return
      const items = Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE))
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const active = document.activeElement
      if (!card.contains(active)) {
        event.preventDefault()
        first.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      } else if (event.shiftKey && active === first) {
        event.preventDefault()
        last.focus()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.({ preventScroll: true })
    }
  }, [open, requestClose])

  // Advancing the queue replaces the focused button, so keep focus on the card.
  useEffect(() => {
    if (open) cardRef.current?.focus({ preventScroll: true })
  }, [index, open])

  if (!open || queue.length === 0) return null

  const message = queue[index] ?? queue[0]
  const total = queue.length
  const theme = TONE_THEME[message.tone] ?? TONE_THEME.info
  const customTitle = message.title?.trim()
  const title = customTitle || (km ? 'សេចក្តីជូនដំណឹង' : 'Announcement')
  const messageOf = km
    ? `សារ ${index + 1} ក្នុងចំណោម ${total}`
    : `Message ${index + 1} of ${total}`
  const ctaLabel = message.ctaLabel?.trim() ?? ''
  const cta =
    ctaLabel && message.ctaUrl && isSafePopMessageUrl(message.ctaUrl)
      ? { label: ctaLabel, url: message.ctaUrl }
      : null
  const external = cta ? /^https:\/\//i.test(cta.url) : false
  const last = index >= total - 1

  const style = {
    '--pm-accent': theme.accent,
    '--pm-accent-soft': theme.soft,
    '--pm-accent-glow': theme.glow,
  } as React.CSSProperties

  return (
    <div
      className={`${s.backdrop}${closing ? ` ${s.backdropClosing}` : ''}`}
      style={style}
      onClick={requestClose}
    >
      <div className={s.bloom} aria-hidden="true" />

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        tabIndex={-1}
        className={`${s.card}${closing ? ` ${s.cardClosing}` : ''}`}
        onClick={(event) => event.stopPropagation()}
      >
        {/* Signature element: the ribbon draws itself in and carries queue position. */}
        <div className={s.ribbon} aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              className={`${s.seg}${i <= index ? ` ${s.segOn}` : ''}`}
              style={{ '--seg': i } as React.CSSProperties}
            />
          ))}
          <span className={s.glint} />
        </div>

        <div className={s.head}>
          <div className={s.badge} aria-hidden="true">
            <Gift size={20} strokeWidth={1.8} />
          </div>
          <div className={s.headText}>
            {total > 1 ? (
              <p className={s.eyebrow} {...(km ? { lang: 'km' as const } : {})}>
                {messageOf}
              </p>
            ) : null}
            <h2 id={titleId} className={s.title} {...(km && !customTitle ? { lang: 'km' as const } : {})}>
              {title}
            </h2>
          </div>
          <button
            type="button"
            className={s.close}
            onClick={requestClose}
            aria-label={km ? 'បិទសេចក្តីជូនដំណឹង' : 'Dismiss announcement'}
            {...(km ? { lang: 'km' as const } : {})}
          >
            <X size={18} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>

        <div className={s.scroll} id={bodyId}>
          {message.imageUrl && isSafePopMessageUrl(message.imageUrl) ? (
            // Arbitrary remote host: next/image would reject an unconfigured domain.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              className={s.media}
              src={message.imageUrl}
              alt=""
              referrerPolicy="no-referrer"
            />
          ) : null}
          <div className={s.markdown}>
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={MARKDOWN_COMPONENTS}>
              {message.body}
            </ReactMarkdown>
          </div>
        </div>

        <div className={s.footer}>
          {cta ? (
            <a
              href={cta.url}
              className={s.cta}
              onClick={requestClose}
              {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            >
              {cta.label}
            </a>
          ) : null}
          {total > 1 ? (
            <Button
              variant="outline"
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              disabled={index === 0}
              {...(km ? { lang: 'km' as const } : {})}
            >
              {km ? 'ត្រឡប់ក្រោយ' : 'Back'}
            </Button>
          ) : null}
          {last ? (
            <Button
              variant="primary"
              onClick={requestClose}
              {...(km ? { lang: 'km' as const } : {})}
            >
              {km ? 'យល់ហើយ' : 'Got it'}
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={() => setIndex((i) => Math.min(total - 1, i + 1))}
              {...(km ? { lang: 'km' as const } : {})}
            >
              {km ? 'បន្ទាប់' : 'Next'}
            </Button>
          )}
        </div>

        {/* Queue position for screen readers, since the ribbon is decorative. */}
        <p className={s.srOnly} aria-live="polite" {...(km ? { lang: 'km' as const } : {})}>
          {total > 1 ? `${messageOf}. ${title}` : title}
        </p>
      </div>
    </div>
  )
}
