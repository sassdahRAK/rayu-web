/**
 * Safe `?next=` handling for the sign-in and sign-up pages.
 *
 * The value round-trips through the URL (including the Google OAuth callback),
 * so it is attacker-controlled: only a same-site relative path is allowed, and
 * targets that would bounce back into the auth pages are rejected so the query
 * can never redirect off-site or spin in a loop.
 */

export const DEFAULT_AUTH_NEXT = '/dashboard'

const REDIRECT_BASE = 'https://rayu.invalid'
const AUTH_LOOP_PATHS = ['/sign-in', '/sign-up']

function isAuthLoopPath(pathname: string): boolean {
  const lower = pathname.toLowerCase()
  return AUTH_LOOP_PATHS.some((path) => lower === path || lower.startsWith(`${path}/`))
}

/** Decode path escapes so `%73ign-in` or `%2F%2Fhost` cannot slip past checks. */
function decodedPathname(pathname: string): string | null {
  let current = pathname
  for (let i = 0; i < 3; i += 1) {
    let decoded: string
    try {
      decoded = decodeURIComponent(current)
    } catch {
      return null
    }
    if (decoded === current) return current
    current = decoded
  }
  return current
}

/**
 * Return the same-site path + query + hash for a valid `?next=` value, or null
 * for off-site, malformed, protocol-relative and auth-loop targets.
 */
export function safeNextPath(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null
  // Check control characters on the raw value: trimming would silently drop a
  // trailing CR/LF that makes the target malformed.
  if (/[\u0000-\u001f\u007f]/.test(raw)) return null
  const value = raw.trim()
  if (!value || !value.startsWith('/') || value.startsWith('//')) return null
  // Browsers treat "\" as "/"; reject it before URL parsing instead of trusting
  // the parser to keep us same-site.
  if (value.includes('\\')) return null

  let parsed: URL
  try {
    parsed = new URL(value, REDIRECT_BASE)
  } catch {
    return null
  }
  if (parsed.origin !== REDIRECT_BASE) return null
  // Dot-segment normalization turns "/.//evil.example" into "//evil.example";
  // never return a path that would be reparsed as another origin.
  if (parsed.pathname.startsWith('//')) return null

  const decoded = decodedPathname(parsed.pathname)
  if (decoded === null) return null
  if (decoded.startsWith('//') || decoded.includes('\\')) return null
  if (/[\u0000-\u001f\u007f]/.test(decoded)) return null
  if (isAuthLoopPath(decoded)) return null

  return `${parsed.pathname}${parsed.search}${parsed.hash}`
}

/** Resolve a safe `?next=` target, falling back to the dashboard. */
export function resolveAuthNext(
  raw: string | null | undefined,
  fallback: string = DEFAULT_AUTH_NEXT,
): string {
  return safeNextPath(raw) ?? fallback
}

/**
 * Link or OAuth callback target for an auth page that carries the same safe
 * `?next=` value. Invalid/missing targets are dropped, leaving the plain page.
 */
export function authPageHref(
  pathname: '/sign-in' | '/sign-up',
  raw: string | null | undefined,
): string {
  const next = safeNextPath(raw)
  return next ? `${pathname}?next=${encodeURIComponent(next)}` : pathname
}
