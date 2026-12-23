'use client'

import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, RefreshCw } from 'lucide-react'
import Link from 'next/link'
import { fetchPublicModelCatalog, type PublicHostedModel } from '@/lib/publicModels'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'

function formatCredits(value: number): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: 3 })
}

function formatContextWindow(value: number | null): string {
  if (value == null) return 'Context not specified'
  if (value >= 1_000_000) return `${value / 1_000_000}M tokens`
  if (value >= 1_000) return `${value / 1_000}K tokens`
  return `${value.toLocaleString()} tokens`
}

function ModelCard({ model }: { model: PublicHostedModel }) {
  const [copied, setCopied] = useState(false)

  async function copyModelId() {
    try {
      await navigator.clipboard.writeText(model.id)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      setCopied(false)
    }
  }

  const capabilities = [
    model.capabilities.reasoning && 'Reasoning',
    model.capabilities.image && 'Vision',
    model.capabilities.tools && 'Tools',
  ].filter(Boolean) as string[]

  return (
    <article className="flex h-full flex-col rounded-[8px] border border-[#3d3a39] bg-[#101010] p-5 transition-all hover:-translate-y-0.5 hover:border-[#895ef6]/50 hover:bg-[#1a1a1a]">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-white">{model.name}</h3>
          <p className="mt-1 font-mono text-xs text-[#8b949e]">Rayu model ID</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <ModelDiscountBadge discountPercent={model.discountPercent} />
          <span className="rounded border border-[#895ef6]/25 bg-[#895ef6]/10 px-2 py-1 font-mono text-[10px] text-[#895ef6]">LIVE</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => void copyModelId()}
        aria-label={`Copy model ID ${model.id}`}
        className="mt-3 flex w-full items-center justify-between gap-3 rounded-[6px] border border-[#3d3a39] bg-black/30 px-3 py-2 text-left font-mono text-xs text-white hover:border-[#895ef6]/40"
      >
        <code className="min-w-0 break-all">{model.id}</code>
        {copied ? <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-[#895ef6]" /> : <Copy aria-hidden="true" className="h-4 w-4 shrink-0 text-[#8b949e]" />}
      </button>
      <span aria-live="polite" className="sr-only">{copied ? `${model.id} copied` : ''}</span>

      <p className="mt-4 min-h-12 text-sm leading-6 text-[#bdbdbd]">
        {model.description ?? 'No model description has been published yet.'}
      </p>

      <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#3d3a39] pt-4">
        {([
          ['Input', model.creditChargePer1M.input],
          ['Output', model.creditChargePer1M.output],
          ['Cache', model.creditChargePer1M.cacheRead],
        ] as const).map(([label, value]) => (
          <div key={label} className="rounded-[6px] bg-white/[0.03] px-3 py-2">
            <div className="font-mono text-[10px] uppercase tracking-wide text-[#8b949e]">{label}</div>
            <div className="mt-1 font-mono text-xs font-semibold text-white">{formatCredits(value)} credits</div>
          </div>
        ))}
      </div>
      <p className="mt-2 font-mono text-[10px] text-[#8b949e]">Charges per 1M tokens</p>

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-5 font-mono text-[10px] text-[#bdbdbd]">
        <span className="rounded border border-[#3d3a39] px-2 py-1">{formatContextWindow(model.contextWindow)}</span>
        {capabilities.map((capability) => (
          <span key={capability} className="rounded border border-[#3d3a39] px-2 py-1">{capability}</span>
        ))}
      </div>
      <Link href={`/models/${encodeURIComponent(model.id)}`} className="mt-4 text-sm font-medium text-[#895ef6] hover:underline">
        View {model.name} API details →
      </Link>
    </article>
  )
}

export default function PublicModelCatalog() {
  const [models, setModels] = useState<PublicHostedModel[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const retry = useCallback(() => setReloadKey((key) => key + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    void fetchPublicModelCatalog(controller.signal)
      .then((catalog) => setModels(catalog.models))
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : 'Could not load the model catalog')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reloadKey])

  if (loading) return (
    <div aria-label="Loading available models" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }, (_, index) => <div key={index} className="h-80 animate-pulse rounded-[8px] border border-[#3d3a39] bg-[#101010]" />)}
    </div>
  )

  if (error) return (
    <div role="alert" className="rounded-[8px] border border-red-400/30 bg-red-400/5 p-8 text-center">
      <p className="text-sm text-[#bdbdbd]">{error}</p>
      <button type="button" onClick={retry} className="btn-ghost mt-4 inline-flex items-center gap-2">
        <RefreshCw className="h-4 w-4" /> Retry catalog
      </button>
    </div>
  )

  if (models.length === 0) return (
    <div className="rounded-[8px] border border-[#3d3a39] bg-[#101010] p-8 text-center text-sm text-[#8b949e]">
      No hosted models are enabled right now.
    </div>
  )

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {models.map((model) => <ModelCard key={model.id} model={model} />)}
    </div>
  )
}
