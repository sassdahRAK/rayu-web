/**
 * Shared client-side OAuth handoff exchange helper used by `/cli-login`
 * (CLI, Desktop, VS Code loopback) and `/vscode-login` (VS Code deep-link).
 *
 * Handles the two transient failure classes that previously forced users to
 * retry browser sign-in manually:
 *   1. Stale/expired Google ID tokens in a long-lived NextAuth browser cookie
 *      (backend returns HTTP 401 -> caller performs a bounded 1-shot fresh
 *      Google sign-in or presents the sign-in button).
 *   2. Transient HTTP 429/502/503/504 or brief network blips -> bounded retry
 *      respecting `Retry-After`.
 */

const TRANSIENT_EXCHANGE_STATUSES = new Set([429, 502, 503, 504])
const MAX_RETRY_AFTER_MS = 5_000
const REAUTH_KEY_PREFIX = 'rayu_device_login_reauth:'

export type DeviceLoginExchangeResult =
  | { ok: true; code: string }
  | { ok: false; reauthRequired: true; status: 401; message: string }
  | { ok: false; reauthRequired: false; status: number; message: string }

export interface ExchangeDeviceLoginCodeOptions {
  url: string
  idToken: string | undefined
  state: string
  maxAttempts?: number
  fetchImpl?: typeof fetch
  sleep?: (ms: number) => Promise<void>
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function retryDelayMs(res: Response, attempt: number): number {
  const raw = res.headers?.get?.('retry-after')?.trim()
  if (raw) {
    const seconds = Number(raw)
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(MAX_RETRY_AFTER_MS, Math.max(250, Math.round(seconds * 1000)))
    }
  }
  return attempt === 1 ? 400 : 1_200
}

export async function exchangeDeviceLoginCode(
  options: ExchangeDeviceLoginCodeOptions,
): Promise<DeviceLoginExchangeResult> {
  const {
    url,
    idToken,
    state,
    maxAttempts = 3,
    fetchImpl = fetch,
    sleep = defaultSleep,
  } = options

  if (!idToken) {
    return {
      ok: false,
      reauthRequired: true,
      status: 401,
      message: 'Your Google session expired. Please sign in again.',
    }
  }

  const attempts = Math.max(1, maxAttempts)
  let lastStatus = 0
  let lastMessage = 'Exchange failed'

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    let res: Response
    try {
      res = await fetchImpl(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ state }),
      })
    } catch (err) {
      lastStatus = 0
      lastMessage = err instanceof Error ? err.message : String(err)
      if (attempt < attempts) {
        await sleep(attempt === 1 ? 400 : 1_200)
        continue
      }
      return {
        ok: false,
        reauthRequired: false,
        status: 0,
        message: lastMessage,
      }
    }

    if (res.status === 401) {
      return {
        ok: false,
        reauthRequired: true,
        status: 401,
        message: 'Your Google session expired. Please sign in again.',
      }
    }

    if (!res.ok) {
      let detail = ''
      try {
        const body = (await res.json()) as { message?: string; error?: string }
        detail = body.message || body.error || ''
      } catch {
        // ignore non-JSON body
      }
      lastStatus = res.status
      lastMessage = detail ? `Exchange failed (${res.status}): ${detail}` : `Exchange failed (${res.status})`
      if (TRANSIENT_EXCHANGE_STATUSES.has(res.status) && attempt < attempts) {
        await sleep(retryDelayMs(res, attempt))
        continue
      }
      return {
        ok: false,
        reauthRequired: false,
        status: res.status,
        message: lastMessage,
      }
    }

    try {
      const data = (await res.json()) as { code?: unknown }
      if (typeof data.code === 'string' && data.code.trim().length > 0) {
        return { ok: true, code: data.code.trim() }
      }
    } catch {
      // fall through to invalid payload error
    }
    return {
      ok: false,
      reauthRequired: false,
      status: res.status,
      message: 'Backend returned an invalid authorization code.',
    }
  }

  return {
    ok: false,
    reauthRequired: false,
    status: lastStatus,
    message: lastMessage,
  }
}

/**
 * Guard automatic Google re-authentication to at most once per login `state`
 * so a genuinely blocked account can never enter an infinite OAuth redirect loop.
 */
export function consumeAutoReauthAttempt(
  state: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): boolean {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
        ? window.sessionStorage
        : null
  if (!target) return false
  const key = `${REAUTH_KEY_PREFIX}${state}`
  try {
    if (target.getItem(key) === '1') return false
    target.setItem(key, '1')
    return true
  } catch {
    return false
  }
}
