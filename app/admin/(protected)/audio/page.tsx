'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Plus,
  RefreshCw,
  Search,
  Server,
  X,
} from 'lucide-react'
import {
  CardSkeleton,
  ConfirmDialog,
  Panel,
  SectionHeader,
  Tabs,
  errorText,
} from '@/components/admin/ui'
import { notifyGatewayConfigChanged } from '@/lib/gatewayNotify'
import { useAdmin } from '../../AdminProvider'
import {
  AUDIO_TEST_COST_NOTE,
  ProviderTestResultDialog,
  failedTestResult,
  requestProviderTest,
} from '../../providerTest'
import {
  readPlanList,
  type AudioModel,
  type Provider,
  type ProviderTestResult,
} from '../../types'
import { AddProviderWizard } from '../providers/_components/AddProviderWizard'
import { AudioModelDialog } from './AudioModelDialog'
import { AudioModelTable } from './AudioModelTable'
import { AudioStatsBar } from './AudioStatsBar'
import {
  audioCategoryForOperation,
  audioToDraft,
  blankAudioDraft,
  duplicateAudioDraft,
  type AudioCategory,
  type AudioDraft,
  type AudioTabId,
} from './audioUtils'

const VALID_TABS: readonly AudioTabId[] = ['stt', 'tts', 'live_translation', 'voice', 'all']

function parseTab(raw: string | null): AudioTabId {
  return VALID_TABS.includes(raw as AudioTabId) ? (raw as AudioTabId) : 'stt'
}

export default function AudioCatalogPage() {
  const { apiFetch, token, can } = useAdmin()
  const router = useRouter()
  const searchParams = useSearchParams()
  const canEdit = can('media.edit')
  const canViewProviders = can('providers.view')
  const canEditProviders = can('providers.edit')
  const canViewPlans = can('plans.view')

  const [tab, setTab] = useState<AudioTabId>(() => parseTab(searchParams.get('tab')))
  const [models, setModels] = useState<AudioModel[]>([])
  const [providers, setProviders] = useState<Provider[]>([])
  const [planCodes, setPlanCodes] = useState<string[]>([])
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')

  // Toolbar filters
  const [search, setSearch] = useState('')
  const [providerFilter, setProviderFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'disabled'>('all')

  // Dialog & action state
  const [dialog, setDialog] = useState<{
    draft: AudioDraft
    editing: AudioModel | null
    preferredCategory?: AudioCategory
  } | null>(null)
  const [wizardOpen, setWizardOpen] = useState(false)
  const [delTarget, setDelTarget] = useState<AudioModel | null>(null)
  const [testTarget, setTestTarget] = useState<AudioModel | null>(null)
  const [testModal, setTestModal] = useState<ProviderTestResult | null>(null)
  const [busy, setBusy] = useState<Record<string, boolean>>({})
  const [msg, setMsg] = useState<Record<string, string>>({})
  const [banner, setBanner] = useState('')

  useEffect(() => {
    const paramTab = searchParams.get('tab')
    if (paramTab) setTab(parseTab(paramTab))
  }, [searchParams])

  const selectTab = (next: AudioTabId) => {
    setTab(next)
    const params = new URLSearchParams(searchParams.toString())
    params.set('tab', next)
    router.replace(`?${params.toString()}`, { scroll: false })
  }

  const audioProviders = useMemo(
    () => providers.filter((p) => p.kind === 'audio'),
    [providers],
  )
  const enabledAudioProviders = useMemo(
    () => audioProviders.filter((p) => p.enabled),
    [audioProviders],
  )

  const reload = useCallback(async () => {
    setLoadError('')
    const [aRes, pRes, plRes] = await Promise.all([
      apiFetch('/admin/audio-models'),
      canViewProviders ? apiFetch('/admin/providers') : Promise.resolve(null),
      canViewPlans ? apiFetch('/admin/plans') : Promise.resolve(null),
    ])
    const errors: string[] = []
    if (aRes.ok) setModels((await aRes.json()) as AudioModel[])
    else errors.push(`audio models: ${await errorText(aRes)}`)
    if (pRes) {
      if (pRes.ok) setProviders((await pRes.json()) as Provider[])
      else errors.push(`providers: ${await errorText(pRes)}`)
    }
    if (plRes?.ok) {
      const plans = readPlanList(await plRes.json())
      setPlanCodes(plans.map((p) => p.code))
    }
    if (errors.length) setLoadError(errors.join(' · '))
    setLoaded(true)
  }, [apiFetch, canViewProviders, canViewPlans])

  useEffect(() => {
    if (token) void reload()
  }, [token, reload])

  function markBusy(key: string, v: boolean) {
    setBusy((b) => ({ ...b, [key]: v }))
  }
  function note(key: string, text: string) {
    setMsg((m) => ({ ...m, [key]: text }))
  }

  async function toggleModel(m: AudioModel) {
    const k = `aud:${m.code}`
    markBusy(k, true)
    const res = await apiFetch(`/admin/audio-models/${m.code}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled: !m.enabled }),
    })
    markBusy(k, false)
    if (!res.ok) {
      note(k, await errorText(res))
      return
    }
    note(k, !m.enabled ? 'Enabled.' : 'Disabled.')
    await reload()
    await notifyGatewayConfigChanged(token, 'models')
  }

  async function removeModel(m: AudioModel) {
    const k = `aud:${m.code}`
    markBusy(k, true)
    const res = await apiFetch(`/admin/audio-models/${m.code}`, { method: 'DELETE' })
    markBusy(k, false)
    setDelTarget(null)
    if (!res.ok) {
      note(k, await errorText(res))
      return
    }
    setBanner(`Deleted audio model "${m.code}".`)
    await reload()
    await notifyGatewayConfigChanged(token, 'models')
  }

  async function runTest(m: AudioModel) {
    setTestTarget(null)
    if (!token) return
    const k = `test:${m.code}`
    markBusy(k, true)
    try {
      const outcome = await requestProviderTest(token, {
        providerId: m.providerId,
        modelCode: m.code,
      })
      if (outcome.status === 'http-error') {
        note(k, `Test failed: ${outcome.detail}`)
        setTestModal(failedTestResult(outcome.detail))
        return
      }
      if (outcome.status === 'unreachable') {
        note(k, 'Gateway unreachable — cannot test from here.')
        return
      }
      note(k, '')
      setTestModal(outcome.result)
    } finally {
      markBusy(k, false)
    }
  }

  const counts = useMemo(() => {
    const c: Record<AudioTabId, number> = {
      stt: 0,
      tts: 0,
      live_translation: 0,
      voice: 0,
      all: models.length,
    }
    for (const m of models) {
      c[audioCategoryForOperation(m.operation)] += 1
    }
    return c
  }, [models])

  const filteredModels = useMemo(() => {
    const q = search.trim().toLowerCase()
    return models.filter((m) => {
      if (tab !== 'all' && audioCategoryForOperation(m.operation) !== tab) return false
      if (providerFilter !== 'all' && String(m.providerId) !== providerFilter) return false
      if (statusFilter === 'live' && !m.enabled) return false
      if (statusFilter === 'disabled' && m.enabled) return false
      if (!q) return true
      return (
        m.code.toLowerCase().includes(q) ||
        m.label.toLowerCase().includes(q) ||
        m.upstreamModelId.toLowerCase().includes(q) ||
        (m.provider?.name.toLowerCase().includes(q) ?? false) ||
        (m.provider?.label.toLowerCase().includes(q) ?? false)
      )
    })
  }, [models, tab, providerFilter, statusFilter, search])

  const hasActiveFilters =
    search.trim() !== '' || providerFilter !== 'all' || statusFilter !== 'all'

  function openCreate(category?: AudioCategory) {
    const resolvedCategory = category ?? (tab === 'all' ? 'stt' : tab)
    setDialog({
      draft: blankAudioDraft(audioProviders, resolvedCategory),
      editing: null,
      preferredCategory: resolvedCategory,
    })
  }

  if (!loaded) return <CardSkeleton rows={5} />

  const primaryCreateLabel =
    tab === 'tts'
      ? 'Add TTS Model'
      : tab === 'live_translation'
        ? 'Add Live Translation Model'
        : tab === 'voice'
          ? 'Add Voice Model'
          : tab === 'stt'
            ? 'Add STT Model'
            : 'Add Audio Model'

  return (
    <div className="space-y-6">
      <SectionHeader
        title="TTS & STT Models"
        subtitle="Manage speech-to-text, text-to-speech, live translation, and realtime voice models routed through the gateway."
        actions={
          <>
            <button
              type="button"
              className="btn-ghost inline-flex items-center gap-1.5 text-xs py-2 px-3"
              onClick={() => void reload()}
              title="Reload audio models and providers"
              aria-label="Reload"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <Link
              href="/admin/providers?kind=audio"
              className="btn-ghost inline-flex items-center gap-1.5 text-xs py-2 px-3"
            >
              <Server className="w-3.5 h-3.5" />
              <span>Audio Providers</span>
            </Link>
            {canEditProviders && (
              <button
                type="button"
                className="btn-ghost inline-flex items-center gap-1.5 text-xs py-2 px-3 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/10"
                onClick={() => setWizardOpen(true)}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Audio Provider</span>
              </button>
            )}
            {canEdit && (
              <button
                type="button"
                className="btn-primary inline-flex items-center gap-1.5 text-xs py-2 px-3.5"
                onClick={() => openCreate()}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{primaryCreateLabel}</span>
              </button>
            )}
          </>
        }
      />

      <AudioStatsBar models={models} audioProviders={audioProviders} />

      {loadError && (
        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <span className="flex-1">{loadError}</span>
          <button
            type="button"
            className="btn-ghost text-xs py-1.5 px-3"
            onClick={() => void reload()}
          >
            Retry
          </button>
        </div>
      )}

      {banner && (
        <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-200 text-xs flex items-center justify-between gap-2">
          <span>{banner}</span>
          <button
            type="button"
            className="text-emerald-300 hover:text-white"
            onClick={() => setBanner('')}
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {canViewProviders && enabledAudioProviders.length === 0 && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-xs flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>
              {audioProviders.length === 0
                ? 'No audio providers configured yet. Add an STT, TTS, or Realtime / Live Translation provider (and its API key) to start routing traffic.'
                : `All ${audioProviders.length} audio provider${audioProviders.length === 1 ? ' is' : 's are'} currently disabled. Add an API key and enable a provider in Providers.`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {canEditProviders && (
              <button
                type="button"
                className="btn-primary text-xs py-1.5 px-3"
                onClick={() => setWizardOpen(true)}
              >
                Add Audio Provider
              </button>
            )}
            <Link
              href="/admin/providers?kind=audio"
              className="btn-ghost text-xs py-1.5 px-3"
            >
              Manage Providers
            </Link>
          </div>
        </div>
      )}

      <Tabs
        active={tab}
        onChange={(id) => selectTab(id as AudioTabId)}
        tabs={[
          { id: 'stt', label: 'STT', badge: counts.stt },
          { id: 'tts', label: 'TTS', badge: counts.tts },
          { id: 'live_translation', label: 'Live Translation', badge: counts.live_translation },
          { id: 'voice', label: 'Realtime Voice', badge: counts.voice },
          { id: 'all', label: 'All', badge: counts.all },
        ]}
      />

      <Panel
        title={
          tab === 'stt'
            ? 'Speech-to-Text (Batch & Realtime Stream)'
            : tab === 'tts'
              ? 'Text-to-Speech Models'
              : tab === 'live_translation'
                ? 'Live Translation Models (/v1/realtime)'
                : tab === 'voice'
                  ? 'Realtime Voice Assistants (/v1/realtime)'
                  : 'All Audio Models'
        }
        subtitle={
          tab === 'stt'
            ? 'Served on POST /v1/audio/transcriptions (batch) and WS /v1/realtime (live stream). Metered per input audio second.'
            : tab === 'tts'
              ? 'Served on POST /v1/audio/speech (and realtime TTS). Metered per output audio second.'
              : tab === 'live_translation'
                ? 'Simultaneous speech-to-speech & text translation on WS /v1/realtime. Metered per input and output second.'
                : tab === 'voice'
                  ? 'Bidirectional spoken assistants on WS /v1/realtime. Metered per input and output second.'
                  : 'Every hosted STT, TTS, Live Translation, and Realtime Voice model.'
        }
        right={
          canEdit && tab === 'all' ? (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                className="btn-ghost text-xs py-1.5 px-2.5"
                onClick={() => openCreate('stt')}
              >
                + STT
              </button>
              <button
                type="button"
                className="btn-ghost text-xs py-1.5 px-2.5"
                onClick={() => openCreate('tts')}
              >
                + TTS
              </button>
              <button
                type="button"
                className="btn-ghost text-xs py-1.5 px-2.5"
                onClick={() => openCreate('live_translation')}
              >
                + Live Translation
              </button>
            </div>
          ) : undefined
        }
      >
        {/* Filter toolbar */}
        <div className="mb-4 flex items-center gap-2 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              className="admin-input w-full text-xs pl-8"
              placeholder="Search code, label, upstream ID, or provider…"
              aria-label="Search audio models"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="admin-select text-xs min-w-[180px]"
            aria-label="Filter by provider"
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
          >
            <option value="all">All audio providers ({audioProviders.length})</option>
            {audioProviders.map((p) => (
              <option key={p.id} value={String(p.id)}>
                {p.label || p.name} ({p.format})
              </option>
            ))}
          </select>
          <select
            className="admin-select text-xs"
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'live' | 'disabled')}
          >
            <option value="all">All statuses</option>
            <option value="live">Live only</option>
            <option value="disabled">Disabled only</option>
          </select>
          {hasActiveFilters && (
            <button
              type="button"
              className="btn-ghost text-xs py-1.5 px-2.5"
              onClick={() => {
                setSearch('')
                setProviderFilter('all')
                setStatusFilter('all')
              }}
            >
              Reset
            </button>
          )}
        </div>

        <AudioModelTable
          models={filteredModels}
          category={tab}
          showProviderColumn
          msg={msg}
          busy={busy}
          canEdit={canEdit}
          onToggle={(m) => void toggleModel(m)}
          onTest={(m) => setTestTarget(m)}
          onEdit={(m) => setDialog({ draft: audioToDraft(m), editing: m })}
          onDuplicate={(m) =>
            setDialog({
              draft: duplicateAudioDraft(m),
              editing: null,
              preferredCategory: audioCategoryForOperation(m.operation),
            })
          }
          onDelete={(m) => setDelTarget(m)}
          emptyMessage={
            hasActiveFilters
              ? 'No audio models match those filters.'
              : tab === 'live_translation'
                ? 'No live translation models yet — add one routed through an OpenAI-Realtime-compatible provider.'
                : `No ${tab === 'all' ? 'audio' : tab.toUpperCase()} models yet.`
          }
          emptyAction={
            hasActiveFilters ? (
              <button
                type="button"
                className="btn-ghost text-xs py-1.5 px-3"
                onClick={() => {
                  setSearch('')
                  setProviderFilter('all')
                  setStatusFilter('all')
                }}
              >
                Reset filters
              </button>
            ) : canEdit ? (
              <button
                type="button"
                className="btn-primary text-xs py-1.5 px-3"
                onClick={() => openCreate()}
              >
                {primaryCreateLabel}
              </button>
            ) : undefined
          }
        />
      </Panel>

      {dialog && (
        <AudioModelDialog
          apiFetch={apiFetch}
          initialDraft={dialog.draft}
          editing={dialog.editing}
          providers={audioProviders}
          preferredCategory={dialog.preferredCategory}
          planCodes={planCodes}
          onClose={() => setDialog(null)}
          onSaved={async (what) => {
            setDialog(null)
            setBanner(`${what} saved.`)
            await reload()
            await notifyGatewayConfigChanged(token, 'models')
          }}
        />
      )}

      {wizardOpen && (
        <AddProviderWizard
          open={wizardOpen}
          apiFetch={apiFetch}
          initialKind="audio"
          onClose={() => setWizardOpen(false)}
          onCreated={async (created) => {
            setBanner(`Audio provider "${created.label || created.name}" connected.`)
            await reload()
            await notifyGatewayConfigChanged(token, 'providers')
          }}
        />
      )}

      <ConfirmDialog
        open={testTarget !== null}
        title={`Live probe ${testTarget?.code ?? ''}`}
        message={`Send a live diagnostic probe to ${testTarget?.provider?.label ?? testTarget?.provider?.name ?? 'this provider'}? ${AUDIO_TEST_COST_NOTE}`}
        confirmLabel="Run probe"
        onConfirm={() => testTarget && void runTest(testTarget)}
        onCancel={() => setTestTarget(null)}
      />

      <ConfirmDialog
        open={delTarget !== null}
        title="Delete audio model"
        message={`Permanently delete “${delTarget?.code ?? ''}”? Callers will lose access immediately.`}
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => delTarget && void removeModel(delTarget)}
        onCancel={() => setDelTarget(null)}
      />

      <ProviderTestResultDialog
        result={testModal}
        footnote={AUDIO_TEST_COST_NOTE}
        onClose={() => setTestModal(null)}
      />
    </div>
  )
}
