'use client'
export const dynamic = 'force-dynamic'

/**
 * Usage page.
 *
 * `UsageDashboardSection` owns the data reads (it fetches the usage endpoints
 * itself and handles loading, error, and the signed-out state). This page only
 * adds the shell chrome.
 */
import UsageDashboardSection from '../UsageDashboardSection'
import { useCustomer } from '@/lib/useCustomer'
import { PageHeader } from '@/components/app/ui'

export default function UsagePage() {
  const { token } = useCustomer()

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace"
        title="Usage"
        description="Requests, model routing, and credit spend across the CLI, Studio, and API keys."
      />
      <UsageDashboardSection token={token} />
    </div>
  )
}
