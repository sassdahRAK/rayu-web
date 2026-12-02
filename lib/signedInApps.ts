// Pure helpers for the "Signed-in apps" dashboard page so the display logic is
// unit-testable independent of React. Each RayuCode product (CLI, VS Code,
// Desktop) signs in on its own and gets one row in client_auth_sessions; the
// backend lists them at GET /me/sessions and revokes one at DELETE /me/sessions/:id.

export interface SignedInApp {
  id: string
  client: string
  deviceLabel: string | null
  osName: string | null
  lastIp: string | null
  createdAt: string
  lastRefreshAt: string
  /** True for the sign-in the caller's own token belongs to. */
  current: boolean
}

/** Human product name for a stored `client` value. Legacy `studio` is Desktop. */
export function productName(client: string): string {
  switch (client.trim().toLowerCase()) {
    case 'cli':
    case 'tui':
      return 'Rayu CLI'
    case 'vscode':
    case 'vs-code':
      return 'RayuCode for VS Code'
    case 'desktop':
    case 'studio':
      return 'RayuCode Desktop'
    default:
      return client || 'Unknown app'
  }
}

/** One-line device description, e.g. "Rayu's MacBook · macOS". */
export function deviceSummary(app: Pick<SignedInApp, 'deviceLabel' | 'osName'>): string {
  const parts = [app.deviceLabel, app.osName].filter((p): p is string => !!p && p.trim().length > 0)
  return parts.length ? parts.join(' \u00b7 ') : 'Unknown device'
}

/** Accept only the documented response shape; anything else is an empty list. */
export function parseSignedInApps(body: unknown): SignedInApp[] {
  if (!body || typeof body !== 'object') return []
  const sessions = (body as { sessions?: unknown }).sessions
  if (!Array.isArray(sessions)) return []
  return sessions.filter(
    (s): s is SignedInApp =>
      !!s && typeof s === 'object' && typeof (s as SignedInApp).id === 'string' && typeof (s as SignedInApp).client === 'string',
  )
}
