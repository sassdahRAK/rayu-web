'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Maximize2, X } from 'lucide-react'
import SupportChatThread from './SupportChatThread'
import { useRelayLang } from './relayLang'
import s from './supportChat.module.css'

/** Auth flows and the full-page chat draw their own frame; never float over them. */
const HIDDEN = /^\/(sign-in|sign-up|cli-login|vscode-login|studio-login|chatbot)(\/|$)/

const WIDGET_TEXT = {
  en: {
    title: 'Rayu',
    ask: 'Ask Rayu',
    openFull: 'Open the full chat page',
    close: 'Close support chat',
  },
  km: {
    title: 'រាយុកូដ',
    ask: 'សួរ Rayu',
    openFull: 'បើកទំព័រជជែកពេញលេញ',
    close: 'បិទជជែកជំនួយ',
  },
} as const

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'

export default function SupportChatWidget(): React.ReactElement | null {
  const pathname = usePathname()
  const hidden = HIDDEN.test(pathname ?? '')
  const [lang] = useRelayLang()
  const km = lang === 'km'
  const kmProps = km ? { lang: 'km' as const } : {}
  const t = WIDGET_TEXT[lang]

  const [open, setOpen] = useState(false)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const openPanel = useCallback(() => {
    setOpen(true)
    requestAnimationFrame(() =>
      panelRef.current?.querySelector<HTMLTextAreaElement>('textarea')?.focus(),
    )
  }, [])

  const closePanel = useCallback(() => {
    setOpen(false)
    launcherRef.current?.focus()
  }, [])

  // Esc closes; Tab is trapped inside the open panel.
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closePanel()
        return
      }
      if (event.key !== 'Tab' || !panelRef.current) return
      const nodes = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((node) => node.offsetParent !== null)
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, closePanel])

  // Navigating onto a hidden route closes the panel without stealing focus.
  useEffect(() => {
    if (hidden) setOpen(false)
  }, [hidden])

  if (hidden) return null

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        className={s.launcher}
        aria-label={t.ask}
        aria-expanded={open}
        aria-controls="support-chat-panel"
        onClick={() => (open ? closePanel() : openPanel())}
        {...kmProps}
      >
        <span className={s.launcherHint} aria-hidden="true">{t.ask}</span>
        <Image
          className={s.launcherLogo}
          src="/brand/Fox.svg"
          width={34}
          height={34}
          alt=""
          aria-hidden="true"
          unoptimized
        />
        <span className={s.launcherDot} aria-hidden="true" />
      </button>

      {open && <div className={s.backdrop} onClick={closePanel} aria-hidden="true" />}

      {/*
        The panel stays mounted so a close/reopen keeps the conversation (and the
        greeting is created once). `inert` keeps it out of the tab order while
        closed; CSS handles the entrance/exit transition.
      */}
      <div
        id="support-chat-panel"
        ref={panelRef}
        className={`${s.panel}${open ? ` ${s.panelOpen}` : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="support-chat-title"
        aria-hidden={!open}
        inert={!open}
      >
        <header className={s.head}>
          <Image
            className={s.mark}
            src="/brand/Fox.svg"
            width={30}
            height={30}
            alt=""
            aria-hidden="true"
            unoptimized
          />
          <h2 id="support-chat-title" className={s.title} {...kmProps}>{t.title}</h2>
          <div className={s.headActions}>
            <Link
              href="/chatbot"
              className={s.iconBtn}
              aria-label={t.openFull}
              title={t.openFull}
              {...kmProps}
            >
              <Maximize2 size={18} strokeWidth={1.75} aria-hidden="true" />
            </Link>
            <button
              type="button"
              className={s.iconBtn}
              onClick={closePanel}
              aria-label={t.close}
              title={t.close}
              {...kmProps}
            >
              <X size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </header>
        <SupportChatThread variant="widget" />
      </div>
    </>
  )
}
