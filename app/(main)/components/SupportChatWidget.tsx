'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Maximize2, X } from 'lucide-react'
import SupportChatThread from './SupportChatThread'
import s from './supportChat.module.css'

/** Auth flows and the full-page chat draw their own frame; never float over them. */
const HIDDEN = /^\/(sign-in|sign-up|cli-login|vscode-login|studio-login|chatbot)(\/|$)/

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'

export default function SupportChatWidget(): React.ReactElement | null {
  const pathname = usePathname()
  const hidden = HIDDEN.test(pathname ?? '')

  const [open, setOpen] = useState(false)
  /** "Assistant is available" card shown once per tab while the panel is closed. */
  const [teaser, setTeaser] = useState(false)
  const launcherRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const openPanel = useCallback(() => {
    setOpen(true)
    setTeaser(false)
    try {
      sessionStorage.setItem('rayu-support-teaser', '1')
    } catch {
      /* storage unavailable */
    }
    requestAnimationFrame(() =>
      panelRef.current?.querySelector<HTMLTextAreaElement>('textarea')?.focus(),
    )
  }, [])

  const closePanel = useCallback(() => {
    setOpen(false)
    launcherRef.current?.focus()
  }, [])

  // Announce the assistant shortly after the first page view of the session.
  // Dismissible, shown once per tab, and never while the panel is open or on
  // an auth/chat route.
  useEffect(() => {
    if (hidden) return
    let seen = true
    try {
      seen = sessionStorage.getItem('rayu-support-teaser') === '1'
    } catch {
      /* storage unavailable: treat as unseen */
    }
    if (seen) return
    const timer = window.setTimeout(() => setTeaser(true), 1200)
    return () => window.clearTimeout(timer)
  }, [hidden])

  const dismissTeaser = useCallback(() => {
    setTeaser(false)
    try {
      sessionStorage.setItem('rayu-support-teaser', '1')
    } catch {
      /* storage unavailable */
    }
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
      {teaser && !open && (
        <div className={s.teaser} role="status">
          <button type="button" className={s.teaserOpen} onClick={openPanel}>
            <span className={s.teaserAvatar}>
              <Image src="/rayu-fox.png" width={22} height={22} alt="" aria-hidden="true" />
            </span>
            <span className={s.teaserBody}>
              <span className={s.teaserTitle}>RayuCode AI assistant is here</span>
              <span className={s.teaserText}>
                Ask about API keys, install, providers or plans. Answers come from the official docs.
              </span>
            </span>
          </button>
          <button
            type="button"
            className={s.teaserClose}
            onClick={dismissTeaser}
            aria-label="Dismiss assistant notice"
          >
            <X size={13} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      )}

      <button
        ref={launcherRef}
        type="button"
        className={s.launcher}
        aria-label="Ask Rayu"
        aria-expanded={open}
        aria-controls="support-chat-panel"
        onClick={() => (open ? closePanel() : openPanel())}
      >
        <Image
          className={s.launcherLogo}
          src="/rayu-fox.png"
          width={32}
          height={32}
          alt=""
          aria-hidden="true"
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
          <span className={s.avatarTile}>
            <Image src="/rayu-fox.png" width={26} height={26} alt="" aria-hidden="true" />
          </span>
          <div className={s.headText}>
            <h2 id="support-chat-title" className={s.title}>Rayu</h2>
            <p className={s.sub}>
              <span className={s.onlineDot} aria-hidden="true" />
              Online · answers from the docs
            </p>
          </div>
          <Link
            href="/chatbot"
            className={s.iconBtn}
            aria-label="Open the full chat page"
            title="Open the full chat page"
          >
            <Maximize2 size={16} strokeWidth={1.8} aria-hidden="true" />
          </Link>
          <button type="button" className={s.iconBtn} onClick={closePanel} aria-label="Close support chat">
            <X size={17} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </header>
        <SupportChatThread variant="widget" />
      </div>
    </>
  )
}
