// Pure helpers for the CLI login bridge so the redirect logic is unit-testable
// independent of React/NextAuth.

/**
 * The RayuCode product that opened the loopback login page. Each product holds
 * its own Rayu sign-in, so the one-time code must be minted for that product's
 * exchange endpoint (`/cli/exchange`, `/vscode/exchange`, `/desktop/exchange`)
 * and can only be redeemed at its matching token endpoint. A missing `client`
 * is the CLI, which keeps every existing CLI link working; an unknown one is
 * rejected rather than guessed.
 */
export type LoopbackClient = 'cli' | 'vscode' | 'desktop'

export interface CliLoginParams {
  port: number
  state: string
  client: LoopbackClient
}

/**
 * Parse and validate the ?port=&state=[&client=] query a RayuCode product
 * appends when it opens the browser. Returns null if port or state is
 * missing/invalid, or if `client` names a product this page does not serve.
 */
export function parseCliLoginParams(
  search: URLSearchParams | { get(k: string): string | null },
): CliLoginParams | null {
  const portRaw = search.get('port')
  const state = search.get('state')
  if (!portRaw || !state) return null
  const port = Number(portRaw)
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null
  if (state.length < 8 || state.length > 256) return null
  const rawClient = (search.get('client') ?? 'cli').trim().toLowerCase()
  if (rawClient !== 'cli' && rawClient !== 'vscode' && rawClient !== 'desktop') return null
  return { port, state, client: rawClient }
}

/** Backend path that mints a one-time code bound to `client`. */
export function exchangePathFor(client: LoopbackClient): string {
  return `/${client}/exchange`
}

/** Human name of the product, for the sign-in page. */
export function clientDisplayName(client: LoopbackClient): string {
  switch (client) {
    case 'vscode':
      return 'RayuCode for VS Code'
    case 'desktop':
      return 'RayuCode Desktop'
    default:
      return 'Rayu CLI'
  }
}

/**
 * Build the loopback URL the browser is redirected to after a successful
 * exchange. The CLI's AuthCodeListener captures this on 127.0.0.1.
 */
export function buildLoopbackRedirect(
  port: number,
  code: string,
  state: string,
): string {
  const u = new URL(`http://127.0.0.1:${port}/callback`)
  u.searchParams.set('code', code)
  u.searchParams.set('state', state)
  return u.toString()
}
