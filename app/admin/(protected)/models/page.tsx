'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ArrowDown, ArrowUp, Search } from 'lucide-react'
import { CardSkeleton, ConfirmDialog, EmptyState, SectionHeader } from '@/components/admin/ui'
import { ModelAssignmentsDrawer } from '@/components/admin/ModelAssignmentsDrawer'
import { useAdmin } from '../../AdminProvider'
import { failedTestResult, requestProviderTest, type TestSubject } from '../../providerTest'
import type { AppSettings, HostedModel, Provider, ProviderTestResult } from '../../types'
import {
  modelRoutes,
  primaryProviderId,
  validateRoutes,
  type ModelDraft,
} from '../../modelRoutes'
import {
  deleteModel,
  errorText,
  patchModel,
  reorderModels,
} from '../../modelApi'
import { changedRoutes, probeRoutes, routeProbeSummary } from '../../routeProbe'
import { validateDiscountPercent } from '@/lib/modelDiscount'
import { ProviderTestResultDialog } from '../../providerTest'
import {
  ModelTable,
  type SubagentTier,
  type SubagentTierCodes,
} from '../providers/_components/ModelTable'
import { ModelEditor, draftFromModel } from '../providers/_components/ModelEditor'
import { providerKind } from '../providers/_components/ProviderForm'
import { InlineMsg, type MsgTone } from '../providers/_components/fields'

interface Note {
  text: string
  tone: MsgTone
}

/**
 * Every hosted model, whichever provider serves it.
 *
 * This route used to be a redirect to /admin/providers, on the reasoning that a
 * model only makes sense next to its provider. That stopped being true when one
 * model gained an ordered list of routes across DIFFERENT providers: "which models
 * exist, and who serves each of them" is a question the provider-nested view
 * cannot answer. The provider page stays the place to manage a provider and its
 * keys; this page is the catalog view, and it owns the global CLI picker order.
 */
export default function ModelsPage() {
  const { apiFetch, token, can } = useAdmin()
  const canEditModels = can('models.edit')
  const canViewProviders = can('providers.view')
  const canViewPlans = can('plans.view')
  const [models, setModels] = useState<HostedModel[]>([])
  const [providers, setProviders] = useState<Provider[]>([])
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [msg, setMsg] = useState<Record<string, Note>>({})
  const [busy, setBusy] = useState<Record<string, boolean>>({})
  const [tests, setTests] = useState<Record<string, ProviderTestResult>>({})
  const [testModal, setTestModal] = useState<ProviderTestResult | null>(null)
  const [search, setSearch] = useState('')
  const [editModel, setEditModel] = useState<HostedModel | null>(null)
  const [editDraft, setEditDraft] = useState<ModelDraft | null>(null)
  const [editEnabled, setEditEnabled] = useState(true)
  const [delModel, setDelModel] = useState<HostedModel | null>(null)
  const [assignModel, setAssignModel] = useState<HostedModel | null>(null)

  const reload = useCallback(async (): Promise<HostedModel[]> => {
    const [mRes, pRes, sRes] = await Promise.all([
      apiFetch('/admin/models'),
      canViewProviders ? apiFetch('/admin/providers') : Promise.resolve(null),
      canViewPlans ? apiFetch('/admin/credit-settings') : Promise.resolve(null),
    ])
    let fetched: HostedModel[] = []
    if (mRes.ok) {
      fetched = (await mRes.json()) as HostedModel[]
      setModels(fetched)
      setLoadError('')
    } else setLoadError(await errorText(mRes))
    if (pRes?.ok) {
      setProviders((await pRes.json()) as Provider[])
    }
    if (sRes?.ok) {
      setSettings((await sRes.json()) as AppSettings)
    }
    setLoaded(true)
    return fetched
  }, [apiFetch, canViewProviders, canViewPlans])

  // Compute tier→model from per-model subagentTiers tags. First enabled match wins.
  const subagentTiers: SubagentTierCodes = useMemo(() => {
    const result: SubagentTierCodes = {}
    for (const m of models) {
      if (!m.enabled) continue
      for (const tier of m.subagentTiers ?? []) {
        if (!result[tier as SubagentTier]) result[tier as SubagentTier] = m.code
      }
    }
    return result
  }, [models])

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

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return models
    return models.filter(
      (m) =>
        m.code.toLowerCase().includes(q) ||
        m.label.toLowerCase().includes(q) ||
        (m.routes ?? []).some((r) => (r.providerName ?? '').toLowerCase().includes(q)),
    )
  }, [models, search])

  async function runTest(subject: string, body: TestSubject) {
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

  async function save(m: HostedModel, d: ModelDraft, enabled: boolean) {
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
    if (d.errorMessage.trim().length > 300) {
      say(
        `model:${m.code}`,
        'Error: the user error message must be 300 characters or fewer.',
        'error',
      )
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
    const fresh = await reload()
    const savedModel = fresh.find((x) => x.code === m.code)
    const changed = changedRoutes(before, savedModel ? modelRoutes(savedModel) : [])
    if (changed.length > 0) {
      const outcomes = await probeRoutes(token, m.code, changed, (o) => {
        if (o.result) setTests((t) => ({ ...t, [`route:${o.route.id}`]: o.result! }))
      })
      const summary = routeProbeSummary(
        outcomes,
        (id) => providers.find((p) => p.id === id)?.label ?? `provider ${id}`,
      )
      if (summary) say(`model:${m.code}`, `Saved — but ${summary}`, 'warn')
      else
        say(
          `model:${m.code}`,
          `Saved. ${changed.length} ${changed.length === 1 ? 'route' : 'routes'} verified live.`,
          'ok',
        )
    }
    setEditModel(null)
    setEditDraft(null)
  }

  async function remove(m: HostedModel) {
    const res = await deleteModel(apiFetch, m.code)
    setDelModel(null)
    if (!res.ok) say(`model:${m.code}`, await errorText(res), 'error')
    setEditModel(null)
    setEditDraft(null)
    await reload()
  }

  /**
   * Global CLI picker order. It used to be reachable through arrows inside a
   * provider's card, where a click could move a row into a DIFFERENT provider's
   * card. This is the one place the whole order is visible, so it lives here.
   */
  async function move(code: string, direction: -1 | 1) {
    const codes = models.map((m) => m.code)
    const idx = codes.indexOf(code)
    const target = idx + direction
    if (idx < 0 || target < 0 || target >= codes.length) return
    const [moved] = codes.splice(idx, 1)
    codes.splice(target, 0, moved!)
    const byCode = new Map(models.map((m) => [m.code, m]))
    setModels(codes.map((c) => byCode.get(c)!).filter(Boolean))
    const res = await reorderModels(apiFetch, codes)
    if (!res.ok) say(`model:${code}`, await errorText(res), 'error')
    await reload()
  }

  if (!loaded) return <CardSkeleton rows={6} />

  return (
    <div className="space-y-6">
      <SectionHeader
        title="All models"
        subtitle="Every hosted model, the providers that serve it, and the CLI picker order."
      />

      {loadError && (
        <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <span className="flex-1">{loadError}</span>
          <button className="btn-ghost text-xs py-1.5 px-3" onClick={() => void reload()}>
            Retry
          </button>
        </div>
      )}

      <div className="relative max-w-md">
        <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
        <input
          className="admin-input w-full text-sm pl-8"
          placeholder="Search models or providers"
          aria-label="Search models"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {visible.length === 0 ? (
        <EmptyState>
          {models.length === 0
            ? 'No hosted models yet — add one from a provider page.'
            : 'No model matches that search.'}
        </EmptyState>
      ) : (
        <ModelTable
          models={visible}
          providers={providers}
          showProviderColumn
          creditsPerDollar={settings?.creditsPerDollar ?? 0}
          baselineCreditsPer1M={settings?.baselineCreditsPer1M ?? 1000}
          busy={busy}
          tests={tests}
          subagentTiers={subagentTiers}
          onManageUsers={(m) => setAssignModel(m)}
          onEdit={
            canEditModels
              ? (m) => {
                  setEditModel(m)
                  setEditDraft(draftFromModel(m, settings?.baselineCreditsPer1M ?? 1000))
                  setEditEnabled(m.enabled)
                }
              : undefined
          }
          onTest={(m) => {
            void runTest(`model:${m.code}`, {
              providerId: primaryProviderId(m),
              modelCode: m.code,
            })
          }}
          onTestRoute={(m, r) => {
            if (r.id <= 0) return
            void runTest(`route:${r.id}`, {
              providerId: r.providerId,
              modelCode: m.code,
              routeId: r.id,
            })
          }}
          onDelete={canEditModels ? (m) => setDelModel(m) : undefined}
        />
      )}

      {canEditModels && models.length > 1 && (
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 mb-2">
            CLI picker order
          </div>
          <ol className="m-0 p-0 list-none space-y-1">
            {models.map((m, i) => (
              <li key={m.code} className="flex items-center gap-2 text-xs">
                <span className="w-6 text-right font-mono text-slate-500">{i + 1}</span>
                <code className="font-mono text-slate-300 flex-1 truncate">{m.code}</code>
                <button
                  className="p-1 rounded hover:bg-white/10 text-slate-400 disabled:opacity-30"
                  disabled={i === 0}
                  onClick={() => void move(m.code, -1)}
                  aria-label={`Move ${m.code} up`}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  className="p-1 rounded hover:bg-white/10 text-slate-400 disabled:opacity-30"
                  disabled={i === models.length - 1}
                  onClick={() => void move(m.code, 1)}
                  aria-label={`Move ${m.code} down`}
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}

      {editDraft && editModel && (
        <ModelEditor
          mode="edit"
          draft={editDraft}
          enabled={editEnabled}
          providers={llmProviders.length > 0 ? llmProviders : providers}
          allModels={models}
          creditsPerDollar={settings?.creditsPerDollar ?? 0}
          baselineCreditsPer1M={settings?.baselineCreditsPer1M ?? 1000}
          busy={busy[`model:${editModel.code}`]}
          message={msg[`model:${editModel.code}`]?.text}
          messageTone={msg[`model:${editModel.code}`]?.tone ?? 'ok'}
          onChange={setEditDraft}
          onEnabledChange={setEditEnabled}
          onTestRoute={(route) => {
            if (!editModel || route.id <= 0) return
            void runTest(`route:${route.id}`, {
              providerId: route.providerId,
              modelCode: editModel.code,
              routeId: route.id,
            })
          }}
          routeBusy={busy}
          routeTests={tests}
          onClose={() => {
            setEditModel(null)
            setEditDraft(null)
          }}
          onSave={() => void save(editModel, editDraft, editEnabled)}
          onDelete={() => setDelModel(editModel)}
        />
      )}

      {assignModel && (
        <ModelAssignmentsDrawer
          model={assignModel}
          onClose={() => setAssignModel(null)}
          onChanged={() => void reload()}
        />
      )}

      <ProviderTestResultDialog result={testModal} onClose={() => setTestModal(null)} />

      <ConfirmDialog
        open={delModel !== null}
        title="Delete model"
        message={`Permanently delete “${delModel?.code ?? ''}”. Users will lose access to it immediately.`}
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => delModel && void remove(delModel)}
        onCancel={() => setDelModel(null)}
      />
    </div>
  )
}
