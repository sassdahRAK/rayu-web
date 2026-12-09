'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Cpu, Info, Pencil, Play, Trash2 } from 'lucide-react'
import { EmptyState } from '@/components/admin/ui'
import {
  PROVIDER_FORMAT_LABELS,
  PROVIDER_KIND_LABELS,
  type HostedModel,
  type Provider,
  type ProviderHealth,
  type ProviderKeyView,
  type ProviderTestResult,
} from '../../../types'
import type { TestSubject } from '../../../providerTest'
import { routesUsingProvider } from '../../../modelRoutes'
import { HealthBadge, InlineMsg, TestLine, type MsgTone } from './fields'
import { ProviderForm, providerKind } from './ProviderForm'
import { ProviderKeys } from './ProviderKeys'
import { ModelTable } from './ModelTable'

/**
 * The detail pane for one provider: metadata, its API keys and the models it
 * serves. Everything that used to be a permanently-open inline form now opens on
 * request, so the default state is readable.
 */
export function ProviderDetail({
  provider,
  allProviders,
  allModels,
  models,
  keys,
  health,
  busy,
  msg,
  tests,
  onBack,
  onSave,
  onDelete,
  onTest,
  onAddKey,
  onReplaceKey,
  onToggleKey,
  onDeleteKey,
  onAddModel,
  onEditModel,
  onTestModel,
  onDeleteModel,
  creditsPerDollar = 0,
  baselineCreditsPer1M = 1000,
  canEditProviders = true,
  canManageKeys = true,
  canEditModels = true,
}: {
  provider: Provider
  allProviders: Provider[]
  allModels: HostedModel[]
  /** Models this provider serves, primary first. */
  models: HostedModel[]
  keys: ProviderKeyView[]
  health?: ProviderHealth
  busy: Record<string, boolean>
  msg: Record<string, { text: string; tone: MsgTone }>
  tests: Record<string, ProviderTestResult>
  onBack: () => void
  onSave: (next: Provider) => Promise<void>
  onDelete: () => void
  onTest: (subject: string, body: TestSubject) => void
  onAddKey: (secret: string, label: string) => Promise<void>
  onReplaceKey: (key: ProviderKeyView, secret: string) => Promise<void>
  onToggleKey: (key: ProviderKeyView) => void
  onDeleteKey: (key: ProviderKeyView) => void
  onAddModel: () => void
  onEditModel: (m: HostedModel) => void
  onTestModel: (m: HostedModel) => void
  onDeleteModel: (m: HostedModel) => void
  creditsPerDollar?: number
  baselineCreditsPer1M?: number
  canEditProviders?: boolean
  canManageKeys?: boolean
  canEditModels?: boolean
}) {
  const [editing, setEditing] = useState(false)
  const kind = providerKind(provider)
  const routeCount = routesUsingProvider(allModels, provider.id)
  const deleteBlocked = routeCount > 0
  const providerMsg = msg[`prov:${provider.name}`]
  const test = tests[`prov:${provider.id}`]

  return (
    <div className="space-y-6">
      <button
        className="lg:hidden btn-ghost inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
        onClick={onBack}
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        All providers
      </button>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-white m-0 truncate">{provider.label}</h2>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400">
              {provider.name}
            </span>
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-300">
              {PROVIDER_KIND_LABELS[kind]}
            </span>
            <HealthBadge health={health} />
            {!provider.enabled && (
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/25 text-amber-300">
                disabled
              </span>
            )}
          </div>
          <div className="text-xs text-slate-400 mt-1 font-mono">
            {PROVIDER_FORMAT_LABELS[provider.format]}
          </div>
        </div>

        {!editing && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              className="btn-ghost inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
              disabled={busy[`prov:${provider.id}`] || keys.length === 0}
              onClick={() => onTest(`prov:${provider.id}`, { providerId: provider.id })}
              title={
                keys.length === 0 ? 'Add a key before testing' : 'Send a 1-token diagnostic'
              }
            >
              <Play className="w-3.5 h-3.5 text-emerald-400" />
              {busy[`prov:${provider.id}`] ? 'Testing…' : 'Test connection'}
            </button>
            {canEditProviders && (
              <>
                <button
                  className="btn-ghost inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
                  onClick={() => setEditing(true)}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-mono text-rose-400 border border-rose-500/20 hover:bg-rose-500/10 disabled:opacity-40 disabled:pointer-events-none"
                  disabled={deleteBlocked}
                  onClick={onDelete}
                  title={
                    deleteBlocked
                      ? `Used by ${routeCount} model route${routeCount > 1 ? 's' : ''} — remove those first`
                      : 'Delete this provider'
                  }
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {deleteBlocked && !editing && (
        <div className="p-3 rounded-xl border border-white/10 bg-white/[0.02] text-[11px] text-slate-400 flex items-center gap-2">
          <Info className="w-4 h-4 text-sky-400 flex-shrink-0" />
          In use by {routeCount} model route{routeCount > 1 ? 's' : ''} — it cannot be deleted
          until those routes are moved or removed.
        </div>
      )}

      {providerMsg && <InlineMsg text={providerMsg.text} tone={providerMsg.tone} />}
      <TestLine result={test} error={msg[`prov:${provider.id}`]?.text} />

      {/* Metadata / edit */}
      {editing ? (
        <div className="rounded-xl border border-white/10 bg-black/30 p-4">
          <ProviderForm
            provider={provider}
            busy={busy[`prov:${provider.name}`]}
            message={providerMsg?.text}
            messageTone={providerMsg?.tone}
            onCancel={() => setEditing(false)}
            onSave={async (next) => {
              await onSave(next)
              setEditing(false)
            }}
          />
        </div>
      ) : (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 m-0 text-xs">
          <Meta label="Base URL" value={provider.baseUrl} mono />
          <Meta label="Endpoint path" value={provider.endpointPath ?? '(adapter default)'} mono />
          <Meta label="Auth scheme" value={provider.authScheme} mono />
          <Meta
            label="New-model defaults"
            value={[
              provider.supportsReasoning ? 'thinking' : null,
              provider.supportsImage ? 'image' : null,
            ]
              .filter(Boolean)
              .join(' · ') || 'none'}
          />
        </dl>
      )}

      {canManageKeys && (
        <ProviderKeys
          provider={provider}
          keys={keys}
          health={health}
          busy={busy}
          msg={msg}
          tests={tests}
          onAdd={onAddKey}
          onTest={onTest}
          onReplace={onReplaceKey}
          onToggle={onToggleKey}
          onDelete={onDeleteKey}
        />
      )}

      {/* Models */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
            <Cpu className="w-4 h-4 text-emerald-400" />
            <span>Models ({models.length})</span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/models"
              className="text-[11px] font-mono text-slate-400 hover:text-slate-200 underline underline-offset-2"
            >
              All models
            </Link>
            {kind === 'llm' && canEditModels && (
              <button className="btn-primary text-xs py-1.5 px-3" onClick={onAddModel}>
                Add model
              </button>
            )}
          </div>
        </div>

        {kind !== 'llm' ? (
          <div className="p-3 rounded-xl border border-dashed border-white/10 bg-white/[0.02] text-xs text-slate-300 flex items-center gap-2 flex-wrap">
            <Info className="w-4 h-4 text-sky-400 flex-shrink-0" />
            <span>
              This is a {PROVIDER_KIND_LABELS[kind].toLowerCase()} provider — its models are priced
              per image / second / page in their own catalog, not here.
            </span>
            {(kind === 'image' || kind === 'video' || kind === 'audio') && (
              <Link href="/admin/media" className="text-[var(--green)] underline underline-offset-2">
                Open Media Catalogs
              </Link>
            )}
          </div>
        ) : models.length === 0 ? (
          <EmptyState>No models served by this provider yet.</EmptyState>
        ) : (
          <ModelTable
            models={models}
            providers={allProviders}
            showProviderColumn
            creditsPerDollar={creditsPerDollar}
            baselineCreditsPer1M={baselineCreditsPer1M}
            busy={busy}
            tests={tests}
            onEdit={canEditModels ? onEditModel : undefined}
            onTest={onTestModel}
            onTestRoute={(m, r) => {
              if (r.id <= 0) return
              onTest(`route:${r.id}`, {
                providerId: r.providerId,
                modelCode: m.code,
                routeId: r.id,
              })
            }}
            onDelete={canEditModels ? onDeleteModel : undefined}
          />
        )}
      </div>
    </div>
  )
}

function Meta({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline gap-2 min-w-0">
      <dt className="text-slate-500 whitespace-nowrap">{label}</dt>
      <dd className={`m-0 text-slate-300 truncate ${mono ? 'font-mono' : ''}`} title={value}>
        {value}
      </dd>
    </div>
  )
}
