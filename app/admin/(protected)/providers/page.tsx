'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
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
  ProviderTestResultDialog,
  failedTestResult,
  requestProviderTest,
  type TestSubject,
} from '../../providerTest'
import {
  type AppSettings,
  type HostedModel,
  type HostedModelRoute,
  type Provider,
  type ProviderHealth,
  type ProviderKeyView,
  type ProviderTestResult,
} from '../../types'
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
export default function ProvidersPage() {
  const { apiFetch, token, can } = useAdmin()
  const canEditProviders = can('providers.edit')
  const canManageKeys = can('provider_keys.manage')
  const canEditModels = can('models.edit')
  const canViewModels = can('models.view')
  const canViewPlans = can('plans.view')
  const [providers, setProviders] = useState<Provider[]>([])
  const [keys, setKeys] = useState<Record<number, ProviderKeyView[]>>({})
  const [models, setModels] = useState<HostedModel[]>([])
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [health, setHealth] = useState<Record<number, ProviderHealth>>({})
  const [healthError, setHealthError] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [msg, setMsg] = useState<Record<string, Note>>({})
  const [busy, setBusy] = useState<Record<string, boolean>>({})
  const [tests, setTests] = useState<Record<string, ProviderTestResult>>({})
  /** The result popup. Every test — provider, key, model, route — opens it. */
  const [testModal, setTestModal] = useState<ProviderTestResult | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [wizardOpen, setWizardOpen] = useState(false)

  // Model drawer: either an existing model or a draft for a provider being added to.
  const [editModel, setEditModel] = useState<HostedModel | null>(null)
  const [editDraft, setEditDraft] = useState<ModelDraft | null>(null)
  const [editEnabled, setEditEnabled] = useState(true)
  const [createFor, setCreateFor] = useState<Provider | null>(null)

  const [delProvider, setDelProvider] = useState<Provider | null>(null)
  const [delKey, setDelKey] = useState<{ provider: Provider; key: ProviderKeyView } | null>(null)
  const [delModel, setDelModel] = useState<HostedModel | null>(null)

  const reload = useCallback(
    async (reason?: ConfigChangeReason): Promise<HostedModel[]> => {
      if (reason) {
        await notifyGatewayConfigChanged(token, reason)
      }

      const [pRes, mRes, sRes] = await Promise.all([
        apiFetch('/admin/providers'),
        canViewModels ? apiFetch('/admin/models') : Promise.resolve(null),
        canViewPlans ? apiFetch('/admin/credit-settings') : Promise.resolve(null),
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
      if (sRes?.ok) {
        setSettings((await sRes.json()) as AppSettings)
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
    [apiFetch, token, canManageKeys, canViewModels, canViewPlans],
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

  const visibleProviders = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return providers
    return providers.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.label.toLowerCase().includes(q) ||
        p.format.toLowerCase().includes(q),
    )
  }, [providers, search])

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

  // --- Key mutations (bodies unchanged) --------------------------------------

  async function addKey(p: Provider, secret: string, label: string) {
    working(`newkey:${p.id}`, true)
    const res = await apiFetch(`/admin/providers/${p.name}/keys`, {
      method: 'POST',
      body: JSON.stringify({ key: secret, label: label || undefined }),
    })
    if (!res.ok) {
      say(`newkey:${p.id}`, await errorText(res), 'error')
      working(`newkey:${p.id}`, false)
      return
    }
    const created = (await res.json()) as ProviderKeyView
    say(`newkey:${p.id}`, 'Key added.', 'ok')
    working(`newkey:${p.id}`, false)
    await reload('keys')
    await runTest(`key:${created.id}`, { providerId: p.id, apiKeyId: created.id })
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

  // --- Render ----------------------------------------------------------------

  if (!loaded) return <CardSkeleton rows={5} />

  const served = active ? modelsServedBy(models, active.id) : []
  const activeKeys = active ? (keys[active.id] ?? []) : []

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Providers"
        subtitle="Upstream providers, their API keys, and the hosted models they serve."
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

          {visibleProviders.length === 0 ? (
            <EmptyState>
              {providers.length === 0
                ? 'No providers yet — add one to start routing traffic.'
                : 'No provider matches that search.'}
            </EmptyState>
          ) : (
            <ul className="m-0 p-0 list-none rounded-xl border border-white/10 overflow-hidden divide-y divide-white/5">
              {visibleProviders.map((p) => {
                const pKeys = keys[p.id] ?? []
                const served = modelsServedBy(models, p.id)
                const isActive = p.name === selected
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
                        <span className="block text-sm text-white truncate">{p.label}</span>
                        <span className="block text-[11px] font-mono text-slate-500 truncate">
                          {p.name} · {p.format}
                        </span>
                      </span>
                      <span className="text-right flex-shrink-0">
                        <span className="block text-[11px] font-mono text-slate-400">
                          {pKeys.length} {pKeys.length === 1 ? 'key' : 'keys'}
                        </span>
                        <span className="block text-[11px] font-mono text-slate-500">
                          {served.length} {served.length === 1 ? 'model' : 'models'}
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
              provider={active}
              allProviders={providers}
              allModels={models}
              models={served}
              keys={activeKeys}
              health={health[active.id]}
              busy={busy}
              msg={msg}
              tests={tests}
              canEditProviders={canEditProviders}
              canManageKeys={canManageKeys}
              canEditModels={canEditModels}
              onBack={() => setSelected(null)}
              onSave={saveProvider}
              onDelete={() => setDelProvider(active)}
              onTest={runTest}
              onAddKey={(secret, label) => addKey(active, secret, label)}
              onReplaceKey={(k, secret) => replaceKey(active, k, secret)}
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
          onClose={() => setWizardOpen(false)}
          onCreated={async (created) => {
            await reload('providers')
            setSelected(created.name)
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

      <ProviderTestResultDialog result={testModal} onClose={() => setTestModal(null)} />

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
    </div>
  )
}
