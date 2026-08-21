'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  CardSkeleton,
  Panel,
  SectionHeader,
} from '../../../../../packages/shared/src/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import type { HostedModel, Provider } from '../../types'

export default function ModelOrderPage() {
  const { apiFetch, token } = useAdmin()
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
      apiFetch('/admin/providers'),
    ])
    if (mRes.ok) setModels(await mRes.json())
    if (pRes.ok) setProviders(await pRes.json())
    setLoaded(true)
  }, [apiFetch])

  useEffect(() => {
    if (token) load()
  }, [token, load])

  // Persist order to backend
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
      setTimeout(() => setSaved(false), 2000)
    }
  }

  // --- Drag handlers ---
  function handleDragStart(e: React.DragEvent, idx: number) {
    setDragIdx(idx)
    dragNode.current = e.currentTarget as HTMLElement
    e.dataTransfer.effectAllowed = 'move'
    // Make the drag image slightly transparent
    requestAnimationFrame(() => {
      if (dragNode.current) dragNode.current.style.opacity = '0.4'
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

  function providerLabel(providerId: number): string {
    const p = providers.find((pr) => pr.id === providerId)
    return p?.label || p?.name || '—'
  }

  if (!loaded) return <CardSkeleton rows={8} />

  return (
    <div>
      <SectionHeader
        title="Model Display Order"
        subtitle="Drag and drop to set the order models appear in the CLI picker. The first model is the default. Changes save automatically."
      />

      {saving && (
        <div style={{ fontSize: '0.8rem', color: 'var(--accent)', marginBottom: 8 }}>
          Saving...
        </div>
      )}
      {saved && (
        <div style={{ fontSize: '0.8rem', color: '#0c6', marginBottom: 8 }}>
          Order saved
        </div>
      )}

      <Panel>
        {models.length === 0 ? (
          <div style={{ fontSize: '0.85rem', opacity: 0.5, padding: '1rem 0' }}>
            No models configured yet. Add models via the Providers page.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {models.map((m, idx) => {
              const isDragging = dragIdx === idx
              const isOver = overIdx === idx && dragIdx !== idx
              return (
                <div
                  key={m.code}
                  draggable
                  onDragStart={(e) => handleDragStart(e, idx)}
                  onDragEnd={handleDragEnd}
                  onDragOver={(e) => handleDragOver(e, idx)}
                  onDrop={(e) => handleDrop(e, idx)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.65rem 0.85rem',
                    borderRadius: 6,
                    cursor: 'grab',
                    userSelect: 'none',
                    background: isDragging
                      ? 'rgba(100,100,255,0.06)'
                      : isOver
                        ? 'rgba(100,200,255,0.1)'
                        : 'transparent',
                    borderTop: isOver ? '2px solid var(--accent, #4af)' : '2px solid transparent',
                    opacity: m.enabled ? 1 : 0.5,
                    transition: 'background 0.15s, border-top 0.15s',
                  }}
                >
                  {/* Drag handle */}
                  <span
                    style={{
                      fontSize: '1rem',
                      opacity: 0.35,
                      cursor: 'grab',
                      lineHeight: 1,
                    }}
                  >
                    ⠿
                  </span>

                  {/* Position */}
                  <span
                    style={{
                      width: 28,
                      textAlign: 'center',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      opacity: 0.4,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {idx + 1}
                  </span>

                  {/* Model info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                      {m.label || m.code}
                    </div>
                    <div style={{ fontSize: '0.7rem', opacity: 0.5, marginTop: 1 }}>
                      {m.code}
                    </div>
                  </div>

                  {/* Provider */}
                  <div
                    style={{
                      fontSize: '0.75rem',
                      opacity: 0.6,
                      padding: '2px 8px',
                      borderRadius: 4,
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {providerLabel(m.providerId)}
                  </div>

                  {/* Status */}
                  <span
                    style={{
                      fontSize: '0.7rem',
                      padding: '2px 7px',
                      borderRadius: 4,
                      background: m.enabled ? 'rgba(0,200,80,0.12)' : 'rgba(200,0,0,0.08)',
                      color: m.enabled ? '#0c6' : '#c44',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {m.enabled ? 'on' : 'off'}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </Panel>
    </div>
  )
}
