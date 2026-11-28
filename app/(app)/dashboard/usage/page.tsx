'use client'
export const dynamic = 'force-dynamic'

/**
 * Usage — the v2 rollup telemetry surface.
 *
 * `UsageDashboardSection` (owned by the overview's packet) is rendered
 * unchanged: it fetches `/usage/v2/*` itself and already handles loading,
 * error, and the signed-out state. This page only adds the shell chrome.
 */
import UsageDashboardSection from '../UsageDashboardSection'
import { useCustomer } from '@/lib/useCustomer'
import { PageHeader } from '@/components/app/ui'

export default function UsagePage() {
  const { token } = useCustomer()

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace"
        title="Usage"
        description="Token execution, model routing, and credit spend across CLI, Studio, and API keys."
      />
      <UsageDashboardSection token={token} />
    </div>
  )
}
