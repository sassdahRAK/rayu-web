'use client'

import { useMemo, useState } from 'react'
import { AlertTriangle, Check, Layers, Lock, RotateCcw, ShieldAlert } from 'lucide-react'
import { EmptyState, errorText } from '@/components/admin/ui'
import { SubagentTierBadges } from '../../providers/_components/ModelTable'
import type {
  ModalityCatalogs,
  PlanAdminView,
  PlanModalityKey,
  PlanModelOption,
} from '../../../types'

type ModelTab = 'chat' | PlanModalityKey

const MODALITY_TABS: Array<{
  id: ModelTab
  label: string
  featureKey?: string
}> = [
  { id: 'chat', label: 'Chat LLMs' },
  { id: 'ocr', label: 'OCR', featureKey: 'ocr_access' },
  { id: 'image', label: 'Image', featureKey: 'image_generation' },
  { id: 'video', label: 'Video', featureKey: 'video_generation' },
  { id: 'audio', label: 'Audio', featureKey: 'audio_access' },
  { id: 'media', label: 'BYO Media' },
]

/** The lower ladder tier a hosted chat model comes from, ONLY if this plan inherits. */
function inheritedModelFrom(
  plan: PlanAdminView,
  modelCode: string,
  plans: PlanAdminView[],
): PlanAdminView | null {
  if (
    plan.planKind === 'addon' ||
    !plan.inheritLowerTier ||
    plan.visibility === 'private' ||
    plan.availability === 'retired'
  ) {
    return null
  }
  if (!Number.isFinite(plan.tier)) return null
  let best: PlanAdminView | null = null
  for (const other of plans) {
    if (other.code === plan.code) continue
    if (other.planKind === 'addon') continue
    if (!plan.isTeamPlan && other.isTeamPlan) continue
    if (!other.inheritLowerTier || other.visibility === 'private' || other.availability === 'retired') {
      continue
    }
    if (!Number.isFinite(other.tier) || other.tier >= plan.tier) continue
    if (!other.models.includes(modelCode)) continue
    if (!best || other.tier > best.tier) best = other
  }
  return best
}

function isRestrictedOption(m: PlanModelOption): boolean {
  return m.modelType === 'assignment' || m.accessMode === 'restricted'
}

/**
 * Unified tabbed model-access manager for a single plan:
 * - Chat LLMs (`hosted_models` — strict allowlist, saved with main Save Tier)
 * - Non-chat modalities (`ocr`, `image`, `video`, `audio`, `media` — saved per
 *   tab via `PUT /admin/plans/:code/modality-models` with safe `allPlans`
 *   expansion and Reset to All Plans).
 */
export default function ModalityModelsPanel({
  plan,
  plans,
  chatModels,
  modalityCatalogs,
  subagentTiers,
  canEdit,
  apiFetch,
  onToggleChatModel,
  onToggleRestrictedModel,
  onModalitySaved,
}: {
  plan: PlanAdminView
  plans: PlanAdminView[]
  chatModels: PlanModelOption[]
  modalityCatalogs: ModalityCatalogs
  subagentTiers: Record<string, string>
  canEdit: boolean
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  onToggleChatModel: (modelCode: string, on: boolean) => void
  onToggleRestrictedModel?: (modelCode: string, on: boolean) => void
  onModalitySaved: () => Promise<void>
}) {
  const [tab, setTab] = useState<ModelTab>('chat')
  // Local draft overrides per non-chat modality (keyed by `${plan.code}:${modality}`).
  const [drafts, setDrafts] = useState<Record<string, string[]>>({})
  const [resetQueue, setResetQueue] = useState<Record<string, string[]>>({})
  const [savingModality, setSavingModality] = useState<PlanModalityKey | null>(null)
  const [modalityMsg, setModalityMsg] = useState<Record<string, string>>({})

  const generalChatModels = useMemo(
    () => chatModels.filter((m) => !isRestrictedOption(m)),
    [chatModels],
  )
  const restrictedChatModels = useMemo(
    () => chatModels.filter((m) => isRestrictedOption(m)),
    [chatModels],
  )

  const modelsByProvider = useMemo(() => {
    const out = new Map<string, PlanModelOption[]>()
    for (const m of generalChatModels) {
      const list = out.get(m.provider) ?? []
      list.push(m)
      out.set(m.provider, list)
    }
    return [...out.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [generalChatModels])

  function draftKey(mod: PlanModalityKey): string {
    return `${plan.code}:${mod}`
  }

  function currentModalityCodes(mod: PlanModalityKey): string[] {
    const k = draftKey(mod)
    if (drafts[k]) return drafts[k]
    return plan.modalityModels[mod] ?? []
  }

  function toggleModalityModel(mod: PlanModalityKey, code: string, on: boolean) {
    const k = draftKey(mod)
    const cur = currentModalityCodes(mod)
    const next = on
      ? cur.includes(code)
        ? cur
        : [...cur, code]
      : cur.filter((c) => c !== code)
    setDrafts((prev) => ({ ...prev, [k]: next }))
    // Un-queue reset if the admin explicitly toggled it off.
    if (!on) {
      setResetQueue((prev) => ({
        ...prev,
        [k]: (prev[k] ?? []).filter((c) => c !== code),
      }))
    }
  }

  function queueResetAllPlans(mod: PlanModalityKey, code: string) {
    const k = draftKey(mod)
    const cur = currentModalityCodes(mod)
    if (!cur.includes(code)) {
      setDrafts((prev) => ({ ...prev, [k]: [...cur, code] }))
    }
    setResetQueue((prev) => {
      const list = prev[k] ?? []
      return { ...prev, [k]: list.includes(code) ? list : [...list, code] }
    })
  }

  async function saveModality(mod: PlanModalityKey) {
    const k = draftKey(mod)
    setSavingModality(mod)
    setModalityMsg((m) => ({ ...m, [k]: '' }))
    try {
      const fieldByModality: Record<PlanModalityKey, string> = {
        ocr: 'ocrModelCodes',
        image: 'imageModelCodes',
        video: 'videoModelCodes',
        audio: 'audioModelCodes',
        media: 'mediaModelCodes',
      }
      const res = await apiFetch(`/admin/plans/${plan.code}/modality-models`, {
        method: 'PUT',
        body: JSON.stringify({
          [fieldByModality[mod]]: currentModalityCodes(mod),
          ...(resetQueue[k]?.length ? { resetToAllPlans: resetQueue[k] } : {}),
        }),
      })
      if (!res.ok) {
        setModalityMsg((m) => ({ ...m, [k]: `Error: ${res.status} — please check selection` }))
        const detail = await errorText(res)
        setModalityMsg((m) => ({ ...m, [k]: `Error: ${detail}` }))
        return
      }
      setDrafts((prev) => {
        const next = { ...prev }
        delete next[k]
        return next
      })
      setResetQueue((prev) => {
        const next = { ...prev }
        delete next[k]
        return next
      })
      setModalityMsg((m) => ({ ...m, [k]: 'Modality access saved.' }))
      await onModalitySaved()
    } catch (e) {
      setModalityMsg((m) => ({
        ...m,
        [k]: `Error: ${e instanceof Error ? e.message : String(e)}`,
      }))
    } finally {
      setSavingModality(null)
    }
  }

  const activeMeta = MODALITY_TABS.find((t) => t.id === tab)!
  const activeFeatureOn = activeMeta.featureKey
    ? plan.limits.features?.[activeMeta.featureKey]?.enabled === true ||
      Boolean(plan.inheritedFrom[activeMeta.featureKey])
    : true

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
          <Layers className="w-4 h-4 text-emerald-400" />
          <span>Model Access</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {MODALITY_TABS.map((t) => {
            const count =
              t.id === 'chat'
                ? `${plan.models.length + plan.restrictedModels.length}/${chatModels.length}`
                : `${currentModalityCodes(t.id).length}/${modalityCatalogs[t.id].length}`
            const selected = tab === t.id
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                  selected
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-white/5 text-slate-400 border-white/10 hover:text-slate-200'
                }`}
              >
                {t.label} <span className="opacity-75">({count})</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Chat LLMs tab */}
      {tab === 'chat' && (
        chatModels.length === 0 ? (
          <EmptyState>No hosted models found. Add models on the Providers page.</EmptyState>
        ) : (
          <div className="space-y-4">
            {/* Explicit Restricted / Request-Required Model Grants */}
            <div className="p-3.5 rounded-xl border border-purple-500/25 bg-purple-500/[0.06] space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-purple-200">
                  <ShieldAlert className="w-4 h-4 text-purple-400" />
                  <span>
                    Restricted / Request-Required Models ({plan.restrictedModels.length}/
                    {restrictedChatModels.length})
                  </span>
                </div>
                <span className="text-[10px] font-mono text-purple-300/80">
                  Direct subscription access (no manual approval · never inherited · never in Enable All)
                </span>
              </div>
              {restrictedChatModels.length === 0 ? (
                <p className="text-xs font-mono text-slate-400 m-0">
                  No restricted/assignment chat models exist in the catalog.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {restrictedChatModels.map((m) => {
                    const checked = plan.restrictedModels.includes(m.code)
                    return (
                      <label
                        key={m.code}
                        className={`flex items-start gap-2 text-xs font-mono p-2.5 rounded-lg border transition-colors ${
                          checked
                            ? 'bg-purple-500/15 border-purple-500/40'
                            : 'bg-black/40 border-white/10 hover:border-purple-500/30'
                        } ${canEdit ? 'cursor-pointer' : 'cursor-not-allowed opacity-75'}`}
                      >
                        <input
                          type="checkbox"
                          className="mt-0.5 rounded border-white/20 text-purple-500 focus:ring-purple-500/20"
                          checked={checked}
                          disabled={!canEdit || !onToggleRestrictedModel}
                          onChange={(e) => onToggleRestrictedModel?.(m.code, e.target.checked)}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                m.enabled ? 'bg-emerald-400' : 'bg-slate-600'
                              }`}
                            />
                            <span className="text-slate-100 font-medium truncate">{m.label}</span>
                          </div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">
                            {m.provider} · {m.code}
                          </div>
                          <div className="flex items-center gap-1 flex-wrap mt-1 text-[10px]">
                            <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-200 border border-purple-500/30">
                              {m.policyRiskLevel || 'restricted'}
                            </span>
                            {m.requiresPolicyAcceptance && (
                              <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/25">
                                1-click policy
                              </span>
                            )}
                            {m.identityVerificationMode === 'required' && (
                              <span
                                className={`px-1.5 py-0.5 rounded border ${
                                  plan.bypassIdentityVerification
                                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                    : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                }`}
                              >
                                {plan.bypassIdentityVerification ? 'ID bypassed' : 'ID required'}
                              </span>
                            )}
                            {!m.requestable && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-700/60 text-slate-300">
                                stealth
                              </span>
                            )}
                          </div>
                        </div>
                      </label>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Standard General Chat Models */}
            {generalChatModels.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {modelsByProvider.map(([provider, list]) => {
                  const editable = list.filter((m) => !inheritedModelFrom(plan, m.code, plans))
                  const allOn = editable.every((m) => plan.models.includes(m.code))
                  return (
                    <div
                      key={provider}
                      className="p-3.5 rounded-xl border border-white/10 bg-black/40 space-y-2.5"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-white/5">
                        <span className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">
                          {provider}
                        </span>
                        {canEdit && editable.length > 0 && (
                          <button
                            type="button"
                            className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 transition-colors"
                            onClick={() => {
                              for (const m of editable) onToggleChatModel(m.code, !allOn)
                            }}
                          >
                            {allOn ? 'Disable All' : 'Enable All'}
                          </button>
                        )}
                      </div>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {list.map((m) => {
                          const inheritedFromPlan = inheritedModelFrom(plan, m.code, plans)
                          const checked = plan.models.includes(m.code) || inheritedFromPlan != null
                          const locked = inheritedFromPlan != null
                          return (
                            <label
                              key={m.code}
                              className={`flex items-center gap-2 text-xs font-mono py-1 px-1.5 rounded transition-colors ${
                                locked
                                  ? 'cursor-not-allowed opacity-75'
                                  : 'cursor-pointer hover:bg-white/5'
                              }`}
                              title={
                                locked
                                  ? `Inherited from ${inheritedFromPlan.name} (tier ${inheritedFromPlan.tier})`
                                  : undefined
                              }
                            >
                              <input
                                type="checkbox"
                                className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                                checked={checked}
                                disabled={!canEdit || locked}
                                onChange={(e) => onToggleChatModel(m.code, e.target.checked)}
                              />
                              <span
                                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                  m.enabled ? 'bg-emerald-400' : 'bg-slate-600'
                                }`}
                                title={
                                  m.enabled
                                    ? 'Enabled — users can select it'
                                    : 'Disabled — hidden from users'
                                }
                              />
                              <span
                                className={
                                  checked ? 'text-slate-200 font-medium' : 'text-slate-400'
                                }
                              >
                                {m.label}
                              </span>
                              <SubagentTierBadges code={m.code} tiers={subagentTiers} />
                              {locked && (
                                <span className="ml-auto inline-flex items-center gap-1 text-[10px] text-[#9b8cff]">
                                  <Lock className="w-2.5 h-2.5" />
                                  {inheritedFromPlan.name}
                                </span>
                              )}
                            </label>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )
      )}

      {/* Non-chat modality tabs */}
      {tab !== 'chat' && (
        <div className="space-y-3">
          {!activeFeatureOn && activeMeta.featureKey && (
            <div className="flex items-start gap-2 p-3 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <span>
                Feature flag <code className="font-mono">{activeMeta.featureKey}</code> is
                currently disabled on <strong>{plan.name}</strong>. Enable it in Feature
                Entitlements above for subscribers to call {activeMeta.label} models.
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 flex-wrap">
            {plan.strictModelSelection ? (
              <p className="text-[11px] font-mono text-emerald-300/90 m-0">
                <strong>Explicit Selection Mode:</strong> only checked models are included on{' '}
                {plan.name}. Global &ldquo;All plans&rdquo; defaults never auto-apply, and toggling
                here does not modify other plans.
              </p>
            ) : (
              <p className="text-[11px] font-mono text-slate-400 m-0">
                Models marked <span className="text-emerald-300">All plans</span> have an empty
                allowlist (available to every plan with the feature flag). Unchecking one scopes
                it explicitly to all other live plans.
              </p>
            )}
            {canEdit && modalityCatalogs[tab].length > 0 && (
              <button
                type="button"
                disabled={savingModality === tab}
                onClick={() => void saveModality(tab)}
                className="btn-primary inline-flex items-center gap-1.5 text-xs py-1.5 px-3"
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {savingModality === tab
                    ? 'Saving…'
                    : `Save ${activeMeta.label} Access`}
                </span>
              </button>
            )}
          </div>

          {modalityMsg[draftKey(tab)] && (
            <div>
              <span
                className={`text-xs font-mono px-2.5 py-1 rounded-md border ${
                  modalityMsg[draftKey(tab)].startsWith('Error')
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                }`}
              >
                {modalityMsg[draftKey(tab)]}
              </span>
            </div>
          )}

          {modalityCatalogs[tab].length === 0 ? (
            <EmptyState>No {activeMeta.label} models configured yet.</EmptyState>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {modalityCatalogs[tab].map((item) => {
                const selectedCodes = currentModalityCodes(tab)
                const checked = selectedCodes.includes(item.code)
                const queuedReset = (resetQueue[draftKey(tab)] ?? []).includes(item.code)
                const isAllPlans = item.allPlans || queuedReset
                return (
                  <div
                    key={item.code}
                    className="p-3 rounded-xl border border-white/10 bg-black/40 flex items-start justify-between gap-2"
                  >
                    <label className="flex items-start gap-2.5 min-w-0 flex-1 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={!canEdit}
                        className="mt-0.5 rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                        checked={checked}
                        onChange={(e) => toggleModalityModel(tab, item.code, e.target.checked)}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                              item.enabled ? 'bg-emerald-400' : 'bg-slate-600'
                            }`}
                          />
                          <span className="text-xs font-semibold text-slate-200 truncate">
                            {item.label}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                          {item.code}
                          {item.provider ? ` · ${item.provider}` : ''}
                          {item.operation ? ` · ${item.operation}` : ''}
                          {item.mediaType ? ` · ${item.mediaType}` : ''}
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                          {plan.strictModelSelection ? (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                                checked
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : 'bg-white/5 text-slate-400 border-white/10'
                              }`}
                            >
                              {checked ? 'Explicitly included' : 'Excluded'}
                            </span>
                          ) : (
                            <>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-mono border ${
                                  isAllPlans
                                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                                    : 'bg-sky-500/10 text-sky-300 border-sky-500/25'
                                }`}
                              >
                                {isAllPlans
                                  ? 'All plans'
                                  : `Scoped (${item.allowedPlanCodes.length})`}
                              </span>
                              {canEdit && !isAllPlans && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault()
                                    queueResetAllPlans(tab, item.code)
                                  }}
                                  className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400 hover:text-emerald-300"
                                  title="Reset allowlist to empty (available to all plans)"
                                >
                                  <RotateCcw className="w-2.5 h-2.5" />
                                  <span>All plans</span>
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </label>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
