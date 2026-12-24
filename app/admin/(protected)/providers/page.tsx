'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  AlertTriangle,
  ChevronRight,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react'
import { CardSkeleton, ConfirmDialog, EmptyState, SectionHeader } from '@/components/admin/ui'
import { gatewayUrl } from '@/lib/config'
import { notifyGatewayConfigChanged, type ConfigChangeReason } from '@/lib/gatewayNotify'
import { useAdmin } from '../../AdminProvider'
import {
  AUDIO_TEST_COST_NOTE,
  ProviderTestResultDialog,
  failedTestResult,
  requestProviderTest,
  type TestSubject,
} from '../../providerTest'
import {
  PROVIDER_KINDS,
  readPlanList,
  type AppSettings,
  type AudioModel,
  type HostedModel,
  type HostedModelRoute,
  type Provider,
  type ProviderHealth,
  type ProviderKeyView,
  type ProviderKind,
  type ProviderTestResult,
} from '../../types'
import { AudioModelDialog } from '../audio/AudioModelDialog'
import {
  audioToDraft,
  blankAudioDraft,
  duplicateAudioDraft,
  type AudioDraft,
} from '../audio/audioUtils'
import {
  blankModel,
  draftCode,
  modelRoutes,
  modelsServedBy,
  primaryProviderId,
  primaryUpstreamId,
  validateRoutes,
  type ModelDraft,
} from '../../modelRoutes'
import {
  buildAddProviderKeyPayload,
  buildUpdateProviderKeyPayload,
  createModel,
  deleteModel,
  errorText,
  patchModel,
  patchModelFields,
} from '../../modelApi'
import {
  changedRoutes,
  probeRoutes,
  routeProbeSummary,
} from '../../routeProbe'
import { validateDiscountPercent } from '@/lib/modelDiscount'
import { AddProviderWizard } from './_components/AddProviderWizard'
import { ModelEditor, draftFromModel } from './_components/ModelEditor'
import { ProviderDetail } from './_components/ProviderDetail'
import { providerKind } from './_components/ProviderForm'
import type { MsgTone } from './_components/fields'

interface Note {
  text: string
  tone: MsgTone
}

/**
 * Providers admin: a scannable list on the left, the selected provider's keys and
 * models on the right. Model editing lives in one drawer (ModelEditor) shared with
 * /admin/models, so the form is written once instead of three times.
 *
 * Every request in this file is unchanged from the previous version of the page —
 * same URLs, methods and bodies. Only the presentation moved out.
 */
type KindFilter = 'all' | ProviderKind

const KIND_FILTER_LABELS: Record<KindFilter, string> = {
  all: 'All',
  llm: 'LLM',
  audio: 'Audio',
  image: 'Image',
  video: 'Video',
  ocr: 'OCR',
}

function providerShortTag(p: Provider): string {
  const k = providerKind(p)
  if (k === 'llm') return 'LLM'
  if (k === 'audio') {
    if (p.format.startsWith('stt_')) return 'STT'
    if (p.format.startsWith('tts_')) return 'TTS'
    return 'LIVE'
  }
  return k.toUpperCase()
}

export default function ProvidersPage() {
  const { apiFetch, token, can } = useAdmin()
  const searchParams = useSearchParams()
  const canEditProviders = can('providers.edit')
  const canManageKeys = can('provider_keys.manage')
  const canEditModels = can('models.edit')
  const canViewModels = can('models.view')
  const canViewMedia = can('media.view')
  const canEditMedia = can('media.edit')
  const canViewPlans = can('plans.view')
  const [providers, setProviders] = useState<Provider[]>([])
  const [keys, setKeys] = useState<Record<number, ProviderKeyView[]>>({})
  const [models, setModels] = useState<HostedModel[]>([])
  const [audioModels, setAudioModels] = useState<AudioModel[]>([])
  const [planCodes, setPlanCodes] = useState<string[]>([])
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [health, setHealth] = useState<Record<number, ProviderHealth>>({})
  const [healthError, setHealthError] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [msg, setMsg] = useState<Record<string, Note>>({})
  const [audioMsg, setAudioMsg] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<Record<string, boolean>>({})
  const [tests, setTests] = useState<Record<string, ProviderTestResult>>({})
  /** The result popup. Every test — provider, key, model, route — opens it. */
  const [testModal, setTestModal] = useState<ProviderTestResult | null>(null)
  const [kindFilter, setKindFilter] = useState<KindFilter>(() => {
    const raw = searchParams.get('kind')
    return raw && (PROVIDER_KINDS as readonly string[]).includes(raw) ? (raw as ProviderKind) : 'all'
  })
  const [selected, setSelected] = useState<string | null>(() => searchParams.get('provider'))
  const [search, setSearch] = useState('')
  const [wizardOpen, setWizardOpen] = useState(false)

  // Chat model drawer: either an existing model or a draft for a provider being added to.
  const [editModel, setEditModel] = useState<HostedModel | null>(null)
  const [editDraft, setEditDraft] = useState<ModelDraft | null>(null)
  const [editEnabled, setEditEnabled] = useState(true)
  const [createFor, setCreateFor] = useState<Provider | null>(null)

  // Audio model dialog + test/delete targets (inline inside audio ProviderDetail).
  const [audioDialog, setAudioDialog] = useState<{
    draft: AudioDraft
    editing: AudioModel | null
    provider: Provider
  } | null>(null)
  const [delAudioModel, setDelAudioModel] = useState<AudioModel | null>(null)
  const [testAudioModel, setTestAudioModel] = useState<AudioModel | null>(null)

  const [delProvider, setDelProvider] = useState<Provider | null>(null)
  const [delKey, setDelKey] = useState<{ provider: Provider; key: ProviderKeyView } | null>(null)
  const [delModel, setDelModel] = useState<HostedModel | null>(null)

  useEffect(() => {
    const rawKind = searchParams.get('kind')
    if (rawKind && (PROVIDER_KINDS as readonly string[]).includes(rawKind)) {
      setKindFilter(rawKind as ProviderKind)
    }
    const rawProv = searchParams.get('provider')
    if (rawProv) setSelected(rawProv)
  }, [searchParams])

  const reload = useCallback(
    async (reason?: ConfigChangeReason): Promise<HostedModel[]> => {
      if (reason) {
        await notifyGatewayConfigChanged(token, reason)
      }

      const [pRes, mRes, aRes, sRes, plRes] = await Promise.all([
        apiFetch('/admin/providers'),
        canViewModels ? apiFetch('/admin/models') : Promise.resolve(null),
        canViewMedia ? apiFetch('/admin/audio-models') : Promise.resolve(null),
        canViewPlans ? apiFetch('/admin/credit-settings') : Promise.resolve(null),
        canViewPlans ? apiFetch('/admin/plans') : Promise.resolve(null),
      ])
      let list: Provider[] = []
      if (pRes.ok) {
        list = (await pRes.json()) as Provider[]
        setProviders(list)
        setLoadError('')
      } else {
        setLoadError(await errorText(pRes))
      }
      let fetched: HostedModel[] = []
      if (mRes?.ok) {
        fetched = (await mRes.json()) as HostedModel[]
        setModels(fetched)
      }
      if (aRes?.ok) {
        setAudioModels((await aRes.json()) as AudioModel[])
      }
      if (sRes?.ok) {
        setSettings((await sRes.json()) as AppSettings)
      }
      if (plRes?.ok) {
        setPlanCodes(readPlanList(await plRes.json()).map((p) => p.code))
      }
      setLoaded(true)

      if (canManageKeys) {
        const entries = await Promise.all(
          list.map(async (p) => {
            const res = await apiFetch(`/admin/providers/${p.name}/keys`)
            return [p.id, res.ok ? ((await res.json()) as ProviderKeyView[]) : []] as const
          }),
        )
        setKeys(Object.fromEntries(entries))
      } else {
        setKeys({})
      }

      if (!token) return fetched
      try {
        const h = await fetch(gatewayUrl('/v1/_provider-health'), {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!h.ok) {
          setHealthError(`Gateway health unavailable (${h.status})`)
          return fetched
        }
        const data = (await h.json()) as { providers: ProviderHealth[] }
        setHealth(Object.fromEntries(data.providers.map((p) => [p.providerId, p])))
        setHealthError('')
      } catch {
        setHealthError('Gateway unreachable — live key status unknown')
      }
      return fetched
    },
    [apiFetch, token, canManageKeys, canViewModels, canViewMedia, canViewPlans],
  )

  useEffect(() => {
    if (token) void reload()
  }, [token, reload])

  function working(id: string, v: boolean) {
    setBusy((x) => ({ ...x, [id]: v }))
  }
  function say(id: string, text: string, tone: MsgTone = 'ok') {
    setMsg((x) => ({ ...x, [id]: { text, tone } }))
  }

  const llmProviders = useMemo(
    () => providers.filter((p) => providerKind(p) === 'llm'),
    [providers],
  )

  const audioProviders = useMemo(
    () => providers.filter((p) => providerKind(p) === 'audio'),
    [providers],
  )

  const kindCounts = useMemo(() => {
    const counts: Record<KindFilter, number> = {
      all: providers.length,
      llm: 0,
      audio: 0,
      image: 0,
      video: 0,
      ocr: 0,
    }
    for (const p of providers) {
      counts[providerKind(p)] += 1
    }
    return counts
  }, [providers])

  const visibleProviders = useMemo(() => {
    const q = search.trim().toLowerCase()
    return providers.filter((p) => {
      if (kindFilter !== 'all' && providerKind(p) !== kindFilter) return false
      if (!q) return true
      return (
        p.name.toLowerCase().includes(q) ||
        p.label.toLowerCase().includes(q) ||
        p.format.toLowerCase().includes(q)
      )
    })
  }, [providers, kindFilter, search])

  const active = providers.find((p) => p.name === selected) ?? null

  async function runTest(
    subject: string,
    body: TestSubject,
  ): Promise<ProviderTestResult | null> {
    if (!token) return null
    working(subject, true)
    try {
      const outcome = await requestProviderTest(token, body)
      if (outcome.status === 'http-error') {
        say(subject, `Test failed: ${outcome.detail}`, 'error')
        const failed = failedTestResult(outcome.detail)
        setTests((t) => ({ ...t, [subject]: failed }))
        setTestModal(failed)
        return null
      }
      if (outcome.status === 'unreachable') {
        say(subject, 'Gateway unreachable — cannot test from here.', 'error')
        return null
      }
      setTests((t) => ({ ...t, [subject]: outcome.result }))
      setTestModal(outcome.result)
      say(subject, '', 'ok')
      return outcome.result
    } finally {
      working(subject, false)
    }
  }

  /**
   * Probes the routes that changed, with each route's OWN provider and upstream id,
   * and reports the outcome. Never blocks or reverts: the save already happened.
   * Returns true when every probe passed.
   */
  async function verifyChangedRoutes(
    subject: string,
    modelCode: string,
    before: HostedModelRoute[],
    afterModel: HostedModel | undefined,
  ): Promise<boolean> {
    if (!afterModel) return true
    const changed = changedRoutes(before, modelRoutes(afterModel))
    if (changed.length === 0) return true
    const outcomes = await probeRoutes(token, modelCode, changed, (o) => {
      if (!o.result) return
      setTests((t) => ({ ...t, [`route:${o.route.id}`]: o.result! }))
    })
    const summary = routeProbeSummary(
      outcomes,
      (id) => providers.find((p) => p.id === id)?.label ?? `provider ${id}`,
    )
    if (summary) {
      say(subject, `Saved — but ${summary}`, 'warn')
      return false
    }
    say(
      subject,
      `Saved. ${changed.length} ${changed.length === 1 ? 'route' : 'routes'} verified live.`,
      'ok',
    )
    return true
  }

  // --- Provider mutations (bodies unchanged) ---------------------------------

  async function saveProvider(p: Provider) {
    working(`prov:${p.name}`, true)
    const res = await apiFetch(`/admin/providers/${p.name}`, {
      method: 'PATCH',
      body: JSON.stringify({
        label: p.label,
        kind: providerKind(p),
        format: p.format,
        baseUrl: p.baseUrl,
        endpointPath: p.endpointPath === '' ? null : p.endpointPath,
        authScheme: p.authScheme,
        supportsReasoning: p.supportsReasoning,
        supportsImage: p.supportsImage,
        enabled: p.enabled,
      }),
    })
    say(`prov:${p.name}`, res.ok ? 'Saved.' : await errorText(res), res.ok ? 'ok' : 'error')
    working(`prov:${p.name}`, false)
    if (res.ok) await reload('providers')
  }

  async function removeProvider(p: Provider) {
    const res = await apiFetch(`/admin/providers/${p.name}`, { method: 'DELETE' })
    setDelProvider(null)
    if (!res.ok) say(`prov:${p.name}`, await errorText(res), 'error')
    await reload('providers')
  }

  // --- Key mutations ---------------------------------------------------------

  async function addKey(
    p: Provider,
    secret: string,
    label: string,
    maxConcurrency: number | null,
  ): Promise<boolean> {
    working(`newkey:${p.id}`, true)
    const res = await apiFetch(`/admin/providers/${p.name}/keys`, {
      method: 'POST',
      body: JSON.stringify(buildAddProviderKeyPayload({ key: secret, label, maxConcurrency })),
    })
    if (!res.ok) {
      say(`newkey:${p.id}`, await errorText(res), 'error')
      working(`newkey:${p.id}`, false)
      return false
    }
    const created = (await res.json()) as ProviderKeyView
    say(`newkey:${p.id}`, 'Key added.', 'ok')
    working(`newkey:${p.id}`, false)
    await reload('keys')
    await runTest(`key:${created.id}`, { providerId: p.id, apiKeyId: created.id })
    return true
  }

  async function updateKeyLimit(
    p: Provider,
    k: ProviderKeyView,
    maxConcurrency: number | null,
  ): Promise<boolean> {
    working(`key:${k.id}`, true)
    const res = await apiFetch(`/admin/providers/${p.name}/keys/${k.id}`, {
      method: 'PATCH',
      body: JSON.stringify(buildUpdateProviderKeyPayload({ maxConcurrency })),
    })
    say(
      `key:${k.id}`,
      res.ok ? (maxConcurrency == null ? 'Limit cleared.' : 'Limit updated.') : await errorText(res),
      res.ok ? 'ok' : 'error',
    )
    working(`key:${k.id}`, false)
    if (res.ok) {
      await reload('keys')
      return true
    }
    return false
  }

  async function replaceKey(p: Provider, k: ProviderKeyView, secret: string) {
    const trimmed = secret.trim()
    if (!trimmed) return
    working(`key:${k.id}`, true)
    const res = await apiFetch(`/admin/providers/${p.name}/keys/${k.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ key: trimmed }),
    })
    say(`key:${k.id}`, res.ok ? 'Replaced.' : await errorText(res), res.ok ? 'ok' : 'error')
    working(`key:${k.id}`, false)
    if (res.ok) {
      await reload('keys')
      await runTest(`key:${k.id}`, { providerId: p.id, apiKeyId: k.id })
    }
  }

  async function toggleKey(p: Provider, k: ProviderKeyView) {
    working(`key:${k.id}`, true)
    const res = await apiFetch(`/admin/providers/${p.name}/keys/${k.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled: !k.enabled }),
    })
    if (!res.ok) say(`key:${k.id}`, await errorText(res), 'error')
    working(`key:${k.id}`, false)
    await reload('keys')
  }

  async function removeKey(p: Provider, k: ProviderKeyView) {
    const res = await apiFetch(`/admin/providers/${p.name}/keys/${k.id}`, { method: 'DELETE' })
    setDelKey(null)
    if (!res.ok) say(`key:${k.id}`, await errorText(res), 'error')
    await reload('keys')
  }

  // --- Model mutations (bodies unchanged) -----------------------------------

  async function addModel(p: Provider, d: ModelDraft) {
    const upstream = primaryUpstreamId(d.routes)
    const code = draftCode(d)
    if (!upstream.trim() || !code) {
      say(`newmodel:${p.id}`, 'Error: enter an upstream model id.', 'error')
      return
    }
    const invalid = validateRoutes(d.routes, false)
    if (invalid) {
      say(`newmodel:${p.id}`, `Error: ${invalid}`, 'error')
      return
    }
    const invalidDiscount = validateDiscountPercent(d.discountPercent)
    if (invalidDiscount) {
      say(`newmodel:${p.id}`, `Error: discount ${invalidDiscount}.`, 'error')
      return
    }
    const errorMessage = d.errorMessage.trim()
    if (errorMessage.length > 300) {
      say(`newmodel:${p.id}`, 'Error: the user error message must be 300 characters or fewer.', 'error')
      return
    }
    working(`newmodel:${p.id}`, true)
    const res = await createModel(apiFetch, p.id, d)
    if (!res.ok) {
      say(`newmodel:${p.id}`, await errorText(res), 'error')
      working(`newmodel:${p.id}`, false)
      return
    }
    working(`newmodel:${p.id}`, false)
    let fresh = await reload('models')
    let saved = fresh.find((m) => m.code === code)

    // Probe EVERY route with its own upstream id, not just the primary.
    const allVerified = await verifyChangedRoutes(`newmodel:${p.id}`, code, [], saved)

    if (allVerified) {
      await patchModelFields(apiFetch, code, { enabled: true })
      fresh = await reload('models')
      saved = fresh.find((m) => m.code === code)
      if (msg[`newmodel:${p.id}`]?.tone !== 'warn') {
        say(`newmodel:${p.id}`, 'Model added, every route verified, and enabled.', 'ok')
      }
      setCreateFor(null)
      setEditDraft(null)
    } else {
      say(
        `newmodel:${p.id}`,
        `${msg[`newmodel:${p.id}`]?.text ?? 'Saved.'} Kept disabled until the failing route is fixed.`,
        'warn',
      )
    }
  }

  async function saveModelDraft(m: HostedModel, d: ModelDraft, enabled: boolean) {
    const invalid = validateRoutes(d.routes, enabled)
    if (invalid) {
      say(`model:${m.code}`, `Error: ${invalid}`, 'error')
      return
    }
    const invalidDiscount = validateDiscountPercent(d.discountPercent)
    if (invalidDiscount) {
      say(`model:${m.code}`, `Error: discount ${invalidDiscount}.`, 'error')
      return
    }
    const errorMessage = d.errorMessage.trim()
    if (errorMessage.length > 300) {
      say(`model:${m.code}`, 'Error: the user error message must be 300 characters or fewer.', 'error')
      return
    }
    working(`model:${m.code}`, true)
    const before = modelRoutes(m)
    const res = await patchModel(apiFetch, m.code, d, enabled)
    working(`model:${m.code}`, false)
    if (!res.ok) {
      say(`model:${m.code}`, await errorText(res), 'error')
      return
    }
    say(`model:${m.code}`, 'Saved.', 'ok')
    const fresh = await reload('models')
    await verifyChangedRoutes(
      `model:${m.code}`,
      m.code,
      before,
      fresh.find((x) => x.code === m.code),
    )
    setEditModel(null)
    setEditDraft(null)
  }

  async function removeModel(m: HostedModel) {
    const res = await deleteModel(apiFetch, m.code)
    setDelModel(null)
    if (!res.ok) say(`model:${m.code}`, await errorText(res), 'error')
    setEditModel(null)
    setEditDraft(null)
    await reload('models')
  }

  // --- Audio model mutations (inline inside audio ProviderDetail) ------------

  async function toggleAudioModel(m: AudioModel) {
    const k = `aud:${m.code}`
    working(k, true)
    const res = await apiFetch(`/admin/audio-models/${m.code}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled: !m.enabled }),
    })
    working(k, false)
    if (!res.ok) {
      const err = await errorText(res)
      setAudioMsg((cur) => ({ ...cur, [k]: err }))
      return
    }
    setAudioMsg((cur) => ({ ...cur, [k]: !m.enabled ? 'Enabled.' : 'Disabled.' }))
    await reload('models')
  }

  async function removeAudioModel(m: AudioModel) {
    const k = `aud:${m.code}`
    working(k, true)
    const res = await apiFetch(`/admin/audio-models/${m.code}`, { method: 'DELETE' })
    working(k, false)
    setDelAudioModel(null)
    if (!res.ok) {
      const err = await errorText(res)
      setAudioMsg((cur) => ({ ...cur, [k]: err }))
      return
    }
    await reload('models')
  }

  async function probeAudioModel(m: AudioModel) {
    setTestAudioModel(null)
    const subject = `test:${m.code}`
    const result = await runTest(subject, { providerId: m.providerId, modelCode: m.code })
    setAudioMsg((cur) => ({
      ...cur,
      [subject]: result
        ? ''
        : 'Probe failed — see error details above or verify gateway connectivity.',
    }))
  }

  // --- Render ----------------------------------------------------------------

  if (!loaded) return <CardSkeleton rows={5} />

  const served = active ? modelsServedBy(models, active.id) : []
  const activeAudioModels = active
    ? audioModels.filter((m) => m.providerId === active.id)
    : []
  const activeKeys = active ? (keys[active.id] ?? []) : []

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Providers"
        subtitle="Upstream LLM, Audio (STT · TTS · Live Translation), Image, Video, and OCR providers, their API keys, and hosted models."
      />

      {healthError && (
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-400" />
          <span>{healthError}</span>
        </div>
      )}
      {loadError && (
        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <span className="flex-1">{loadError}</span>
          <button className="btn-ghost text-xs py-1.5 px-3" onClick={() => void reload()}>
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] gap-6 items-start">
        {/* ---------- List ---------- */}
        <div className={`${active ? 'hidden lg:block' : ''} space-y-3`}>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                className="admin-input w-full text-sm pl-8"
                placeholder="Search providers"
                aria-label="Search providers"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button
              className="btn-ghost inline-flex items-center gap-1.5 text-xs py-2 px-3"
              onClick={() => void reload()}
              title="Reload providers, keys, models and gateway health"
              aria-label="Reload"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            {canEditProviders && (
              <button
                className="btn-primary inline-flex items-center gap-1.5 text-xs py-2 px-3"
                onClick={() => setWizardOpen(true)}
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            )}
          </div>

          {/* Kind filter tabs */}
          <div className="flex flex-wrap gap-1">
            {(['all', ...PROVIDER_KINDS] as KindFilter[]).map((k) => {
              const activeTab = kindFilter === k
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKindFilter(k)}
                  className={`px-2 py-1 rounded-md text-[11px] font-mono border transition-colors ${
                    activeTab
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-semibold'
                      : 'bg-white/[0.02] border-white/10 text-slate-400 hover:text-slate-200 hover:bg-white/[0.05]'
                  }`}
                >
                  {KIND_FILTER_LABELS[k]} ({kindCounts[k]})
                </button>
              )
            })}
          </div>

          {visibleProviders.length === 0 ? (
            <EmptyState>
              {providers.length === 0
                ? 'No providers yet — add one to start routing traffic.'
                : 'No provider matches that filter.'}
            </EmptyState>
          ) : (
            <ul className="m-0 p-0 list-none rounded-xl border border-white/10 overflow-hidden divide-y divide-white/5">
              {visibleProviders.map((p) => {
                const pKeys = keys[p.id] ?? []
                const pKind = providerKind(p)
                const pModelCount =
                  pKind === 'llm'
                    ? modelsServedBy(models, p.id).length
                    : pKind === 'audio' && canViewMedia
                      ? audioModels.filter((m) => m.providerId === p.id).length
                      : p.modelCount
                const isActive = p.name === selected
                const tag = providerShortTag(p)
                return (
                  <li key={p.name}>
                    <button
                      className={`w-full text-left px-3 py-2.5 transition-colors flex items-center gap-3 ${
                        isActive
                          ? 'bg-emerald-500/[0.08] border-l-2 border-emerald-400'
                          : 'border-l-2 border-transparent hover:bg-white/[0.03]'
                      }`}
                      onClick={() => setSelected(p.name)}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                          !p.enabled
                            ? 'bg-slate-600'
                            : pKeys.length === 0
                              ? 'bg-rose-400'
                              : pKeys.some((k) => k.status === 'rate_limited')
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                        }`}
                        title={
                          !p.enabled
                            ? 'Disabled'
                            : pKeys.length === 0
                              ? 'No API key'
                              : pKeys.some((k) => k.status === 'rate_limited')
                                ? 'Some keys cooling down'
                                : 'Usable'
                        }
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span className="text-sm text-white truncate">{p.label}</span>
                          <span
                            className={`text-[9px] font-mono px-1.5 py-0.5 rounded border flex-shrink-0 ${
                              pKind === 'audio'
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                : pKind === 'llm'
                                  ? 'bg-sky-500/10 border-sky-500/25 text-sky-300'
                                  : 'bg-white/5 border-white/10 text-slate-400'
                            }`}
                          >
                            {tag}
                          </span>
                        </span>
                        <span className="block text-[11px] font-mono text-slate-500 truncate">
                          {p.name} · {p.format}
                        </span>
                      </span>
                      <span className="text-right flex-shrink-0">
                        <span className="block text-[11px] font-mono text-slate-400">
                          {pKeys.length} {pKeys.length === 1 ? 'key' : 'keys'}
                        </span>
                        <span className="block text-[11px] font-mono text-slate-500">
                          {pModelCount} {pModelCount === 1 ? 'model' : 'models'}
                        </span>
                      </span>
                      <ChevronRight
                        className={`w-3.5 h-3.5 flex-shrink-0 ${
                          isActive ? 'text-emerald-400' : 'text-slate-600'
                        }`}
                      />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* ---------- Detail ---------- */}
        <div className={active ? '' : 'hidden lg:block'}>
          {active ? (
            <ProviderDetail
              key={active.name}
              provider={active}
              allProviders={providers}
              allModels={models}
              models={served}
              audioModels={activeAudioModels}
              audioMsg={audioMsg}
              keys={activeKeys}
              health={health[active.id]}
              busy={busy}
              msg={msg}
              tests={tests}
              canEditProviders={canEditProviders}
              canManageKeys={canManageKeys}
              canEditModels={canEditModels}
              canViewAudio={canViewMedia}
              canEditAudio={canEditMedia}
              onBack={() => setSelected(null)}
              onSave={saveProvider}
              onDelete={() => setDelProvider(active)}
              onTest={runTest}
              onAddKey={(secret, label, maxConcurrency) => addKey(active, secret, label, maxConcurrency)}
              onReplaceKey={(k, secret) => replaceKey(active, k, secret)}
              onUpdateKeyLimit={(k, maxConcurrency) => updateKeyLimit(active, k, maxConcurrency)}
              onToggleKey={(k) => void toggleKey(active, k)}
              onDeleteKey={(k) => setDelKey({ provider: active, key: k })}
              onAddModel={() => {
                setCreateFor(active)
                setEditDraft(blankModel(active))
                setEditEnabled(false)
              }}
              onEditModel={(m) => {
                setEditModel(m)
                setEditDraft(draftFromModel(m, settings?.baselineCreditsPer1M ?? 1000))
                setEditEnabled(m.enabled)
              }}
              creditsPerDollar={settings?.creditsPerDollar ?? 0}
              baselineCreditsPer1M={settings?.baselineCreditsPer1M ?? 1000}
              onTestModel={(m) =>
                runTest(`model:${m.code}`, {
                  providerId: primaryProviderId(m),
                  modelCode: m.code,
                })
              }
              onDeleteModel={(m) => setDelModel(m)}
              onAddAudioModel={() =>
                setAudioDialog({
                  draft: blankAudioDraft(audioProviders, undefined, active),
                  editing: null,
                  provider: active,
                })
              }
              onEditAudioModel={(m) =>
                setAudioDialog({
                  draft: audioToDraft(m),
                  editing: m,
                  provider: active,
                })
              }
              onDuplicateAudioModel={(m) =>
                setAudioDialog({
                  draft: duplicateAudioDraft(m),
                  editing: null,
                  provider: active,
                })
              }
              onToggleAudioModel={(m) => void toggleAudioModel(m)}
              onTestAudioModel={(m) => setTestAudioModel(m)}
              onDeleteAudioModel={(m) => setDelAudioModel(m)}
            />
          ) : (
            <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] p-8">
              <EmptyState>
                Select a provider on the left to manage its keys and models.
              </EmptyState>
            </div>
          )}
        </div>
      </div>

      {wizardOpen && (
        <AddProviderWizard
          open={wizardOpen}
          apiFetch={apiFetch}
          initialKind={kindFilter === 'all' ? 'llm' : kindFilter}
          onClose={() => setWizardOpen(false)}
          onCreated={async (created) => {
            await reload('providers')
            if (kindFilter !== 'all' && providerKind(created) !== kindFilter) {
              setKindFilter(providerKind(created))
            }
            setSelected(created.name)
          }}
        />
      )}

      {audioDialog && (
        <AudioModelDialog
          apiFetch={apiFetch}
          initialDraft={audioDialog.draft}
          editing={audioDialog.editing}
          providers={audioProviders}
          lockedProvider={audioDialog.provider}
          planCodes={planCodes}
          onClose={() => setAudioDialog(null)}
          onSaved={async () => {
            setAudioDialog(null)
            await reload('models')
          }}
        />
      )}

      {editDraft && (editModel || createFor) && (
        <ModelEditor
          mode={editModel ? 'edit' : 'create'}
          draft={editDraft}
          enabled={editEnabled}
          providers={llmProviders.length > 0 ? llmProviders : providers}
          allModels={models}
          creditsPerDollar={settings?.creditsPerDollar ?? 0}
          baselineCreditsPer1M={settings?.baselineCreditsPer1M ?? 1000}
          busy={
            editModel ? busy[`model:${editModel.code}`] : createFor ? busy[`newmodel:${createFor.id}`] : false
          }
          message={
            editModel ? msg[`model:${editModel.code}`]?.text : createFor ? msg[`newmodel:${createFor.id}`]?.text : undefined
          }
          messageTone={
            editModel ? msg[`model:${editModel.code}`]?.tone : createFor ? msg[`newmodel:${createFor.id}`]?.tone : 'ok'
          }
          onChange={setEditDraft}
          onEnabledChange={setEditEnabled}
          onTestRoute={(route) => {
            // A route can only be probed once it exists: create-mode routes carry id 0.
            const code = editModel?.code ?? draftCode(editDraft)
            if (!code || route.id <= 0) return
            void runTest(`route:${route.id}`, {
              providerId: route.providerId,
              modelCode: code,
              routeId: route.id,
            })
          }}
          routeBusy={busy}
          routeTests={tests}
          onClose={() => {
            setEditModel(null)
            setEditDraft(null)
          }}
          onSave={() => {
            if (editModel) void saveModelDraft(editModel, editDraft, editEnabled)
            else if (createFor) void addModel(createFor, editDraft)
          }}
          onDelete={
            editModel
              ? () => {
                  setDelModel(editModel)
                }
              : undefined
          }
        />
      )}

      <ProviderTestResultDialog
        result={testModal}
        footnote={
          testModal?.operation || (active && providerKind(active) === 'audio')
            ? AUDIO_TEST_COST_NOTE
            : undefined
        }
        onClose={() => setTestModal(null)}
      />

      <ConfirmDialog
        open={delProvider !== null}
        title="Delete provider"
        message={`Permanently delete “${delProvider?.label ?? ''}”. Its API keys are removed too.`}
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => delProvider && void removeProvider(delProvider)}
        onCancel={() => setDelProvider(null)}
      />
      <ConfirmDialog
        open={delKey !== null}
        title="Delete API key"
        message={`Permanently delete key ${delKey?.key.maskedKey ?? ''} from ${delKey?.provider.label ?? ''}.`}
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => delKey && void removeKey(delKey.provider, delKey.key)}
        onCancel={() => setDelKey(null)}
      />
      <ConfirmDialog
        open={delModel !== null}
        title="Delete model"
        message={`Permanently delete “${delModel?.code ?? ''}”. Users will lose access to it immediately.`}
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => delModel && void removeModel(delModel)}
        onCancel={() => setDelModel(null)}
      />
      <ConfirmDialog
        open={testAudioModel !== null}
        title={`Live probe ${testAudioModel?.code ?? ''}`}
        message={`Send a live diagnostic probe for ${testAudioModel?.code ?? ''}? ${AUDIO_TEST_COST_NOTE}`}
        confirmLabel="Run probe"
        onConfirm={() => testAudioModel && void probeAudioModel(testAudioModel)}
        onCancel={() => setTestAudioModel(null)}
      />
      <ConfirmDialog
        open={delAudioModel !== null}
        title="Delete audio model"
        message={`Permanently delete “${delAudioModel?.code ?? ''}”. Callers will lose access to it immediately.`}
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => delAudioModel && void removeAudioModel(delAudioModel)}
        onCancel={() => setDelAudioModel(null)}
      />
    </div>
  )
}
