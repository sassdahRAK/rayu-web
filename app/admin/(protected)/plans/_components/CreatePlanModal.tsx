'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, Copy, Eye, Plus, ShieldAlert, X } from 'lucide-react'
import { Field, errorText } from '@/components/admin/ui'
import { PlanPreviewBody } from './PlanPreviewPanel'
import type {
  AdminPlanPreview,
  PlanAdminView,
  PlanKind,
  PlanModelOption,
  PlanVisibility,
} from '../../../types'

function slugifyPlanCode(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32)
}

function isRestrictedChatModel(m: PlanModelOption): boolean {
  return m.modelType === 'assignment' || m.accessMode === 'restricted'
}

/**
 * Fully editable Create-or-Clone dynamic plan modal (`POST /admin/plans`).
 *
 * Supports:
 * - Standalone custom plans (`inheritLowerTier = false`, explicit model lists)
 * - Ladder-inherited Base plans (`inheritLowerTier = true`)
 * - Stackable Add-on plans (`planKind = 'addon'`, e.g. Uncensored-only Pack)
 * - Direct assignment of both general models AND restricted/request-required models
 * - Live pre-publish Plan Preview (`POST /admin/plans/preview`)
 */
export default function CreatePlanModal({
  plans,
  chatModels,
  initialCloneFrom,
  addonPlansEnabled = true,
  apiFetch,
  onClose,
  onCreated,
}: {
  plans: PlanAdminView[]
  chatModels: PlanModelOption[]
  initialCloneFrom?: PlanAdminView | null
  addonPlansEnabled?: boolean
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  onClose: () => void
  onCreated: (createdCode: string) => Promise<void>
}) {
  const [cloneFromCode, setCloneFromCode] = useState(initialCloneFrom?.code ?? '')
  const [name, setName] = useState(initialCloneFrom ? `${initialCloneFrom.name} Copy` : '')
  const [code, setCode] = useState(
    initialCloneFrom ? slugifyPlanCode(`${initialCloneFrom.code}_copy`) : '',
  )
  const [description, setDescription] = useState(initialCloneFrom?.description ?? '')
  const [codeEdited, setCodeEdited] = useState(Boolean(initialCloneFrom))
  const [planKind, setPlanKind] = useState<PlanKind>(initialCloneFrom?.planKind ?? 'base')
  const [stackGroup, setStackGroup] = useState(initialCloneFrom?.stackGroup ?? '')
  const [isTeamPlan, setIsTeamPlan] = useState(
    initialCloneFrom?.planKind === 'addon' ? false : (initialCloneFrom?.isTeamPlan ?? false),
  )
  const [visibility, setVisibility] = useState<PlanVisibility>(
    initialCloneFrom?.visibility ?? 'public',
  )
  const [inheritLowerTier, setInheritLowerTier] = useState(
    initialCloneFrom
      ? initialCloneFrom.planKind === 'base' &&
          initialCloneFrom.visibility === 'public' &&
          initialCloneFrom.inheritLowerTier
      : false,
  )
  const [strictModelSelection, setStrictModelSelection] = useState(
    initialCloneFrom ? initialCloneFrom.strictModelSelection : true,
  )
  // Default OFF everywhere — requires explicit deliberate admin opt-in.
  const [bypassIdentityVerification, setBypassIdentityVerification] = useState(false)
  const [priceUsd, setPriceUsd] = useState(
    initialCloneFrom ? (initialCloneFrom.priceCents / 100).toString() : '5',
  )
  const [creditsInput, setCreditsInput] = useState(
    initialCloneFrom?.limits.creditsPerPeriod != null
      ? String(initialCloneFrom.limits.creditsPerPeriod)
      : '20000',
  )
  const [tierInput, setTierInput] = useState('')
  const [selectedGeneralModels, setSelectedGeneralModels] = useState<string[]>(
    initialCloneFrom ? [...initialCloneFrom.models] : [],
  )
  const [selectedRestrictedModels, setSelectedRestrictedModels] = useState<string[]>(
    initialCloneFrom ? [...initialCloneFrom.restrictedModels] : [],
  )
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit')
  const [preview, setPreview] = useState<AdminPlanPreview | null>(null)
  const [previewBusy, setPreviewBusy] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const generalChatModels = useMemo(
    () => chatModels.filter((m) => !isRestrictedChatModel(m)),
    [chatModels],
  )
  const restrictedChatModels = useMemo(
    () => chatModels.filter((m) => isRestrictedChatModel(m)),
    [chatModels],
  )

  const effectiveCode = codeEdited ? code.trim().toLowerCase() : slugifyPlanCode(name)
  const isValidCode = /^[a-z][a-z0-9_-]{1,31}$/.test(effectiveCode)

  function handleCloneSourceChange(nextSource: string) {
    setCloneFromCode(nextSource)
    setPreview(null)
    if (!nextSource) {
      setName('')
      setCode('')
      setDescription('')
      setCodeEdited(false)
      setPlanKind('base')
      setStackGroup('')
      setIsTeamPlan(false)
      setVisibility('public')
      setInheritLowerTier(false)
      setStrictModelSelection(true)
      setBypassIdentityVerification(false)
      setPriceUsd('5')
      setCreditsInput('20000')
      setSelectedGeneralModels([])
      setSelectedRestrictedModels([])
      return
    }
    const src = plans.find((p) => p.code === nextSource)
    if (!src) return
    setDescription(src.description ?? '')
    setPlanKind(src.planKind)
    setStackGroup(src.stackGroup ?? '')
    setIsTeamPlan(src.planKind === 'addon' ? false : src.isTeamPlan)
    setVisibility(src.visibility)
    setInheritLowerTier(src.planKind === 'base' && src.visibility === 'public' && src.inheritLowerTier)
    setStrictModelSelection(src.planKind === 'addon' ? true : src.strictModelSelection)
    // Always keep bypassIdentityVerification OFF by default even on clone.
    setBypassIdentityVerification(false)
    setPriceUsd((src.priceCents / 100).toString())
    setCreditsInput(src.limits.creditsPerPeriod != null ? String(src.limits.creditsPerPeriod) : '')
    setSelectedGeneralModels([...src.models])
    setSelectedRestrictedModels([...src.restrictedModels])
  }

  function handlePlanKindChange(nextKind: PlanKind) {
    setPlanKind(nextKind)
    if (nextKind === 'addon') {
      setIsTeamPlan(false)
      setInheritLowerTier(false)
      setStrictModelSelection(true)
    } else {
      setStackGroup('')
    }
  }

  function toggleInList(
    list: string[],
    setter: (next: string[]) => void,
    modelCode: string,
    on: boolean,
  ) {
    setter(on ? (list.includes(modelCode) ? list : [...list, modelCode]) : list.filter((c) => c !== modelCode))
  }

  function buildPayload() {
    const parsedTier = tierInput.trim() !== '' ? Math.round(Number(tierInput)) : undefined
    const parsedCredits =
      creditsInput.trim() !== '' ? Math.max(0, Math.round(Number(creditsInput) || 0)) : null
    const priceCents = Math.max(0, Math.round((Number(priceUsd) || 0) * 100))
    return {
      code: effectiveCode || 'preview_draft',
      name: name.trim() || 'Untitled Plan',
      description: description.trim(),
      ...(cloneFromCode ? { cloneFromCode } : {}),
      planKind,
      stackGroup: planKind === 'addon' && stackGroup.trim() ? stackGroup.trim().toLowerCase() : null,
      isTeamPlan: planKind === 'addon' ? false : isTeamPlan,
      visibility,
      inheritLowerTier:
        planKind === 'addon' || visibility === 'private' ? false : inheritLowerTier,
      strictModelSelection: planKind === 'addon' ? true : strictModelSelection,
      bypassIdentityVerification,
      priceCents,
      creditsPerPeriod: parsedCredits,
      modelCodes: selectedGeneralModels,
      restrictedModelCodes: selectedRestrictedModels,
      ...(parsedTier !== undefined && Number.isFinite(parsedTier) ? { tier: parsedTier } : {}),
    }
  }

  async function openPreview() {
    setViewMode('preview')
    setPreviewBusy(true)
    setPreviewError('')
    try {
      const res = await apiFetch('/admin/plans/preview', {
        method: 'POST',
        body: JSON.stringify(buildPayload()),
      })
      if (!res.ok) {
        setPreviewError(await errorText(res))
        setPreview(null)
        return
      }
      setPreview((await res.json()) as AdminPlanPreview)
    } catch (err) {
      setPreviewError(err instanceof Error ? err.message : String(err))
      setPreview(null)
    } finally {
      setPreviewBusy(false)
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !isValidCode) return
    setBusy(true)
    setError('')
    try {
      // Always submit through POST /admin/plans so both blank create AND
      // editable clone honor every single override (price, credits, models,
      // restricted models, planKind, inheritance, strict selection).
      const res = await apiFetch('/admin/plans', {
        method: 'POST',
        body: JSON.stringify(buildPayload()),
      })
      if (!res.ok) {
        setError(await errorText(res))
        return
      }
      await onCreated(effectiveCode)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={cloneFromCode ? 'Clone & Customize Plan' : 'Create Dynamic Plan'}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/15 bg-[var(--bg2)] p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              {cloneFromCode ? <Copy className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-white m-0">
                {cloneFromCode ? `Clone & Customize "${cloneFromCode}"` : 'New Dynamic Plan'}
              </h3>
              <p className="text-xs text-slate-400 m-0">
                Create a standalone plan, ladder tier, or stackable add-on with exact model control.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-white/10 bg-black/40 p-0.5 text-[11px] font-mono">
              <button
                type="button"
                onClick={() => setViewMode('edit')}
                className={`px-2.5 py-1 rounded-md transition-colors ${
                  viewMode === 'edit'
                    ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Configure
              </button>
              <button
                type="button"
                onClick={() => void openPreview()}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md transition-colors ${
                  viewMode === 'preview'
                    ? 'bg-sky-500/20 text-sky-300 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>Preview</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={(e) => void submit(e)} className="space-y-4">
          {viewMode === 'preview' ? (
            <div className="space-y-3">
              {previewBusy && (
                <div className="py-10 text-center text-xs font-mono text-slate-400">
                  Building effective plan preview…
                </div>
              )}
              {previewError && (
                <div className="text-xs font-mono px-3 py-2 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
                  {previewError}
                </div>
              )}
              {!previewBusy && preview && <PlanPreviewBody preview={preview} />}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Field label="Start from (all fields remain editable)">
                  <select
                    className="admin-select w-full text-sm"
                    value={cloneFromCode}
                    onChange={(e) => handleCloneSourceChange(e.target.value)}
                  >
                    <option value="">Blank standalone plan</option>
                    {plans
                      .filter((p) => p.availability !== 'retired')
                      .map((p) => (
                        <option key={p.code} value={p.code}>
                          Clone from {p.name} ({p.code})
                        </option>
                      ))}
                  </select>
                </Field>

                <Field label="Plan Role">
                  <select
                    className="admin-select w-full text-sm"
                    value={planKind}
                    onChange={(e) =>
                      handlePlanKindChange(e.target.value === 'addon' ? 'addon' : 'base')
                    }
                  >
                    <option value="base">Base Plan (replaces current base plan)</option>
                    <option value="addon">
                      Stackable Add-on (standalone or stacks alongside Base plan)
                    </option>
                  </select>
                </Field>
              </div>

              {planKind === 'addon' && !addonPlansEnabled && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs font-mono text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    The Add-on feature flag is currently OFF. After creating this plan, click{' '}
                    <strong>Enable Add-on Plans Now</strong> on the Plans page so customers can see and purchase it on /plans and /dashboard/plan.
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Field label="Display Name">
                  <input
                    required
                    className="admin-input w-full text-sm"
                    placeholder={planKind === 'addon' ? 'e.g. Uncensored Pack' : 'e.g. Agency VIP'}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>

                <Field label="Plan Slug (immutable)">
                  <input
                    required
                    className="admin-input w-full font-mono text-sm"
                    placeholder={planKind === 'addon' ? 'uncensored_pack' : 'agency_vip'}
                    value={effectiveCode}
                    onChange={(e) => {
                      setCodeEdited(true)
                      setCode(e.target.value)
                    }}
                  />
                  <div className="text-[10px] font-mono text-slate-400 mt-1">
                    {effectiveCode && !isValidCode
                      ? '2-32 chars: lowercase letters, digits, underscores; start with a letter.'
                      : 'Used in URLs, slot keys, promos, and model allowlists.'}
                  </div>
                </Field>
              </div>

              <Field label="Description">
                <textarea
                  className="admin-input font-sans text-sm w-full min-h-16 resize-y"
                  maxLength={500}
                  placeholder={
                    planKind === 'addon'
                      ? 'Short description shown under this Add-on plan name on /plans, /, and /dashboard/plan'
                      : 'Short marketing line shown under the plan name'
                  }
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                <div className="text-[10px] text-slate-500 text-right mt-0.5 font-mono">
                  {description.length}/500
                </div>
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <Field label="Visibility">
                  <select
                    className="admin-select w-full text-sm"
                    value={visibility}
                    onChange={(e) => {
                      const next = e.target.value === 'private' ? 'private' : 'public'
                      setVisibility(next)
                      if (next === 'private') setInheritLowerTier(false)
                    }}
                  >
                    <option value="public">Public (pricing page)</option>
                    <option value="private">Private Custom</option>
                  </select>
                </Field>

                {planKind === 'base' ? (
                  <Field label="Audience">
                    <select
                      className="admin-select w-full text-sm"
                      value={isTeamPlan ? 'team' : 'personal'}
                      onChange={(e) => setIsTeamPlan(e.target.value === 'team')}
                    >
                      <option value="personal">Personal</option>
                      <option value="team">Team / Organization</option>
                    </select>
                  </Field>
                ) : (
                  <Field label="Stack Group (optional)">
                    <input
                      className="admin-input w-full font-mono text-sm"
                      placeholder="blank = self-slotted"
                      value={stackGroup}
                      onChange={(e) => setStackGroup(e.target.value)}
                    />
                  </Field>
                )}

                <Field label="Monthly Price ($)">
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    className="admin-input w-full font-mono text-sm"
                    value={priceUsd}
                    onChange={(e) => setPriceUsd(e.target.value)}
                  />
                </Field>

                <Field label="Credits / 30 Days">
                  <input
                    type="number"
                    min={0}
                    placeholder="Unlimited"
                    className="admin-input w-full font-mono text-sm"
                    value={creditsInput}
                    onChange={(e) => setCreditsInput(e.target.value)}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {planKind === 'base' && visibility === 'public' && (
                  <label className="flex items-start gap-2.5 p-3 rounded-xl border border-white/10 bg-black/30 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-0.5 rounded border-white/20 text-[#895ef6]"
                      checked={inheritLowerTier}
                      onChange={(e) => {
                        const on = e.target.checked
                        setInheritLowerTier(on)
                        if (!on) setStrictModelSelection(true)
                      }}
                    />
                    <div>
                      <div className="text-xs font-semibold text-slate-200">
                        Inherit lower-tier ladder models &amp; features
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        Leave OFF for standalone custom plans with exact admin-chosen models.
                      </div>
                    </div>
                  </label>
                )}

                <label
                  className={`flex items-start gap-2.5 p-3 rounded-xl border border-white/10 bg-black/30 ${
                    planKind === 'addon' ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={planKind === 'addon'}
                    className="mt-0.5 rounded border-white/20 text-emerald-500"
                    checked={planKind === 'addon' ? true : strictModelSelection}
                    onChange={(e) => setStrictModelSelection(e.target.checked)}
                  />
                  <div>
                    <div className="text-xs font-semibold text-slate-200">
                      Strict explicit model selection (all 6 catalogs)
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                      {planKind === 'addon'
                        ? 'Required for Add-ons: non-chat All-Plans defaults never leak into this plan.'
                        : 'Prevents empty non-chat allowlists from auto-granting OCR/Image/Video/Audio/Media.'}
                    </div>
                  </div>
                </label>

                <Field label="Display / Ladder Tier (optional)">
                  <input
                    type="number"
                    min={1}
                    placeholder={planKind === 'addon' ? 'Auto (200+)' : 'Auto-assign next tier'}
                    className="admin-input w-full font-mono text-sm"
                    value={tierInput}
                    onChange={(e) => setTierInput(e.target.value)}
                  />
                </Field>
              </div>

              {/* Restricted / Request-Required Direct Grants */}
              <div className="p-3.5 rounded-xl border border-purple-500/25 bg-purple-500/[0.06] space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider text-purple-200">
                    <ShieldAlert className="w-3.5 h-3.5 text-purple-400" />
                    <span>
                      Restricted / Request-Required Models ({selectedRestrictedModels.length}/
                      {restrictedChatModels.length})
                    </span>
                  </div>
                  {restrictedChatModels.length > 0 && (
                    <button
                      type="button"
                      className="text-[11px] font-mono text-purple-300 hover:text-white"
                      onClick={() =>
                        setSelectedRestrictedModels(
                          selectedRestrictedModels.length === restrictedChatModels.length
                            ? []
                            : restrictedChatModels.map((m) => m.code),
                        )
                      }
                    >
                      {selectedRestrictedModels.length === restrictedChatModels.length
                        ? 'Clear All'
                        : 'Select All Restricted'}
                    </button>
                  )}
                </div>
                <p className="text-[11px] font-mono text-slate-300 m-0">
                  Subscribers get direct access to selected restricted/uncensored models without
                  manual admin approval (expires automatically when subscription ends).
                </p>
                {restrictedChatModels.length === 0 ? (
                  <div className="text-[11px] font-mono text-slate-400">
                    No restricted/assignment chat models configured yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
                    {restrictedChatModels.map((m) => {
                      const checked = selectedRestrictedModels.includes(m.code)
                      return (
                        <label
                          key={m.code}
                          className="flex items-center gap-2 text-xs font-mono py-1.5 px-2 rounded-lg bg-black/35 border border-white/5 cursor-pointer hover:border-purple-500/35"
                        >
                          <input
                            type="checkbox"
                            className="rounded border-white/20 text-purple-500"
                            checked={checked}
                            onChange={(e) =>
                              toggleInList(
                                selectedRestrictedModels,
                                setSelectedRestrictedModels,
                                m.code,
                                e.target.checked,
                              )
                            }
                          />
                          <span className="truncate text-slate-200">{m.label}</span>
                          {m.policyRiskLevel && (
                            <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-200">
                              {m.policyRiskLevel}
                            </span>
                          )}
                        </label>
                      )
                    })}
                  </div>
                )}

                <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-amber-500/25 bg-black/40 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 rounded border-white/20 text-amber-500"
                    checked={bypassIdentityVerification}
                    onChange={(e) => setBypassIdentityVerification(e.target.checked)}
                  />
                  <div className="text-[11px]">
                    <div className="font-semibold text-amber-200 flex items-center gap-1.5">
                      <AlertTriangle className="w-3 h-3 text-amber-400" />
                      <span>Bypass ID verification for subscribers (default OFF)</span>
                    </div>
                    <div className="font-mono text-slate-400 mt-0.5">
                      Leave UNCHECKED unless subscribers should skip ID card upload on ID-required
                      models. One-click Policy Acceptance still applies when configured.
                    </div>
                  </div>
                </label>
              </div>

              {/* Standard General Chat Models */}
              <div className="p-3.5 rounded-xl border border-white/10 bg-black/30 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200">
                    Standard Chat Models ({selectedGeneralModels.length}/{generalChatModels.length})
                  </span>
                  <div className="flex items-center gap-3 text-[11px] font-mono">
                    <button
                      type="button"
                      className="text-emerald-400 hover:text-emerald-300"
                      onClick={() =>
                        setSelectedGeneralModels(generalChatModels.map((m) => m.code))
                      }
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      className="text-slate-400 hover:text-white"
                      onClick={() => setSelectedGeneralModels([])}
                    >
                      Clear (0 general models)
                    </button>
                  </div>
                </div>
                <p className="text-[11px] font-mono text-slate-400 m-0">
                  Leave empty (0 selected) to build an uncensored-only or restricted-only plan.
                </p>
                {generalChatModels.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-40 overflow-y-auto pr-1">
                    {generalChatModels.map((m) => {
                      const checked = selectedGeneralModels.includes(m.code)
                      return (
                        <label
                          key={m.code}
                          className="flex items-center gap-2 text-xs font-mono py-1 px-2 rounded bg-black/30 border border-white/5 cursor-pointer hover:bg-white/5"
                        >
                          <input
                            type="checkbox"
                            className="rounded border-white/20 text-[#895ef6]"
                            checked={checked}
                            onChange={(e) =>
                              toggleInList(
                                selectedGeneralModels,
                                setSelectedGeneralModels,
                                m.code,
                                e.target.checked,
                              )
                            }
                          />
                          <span className="truncate text-slate-200">{m.label}</span>
                        </label>
                      )
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {error && (
            <div className="text-xs font-mono px-3 py-2 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => (viewMode === 'preview' ? setViewMode('edit') : void openPreview())}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/30"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>{viewMode === 'preview' ? 'Back to Edit' : 'Preview Before Create'}</span>
            </button>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || !name.trim() || !isValidCode}
                className="btn-primary text-xs py-2 px-4 inline-flex items-center gap-1.5"
              >
                {cloneFromCode ? <Copy className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>
                  {busy ? 'Creating…' : cloneFromCode ? 'Create Cloned Plan' : 'Create Plan'}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
