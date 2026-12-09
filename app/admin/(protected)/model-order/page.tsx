'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CardSkeleton,
  Panel,
  SectionHeader,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import type { HostedModel, HostedModelRoute, Provider } from '../../types'
import {
  SubagentTierBadges,
  type SubagentTierCodes,
} from '../providers/_components/ModelTable'
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  Layers,
  Cpu,
  CheckCircle2,
  Server,
  Sparkles,
} from 'lucide-react'

export default function ModelOrderPage() {
  const { apiFetch, token, can } = useAdmin()
  const canEditModels = can('models.edit')
  const canViewProviders = can('providers.view')
  const [models, setModels] = useState<HostedModel[]>([])
  const [providers, setProviders] = useState<Provider[]>([])
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // Drag state
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [overIdx, setOverIdx] = useState<number | null>(null)
  const dragNode = useRef<HTMLElement | null>(null)

  const load = useCallback(async () => {
    const [mRes, pRes] = await Promise.all([
      apiFetch('/admin/models'),
      canViewProviders ? apiFetch('/admin/providers') : Promise.resolve(null),
    ])
    if (mRes.ok) setModels(await mRes.json())
    if (pRes?.ok) setProviders(await pRes.json())
    setLoaded(true)
  }, [apiFetch, canViewProviders])

  // Compute tier→model from per-model subagentTiers tags.
  const subagentTiers: SubagentTierCodes = useMemo(() => {
    const result: SubagentTierCodes = {}
    for (const m of models) {
      if (!m.enabled) continue
      for (const tier of m.subagentTiers ?? []) {
        if (!result[tier as 'fast' | 'balanced' | 'capable'])
          result[tier as 'fast' | 'balanced' | 'capable'] = m.code
      }
    }
    return result
  }, [models])

  useEffect(() => {
    if (token) load()
  }, [token, load])

  async function saveOrder(ordered: HostedModel[]) {
    setSaving(true)
    setSaved(false)
    const codes = ordered.map((m) => m.code)
    const res = await apiFetch('/admin/models/reorder', {
      method: 'PUT',
      body: JSON.stringify({ codes }),
    })
    setSaving(false)
    if (res.ok) {
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    }
  }

  function handleDragStart(e: React.DragEvent, idx: number) {
    setDragIdx(idx)
    dragNode.current = e.currentTarget as HTMLElement
    e.dataTransfer.effectAllowed = 'move'
    requestAnimationFrame(() => {
      if (dragNode.current) dragNode.current.style.opacity = '0.5'
    })
  }

  function handleDragEnd() {
    if (dragNode.current) dragNode.current.style.opacity = '1'
    setDragIdx(null)
    setOverIdx(null)
    dragNode.current = null
  }

  function handleDragOver(e: React.DragEvent, idx: number) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (dragIdx === null || idx === dragIdx) return
    setOverIdx(idx)
  }

  function handleDrop(e: React.DragEvent, idx: number) {
    e.preventDefault()
    if (dragIdx === null || idx === dragIdx) {
      handleDragEnd()
      return
    }
    const next = [...models]
    const [moved] = next.splice(dragIdx, 1)
    next.splice(idx, 0, moved)
    setModels(next)
    handleDragEnd()
    saveOrder(next)
  }

  function moveByOffset(idx: number, offset: -1 | 1) {
    const target = idx + offset
    if (target < 0 || target >= models.length) return
    const next = [...models]
    const [moved] = next.splice(idx, 1)
    next.splice(target, 0, moved)
    setModels(next)
    saveOrder(next)
  }

  function providerLabel(providerId: number): string {
    const p = providers.find((pr) => pr.id === providerId)
    return p?.label || p?.name || '—'
  }

  /** The route with the lowest priority; falls back to the legacy provider id. */
  function primaryProviderId(m: HostedModel): number {
    const primary = (m.routes ?? []).reduce<HostedModelRoute | undefined>(
      (best, r) => (best === undefined || r.priority < best.priority ? r : best),
      undefined,
    )
    return primary?.providerId ?? m.providerId
  }

  function fallbackCount(m: HostedModel): number {
    return Math.max(0, (m.routes?.length ?? 0) - 1)
  }

  if (!loaded) return <CardSkeleton rows={8} />

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Model Display Order"
        subtitle="Arrange the priority order in which models appear in the CLI picker. The #1 model serves as the CLI default selection. Drag rows or use arrow buttons; changes save immediately."
        actions={
          saving ? (
            <span className="text-xs font-mono text-sky-400 animate-pulse flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/10 border border-sky-500/20">
              <span>Synchronizing order…</span>
            </span>
          ) : saved ? (
            <span className="text-xs font-mono text-emerald-400 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Order saved to gateway</span>
            </span>
          ) : null
        }
      />

      <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 relative overflow-hidden shadow-sm">
        {models.length === 0 ? (
          <div className="text-xs font-mono text-slate-400 p-6 text-center">
            No models registered. Add models on the Providers page.
          </div>
        ) : (
          <div className="space-y-2.5">
            {models.map((m, idx) => {
              const isDragging = dragIdx === idx
              const isOver = overIdx === idx && dragIdx !== idx
              const isFirst = idx === 0

              return (
                <div
                  key={m.code}
                  draggable={canEditModels}
                  onDragStart={canEditModels ? (e) => handleDragStart(e, idx) : undefined}
                  onDragEnd={canEditModels ? handleDragEnd : undefined}
                  onDragOver={canEditModels ? (e) => handleDragOver(e, idx) : undefined}
                  onDrop={canEditModels ? (e) => handleDrop(e, idx) : undefined}
                  className={`flex items-center gap-3.5 p-3.5 rounded-xl border transition-all select-none ${
                    canEditModels ? 'cursor-grab active:cursor-grabbing' : ''
                  } ${
                    isDragging
                      ? 'bg-emerald-500/10 border-emerald-500/40 opacity-50'
                      : isOver
                        ? 'bg-sky-500/15 border-sky-500 shadow-[0_0_15px_rgba(54,197,255,0.2)]'
                        : 'bg-black/40 border-white/10 hover:border-white/20 hover:bg-black/60'
                  }`}
                >
                  {/* Drag Handle */}
                  {canEditModels && (
                    <div className="text-slate-400 hover:text-white transition-colors cursor-grab">
                      <GripVertical className="w-4 h-4" />
                    </div>
                  )}

                  {/* Rank Badge */}
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold border flex-shrink-0 ${
                      isFirst
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-[0_0_10px_rgba(137,94,246,0.15)]'
                        : idx === 1
                          ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                          : idx === 2
                            ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                            : 'bg-white/5 text-slate-400 border-white/10'
                    }`}
                  >
                    #{idx + 1}
                  </div>

                  {/* Model Information */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-white font-sans truncate">
                        {m.label || m.code}
                      </span>
                      {isFirst && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase tracking-wider font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          Default Model
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-mono text-slate-400 mt-0.5 truncate">
                      {m.code}
                    </div>
                  </div>

                  {/* Provider Tag */}
                  <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-xs font-mono text-slate-300">
                    <Server className="w-3 h-3 text-slate-400" />
                    <span>{providerLabel(primaryProviderId(m))}</span>
                    {fallbackCount(m) > 0 && (
                      <span
                        className="px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/25 text-[10px]"
                        title="Failover routes tried after the primary provider"
                      >
                        +{fallbackCount(m)} fallback
                      </span>
                    )}
                  </div>

                  {/* Status Badge */}
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border ${
                      m.enabled
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    <span>{m.enabled ? 'active' : 'disabled'}</span>
                  </span>

                  <SubagentTierBadges code={m.code} tiers={subagentTiers} />

                  {/* Move Buttons */}
                  {canEditModels && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:pointer-events-none"
                        disabled={idx === 0}
                        onClick={() => moveByOffset(idx, -1)}
                        title="Move up"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        className="p-1 rounded hover:bg-white/10 text-slate-400 hover:text-white transition-colors disabled:opacity-30 disabled:pointer-events-none"
                        disabled={idx === models.length - 1}
                        onClick={() => moveByOffset(idx, 1)}
                        title="Move down"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
