'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowLeftRight,
  Layers,
  ScrollText,
  Sparkles,
  Trash2,
  Wallet,
  X,
} from 'lucide-react'
import { useAdmin } from '../../../AdminProvider'
import type { HostedModel, Provider, ProviderTestResult } from '../../../types'
import { nameLeaksProvider } from '../../../providerName'
import { DiscountPercentField } from '@/components/admin/DiscountPercentField'
import {
  applyDiscountPreview,
  normalizeDiscountPercent,
  validateDiscountPercent,
} from '@/lib/modelDiscount'
import {
  ContextInput,
  InlineMsg,
  LabeledField,
  NumInput,
  TokenLimitInput,
  TokenPresets,
  type MsgTone,
} from './fields'
import { TIER_BADGE_CLASS, type SubagentTier } from './ModelTable'
import { FallbackListEditor } from './FallbackListEditor'
import { ModelFactsLookup } from './ModelFactsLookup'
import { RouteListEditor } from './RouteListEditor'
import { useOverlayDismiss } from './useOverlayDismiss'
import {
  calculateSafeCreditsFromRoutes,
  computeRouteEconomics,
  draftCode,
  duplicateUpstreamIds,
  modelFallbacks,
  modelRoutes,
  primaryUpstreamId,
  resolveModelCreditPrice,
  validateFallbacks,
  validateTokenLimits,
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
  allModels = [],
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
  creditsPerDollar = 0,
  baselineCreditsPer1M = 1000,
}: {
  mode: 'create' | 'edit'
  draft: ModelDraft
  enabled: boolean
  providers: Provider[]
  /** Full hosted model catalog for selecting Tier 3 cross-model fallback targets. */
  allModels?: HostedModel[]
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
  creditsPerDollar?: number
  baselineCreditsPer1M?: number
}) {
  const { apiFetch, can } = useAdmin()
  const [policies, setPolicies] = useState<
    Array<{
      id: number
      slug: string
      title: string
      riskLevel: string
      version: number
      isActive: boolean
      requiresAdminApproval: boolean
      requiresIdentityVerification: boolean
      requiresPolicyAcceptance: boolean
    }>
  >([])
  useEffect(() => {
    if (!can('model_policies.view')) return
    let alive = true
    void (async () => {
      try {
        const res = await apiFetch('/admin/model-policies')
        if (res.ok && alive) {
          setPolicies(await res.json())
        }
      } catch {
        // non-blocking
      }
    })()
    return () => {
      alive = false
    }
  }, [apiFetch, can])

  const selectedPolicy = useMemo(
    () => policies.find((p) => p.id === draft.policyId) ?? null,
    [policies, draft.policyId],
  )

  const panelRef = useRef<HTMLDivElement>(null)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [targetMarginPct, setTargetMarginPct] = useState(50)

  const modelCredits = useMemo(
    () => ({
      inputCreditsPer1M: draft.inputCreditsPer1M,
      outputCreditsPer1M: draft.outputCreditsPer1M,
      cacheReadCreditsPer1M: draft.cacheReadCreditsPer1M,
      cacheWriteCreditsPer1M: draft.cacheWriteCreditsPer1M,
    }),
    [
      draft.inputCreditsPer1M,
      draft.outputCreditsPer1M,
      draft.cacheReadCreditsPer1M,
      draft.cacheWriteCreditsPer1M,
    ],
  )

  const routePreviews = useMemo(
    () =>
      draft.routes.map((r, i) => ({
        route: r,
        index: i,
        providerName:
          providers.find((p) => p.id === r.providerId)?.label ||
          providers.find((p) => p.id === r.providerId)?.name ||
          r.providerLabel ||
          r.providerName ||
          `Route #${i + 1}`,
        econ: computeRouteEconomics(
          r,
          modelCredits,
          creditsPerDollar,
          baselineCreditsPer1M,
          draft.discountPercent,
        ),
      })),
    [
      draft.routes,
      providers,
      modelCredits,
      creditsPerDollar,
      baselineCreditsPer1M,
      draft.discountPercent,
    ],
  )

  const losingRoutes = useMemo(
    () =>
      routePreviews.filter(
        (p) =>
          p.route.enabled &&
          p.econ.costKnown &&
          ((p.econ.refTurnMarginPct !== null && p.econ.refTurnMarginPct < 0) ||
            (p.econ.refTurnMarginUsd !== null && p.econ.refTurnMarginUsd < 0)),
      ),
    [routePreviews],
  )

  const hasAnyPricedRoute = useMemo(
    () =>
      draft.routes.some(
        (r) => r.inputCostMicroCentsPer1M != null || r.outputCostMicroCentsPer1M != null,
      ),
    [draft.routes],
  )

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
  const tokenLimits = validateTokenLimits(draft)
  const discountError = validateDiscountPercent(draft.discountPercent)
  const effectiveDiscount = normalizeDiscountPercent(draft.discountPercent)
  const fallbackError = validateFallbacks(code, draft.fallbacks ?? [])

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[var(--overlay)] backdrop-blur-sm !m-0"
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
              <LabeledField
                label="Context window"
                hint="Total window (200K, 1M, or raw tokens)."
                error={tokenLimits.contextError}
                footer={
                  <TokenPresets
                    tokens={draft.contextWindow}
                    presets={[128_000, 200_000, 400_000, 1_000_000]}
                    onChange={(tokens) => onChange({ ...draft, contextWindow: tokens })}
                  />
                }
              >
                <ContextInput
                  tokens={draft.contextWindow}
                  onChange={(tokens) => onChange({ ...draft, contextWindow: tokens })}
                />
              </LabeledField>

              <LabeledField
                label="Max input"
                hint="Optional; blank inherits context window."
                error={tokenLimits.maxInputError}
                footer={
                  <TokenPresets
                    tokens={draft.maxInputTokens}
                    presets={[128_000, 200_000, 272_000, 1_000_000]}
                    onChange={(tokens) => onChange({ ...draft, maxInputTokens: tokens })}
                  />
                }
              >
                <TokenLimitInput
                  tokens={draft.maxInputTokens}
                  placeholder="Same as ctx"
                  ariaLabel="Max input tokens"
                  title="Optional max input tokens per request (e.g. 272K for GPT-5 or 200K cap). Blank = inherits context window."
                  onChange={(tokens) => onChange({ ...draft, maxInputTokens: tokens })}
                />
              </LabeledField>

              <LabeledField
                label="Max output"
                hint="Optional; blank uses gateway default."
                error={tokenLimits.maxOutputError}
                footer={
                  <TokenPresets
                    tokens={draft.maxOutputTokens}
                    presets={[8_192, 16_384, 32_768, 64_000, 128_000]}
                    onChange={(tokens) => onChange({ ...draft, maxOutputTokens: tokens })}
                  />
                }
              >
                <TokenLimitInput
                  tokens={draft.maxOutputTokens}
                  placeholder="Auto"
                  ariaLabel="Max output tokens"
                  title="Optional max output tokens per response (e.g. 8K, 16K, 64K, 128K). Clamped by gateway and published to clients."
                  onChange={(tokens) => onChange({ ...draft, maxOutputTokens: tokens })}
                />
              </LabeledField>

              <LabeledField
                label="Costs more above"
                hint="Rayu compacts long chats before this size. Blank if not known."
                error={tokenLimits.priceStepError}
                footer={
                  <TokenPresets
                    tokens={draft.priceStepTokens ?? null}
                    presets={[100_000, 128_000, 200_000, 272_000]}
                    onChange={(tokens) => onChange({ ...draft, priceStepTokens: tokens })}
                  />
                }
              >
                <TokenLimitInput
                  tokens={draft.priceStepTokens ?? null}
                  placeholder="Not known"
                  ariaLabel="Costs more above, in tokens"
                  title="From how many input tokens on the maker charges a higher price for the whole request (e.g. 272K for GPT-6.3 Astra). A size above the context window means never. It does not change the credits."
                  onChange={(tokens) => onChange({ ...draft, priceStepTokens: tokens })}
                />
              </LabeledField>
            </div>
            <ModelFactsLookup draft={draft} onChange={onChange} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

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
                className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                checked={enabled}
                onChange={(e) => onEnabledChange(e.target.checked)}
              />
              Enabled — users can select this model
            </label>

            <div className="space-y-1.5 pt-1">
              <span className="admin-field-label block">Model Type</span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      modelType: 'general',
                      accessMode: 'public',
                      requestable: false,
                      identityVerificationMode: 'none',
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                    (draft.modelType ?? 'general') === 'general'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-white/[0.03] text-slate-400 border-white/10 hover:text-slate-200'
                  }`}
                >
                  General (Default · Plans / PAYG)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...draft,
                      modelType: 'assignment',
                      accessMode: 'restricted',
                      requestable: draft.modelType === 'assignment' ? draft.requestable : true,
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                    draft.modelType === 'assignment'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                      : 'bg-white/[0.03] text-slate-400 border-white/10 hover:text-slate-200'
                  }`}
                >
                  Assignment Model (Assigned Users Only)
                </button>
              </div>
              <p className="text-[11px] text-slate-500 m-0">
                {draft.modelType === 'assignment'
                  ? 'Covers both requestable and invite-only models (private, beta, enterprise, or unfiltered). Users must be assigned by a System Admin and satisfy the attached policy & ID verification requirements.'
                  : 'Standard release for general users governed by plan eligibility, PAYG balance, and optional per-user Grant/Deny overrides.'}
              </p>

              {draft.modelType === 'assignment' && (
                <div className="mt-2 space-y-2.5 rounded-xl border border-amber-500/20 bg-amber-500/[0.03] p-3">
                  <label className="flex items-start gap-2 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      className="mt-0.5 rounded border-white/20 text-amber-500 focus:ring-amber-500/20"
                      checked={!draft.requestable}
                      onChange={(e) => onChange({ ...draft, requestable: !e.target.checked })}
                    />
                    <span>
                      <strong className="text-amber-300">
                        Invite-only (Hide from unassigned user catalogs)
                      </strong>
                      <span className="block text-[11px] text-slate-400 mt-0.5">
                        When unchecked, signed-in users see this model as locked and can submit an access request (requires an attached policy). Check for private invite-only assignment.
                      </span>
                    </span>
                  </label>

                  <div className="pt-1 space-y-1.5">
                    <span className="admin-field-label block">ID Card Verification</span>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          ['none', 'Off (Default)'],
                          ['optional', 'Optional'],
                          ['required', 'Required'],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => onChange({ ...draft, identityVerificationMode: mode })}
                          className={`px-3 py-1 rounded-lg text-xs font-mono border transition-colors ${
                            (draft.identityVerificationMode ?? 'none') === mode
                              ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
                              : 'bg-white/[0.03] text-slate-400 border-white/10 hover:text-slate-200'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-400 m-0">
                      Stored encrypted in the dedicated private ID-card R2 bucket, audited on view, and auto-deleted 30 days after a final review decision.
                    </p>
                  </div>
                </div>
              )}

              {draft.modelType === 'assignment' && draft.policyId == null && (
                <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11.5px] text-amber-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                  <span>
                    <strong className="text-amber-300">Access Policy required for requests:</strong>{' '}
                    Every access request requires accepting a versioned policy. Attach an active policy below before enabling user requests.
                  </span>
                </div>
              )}

              <div className="pt-2 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="model-policy-select"
                    className="admin-field-label flex items-center gap-1.5"
                  >
                    <ScrollText className="w-3.5 h-3.5 text-emerald-400" />
                    Attached Access Policy (Terms &amp; Prompt Recording)
                  </label>
                  <Link
                    href="/admin/model-policies"
                    className="text-[11px] font-mono text-emerald-400 hover:underline"
                  >
                    Manage Policies →
                  </Link>
                </div>
                <select
                  id="model-policy-select"
                  className="admin-select w-full text-xs"
                  value={draft.policyId ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value
                    onChange({
                      ...draft,
                      policyId: raw ? Number.parseInt(raw, 10) : null,
                    })
                  }}
                >
                  <option value="">No policy attached</option>
                  {draft.policyId != null && !policies.some((p) => p.id === draft.policyId) && (
                    <option value={draft.policyId}>Policy #{draft.policyId}</option>
                  )}
                  {policies.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} (v{p.version} · {p.riskLevel}
                      {!p.isActive ? ' · Inactive' : ''})
                    </option>
                  ))}
                </select>
                {selectedPolicy && (
                  <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2.5 text-[11px] text-slate-300 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                      <span className="px-1.5 py-0.5 rounded bg-white/10 text-slate-200">
                        v{selectedPolicy.version}
                      </span>
                      {selectedPolicy.requiresAdminApproval && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                          Admin Approval
                        </span>
                      )}
                      {selectedPolicy.requiresIdentityVerification && (
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">
                          ID Card Link
                        </span>
                      )}
                      {selectedPolicy.requiresPolicyAcceptance && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          Must Accept Terms
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* --- Pricing --- */}
          <section className="space-y-3">
            <SectionTitle
              icon={<Wallet className="w-4 h-4 text-emerald-400" />}
              title="Customer price (Credits / 1M tokens)"
              hint="Default credits charged per 1M tokens across all routes unless a route defines its own failover credit override below."
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <ChargeField
                label="Input (cr / 1M)"
                value={draft.inputCreditsPer1M}
                onChange={(v) =>
                  onChange({ ...draft, inputCreditsPer1M: v, cacheWriteCreditsPer1M: v })
                }
              />
              <ChargeField
                label="Output (cr / 1M)"
                value={draft.outputCreditsPer1M}
                onChange={(v) => onChange({ ...draft, outputCreditsPer1M: v })}
              />
              <ChargeField
                label="Cache (cr / 1M)"
                value={draft.cacheReadCreditsPer1M}
                onChange={(v) => onChange({ ...draft, cacheReadCreditsPer1M: v })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start pt-1">
              <DiscountPercentField
                id="model-discount-percent"
                label="Discount (%)"
                value={draft.discountPercent}
                error={discountError}
                onChange={(v) => onChange({ ...draft, discountPercent: v })}
              />
              {!discountError && effectiveDiscount > 0 && (
                <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-2.5 text-[11px] font-mono text-emerald-200">
                  <div className="font-semibold text-emerald-300">
                    Effective preview ({effectiveDiscount}% off)
                  </div>
                  {effectiveDiscount === 100 ? (
                    <div className="mt-0.5 text-emerald-100/90">
                      0 credits (free) — normal access, rate, and concurrency limits still apply.
                      Base prices above and provider costs remain unchanged.
                    </div>
                  ) : (
                    <div className="mt-0.5 text-emerald-100/90">
                      in {applyDiscountPreview(draft.inputCreditsPer1M, effectiveDiscount).toLocaleString(undefined, { maximumFractionDigits: 3 })} ·
                      out {applyDiscountPreview(draft.outputCreditsPer1M, effectiveDiscount).toLocaleString(undefined, { maximumFractionDigits: 3 })} ·
                      cache {applyDiscountPreview(draft.cacheReadCreditsPer1M, effectiveDiscount).toLocaleString(undefined, { maximumFractionDigits: 3 })} cr/1M
                    </div>
                  )}
                </div>
              )}
            </div>

            {draft.cacheReadCreditsPer1M > draft.inputCreditsPer1M && (
              <div className="p-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-[11px] font-mono text-rose-300">
                Cache ({draft.cacheReadCreditsPer1M} cr/1M) cannot exceed Input (
                {draft.inputCreditsPer1M} cr/1M) — a cache hit must not cost more than a cache miss.
              </div>
            )}

            {creditsPerDollar > 0 && hasAnyPricedRoute && (
              <div className="p-3 rounded-xl border border-white/10 bg-black/30 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-mono text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    Auto-calculate safe customer credits ({creditsPerDollar.toLocaleString()} cr = $1.00)
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-400">
                    <span>Target margin %</span>
                    <input
                      type="number"
                      min={0}
                      max={95}
                      step={5}
                      className="admin-input font-mono text-xs"
                      style={{ width: 64 }}
                      value={targetMarginPct}
                      onChange={(e) =>
                        setTargetMarginPct(Math.min(95, Math.max(0, Number(e.target.value) || 0)))
                      }
                    />
                  </label>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition-colors"
                    onClick={() => {
                      const safe = calculateSafeCreditsFromRoutes(draft.routes, {
                        creditsPerDollar,
                        targetMarginPct,
                        basis: 'worst',
                      })
                      if (safe) onChange({ ...draft, ...safe })
                    }}
                  >
                    Price from Worst Enabled Route ({targetMarginPct}% margin)
                  </button>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors"
                    onClick={() => {
                      const safe = calculateSafeCreditsFromRoutes(draft.routes, {
                        creditsPerDollar,
                        targetMarginPct,
                        basis: 'primary',
                      })
                      if (safe) onChange({ ...draft, ...safe })
                    }}
                  >
                    Price from Primary Route ({targetMarginPct}% margin)
                  </button>
                </div>
              </div>
            )}

            {losingRoutes.length > 0 && (
              <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-200 space-y-1">
                <div className="font-mono font-bold text-rose-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                  Failover Margin Loss Warning ({losingRoutes.length}{' '}
                  {losingRoutes.length === 1 ? 'route loses' : 'routes lose'} money!)
                </div>
                <p className="text-[11px] text-rose-200/90 m-0">
                  {losingRoutes
                    .map((p) =>
                      p.econ.refTurnMarginPct !== null
                        ? `${p.providerName} (#${p.index + 1}: ${p.econ.refTurnMarginPct.toFixed(1)}% margin)`
                        : `${p.providerName} (#${p.index + 1}: free, -$${(p.econ.refTurnCostUsd ?? 0).toFixed(4)}/turn)`,
                    )
                    .join(', ')}{' '}
                  costs more in upstream USD than the credits charged. Either click{' '}
                  <strong>Price from Worst Enabled Route</strong> above or set a per-route{' '}
                  <strong>Auto-price route</strong> credit override on the expensive fallback route below.
                </p>
              </div>
            )}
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
              modelCredits={modelCredits}
              discountPercent={draft.discountPercent}
              creditsPerDollar={creditsPerDollar}
              baselineCreditsPer1M={baselineCreditsPer1M}
              targetMarginPct={targetMarginPct}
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
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="mt-0.5 rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                  checked={Boolean(draft.providerFusion)}
                  onChange={(e) => onChange({ ...draft, providerFusion: e.target.checked })}
                />
                <span className="space-y-0.5">
                  <span className="block text-xs font-mono font-semibold text-slate-200">
                    Provider Fusion
                  </span>
                  <span className="block text-[11px] text-slate-400">
                    Rotate NEW sessions through all eligible keys in provider priority order.
                    Existing sessions stay sticky while their key and route remain healthy.
                  </span>
                </span>
              </label>
            </div>
          </section>

          {/* --- Fallback Models (Tier 3) --- */}
          <section className="space-y-3">
            <SectionTitle
              icon={<ArrowLeftRight className="w-4 h-4 text-violet-400" />}
              title="Fallback models"
              hint="Tried in order only if every provider route above fails with a provider-side error. Eligible public models without mandatory policies only."
            />
            {fallbackError && (
              <div className="p-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-[11px] font-mono text-rose-300">
                {fallbackError}
              </div>
            )}
            <FallbackListEditor
              sourceCode={code}
              primary={{
                supportsImage: draft.supportsImage,
                supportsReasoning: draft.supportsReasoning,
                supportsTools: draft.supportsTools,
              }}
              modelCredits={modelCredits}
              fallbacks={draft.fallbacks ?? []}
              allModels={allModels}
              baselineCreditsPer1M={baselineCreditsPer1M}
              onChange={(fallbacks) => onChange({ ...draft, fallbacks })}
            />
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
          <button
            className="btn-primary text-xs py-2 px-4 disabled:opacity-50"
            disabled={
              busy || Boolean(tokenLimits.error) || Boolean(discountError) || Boolean(fallbackError)
            }
            onClick={onSave}
          >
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
export function draftFromModel(
  m: HostedModel,
  baselineCreditsPer1M = 1000,
): ModelDraft {
  const credits = resolveModelCreditPrice(m, baselineCreditsPer1M)
  return {
    routes: modelRoutes(m),
    fallbacks: modelFallbacks(m),
    errorMessage: m.errorMessage ?? '',
    code: m.code,
    codeOverridden: true,
    label: m.label,
    description: m.description ?? '',
    contextWindow: m.contextWindow,
    maxInputTokens: m.maxInputTokens ?? null,
    maxOutputTokens: m.maxOutputTokens ?? null,
    priceStepTokens: m.priceStepTokens,
    inputCreditsPer1M: credits.inputCreditsPer1M,
    outputCreditsPer1M: credits.outputCreditsPer1M,
    cacheReadCreditsPer1M: credits.cacheReadCreditsPer1M,
    cacheWriteCreditsPer1M: credits.cacheWriteCreditsPer1M,
    discountPercent: normalizeDiscountPercent(m.discountPercent),
    supportsReasoning: m.supportsReasoning,
    supportsImage: m.supportsImage,
    supportsTools: m.supportsTools,
    providerFusion: typeof m.providerFusion === 'boolean' ? m.providerFusion : undefined,
    accessMode: m.accessMode === 'restricted' ? 'restricted' : 'public',
    modelType:
      m.modelType === 'assignment' || m.accessMode === 'restricted' ? 'assignment' : 'general',
    identityVerificationMode:
      m.identityVerificationMode === 'required' || m.identityVerificationMode === 'optional'
        ? m.identityVerificationMode
        : 'none',
    requestable: Boolean(m.requestable),
    policyId: m.policyId ?? null,
    subagentTiers: Array.isArray(m.subagentTiers) ? m.subagentTiers : [],
  }
}
