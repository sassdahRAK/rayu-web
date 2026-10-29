'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronDown, Globe, Send, SquareTerminal, Workflow, CodeXml, type LucideIcon } from 'lucide-react'

export interface ProductItem {
  href: string
  title: string
  line: string
  icon: LucideIcon
  external?: boolean
}

/** What Rayu Code ships today, each linked to the page or doc that explains it. */
export const PRODUCT_ITEMS: ProductItem[] = [
  { href: '/download', title: 'Rayu CLI', line: 'The coding agent in any terminal', icon: SquareTerminal },
  { href: '/docs/17-vscode-extension', title: 'VS Code extension', line: 'The same engine inside your editor', icon: CodeXml },
  { href: '/docs/12-orchestrator', title: 'Orchestrator', line: 'Plan with one model, edit with cheaper ones', icon: Workflow },
  { href: '/docs/17-vscode-extension#remote-features-from-the-extension', title: 'Web Bridge', line: 'Drive a CLI session from Rayu Studio', icon: Globe },
  { href: '/docs/16-telegram-bot', title: 'Telegram bot', line: 'Steer a session from your phone', icon: Send },
]

/**
 * The nav's "Product" disclosure. Opens on click or hover (with a short close
 * delay so the pointer can cross the gap), closes on Escape, outside click or
 * focus leaving it, and supports arrow keys between items.
 */
export default function ProductMenu({ pathname }: { pathname: string | null }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Set when hover opened the panel, so the click that usually follows does not close it again.
  const openedByHover = useRef(false)
  const id = useId()
  const active = PRODUCT_ITEMS.some((i) => pathname === i.href || pathname?.startsWith(`${i.href}/`))

  useEffect(() => { setOpen(false) }, [pathname])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus() } }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const hoverOpen = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current)
    if (window.matchMedia('(hover: hover)').matches && !open) { openedByHover.current = true; setOpen(true) }
  }
  const hoverClose = () => {
    if (!window.matchMedia('(hover: hover)').matches) return
    closeTimer.current = setTimeout(() => { openedByHover.current = false; setOpen(false) }, 140)
  }

  const items = () => [...(wrap.current?.querySelectorAll<HTMLAnchorElement>('[data-pm-item]') ?? [])]
  const onKeyDown = (e: React.KeyboardEvent) => {
    const list = items()
    const at = list.indexOf(document.activeElement as HTMLAnchorElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) setOpen(true)
      requestAnimationFrame(() => items()[at < 0 ? 0 : Math.min(list.length - 1, at + 1)]?.focus())
    } else if (e.key === 'ArrowUp' && open) {
      e.preventDefault()
      if (at <= 0) btn.current?.focus()
      else list[at - 1]?.focus()
    }
  }

  return (
    <div
      ref={wrap}
      className="pmenu"
      onMouseEnter={hoverOpen}
      onMouseLeave={hoverClose}
      onKeyDown={onKeyDown}
      onBlur={(e) => { if (!wrap.current?.contains(e.relatedTarget as Node)) setOpen(false) }}
    >
      <button
        ref={btn}
        type="button"
        className={`pmenu-btn${active ? ' is-active' : ''}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          if (openedByHover.current) { openedByHover.current = false; return }
          setOpen((o) => !o)
        }}
      >
        Product
        <ChevronDown size={14} strokeWidth={1.75} aria-hidden="true" className="pmenu-chev" />
      </button>
      <div id={id} className="pmenu-panel" hidden={!open}>
        {PRODUCT_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <Link key={item.title} href={item.href} className="pmenu-item" data-pm-item onClick={() => setOpen(false)}>
              <span className="pmenu-ic"><Icon size={17} strokeWidth={1.6} aria-hidden="true" /></span>
              <span>
                <span className="pmenu-title">{item.title}</span>
                <span className="pmenu-line">{item.line}</span>
              </span>
            </Link>
          )
        })}
        <div className="pmenu-foot">
          <Link href="/download" onClick={() => setOpen(false)}>Install Rayu</Link>
          <a href="https://studio.rayucode.com">Open Rayu Studio</a>
        </div>
      </div>
    </div>
  )
}
