/**
 * Origin check for the support chat POST.
 *
 * A missing Origin header is allowed (curl, same-origin fetches without the
 * header, some privacy tools). When present, it must match the Host /
 * X-Forwarded-Host the request arrived on, or an explicit allowlist entry.
 */

function firstHost(value: string | null): string | null {
  if (!value) return null
  const first = value.split(',')[0]?.trim()
  return first || null
}

interface HostPort {
  hostname: string
  /** Effective port, defaulting to 443 for https origins and 80 for http. */
  port: string
}

function parseHost(value: string, protocol: string): HostPort | null {
  try {
    const url = new URL(`http://${value}`)
    if (!url.hostname) return null
    const defaultPort = protocol === 'https:' ? '443' : '80'
    return {
      hostname: url.hostname.toLowerCase(),
      port: url.port || defaultPort,
    }
  } catch {
    return null
  }
}

function normalizeAllowlistEntry(entry: string): string {
  try {
    return new URL(entry).origin.toLowerCase()
  } catch {
    return entry.trim().toLowerCase().replace(/\/+$/, '')
  }
}

export function isAllowedOrigin(
  origin: string | null,
  host: string | null,
  forwardedHost: string | null,
  extraAllowlist?: string,
): boolean {
  const rawOrigin = origin?.trim()
  if (!rawOrigin) return true

  let parsed: URL
  try {
    parsed = new URL(rawOrigin)
  } catch {
    return false
  }

  const originValue = parsed.origin.toLowerCase()
  const originPort = parsed.port || (parsed.protocol === 'https:' ? '443' : '80')
  const originHostname = parsed.hostname.toLowerCase()

  if (extraAllowlist) {
    for (const entry of extraAllowlist.split(',')) {
      const trimmed = entry.trim()
      if (!trimmed) continue
      if (trimmed.toLowerCase() === rawOrigin.toLowerCase()) return true
      if (normalizeAllowlistEntry(trimmed) === originValue) return true
    }
  }

  for (const candidate of [firstHost(forwardedHost), firstHost(host)]) {
    if (!candidate) continue
    const parsedHost = parseHost(candidate, parsed.protocol)
    if (!parsedHost) continue
    if (parsedHost.hostname === originHostname && parsedHost.port === originPort) return true
  }

  return false
}
