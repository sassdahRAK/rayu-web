'use client'

/**
 * Signed-in apps: one row per RayuCode product sign-in (CLI, VS Code, Desktop)
 * on each device. Signing one out stops only that product on that device; the
 * others stay signed in. Backed by GET/DELETE /me/sessions.
 */
import { useCallback, useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { useCustomer } from '@/lib/useCustomer'
import { deviceSummary, parseSignedInApps, productName, type SignedInApp } from '@/lib/signedInApps'
import { Button, DataTable, Dialog, EmptyState, PageHeader, Pill, Skeleton, Surface, fmtDateTime } from '@/components/app/ui'

export default function SignedInAppsPage() {
  const { token } = useCustomer()
  const [apps, setApps] = useState<SignedInApp[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<SignedInApp | null>(null)
  const [revoking, setRevoking] = useState(false)

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false)
      return
    }
    try {
      const res = await fetch(apiUrl('/me/sessions'), {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      setApps(parseSignedInApps(await res.json()))
      setError(null)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const revoke = async (app: SignedInApp) => {
    if (!token) return
    setRevoking(true)
    try {
      const res = await fetch(apiUrl(`/me/sessions/${encodeURIComponent(app.id)}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`)
      setConfirm(null)
      await load()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setRevoking(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Signed-in apps"
        description="Rayu CLI, RayuCode for VS Code and RayuCode Desktop each sign in on their own. Sign one out here without affecting the others."
      />
      {error ? (
        <Surface>
          <p className="text-[13px] text-[var(--mute)]">Could not load signed-in apps ({error}).</p>
        </Surface>
      ) : null}
      {loading ? (
        <Skeleton h={120} />
      ) : apps.length === 0 ? (
        <EmptyState
          title="No signed-in apps"
          description="Apps you sign in to with this account appear here. Sign-ins made before this list existed appear after you sign in again in that app."
        />
      ) : (
        <DataTable head={['App', 'Device', 'Last active', 'Signed in', '']} columnClass={[undefined, undefined, 'hidden sm:table-cell', 'hidden md:table-cell', undefined]}>
          {apps.map((app) => (
            <tr key={app.id}>
              <td>
                <span className="font-medium text-[var(--ink)]">{productName(app.client)}</span>
                {app.current ? (
                  <span className="ml-2">
                    <Pill tone="info">this app</Pill>
                  </span>
                ) : null}
              </td>
              <td>{deviceSummary(app)}</td>
              <td className="hidden sm:table-cell">{fmtDateTime(app.lastRefreshAt)}</td>
              <td className="hidden md:table-cell">{fmtDateTime(app.createdAt)}</td>
              <td className="text-right">
                <Button variant="outline" size="sm" onClick={() => setConfirm(app)}>
                  Sign out
                </Button>
              </td>
            </tr>
          ))}
        </DataTable>
      )}
      <Dialog
        open={confirm !== null}
        onClose={() => (revoking ? undefined : setConfirm(null))}
        title={confirm ? `Sign out ${productName(confirm.client)}?` : 'Sign out'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)} disabled={revoking}>
              Cancel
            </Button>
            <Button variant="danger" onClick={() => confirm && void revoke(confirm)} disabled={revoking}>
              {revoking ? 'Signing out\u2026' : 'Sign out'}
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-[1.5] text-[var(--body)]">
          {confirm ? `${productName(confirm.client)} on ${deviceSummary(confirm)} will need to sign in again. Your other apps stay signed in.` : null}
        </p>
      </Dialog>
    </div>
  )
}
