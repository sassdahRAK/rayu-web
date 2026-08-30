'use client'

import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'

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

/** Read the launch credential Telegram injected, if we are inside a webview. */
function readInitData(): string | null {
  if (typeof window === 'undefined') return null
  const telegram = (
    window as unknown as {
      Telegram?: { WebApp?: { initData?: string; ready?: () => void } }
    }
  ).Telegram
  telegram?.WebApp?.ready?.()
  const initData = telegram?.WebApp?.initData
  return initData && initData.length > 0 ? initData : null
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'not-in-telegram' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; overview: MiniAppOverview }

export default function MiniAppPage() {
  const [state, setState] = useState<LoadState>({ kind: 'loading' })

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
    return <Centered>Loading your devices…</Centered>
  }

  if (state.kind === 'not-in-telegram') {
    return (
      <Centered>
        <p className="mb-2 font-medium">Open this from the Rayu bot</p>
        <p className="text-sm text-neutral-400">
          This page needs to be launched from Telegram so it can verify who you
          are.
        </p>
      </Centered>
    )
  }

  if (state.kind === 'error') {
    return (
      <Centered>
        <p className="mb-3 text-sm text-neutral-300">{state.message}</p>
        <button
          type="button"
          onClick={() => {
            setState({ kind: 'loading' })
            void load()
          }}
          className="rounded-md bg-neutral-800 px-4 py-2 text-sm hover:bg-neutral-700"
        >
          Try again
        </button>
      </Centered>
    )
  }

  const { devices } = state.overview

  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <h1 className="mb-1 text-lg font-semibold">Your devices</h1>
      <p className="mb-6 text-sm text-neutral-400">
        Read-only. Use the bot to switch sessions or run commands.
      </p>

      {devices.length === 0 ? (
        <p className="text-sm text-neutral-400">
          No devices yet. Sign in to Rayu in rayu-cli and it will appear here.
        </p>
      ) : (
        <ul className="space-y-4">
          {devices.map(device => (
            <li
              key={device.deviceId}
              className="rounded-lg border border-neutral-800 bg-neutral-900 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{device.deviceName}</span>
                <span className="text-xs text-neutral-400">
                  {device.online ? '🟢 online' : '⚪ offline'}
                </span>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                {device.platform}/{device.arch} · v{device.version}
                {device.status === 'uninstalling' && ' · uninstalling'}
              </p>

              {device.sessions.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {device.sessions.map(session => (
                    <li
                      key={session.sessionId}
                      className="rounded-md bg-neutral-950 px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        {session.attached && <span title="Driving this chat">➡️</span>}
                        <span className="text-sm">{session.title}</span>
                      </div>
                      <p className="mt-0.5 break-all font-mono text-[11px] text-neutral-500">
                        {session.cwd}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-neutral-500">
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
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      {children}
    </main>
  )
}
