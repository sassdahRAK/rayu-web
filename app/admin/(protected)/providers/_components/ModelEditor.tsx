'use client'

import { useRef, useState } from 'react'
import { AlertTriangle, Layers, Trash2, Wallet, X } from 'lucide-react'
import type { HostedModel, Provider, ProviderTestResult } from '../../../types'
import { nameLeaksProvider } from '../../../providerName'
import { ContextInput, InlineMsg, LabeledField, NumInput, type MsgTone } from './fields'
import { TIER_BADGE_CLASS, type SubagentTier } from './ModelTable'
import { RouteListEditor } from './RouteListEditor'
import { useOverlayDismiss } from './useOverlayDismiss'
import {
  draftCode,
  duplicateUpstreamIds,
  modelRoutes,
  primaryUpstreamId,
  type ModelDraft,
} from '../../../modelRoutes'
import type { HostedModelRoute } from '../../../types'

/**
 * The ONE model form. It used to exist three times — inside a table row, in the
 * add-model row, and in the wizard's last step — which is why a field could be
 * added to one and forgotten in the other two.
 *
 * It renders as a right-side drawer so the sections (basics, pricing, routes,
 * error message, access) stack in a readable column instead of being spread
 * across an 11-column table row.
 */
export function ModelEditor({
  mode,
  draft,
  enabled,
  providers,
  busy,
  message,
  messageTone = 'ok',
  onChange,
  onEnabledChange,
  onSave,
  onDelete,
  onClose,
  onTestRoute,
  routeBusy,
  routeTests,
}: {
  mode: 'create' | 'edit'
  draft: ModelDraft
  enabled: boolean
  providers: Provider[]
  busy?: boolean
  message?: string
  messageTone?: MsgTone
  onChange: (draft: ModelDraft) => void
  onEnabledChange: (enabled: boolean) => void
  onSave: () => void | Promise<void>
  onDelete?: () => void
  onClose: () => void
  /** Probe ONE route with that provider's own upstream model id. */
  onTestRoute?: (route: HostedModelRoute, priority: number) => void
  routeBusy?: Record<string, boolean>
  routeTests?: Record<string, ProviderTestResult>
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  // Esc and backdrop close; focus enters the drawer once and stays in the field
  // the admin is typing in (see useOverlayDismiss for the render-loop bug this
  // replaced).
  useOverlayDismiss(panelRef, onClose)

  const code = draftCode(draft)
  const primaryProvider = providers.find(
    (p) => p.id === draft.routes.find((r) => r.enabled)?.providerId,
  )
  const leaks = primaryProvider
    ? nameLeaksProvider(draft.label || code, primaryProvider.name)
    : false

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm !m-0"
      onMouseDown={(e) => {
        // Close on a press that STARTED on the backdrop. Checking the mousedown
        // target (not the click target) means drag-selecting text inside a field
        // and releasing the mouse outside the drawer does not discard the edit.
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'create' ? 'Add model' : `Edit model ${code}`}
        className="w-full max-w-2xl h-full overflow-y-auto bg-[var(--bg2)] border-l border-white/10 shadow-2xl outline-none"
      >
        {/* Sticky header */}
        <div className="sticky top-0 z-10 bg-[var(--bg2)]/95 backdrop-blur border-b border-white/10 px-6 py-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white m-0">
              {mode === 'create' ? 'Add model' : `Edit ${code || 'model'}`}
            </h2>
            <p className="text-xs text-slate-400 m-0 mt-0.5">
              {mode === 'create'
                ? 'Register a Rayu model code and at least one upstream route.'
                : 'Customer price, routes, failover and the error users see.'}
            </p>
          </div>
          <button
            className="p-1.5 rounded-md hover:bg-white/10 text-slate-400 hover:text-white"
            onClick={onClose}
            aria-label="Close editor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-7">
          {/* --- Basics --- */}
          <section className="space-y-4">
            <SectionTitle icon={<Layers className="w-4 h-4 text-emerald-400" />} title="Basics" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <LabeledField
                label="Rayu model code"
                hint="What users pass to the CLI. Derived from the primary upstream id unless you override it."
              >
                <input
                  className="admin-input w-full font-mono text-sm"
                  value={mode === 'create' && !draft.codeOverridden ? code : draft.code}
                  disabled={mode === 'edit'}
                  onChange={(e) => onChange({ ...draft, code: e.target.value, codeOverridden: true })}
                />
              </LabeledField>

              <LabeledField
                label="Display name"
                hint="Shown in the CLI model picker. Keep the provider's name out of it."
                error={leaks ? 'This name mentions the upstream provider — users will see it.' : null}
              >
                <input
                  className="admin-input w-full text-sm"
                  value={draft.label}
                  onChange={(e) => onChange({ ...draft, label: e.target.value })}
                />
              </LabeledField>
            </div>

            <LabeledField
              label="Model Description / Credit Summary"
              hint="Published on the public model catalog. Plain text."
            >
              <textarea
                className="admin-input w-full text-sm min-h-[68px]"
                maxLength={500}
                value={draft.description}
                onChange={(e) => onChange({ ...draft, description: e.target.value })}
              />
            </LabeledField>
            <div className="-mt-2 text-right text-[10px] font-mono text-slate-500">
              {draft.description.length}/500
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <LabeledField label="Context window" hint="Accepts 200K, 1M, or a raw token count.">
                <ContextInput
                  tokens={draft.contextWindow}
                  onChange={(tokens) => onChange({ ...draft, contextWindow: tokens })}
                />
              </LabeledField>

              <div className="space-y-2">
                <span className="admin-field-label block">Capabilities</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Capability
                    on={draft.supportsReasoning}
                    label="thinking"
                    onClick={() => onChange({ ...draft, supportsReasoning: !draft.supportsReasoning })}
                  />
                  <Capability
                    on={draft.supportsImage}
                    label="image in"
                    onClick={() => onChange({ ...draft, supportsImage: !draft.supportsImage })}
                  />
                  <Capability
                    on={draft.supportsTools}
                    label="tools"
                    onClick={() => onChange({ ...draft, supportsTools: !draft.supportsTools })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="admin-field-label block">Subagent tiers</span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['fast', 'balanced', 'capable'] as const).map((tier) => {
                    const active = (draft.subagentTiers ?? []).includes(tier)
                    return (
                      <button
                        key={tier}
                        type="button"
                        className={`text-[10px] font-mono px-2 py-1 rounded-full border transition ${
                          active
                            ? TIER_BADGE_CLASS[tier]
                            : 'border-slate-700 text-slate-500 hover:border-slate-500'
                        }`}
                        onClick={() => {
                          const current = draft.subagentTiers ?? []
                          onChange({
                            ...draft,
                            subagentTiers: active
                              ? current.filter((t) => t !== tier)
                              : [...current, tier],
                          })
                        }}
                      >
                        {tier}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                checked={enabled}
                onChange={(e) => onEnabledChange(e.target.checked)}
              />
              Enabled — users can select this model
            </label>
          </section>

          {/* --- Pricing --- */}
          <section className="space-y-3">
            <SectionTitle
              icon={<Wallet className="w-4 h-4 text-emerald-400" />}
              title="Customer price"
              hint="Credits charged per 1M tokens. Model-level: it does not change per route."
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <ChargeField
                label="Input"
                value={draft.creditMultiplier}
                onChange={(v) => onChange({ ...draft, creditMultiplier: v })}
              />
              <ChargeField
                label="Output"
                value={draft.outputCreditMultiplier}
                onChange={(v) => onChange({ ...draft, outputCreditMultiplier: v })}
              />
              <ChargeField
                label="Cache read"
                value={draft.cacheReadCreditMultiplier}
                onChange={(v) => onChange({ ...draft, cacheReadCreditMultiplier: v })}
              />
              <ChargeField
                label="Cache write"
                value={draft.cacheWriteCreditMultiplier}
                onChange={(v) => onChange({ ...draft, cacheWriteCreditMultiplier: v })}
              />
            </div>
          </section>

          {/* --- Routes --- */}
          <section className="space-y-3">
            <SectionTitle
              icon={<Layers className="w-4 h-4 text-emerald-400" />}
              title="Routes"
              hint="Tried in order. The next route runs only when the previous one fails provider-side."
            />
            {duplicateUpstreamIds(draft.routes, providers).map((dup) => (
              <div
                key={dup.upstreamModelId}
                className="p-2.5 rounded-lg border border-amber-500/25 bg-amber-500/10 text-[11px] text-amber-200"
              >
                {dup.routeLabels.join(' and ')} both use the upstream id{' '}
                <code className="font-mono">{dup.upstreamModelId}</code> on providers with different
                formats. Each provider usually names the model differently — check that the
                fallback route carries that provider&apos;s own id.
              </div>
            ))}
            <RouteListEditor
              routes={draft.routes}
              providers={providers}
              onChange={(routes) => onChange({ ...draft, routes })}
              onTestRoute={onTestRoute}
              routeBusy={routeBusy}
              routeTests={routeTests}
              testDisabledReason={
                mode === 'create'
                  ? 'Save the model first — a new route has no id to probe yet.'
                  : undefined
              }
            />
            <div className="text-[11px] font-mono text-slate-500">
              Primary upstream: {primaryUpstreamId(draft.routes) || '—'}
            </div>
          </section>

          {/* --- User-facing error --- */}
          <section className="space-y-3">
            <SectionTitle
              icon={<AlertTriangle className="w-4 h-4 text-amber-400" />}
              title="User error message"
              hint="Shown in the CLI and VS Code when every route fails. Leave empty for the default."
            />
            <textarea
              className="admin-input w-full text-sm min-h-[64px] max-w-full"
              maxLength={300}
              placeholder="This model is briefly unavailable. Please try again in a minute."
              value={draft.errorMessage}
              onChange={(e) => onChange({ ...draft, errorMessage: e.target.value })}
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-[10px] font-mono text-slate-500">
                Control characters are stripped; users never see the upstream error.
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                {draft.errorMessage.length}/300
              </span>
            </div>
            {draft.errorMessage.trim() && (
              <div className="p-2.5 rounded-lg border border-white/10 bg-black/40 font-mono text-[11px] text-slate-300">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 mb-1">
                  CLI preview
                </div>
                ⚠️ {draft.errorMessage.trim()} Please wait a moment or switch to a different model
                with /model.
              </div>
            )}
          </section>

        </div>

        {/* Sticky footer */}
        <div className="sticky bottom-0 bg-[var(--bg2)]/95 backdrop-blur border-t border-white/10 px-6 py-4 flex items-center gap-3 flex-wrap">
          <button className="btn-primary text-xs py-2 px-4" disabled={busy} onClick={onSave}>
            {busy ? 'Saving…' : mode === 'create' ? 'Add model & test' : 'Save changes'}
          </button>
          <button className="btn-ghost text-xs py-2 px-4" onClick={onClose}>
            Cancel
          </button>
          <InlineMsg text={message} tone={messageTone} />
          <div className="ml-auto">
            {onDelete &&
              (confirmDiscard ? (
                <span className="flex items-center gap-2">
                  <span className="text-[11px] font-mono text-rose-300">Delete permanently?</span>
                  <button
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-mono bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/30"
                    onClick={onDelete}
                  >
                    <Trash2 className="w-3 h-3" />
                    Yes, delete
                  </button>
                  <button
                    className="btn-ghost text-[11px] py-1.5 px-2.5"
                    onClick={() => setConfirmDiscard(false)}
                  >
                    Keep
                  </button>
                </span>
              ) : (
                <button
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-mono text-rose-400 border border-rose-500/20 hover:bg-rose-500/10"
                  onClick={() => setConfirmDiscard(true)}
                >
                  <Trash2 className="w-3 h-3" />
                  Delete model
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function SectionTitle({
  icon,
  title,
  hint,
}: {
  icon: React.ReactNode
  title: string
  hint?: string
}) {
  return (
    <div>
      <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
        {icon}
        <span>{title}</span>
      </div>
      {hint && <p className="text-[11px] text-slate-500 m-0 mt-1">{hint}</p>}
    </div>
  )
}

function ChargeField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (v: number) => void
}) {
  return (
    <label className="block">
      <span className="admin-field-label block mb-1">{label}</span>
      <NumInput value={value} onChange={onChange} width="100%" label={`${label} credits per 1M`} />
    </label>
  )
}

function Capability({
  on,
  label,
  onClick,
}: {
  on: boolean
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-medium border transition-all ${
        on
          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
          : 'bg-white/5 text-slate-400 border-white/10 hover:border-white/20'
      }`}
    >
      {label}
    </button>
  )
}

/** Converts an API model into the editor's editable draft. */
export function draftFromModel(m: HostedModel): ModelDraft {
  return {
    routes: modelRoutes(m),
    errorMessage: m.errorMessage ?? '',
    code: m.code,
    codeOverridden: true,
    label: m.label,
    description: m.description ?? '',
    contextWindow: m.contextWindow,
    creditMultiplier: m.creditMultiplier,
    outputCreditMultiplier: m.outputCreditMultiplier,
    cacheReadCreditMultiplier: m.cacheReadCreditMultiplier ?? 0,
    cacheWriteCreditMultiplier: m.cacheWriteCreditMultiplier ?? 0,
    supportsReasoning: m.supportsReasoning,
    supportsImage: m.supportsImage,
    supportsTools: m.supportsTools,
    subagentTiers: Array.isArray(m.subagentTiers) ? m.subagentTiers : [],
  }
}
