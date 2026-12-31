'use client'

/**
 * Legacy /dashboard/models list.
 *
 * The single model catalog now lives at /models (public catalog + signed-in
 * All / My models / Restricted views), so this route only forwards there.
 * Keeping it inside the authenticated app shell preserves the sign-in gate for
 * guests: children only mount once CustomerShell has a Rayu session.
 */
import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCustomer } from '@/lib/useCustomer'
import { Skeleton } from '@/components/app/ui'

export default function LegacyDashboardModelsPage() {
  const router = useRouter()
  const { token } = useCustomer()

  useEffect(() => {
    if (token) router.replace('/models')
  }, [router, token])

  return (
    <div className="space-y-6">
      <div>
        <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--mute)]">
          Dashboard
        </div>
        <h1 className="m-0 mt-1 text-[24px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
          Models
        </h1>
      </div>
      <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]" role="status">
        Opening the integrated model catalog…
      </p>
      <Skeleton h={40} />
      <Skeleton h={220} />
      <Link
        href="/models"
        className="inline-flex h-11 items-center rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-4 text-[12.5px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--primary)]"
      >
        Continue to models
      </Link>
    </div>
  )
}
