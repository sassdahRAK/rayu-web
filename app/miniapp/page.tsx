'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'
import s from './miniapp.module.css'

/**
 * The one Mini App screen: this account's devices and their rayu-cli sessions.
 *
 * READ-ONLY, deliberately. The bot remains the channel for anything that acts —
 * notifications, permission approvals, and `/uninstall` all live there, because a
 * webview cannot receive push notifications and must never be the only path to a
 * destructive operation.
 *
 * AUTHENTICATION is the `initData` string Telegram injects into the webview. It is
 * forwarded as a header and verified server-side against the shared bot token; the
 * page itself never inspects or trusts it.
 */

interface MiniAppSession {
  sessionId: string
  title: string
  cwd: string
  status: string
  attached: boolean
  startedAt: number
}

interface MiniAppDevice {
  deviceId: string
  deviceName: string
  platform: string
  arch: string
  version: string
  status: string
  online: boolean
  lastSeenAt: string
  sessions: MiniAppSession[]
  snapshotStale: boolean
}

interface MiniAppOverview {
  rayuUserId: number
  email: string | null
  devices: MiniAppDevice[]
}

interface TelegramWebApp {
  initData?: string
  ready?: () => void
  colorScheme?: string
  onEvent?: (event: string, handler: () => void) => void
  offEvent?: (event: string, handler: () => void) => void
}

function telegramWebApp(): TelegramWebApp | undefined {
  if (typeof window === 'undefined') return undefined
  return (window as unknown as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp
}

/** Follow Telegram's host colour scheme when launched inside the bot webview. */
function applyHostTheme(app: TelegramWebApp | undefined): void {
  const scheme = app?.colorScheme
  if (scheme === 'dark' || scheme === 'light') {
    document.documentElement.dataset.theme = scheme
  }
}

/** Read the launch credential Telegram injected, if we are inside a webview. */
function readInitData(): string | null {
  const app = telegramWebApp()
  if (!app) return null
  app.ready?.()
  const initData = app.initData
  const present = Boolean(initData && initData.length > 0)
  // Only mirror the host palette when a launch credential exists, so a plain
  // browser tab keeps the site's own saved/OS theme.
  if (present) applyHostTheme(app)
  return present && initData ? initData : null
}

/** Telegram's visual viewport shrink (keyboard open) moves centred states up. */
function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => setOpen(window.innerHeight - vv.height > 140)
    update()
    vv.addEventListener('resize', update)
    window.addEventListener('resize', update)
    return () => {
      vv.removeEventListener('resize', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return open
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'not-in-telegram' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; overview: MiniAppOverview }

export default function MiniAppPage() {
  const [state, setState] = useState<LoadState>({ kind: 'loading' })
  const keyboardOpen = useKeyboardOpen()

  // The host can flip light/dark while the webview is open.
  useEffect(() => {
    const app = telegramWebApp()
    if (!app?.onEvent) return
    const onThemeChanged = () => {
      const present = Boolean(app.initData && app.initData.length > 0)
      if (present) applyHostTheme(app)
    }
    app.onEvent('themeChanged', onThemeChanged)
    return () => app.offEvent?.('themeChanged', onThemeChanged)
  }, [])

  const load = useCallback(async () => {
    const initData = readInitData()
    if (!initData) {
      // Opened in a normal browser rather than from the bot. Distinguished from a
      // rejected credential so the message can be actionable.
      setState({ kind: 'not-in-telegram' })
      return
    }
    try {
      const res = await fetch(apiUrl('/miniapp/overview'), {
        headers: { 'x-telegram-init-data': initData },
      })
      if (!res.ok) {
        // The backend returns a human-readable reason for 401/403 (expired
        // launch, unlinked account, BYO bot), so surface it rather than a status
        // code the user cannot act on.
        const body = (await res.json().catch(() => null)) as {
          message?: string
        } | null
        setState({
          kind: 'error',
          message:
            body?.message ??
            `Could not load your devices (${res.status}). Try reopening from the bot.`,
        })
        return
      }
      setState({ kind: 'ready', overview: (await res.json()) as MiniAppOverview })
    } catch {
      setState({
        kind: 'error',
        message: 'Could not reach Rayu. Check your connection and try again.',
      })
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  if (state.kind === 'loading') {
    return (
      <Centered keyboardOpen={keyboardOpen}>
        <span className={s.loadingDots} aria-hidden="true"><i /><i /><i /></span>
        <p className={s.loadingText} role="status">Loading your devices…</p>
      </Centered>
    )
  }

  if (state.kind === 'not-in-telegram') {
    return (
      <Centered keyboardOpen={keyboardOpen}>
        <div className={s.stateCard}>
          <span className={s.stateNode} aria-hidden="true" />
          <h1 className={s.stateTitle}>Open this from the Rayu bot</h1>
          <p className={s.stateText}>
            This page needs to be launched from Telegram so it can verify who you
            are.
          </p>
        </div>
      </Centered>
    )
  }

  if (state.kind === 'error') {
    return (
      <Centered keyboardOpen={keyboardOpen}>
        <div className={s.stateCard}>
          <span className={s.stateNode} aria-hidden="true" />
          <p className={s.stateText} role="alert">{state.message}</p>
          <button
            type="button"
            onClick={() => {
              setState({ kind: 'loading' })
              void load()
            }}
            className={s.retry}
          >
            Try again
          </button>
        </div>
      </Centered>
    )
  }

  const { devices } = state.overview

  return (
    <main className={`${s.wrap}${keyboardOpen ? ` ${s.keyboardOpen}` : ''}`}>
      <header className={s.head}>
        <h1 className={s.title}>Your devices</h1>
        <p className={s.sub}>
          Read-only. Use the bot to switch sessions or run commands.
        </p>
      </header>

      {devices.length === 0 ? (
        <p className={s.sub}>
          No devices yet. Sign in to Rayu in rayu-cli and it will appear here.
        </p>
      ) : (
        <ul className={s.devices}>
          {devices.map((device) => (
            <li key={device.deviceId} className={s.device}>
              <div className={s.deviceHead}>
                <span
                  className={s.deviceNode}
                  data-online={device.online ? '' : undefined}
                  aria-hidden="true"
                />
                <div className={s.deviceInfo}>
                  <div className={s.deviceTitleRow}>
                    <h2 className={s.deviceName}>{device.deviceName}</h2>
                    <span className={s.status} data-online={device.online ? '' : undefined}>
                      <i aria-hidden="true" />
                      {device.online ? 'Online' : 'Offline'}
                    </span>
                  </div>
                  <p className={s.deviceMeta}>
                    {device.platform}/{device.arch} · v{device.version}
                    {device.status === 'uninstalling' && ' · uninstalling'}
                  </p>
                </div>
              </div>

              <div className={s.deviceBody}>
                {device.sessions.length > 0 ? (
                  <ul className={s.sessions}>
                    {device.sessions.map((session) => (
                      <li
                        key={session.sessionId}
                        className={s.session}
                        data-attached={session.attached ? '' : undefined}
                      >
                        <div className={s.sessionTitleRow}>
                          <span className={s.sessionTitle}>{session.title}</span>
                          {session.attached && (
                            <span className={s.driving}>Driving this chat</span>
                          )}
                        </div>
                        <p className={s.cwd}>{session.cwd}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={s.emptySessions}>
                    {/*
                      A stale snapshot and a genuinely idle machine look identical in
                      the data, so they are distinguished here — otherwise a leader
                      that stopped publishing reads as "no sessions open", which is
                      a different problem with a different fix.
                    */}
                    {device.snapshotStale
                      ? 'No recent session information — rayu-cli may be closed.'
                      : 'No sessions open.'}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

function Centered({
  children,
  keyboardOpen,
}: {
  children: React.ReactNode
  keyboardOpen: boolean
}) {
  return (
    <main className={`${s.centered}${keyboardOpen ? ` ${s.keyboardOpen}` : ''}`}>
      {children}
    </main>
  )
}
