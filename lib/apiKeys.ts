// Pure helpers for the API keys dashboard page.
// Kept out of React components so they can be unit-tested.

export interface ApiKeyRow {
  id: number
  name: string
  maskedKey: string
  status: string
  creditLimit: number | null
  allowedModels: string[] | null
  rateLimitRpm: number | null
  expiresAt: string | null
  lastUsedAt: string | null
  revokedAt: string | null
  /**
   * Rotation lineage: the key this one replaced.
   *
   * Present because rotation MINTS a new row rather than overwriting the secret — the
   * old key has to survive so usage recorded against it stays attributed to it.
   */
  rotatedFromId?: number | null
  rotatedAt?: string | null
  createdAt: string
}

/** Whether a key is expired (past its expiresAt). */
export function isExpired(key: ApiKeyRow): boolean {
  if (!key.expiresAt) return false
  return new Date(key.expiresAt).getTime() < Date.now()
}

/** Effective status combining `status` field with expiry. */
export function keyStatus(key: ApiKeyRow): 'active' | 'revoked' | 'expired' {
  if (key.status === 'revoked') return 'revoked'
  if (isExpired(key)) return 'expired'
  return 'active'
}

/** Spend percentage (0..100) against a credit cap. 0 when no cap. */
export function spendPercent(used: number, cap: number | null | undefined): number {
  if (cap == null || cap <= 0) return 0
  return Math.min(100, Math.max(0, (used / cap) * 100))
}

/** Human-readable "last used" string, or "Never" if null. */
export function formatLastUsed(date: string | null | undefined): string {
  if (!date) return 'Never'
  const d = new Date(date)
  if (isNaN(d.getTime())) return 'Never'
  const diff = Date.now() - d.getTime()
  if (diff < 60_000) return 'Just now'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`
  return `${Math.floor(diff / 86_400_000)}d ago`
}

/** Status badge color class. */
export function statusColor(status: 'active' | 'revoked' | 'expired'): string {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-800'
    case 'revoked':
      return 'bg-red-100 text-red-800'
    case 'expired':
      return 'bg-yellow-100 text-yellow-800'
  }
}
