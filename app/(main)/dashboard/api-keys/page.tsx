'use client'

import Link from 'next/link'
import { useRayuToken } from '@/lib/useRayuToken'
import ApiKeysManager from '@/components/ApiKeysManager'
import { Key, ArrowLeft, BookOpen, ExternalLink } from 'lucide-react'

export default function ApiKeysPage() {
  const { token, status } = useRayuToken()

  return (
    <main className="relative z-[2] mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* Header & Breadcrumb */}
      <div className="flex items-start sm:items-center justify-between gap-4 flex-wrap pb-4 border-b border-[var(--border)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard"
              className="text-xs font-mono text-[var(--muted)] hover:text-white inline-flex items-center gap-1 transition-colors"
            >
              <ArrowLeft size={13} />
              <span>Dashboard</span>
            </Link>
            <span className="text-xs font-mono text-[var(--muted)]">/</span>
            <span className="text-xs font-mono font-semibold text-[var(--green)]">API Keys</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white font-sans m-0">
            API Keys & Authentication
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] font-sans m-0">
            Provision and rotate secret API keys to connect autonomous agents, CI runners, and custom apps
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href="/docs/14-api-keys"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/15 transition-all"
          >
            <BookOpen size={13} className="text-[#36c5ff]" />
            <span>Implementation Guide</span>
            <ExternalLink size={12} className="text-[var(--muted)]" />
          </Link>
        </div>
      </div>

      <ApiKeysManager token={token} status={status} />
    </main>
  )
}
