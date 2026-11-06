'use client'

/**
 * Admin-authored announcement popup.
 *
 * Fetches `/pop-messages/active` once per load, keeps only messages whose id is
 * not already in the per-browser-session `rayu_pop_seen` cookie, marks the whole
 * unseen batch seen, and shows them as ONE queued modal (`Message i of N`).
 * Every failure path is silent: a broken announcement endpoint must never
 * disturb the page.
 *
 * Identity: `token === undefined` means "resolve from storage" (public site);
 * a string uses that token; `null` is anonymous.
 */
import { useCallback, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Button, Dialog } from '@/components/app/ui'
import { apiUrl } from '@/lib/config'
import { isSafePopMessageUrl } from '@/lib/popMessageUrl'
import { markSeen, readSeenCookie } from '@/lib/popMessageSession'
import { getFreshStoredSession } from '@/lib/useRayuToken'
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

const TONE_ACCENT: Record<PopTone, string> = {
  info: 'var(--primary)',
  success: 'var(--primary)',
  warning: '#f5a524',
  danger: 'var(--danger)',
}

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
  return fetch(apiUrl('/pop-messages/active'), { cache: 'no-store', headers })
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

const CTA_CLASS =
  'inline-flex h-10 items-center justify-center whitespace-nowrap rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-4 text-sm font-semibold text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]'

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

export function PopMessages({ token }: { token?: string | null }) {
  const pathname = usePathname()
  const skipped = isSkipped(pathname)
  const [queue, setQueue] = useState<PopMessageItem[]>([])
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (skipped) {
      setOpen(false)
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
      setOpen(true)
    }

    void run()
    return () => {
      cancelled = true
    }
  }, [token, skipped])

  const close = useCallback(() => setOpen(false), [])

  // Dialog handles backdrop + close button; Escape is ours.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, close])

  if (!open || queue.length === 0) return null

  const message = queue[index] ?? queue[0]
  const total = queue.length
  const accent = TONE_ACCENT[message.tone]
  const title = message.title?.trim() || 'Announcement'
  const ctaLabel = message.ctaLabel?.trim() ?? ''
  const cta =
    ctaLabel && message.ctaUrl && isSafePopMessageUrl(message.ctaUrl)
      ? { label: ctaLabel, url: message.ctaUrl }
      : null
  const external = cta ? /^https:\/\//i.test(cta.url) : false

  const footer = (
    <>
      {cta ? (
        <a
          href={cta.url}
          className={CTA_CLASS}
          onClick={close}
          {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {cta.label}
        </a>
      ) : null}
      {total > 1 ? (
        <>
          <Button variant="outline" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0}>
            Back
          </Button>
          {index < total - 1 ? (
            <Button variant="primary" onClick={() => setIndex((i) => Math.min(total - 1, i + 1))}>
              Next
            </Button>
          ) : (
            <Button variant="primary" onClick={close}>
              Got it
            </Button>
          )}
        </>
      ) : (
        <Button variant="primary" onClick={close}>
          Got it
        </Button>
      )}
    </>
  )

  return (
    <Dialog open={open} onClose={close} title={title} footer={footer}>
      <div className={s.rule} style={{ background: accent }} aria-hidden="true" />
      {total > 1 ? <p className={s.counter}>{`Message ${index + 1} of ${total}`}</p> : null}
      {message.imageUrl && isSafePopMessageUrl(message.imageUrl) ? (
        // Arbitrary remote host: next/image would reject an unconfigured domain.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className={s.image}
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
    </Dialog>
  )
}
