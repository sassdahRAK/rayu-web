'use client'

/**
 * API Keys — the existing ApiKeysManager, unchanged, under the console's
 * hairline page chrome. The shell owns the sidebar/header; this route only
 * wraps the component that talks to /me/api-keys.
 */
import Link from 'next/link'
import { ExternalLink } from 'lucide-react'
import { useCustomer } from '@/lib/useCustomer'
import ApiKeysManager from '@/components/ApiKeysManager'
import { PageHeader } from '@/components/app/ui'
import TeamFeatureNotice from '@/components/TeamFeatureNotice'

export default function ApiKeysPage() {
  const { token } = useCustomer()

  return (
    <div className="space-y-6">
      <PageHeader
        title="API Keys"
        description="Provision and rotate secret keys to connect autonomous agents, CI runners, and custom apps to Rayu-hosted models."
        actions={
          <Link
            href="/docs/15-api-keys"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-4 text-sm font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
          >
            Implementation guide
            <ExternalLink size={13} aria-hidden className="text-[var(--mute)]" />
          </Link>
        }
      />
      {/* Why a Free member can still create keys: the team plan grants API access. */}
      <TeamFeatureNotice token={token} />
      <ApiKeysManager token={token} />
    </div>
  )
}
