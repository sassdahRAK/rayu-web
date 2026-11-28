/**
 * Path helpers for the dual-host admin surface:
 *   - localhost:3000/admin/access-control  → canonical '/admin/access-control'
 *   - admin.rayucode.com/access-control    → proxied rewrite; usePathname() is '/access-control',
 *                                            which must STILL normalize to '/admin/access-control'
 *                                            so nav highlighting, topbar titles, and <RequirePermission>
 *                                            behave identically in production.
 */

export function normalizeAdminPathname(pathname: string | null | undefined): string {
  if (!pathname) return '/admin'
  // Trim trailing slash except for root '/'
  const trimmed = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  if (trimmed === '/' || trimmed === '/admin') return '/admin'
  if (trimmed.startsWith('/admin/')) return trimmed
  if (trimmed.startsWith('/')) return `/admin${trimmed}`
  return `/admin/${trimmed}`
}

/**
 * Convert a canonical '/admin/...' href into a browser URL appropriate for the
 * current host (strips '/admin' prefix on the admin.* subdomain).
 */
export function toAdminHref(canonicalHref: string, isAdminSubdomain: boolean): string {
  const normalized = normalizeAdminPathname(canonicalHref)
  if (!isAdminSubdomain) return normalized
  if (normalized === '/admin') return '/'
  return normalized.slice('/admin'.length) || '/'
}
