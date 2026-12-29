'use client'

/**
 * Dynamic subscription & plan management console.
 *
 * One `plans` table backs public ladder tiers, standalone/niche plans, team
 * tiers, and private custom plans assigned to specific users or organizations.
 * Admins can create/clone/reorder/retire/delete plans, configure 1m/3m/6m/12m
 * billing cycles, customize pricing presentation, toggle opt-in inheritance,
 * and manage model access across Chat LLMs and all non-chat modalities.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Badge,
  CardSkeleton,
  EmptyState,
  Field,
  SectionHeader,
  errorText,
  usd,
} from '@/components/admin/ui'
import { notifyGatewayConfigChanged, type ConfigChangeReason } from '@/lib/gatewayNotify'
import { DEFAULT_ADDON_SECTION_DESCRIPTION } from '@/lib/plans'
import { useAdmin } from '../../AdminProvider'
import {
  AdminPlanPreview,
  AppSettings,
  CreditProjection,
  FeatureCatalogItem,
  FeatureEntitlement,
  ModalityCatalogs,
  PlanAdminView,
  PlanBenefitView,
  PlanBillingOption,
  PlanKind,
  PlanLimitsView,
  PlanModelOption,
  PlanVisibility,
  planBenefits,
  readPlansResponse,
} from '../../types'
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Copy,
  CreditCard,
  Eye,
  Globe,
  Lock,
  Plus,
  Save,
  Shield,
  Sparkles,
  Trash2,
  TrendingUp,
} from 'lucide-react'
import BillingOptionsEditor from './_components/BillingOptionsEditor'
import CreatePlanModal from './_components/CreatePlanModal'
import ModalityModelsPanel from './_components/ModalityModelsPanel'
import PlanAssignmentsPanel from './_components/PlanAssignmentsPanel'
import PlanPreviewModal from './_components/PlanPreviewPanel'

type RailFilter = 'all' | 'public' | 'addon' | 'private' | 'retired'

const PRIORITY_OPTIONS = [
  { value: '', label: 'Auto (from tier/code)' },
  { value: 'free', label: 'free (lowest)' },
  { value: 'basic', label: 'basic (Student)' },
  { value: 'pro', label: 'pro' },
  { value: 'pro_plus', label: 'pro_plus' },
  { value: 'max', label: 'max' },
  { value: 'team', label: 'team (highest — Team / Enterprise)' },
] as const

const EMPTY_MODALITY_CATALOGS: ModalityCatalogs = {
  ocr: [],
  image: [],
  video: [],
  audio: [],
  media: [],
}

/** Ladder order, with a price fallback for a backend that predates `tier`. */
function comparePlans(a: PlanAdminView, b: PlanAdminView): number {
  const aTier = Number.isFinite(a.tier)
  const bTier = Number.isFinite(b.tier)
  if (aTier && bTier) return a.tier - b.tier || a.code.localeCompare(b.code)
  if (aTier !== bTier) return aTier ? -1 : 1
  return a.priceCents - b.priceCents
}

export default function PlansAndCreditsPage() {
  const { apiFetch, token, can } = useAdmin()
  const canEditPlans = can('plans.edit')
  const [catalog, setCatalog] = useState<FeatureCatalogItem[]>([])
  const [models, setModels] = useState<PlanModelOption[]>([])
  const [modalityCatalogs, setModalityCatalogs] = useState<ModalityCatalogs>(
    EMPTY_MODALITY_CATALOGS,
  )
  const [plans, setPlans] = useState<PlanAdminView[]>([])
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [proj, setProj] = useState<CreditProjection | null>(null)
  const [msg, setMsg] = useState<Record<string, string>>({})
  const [savingCode, setSavingCode] = useState<string | null>(null)
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [railFilter, setRailFilter] = useState<RailFilter>('all')
  const [orderDirty, setOrderDirty] = useState(false)
  const [savingOrder, setSavingOrder] = useState(false)
  const [modalMode, setModalMode] = useState<{ open: boolean; cloneFrom?: PlanAdminView | null }>({
    open: false,
  })
  const [confirmDeleteCode, setConfirmDeleteCode] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [showGlobals, setShowGlobals] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [addonPlansEnabled, setAddonPlansEnabled] = useState(false)
  const [enablingAddons, setEnablingAddons] = useState(false)
  const [addonPlansFlag, setAddonPlansFlag] = useState<{
    effectiveEnabled: boolean
    dbEnabled: boolean
    envOverride: 'true' | 'false' | null
  } | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewData, setPreviewData] = useState<AdminPlanPreview | null>(null)
  const [previewError, setPreviewError] = useState('')

  const reload = useCallback(
    async (reason?: ConfigChangeReason, selectCode?: string) => {
      if (reason) {
        await notifyGatewayConfigChanged(token, reason)
      }

      const [pr, sr, cp] = await Promise.all([
        apiFetch('/admin/plans'),
        apiFetch('/admin/credit-settings'),
        apiFetch('/admin/credit-projection'),
      ])
      if (pr.ok) {
        const data = readPlansResponse(await pr.json())
        data.plans.sort(comparePlans)
        setCatalog(data.catalog)
        setModels(data.models)
        setModalityCatalogs(data.modalityCatalogs)
        setPlans(data.plans)
        setAddonPlansEnabled(Boolean(data.addonPlansEnabled))
        setAddonPlansFlag(data.addonPlansFlag ?? null)
        setOrderDirty(false)
        setSelectedCode((current) => {
          if (selectCode && data.plans.some((p) => p.code === selectCode)) return selectCode
          if (current && data.plans.some((p) => p.code === current)) return current
          return data.plans[0]?.code ?? null
        })
      }
      if (sr.ok) setSettings((await sr.json()) as AppSettings)
      if (cp.ok) setProj((await cp.json()) as CreditProjection)
      setLoaded(true)
    },
    [apiFetch, token],
  )

  useEffect(() => {
    if (token) void reload()
  }, [token, reload])

  function patchPlan(code: string, patch: Partial<PlanAdminView>) {
    setPlans((prev) => prev.map((p) => (p.code === code ? { ...p, ...patch } : p)))
  }
  function patchLimits(code: string, patch: Partial<PlanLimitsView>) {
    setPlans((prev) =>
      prev.map((p) => (p.code === code ? { ...p, limits: { ...p.limits, ...patch } } : p)),
    )
  }
  function patchFeature(code: string, key: string, patch: Partial<FeatureEntitlement>) {
    setPlans((prev) =>
      prev.map((p) =>
        p.code !== code
          ? p
          : {
              ...p,
              limits: {
                ...p.limits,
                features: {
                  ...p.limits.features,
                  [key]: {
                    ...(p.limits.features?.[key] ?? { enabled: false, limit: null }),
                    ...patch,
                  },
                },
              },
            },
      ),
    )
  }
  function toggleModel(code: string, modelCode: string, on: boolean) {
    setPlans((prev) =>
      prev.map((p) =>
        p.code !== code
          ? p
          : {
              ...p,
              models: on
                ? p.models.includes(modelCode)
                  ? p.models
                  : [...p.models, modelCode]
                : p.models.filter((c) => c !== modelCode),
            },
      ),
    )
  }
  function toggleRestrictedModel(code: string, modelCode: string, on: boolean) {
    setPlans((prev) =>
      prev.map((p) =>
        p.code !== code
          ? p
          : {
              ...p,
              restrictedModels: on
                ? p.restrictedModels.includes(modelCode)
                  ? p.restrictedModels
                  : [...p.restrictedModels, modelCode]
                : p.restrictedModels.filter((c) => c !== modelCode),
            },
      ),
    )
  }
  async function openPlanPreview(plan: PlanAdminView) {
    setPreviewOpen(true)
    setPreviewLoading(true)
    setPreviewError('')
    setPreviewData(null)
    try {
      const billingOptionsPayload = plan.billingOptions.map((opt) => ({
        interval: opt.interval,
        priceCents: opt.interval === 'monthly' ? plan.priceCents : opt.priceCents,
        enabled: opt.interval === 'monthly' && plan.priceCents <= 0 ? false : opt.enabled,
      }))
      const res = await apiFetch('/admin/plans/preview', {
        method: 'POST',
        body: JSON.stringify({
          code: plan.code,
          name: plan.name,
          description: plan.description ?? '',
          tier: Number.isFinite(plan.tier) ? plan.tier : undefined,
          isTeamPlan: plan.isTeamPlan,
          visibility: plan.visibility,
          availability: plan.availability,
          planKind: plan.planKind,
          stackGroup: plan.planKind === 'addon' ? plan.stackGroup : null,
          inheritLowerTier:
            plan.planKind === 'addon' || plan.visibility === 'private'
              ? false
              : plan.inheritLowerTier,
          strictModelSelection: plan.planKind === 'addon' ? true : plan.strictModelSelection,
          bypassIdentityVerification: plan.bypassIdentityVerification,
          priceCents: plan.priceCents,
          creditsPerPeriod: plan.limits.creditsPerPeriod ?? null,
          creditsPerWeek: plan.limits.creditsPerWeek ?? null,
          creditsPer5hPercent: plan.limits.creditsPer5hPercent ?? null,
          maxDailyTurns: plan.limits.maxDailyTurns ?? null,
          topUpEnabled: plan.limits.topUpEnabled ?? false,
          features: plan.limits.features ?? {},
          contactSales: plan.contactSales,
          modelCodes: plan.models,
          restrictedModelCodes: plan.restrictedModels,
          ...(plan.strictModelSelection ? { modalityModels: plan.modalityModels } : {}),
          ...(!plan.contactSales && !plan.isSystem && billingOptionsPayload.length > 0
            ? { billingOptions: billingOptionsPayload }
            : {}),
        }),
      })
      if (!res.ok) {
        setPreviewError(await errorText(res))
        return
      }
      setPreviewData((await res.json()) as AdminPlanPreview)
    } catch (e) {
      setPreviewError(e instanceof Error ? e.message : String(e))
    } finally {
      setPreviewLoading(false)
    }
  }
  function patchSettings(patch: Partial<AppSettings>) {
    setSettings((prev) => (prev ? { ...prev, ...patch } : prev))
  }
  function patchBenefit(code: string, index: number, patch: Partial<PlanBenefitView>) {
    setPlans((prev) =>
      prev.map((p) =>
        p.code !== code
          ? p
          : {
              ...p,
              benefits: planBenefits(p.benefits).map((b, i) => (i === index ? { ...b, ...patch } : b)),
            },
      ),
    )
  }
  function addBenefit(code: string) {
    setPlans((prev) =>
      prev.map((p) =>
        p.code !== code
          ? p
          : { ...p, benefits: [...planBenefits(p.benefits), { text: '', included: true }] },
      ),
    )
  }
  function removeBenefit(code: string, index: number) {
    setPlans((prev) =>
      prev.map((p) =>
        p.code !== code
          ? p
          : { ...p, benefits: planBenefits(p.benefits).filter((_, i) => i !== index) },
      ),
    )
  }
  function moveBenefit(code: string, index: number, dir: -1 | 1) {
    setPlans((prev) =>
      prev.map((p) => {
        if (p.code !== code) return p
        const list = planBenefits(p.benefits)
        const target = index + dir
        if (target < 0 || target >= list.length) return p
        ;[list[index], list[target]] = [list[target], list[index]]
        return { ...p, benefits: list }
      }),
    )
  }

  /** Swap tier numbers between adjacent live public non-system plans in the same audience (personal or team). */
  function movePublicPlan(code: string, dir: -1 | 1) {
    setPlans((prev) => {
      const current = prev.find((p) => p.code === code)
      if (!current || current.contactSales || current.isSystem) return prev
      const reorderable = prev
        .filter(
          (p) =>
            p.visibility === 'public' &&
            p.availability !== 'retired' &&
            !p.isSystem &&
            !p.contactSales &&
            p.isTeamPlan === current.isTeamPlan,
        )
        .sort(comparePlans)
      const idx = reorderable.findIndex((p) => p.code === code)
      const targetIdx = idx + dir
      if (idx < 0 || targetIdx < 0 || targetIdx >= reorderable.length) return prev
      const a = reorderable[idx]
      const b = reorderable[targetIdx]
      const next = prev.map((p) => {
        if (p.code === a.code) return { ...p, tier: b.tier }
        if (p.code === b.code) return { ...p, tier: a.tier }
        return p
      })
      next.sort(comparePlans)
      return next
    })
    setOrderDirty(true)
  }

  async function saveOrder() {
    setSavingOrder(true)
    setMsg((m) => ({ ...m, __order: '' }))
    try {
      const tiers = plans
        .filter((p) => p.visibility === 'public' && p.availability !== 'retired' && !p.isSystem)
        .map((p) => ({ code: p.code, tier: p.tier }))
      const res = await apiFetch('/admin/plans/reorder', {
        method: 'POST',
        body: JSON.stringify({ tiers }),
      })
      if (!res.ok) {
        const detail = await errorText(res)
        setMsg((m) => ({ ...m, __order: `Error: ${detail}` }))
        return
      }
      setMsg((m) => ({ ...m, __order: 'Tier order saved.' }))
      await reload('plans')
    } catch (e) {
      setMsg((m) => ({
        ...m,
        __order: `Error: ${e instanceof Error ? e.message : String(e)}`,
      }))
    } finally {
      setSavingOrder(false)
    }
  }

  async function savePlan(plan: PlanAdminView) {
    setSavingCode(plan.code)
    setMsg((m) => ({ ...m, [plan.code]: '' }))
    try {
      const billingOptionsPayload = plan.billingOptions.map((opt) => ({
        interval: opt.interval,
        priceCents: opt.interval === 'monthly' ? plan.priceCents : opt.priceCents,
        enabled:
          opt.interval === 'monthly' && plan.priceCents <= 0 ? false : opt.enabled,
      }))
      const body: Record<string, unknown> = {
        name: plan.name,
        priceCents: plan.priceCents,
        cardTaxBps: plan.cardTaxBps ?? 0,
        availability: plan.availability,
        visibility: plan.visibility,
        planKind: plan.planKind,
        stackGroup: plan.planKind === 'addon' ? (plan.stackGroup?.trim() || null) : null,
        strictModelSelection: plan.planKind === 'addon' ? true : plan.strictModelSelection,
        bypassIdentityVerification: plan.bypassIdentityVerification,
        restrictedModelCodes: plan.restrictedModels,
        inheritLowerTier:
          plan.planKind === 'addon' || plan.visibility === 'private'
            ? false
            : plan.inheritLowerTier,
        admissionPriority: plan.admissionPriority || null,
        admission: plan.limits.admission
          ? {
              requestsPerMinute: plan.limits.admission.requestsPerMinute ?? null,
              maxConcurrentRequests: plan.limits.admission.maxConcurrentRequests ?? null,
            }
          : undefined,
        maxDailyTurns: plan.limits.maxDailyTurns ?? null,
        creditsPerPeriod: plan.limits.creditsPerPeriod ?? null,
        creditsPerWeek: plan.limits.creditsPerWeek ?? null,
        creditsPer5hPercent: plan.limits.creditsPer5hPercent ?? null,
        topUpEnabled: plan.limits.topUpEnabled ?? false,
        features: plan.limits.features ?? {},
        description: plan.description ?? undefined,
        benefits: planBenefits(plan.benefits),
        isFeatured: plan.isFeatured,
        badgeText: plan.badgeText?.trim() ? plan.badgeText.trim() : null,
        displayDiscountPercent: plan.displayDiscountPercent,
        contactSales: plan.contactSales,
        ctaLabel: plan.ctaLabel?.trim() ? plan.ctaLabel.trim() : null,
        ctaUrl: plan.ctaUrl?.trim() ? plan.ctaUrl.trim() : null,
        ...(!plan.contactSales && !plan.isSystem && billingOptionsPayload.length > 0
          ? { billingOptions: billingOptionsPayload }
          : {}),
      }
      if (plan.isTeamPlan) body.seatCredits = plan.seatCredits ?? 0

      const res = await apiFetch(`/admin/plans/${plan.code}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const detail = await errorText(res)
        setMsg((m) => ({ ...m, [plan.code]: `Error: ${detail}` }))
        return
      }
      // If the admin just enabled `inheritLowerTier`, the backend materialized
      // lower-tier hosted chat models onto the returned plan. Union them with
      // `plan.models` before calling `PUT /models` so newly inherited models
      // are never stripped (which would 400).
      const savedPlan = (await res.json().catch(() => null)) as { models?: string[] } | null
      const modelCodesToSave =
        plan.inheritLowerTier && Array.isArray(savedPlan?.models)
          ? [...new Set([...plan.models, ...savedPlan.models])]
          : plan.models
      const access = await apiFetch(`/admin/plans/${plan.code}/models`, {
        method: 'PUT',
        body: JSON.stringify({ modelCodes: modelCodesToSave }),
      })
      if (!access.ok) {
        const detail = await errorText(access)
        setMsg((m) => ({
          ...m,
          [plan.code]: `Plan saved, but model access failed: ${detail}`,
        }))
        await reload('plans')
        return
      }
      setMsg((m) => ({ ...m, [plan.code]: 'Saved successfully.' }))
      await reload('plans')
    } catch (e) {
      setMsg((m) => ({
        ...m,
        [plan.code]: `Error: ${e instanceof Error ? e.message : String(e)}`,
      }))
    } finally {
      setSavingCode(null)
    }
  }

  async function deletePlan(plan: PlanAdminView) {
    setDeleting(true)
    setMsg((m) => ({ ...m, [plan.code]: '' }))
    try {
      const res = await apiFetch(`/admin/plans/${plan.code}`, { method: 'DELETE' })
      if (!res.ok) {
        const detail = await errorText(res)
        setMsg((m) => ({ ...m, [plan.code]: `Error: ${detail}` }))
        return
      }
      setConfirmDeleteCode(null)
      await reload('plans')
    } catch (e) {
      setMsg((m) => ({
        ...m,
        [plan.code]: `Error: ${e instanceof Error ? e.message : String(e)}`,
      }))
    } finally {
      setDeleting(false)
    }
  }

  async function saveSettings() {
    if (!settings) return
    setMsg((m) => ({ ...m, __settings: '' }))
    const res = await apiFetch('/admin/credit-settings', {
      method: 'PATCH',
      body: JSON.stringify({
        baselineCreditsPer1M: settings.baselineCreditsPer1M,
        creditsPerDollar: settings.creditsPerDollar,
        minTopupCents: settings.minTopupCents,
        cardTopupTaxBps: settings.cardTopupTaxBps ?? 0,
        maxConcurrentStreams: settings.maxConcurrentStreams,
        maxTokensPerRequest: settings.maxTokensPerRequest,
        maxRequestsPer5h: settings.maxRequestsPer5h,
        baselineModelCode: settings.baselineModelCode ?? undefined,
        assumedInputRatio: settings.assumedInputRatio,
        assumedUsagePercent: settings.assumedUsagePercent,
        infraCostCentsPerUser: settings.infraCostCentsPerUser,
        maxAdminCreditGrant: settings.maxAdminCreditGrant,
        paygDescription: settings.paygDescription ?? undefined,
        addonDescription: settings.addonDescription ?? undefined,
        providerErrorDefault: settings.providerErrorDefault ?? undefined,
        addonPlansEnabled: settings.addonPlansEnabled ?? false,
      }),
    })
    const detail = res.ok ? '' : await errorText(res)
    setMsg((m) => ({ ...m, __settings: res.ok ? 'Saved successfully.' : `Error: ${detail}` }))
    if (res.ok) await reload('plans')
  }

  async function enableAddonPlansNow() {
    setEnablingAddons(true)
    setMsg((m) => ({ ...m, __addonFlag: '' }))
    try {
      const res = await apiFetch('/admin/credit-settings', {
        method: 'PATCH',
        body: JSON.stringify({ addonPlansEnabled: true }),
      })
      if (!res.ok) {
        const detail = await errorText(res)
        setMsg((m) => ({ ...m, __addonFlag: `Error: ${detail}` }))
        return
      }
      setMsg((m) => ({
        ...m,
        __addonFlag: 'Add-on plans are now ENABLED on /plans, /, and /dashboard/plan.',
      }))
      await reload('plans')
    } catch (e) {
      setMsg((m) => ({
        ...m,
        __addonFlag: `Error: ${e instanceof Error ? e.message : String(e)}`,
      }))
    } finally {
      setEnablingAddons(false)
    }
  }

  const filteredPlans = useMemo(() => {
    return plans.filter((p) => {
      if (railFilter === 'public') {
        return p.visibility === 'public' && p.availability !== 'retired' && p.planKind !== 'addon'
      }
      if (railFilter === 'addon') return p.planKind === 'addon' && p.availability !== 'retired'
      if (railFilter === 'private') return p.visibility === 'private' && p.availability !== 'retired'
      if (railFilter === 'retired') return p.availability === 'retired'
      return true
    })
  }, [plans, railFilter])

  const reorderableByAudience = useMemo(() => {
    const eligible = plans
      .filter(
        (p) =>
          p.visibility === 'public' &&
          p.planKind === 'base' &&
          p.availability !== 'retired' &&
          !p.isSystem &&
          !p.contactSales,
      )
      .sort(comparePlans)
    return {
      personal: eligible.filter((p) => !p.isTeamPlan).map((p) => p.code),
      team: eligible.filter((p) => p.isTeamPlan).map((p) => p.code),
    }
  }, [plans])

  if (!loaded || !settings) return <CardSkeleton rows={6} />

  const numInput = (key: keyof AppSettings, min = 0) => (
    <input
      type="number"
      min={min}
      disabled={!canEditPlans}
      className="admin-input w-full font-mono text-xs disabled:opacity-60"
      value={settings[key] as number}
      onChange={(e) =>
        patchSettings({ [key]: Math.max(min, Math.round(Number(e.target.value))) } as Partial<AppSettings>)
      }
    />
  )

  const tokensPerCredit =
    settings.baselineCreditsPer1M > 0 ? Math.round(1_000_000 / settings.baselineCreditsPer1M) : 0
  const topupEnabled = settings.creditsPerDollar > 0
  const minCredits = topupEnabled
    ? Math.ceil((settings.minTopupCents / 100) * settings.creditsPerDollar)
    : 0

  const subagentTiers = (() => {
    const result: Record<string, string> = {}
    for (const m of models) {
      if (!m.enabled) continue
      for (const tier of m.subagentTiers ?? []) {
        if (!result[tier]) result[tier] = m.code
      }
    }
    return result
  })()

  const selected =
    plans.find((p) => p.code === selectedCode) ?? filteredPlans[0] ?? plans[0] ?? null
  const selectedBenefits = selected ? planBenefits(selected.benefits) : []
  const sessionWindowCredits = (() => {
    if (!selected) return null
    const week = selected.limits.creditsPerWeek
    const pct = selected.limits.creditsPer5hPercent
    if (week == null || pct == null || week <= 0 || pct <= 0) return null
    const derived = Math.floor((week * pct) / 100)
    return derived > 0 ? derived : null
  })()

  const canHardDelete =
    selected != null && !selected.isSystem && selected.usageCounts.totalReferences === 0
  const liveAddonCount = plans.filter(
    (p) => p.planKind === 'addon' && p.availability !== 'retired',
  ).length

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <SectionHeader
          title="Plans & Credits"
          subtitle="Dynamic subscription catalog for public tiers, team pools, multi-cycle billing, and private custom plans."
        />
        {canEditPlans && (
          <button
            type="button"
            onClick={() => setModalMode({ open: true, cloneFrom: null })}
            className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4"
          >
            <Plus className="w-4 h-4" />
            <span>New Plan</span>
          </button>
        )}
      </div>

      {!addonPlansEnabled && liveAddonCount > 0 && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 text-xs font-mono text-amber-100">
            <div className="font-semibold text-amber-200">
              Add-on plans are currently HIDDEN from customers ({liveAddonCount} active add-on{liveAddonCount === 1 ? '' : 's'} configured)
            </div>
            <div className="text-amber-200/85">
              {addonPlansFlag?.envOverride === 'false'
                ? 'Environment kill-switch ADDON_PLANS_ENABLED=false is forcing Add-on plans OFF. Remove or set it to true on the backend to publish Add-on plans.'
                : 'The Add-on feature flag is OFF in app settings, so Add-on plans will not appear on /plans, /, or /dashboard/plan until enabled.'}
            </div>
            {msg.__addonFlag && (
              <div className={msg.__addonFlag.startsWith('Error') ? 'text-rose-300' : 'text-emerald-300'}>
                {msg.__addonFlag}
              </div>
            )}
          </div>
          {canEditPlans && addonPlansFlag?.envOverride !== 'false' && (
            <button
              type="button"
              disabled={enablingAddons}
              onClick={() => void enableAddonPlansNow()}
              className="btn-primary text-xs py-2 px-4 whitespace-nowrap"
            >
              {enablingAddons ? 'Enabling…' : 'Enable Add-on Plans Now'}
            </button>
          )}
        </div>
      )}

      {addonPlansEnabled && msg.__addonFlag && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-mono text-emerald-300">
          {msg.__addonFlag}
        </div>
      )}

      {/* 1. DYNAMIC PLAN CATALOG */}
      <div className="grid grid-cols-1 lg:grid-cols-[310px_minmax(0,1fr)] gap-6 items-start">
        <aside className="space-y-2 lg:sticky lg:top-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--muted)]">
              Plans ({filteredPlans.length})
            </span>
            {canEditPlans && orderDirty && (
              <button
                type="button"
                disabled={savingOrder}
                onClick={() => void saveOrder()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30"
              >
                <Save className="w-3 h-3" />
                <span>{savingOrder ? 'Saving…' : 'Save Order'}</span>
              </button>
            )}
          </div>

          {/* Rail visibility/status filter */}
          <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
            {(
              [
                ['all', 'All'],
                ['public', 'Base'],
                ['addon', 'Add-on'],
                ['private', 'Custom'],
                ['retired', 'Retired'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRailFilter(key)}
                className={`py-1 rounded-lg text-[11px] font-mono transition-colors ${
                  railFilter === key
                    ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {msg.__order && (
            <div
              className={`text-[11px] font-mono px-2.5 py-1 rounded-md border ${
                msg.__order.startsWith('Error')
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {msg.__order}
            </div>
          )}

          {filteredPlans.length === 0 && (
            <EmptyState>No plans match this filter.</EmptyState>
          )}

          <div className="space-y-1.5">
            {filteredPlans.map((plan) => {
              const active = plan.code === selected?.code
              const audienceOrder = plan.isTeamPlan
                ? reorderableByAudience.team
                : reorderableByAudience.personal
              const reorderIdx = audienceOrder.indexOf(plan.code)
              const canReorder = canEditPlans && reorderIdx >= 0 && audienceOrder.length > 1
              return (
                <div
                  key={plan.code}
                  className={`flex items-stretch gap-1 rounded-xl border transition-colors ${
                    active
                      ? 'bg-emerald-500/10 border-emerald-500/40 shadow-[0_0_12px_rgba(137,94,246,0.08)]'
                      : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCode(plan.code)
                      setConfirmDeleteCode(null)
                    }}
                    className="flex-1 min-w-0 text-left px-3 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-sm font-semibold text-white truncate font-sans">
                        {plan.name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {plan.planKind === 'addon' && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-purple-500/20 text-purple-200 border border-purple-500/35">
                            Add-on
                          </span>
                        )}
                        {plan.visibility === 'private' && (
                          <Badge tone="warn">Custom</Badge>
                        )}
                        {plan.planKind !== 'addon' && (
                          <Badge tone={plan.isTeamPlan ? 'info' : 'default'}>
                            {plan.isTeamPlan ? 'Team' : 'Personal'}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1 font-mono text-[11px] text-slate-400">
                      <span>
                        {plan.contactSales ? 'Contact sales' : `${usd(plan.priceCents)}/mo`}
                      </span>
                      <span className="text-slate-500 truncate">
                        {Number.isFinite(plan.tier) ? `T${plan.tier} · ${plan.code}` : plan.code}
                      </span>
                    </div>
                    {plan.availability === 'retired' && (
                      <div className="text-[10px] font-mono text-rose-400 mt-0.5">Retired</div>
                    )}
                  </button>

                  {canReorder && (
                    <div className="flex flex-col justify-center pr-1.5 gap-0.5">
                      <button
                        type="button"
                        disabled={reorderIdx === 0}
                        onClick={() => movePublicPlan(plan.code, -1)}
                        className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-25"
                        title="Move tier up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={reorderIdx === audienceOrder.length - 1}
                        onClick={() => movePublicPlan(plan.code, 1)}
                        className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 disabled:opacity-25"
                        title="Move tier down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </aside>

        <div className="min-w-0">
          {!selected ? (
            <EmptyState>Select a plan to edit.</EmptyState>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-6 relative overflow-hidden shadow-sm">
              {/* Plan Header */}
              <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-white/[0.08]">
                <div className="flex items-center gap-3.5 flex-wrap">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-emerald-500/10 text-[var(--green)] border border-emerald-500/30 font-mono">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-xl font-bold text-white font-sans tracking-tight m-0">
                        {selected.name}
                      </h3>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-slate-300">
                        {selected.code}
                      </span>
                      {selected.isSystem && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30">
                          <Shield className="w-3 h-3" />
                          <span>System</span>
                        </span>
                      )}
                      {selected.visibility === 'private' && (
                        <Badge tone="warn">Private Custom</Badge>
                      )}
                      {selected.planKind === 'addon' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-200 border border-purple-500/35">
                          Stackable Add-on · {selected.slotKey}
                        </span>
                      ) : (
                        <Badge tone={selected.isTeamPlan ? 'info' : 'default'}>
                          {selected.isTeamPlan ? 'Team tier' : 'Base tier'}
                        </Badge>
                      )}
                      {Number.isFinite(selected.tier) && (
                        <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-slate-400">
                          Tier {selected.tier}
                        </span>
                      )}
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border ${
                          selected.availability === 'active'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : selected.availability === 'retired'
                              ? 'bg-white/5 text-slate-400 border-white/10'
                              : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        <span>{selected.availability}</span>
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 font-mono mt-1">
                      {selected.contactSales ? 'Contact sales' : `${usd(selected.priceCents)}/month`} ·{' '}
                      {selected.limits.creditsPerPeriod
                        ? `${selected.limits.creditsPerPeriod.toLocaleString()} credits / 30d`
                        : selected.code === 'free'
                          ? 'No monthly credits'
                          : 'Unlimited quota'}
                      {' · '}
                      {selected.usageCounts.activeSubscriptions} active sub
                      {selected.usageCounts.activeSubscriptions === 1 ? '' : 's'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 ml-auto flex-wrap">
                  <button
                    type="button"
                    onClick={() => void openPlanPreview(selected)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono bg-sky-500/10 hover:bg-sky-500/20 text-sky-300 border border-sky-500/30 transition-colors"
                    title="Preview exact customer entitlements before saving or publishing"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </button>
                  {canEditPlans && (
                    <>
                    <button
                      type="button"
                      onClick={() => setModalMode({ open: true, cloneFrom: selected })}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                      title="Clone this plan into a new dynamic or custom plan"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Clone</span>
                    </button>

                    {!selected.isSystem && (
                      <button
                        type="button"
                        onClick={() =>
                          patchPlan(selected.code, {
                            availability:
                              selected.availability === 'retired' ? 'active' : 'retired',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                        title={
                          selected.availability === 'retired'
                            ? 'Restore plan to active (click Save Tier to apply)'
                            : 'Retire plan from new checkouts while keeping historical records'
                        }
                      >
                        <Archive className="w-3.5 h-3.5" />
                        <span>{selected.availability === 'retired' ? 'Unretire' : 'Retire'}</span>
                      </button>
                    )}

                    {!selected.isSystem && (
                      <button
                        type="button"
                        disabled={!canHardDelete}
                        onClick={() => setConfirmDeleteCode(selected.code)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-mono bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 transition-colors disabled:opacity-35 disabled:cursor-not-allowed"
                        title={
                          canHardDelete
                            ? 'Permanently delete this unused plan'
                            : `Cannot delete: ${selected.usageCounts.totalReferences} historical billing/subscription reference(s). Retire it instead.`
                        }
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}

                    <button
                      className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4"
                      disabled={savingCode === selected.code}
                      onClick={() => void savePlan(selected)}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{savingCode === selected.code ? 'Saving…' : 'Save Tier'}</span>
                    </button>
                    </>
                  )}
                </div>
              </div>

              {/* Inline delete confirmation bar */}
              {confirmDeleteCode === selected.code && canHardDelete && (
                <div className="flex items-center justify-between gap-3 flex-wrap p-3.5 rounded-xl border border-rose-500/35 bg-rose-500/10 text-xs">
                  <span className="text-rose-200">
                    Permanently delete <strong>{selected.name}</strong> ({selected.code})? This
                    removes it from the database and scrubs it from multi-plan model allowlists.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteCode(null)}
                      className="px-3 py-1.5 rounded-lg font-mono bg-white/10 text-slate-200 hover:bg-white/15"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => void deletePlan(selected)}
                      className="px-3 py-1.5 rounded-lg font-mono bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                    >
                      {deleting ? 'Deleting…' : 'Confirm Delete'}
                    </button>
                  </div>
                </div>
              )}

              {msg[selected.code] && (
                <div>
                  <span
                    className={`text-xs font-mono px-2.5 py-1 rounded-md border ${
                      msg[selected.code].startsWith('Error') || msg[selected.code].includes('failed')
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    }`}
                  >
                    {msg[selected.code]}
                  </span>
                </div>
              )}

              {/* Tier Configuration Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                <Field label="Display Name">
                  <input
                    className="admin-input w-full text-sm"
                    disabled={!canEditPlans}
                    value={selected.name}
                    onChange={(e) => patchPlan(selected.code, { name: e.target.value })}
                  />
                </Field>

                <Field label="Monthly Base Price ($)">
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    disabled={!canEditPlans}
                    className="admin-input w-full font-mono text-sm"
                    value={(selected.priceCents / 100).toString()}
                    onChange={(e) => {
                      const priceCents = Math.max(
                        0,
                        Math.round((Number(e.target.value) || 0) * 100),
                      )
                      patchPlan(selected.code, {
                        priceCents,
                        billingOptions: selected.billingOptions.map((o) =>
                          o.interval === 'monthly'
                            ? {
                                ...o,
                                priceCents,
                                ...(priceCents <= 0 ? { enabled: false } : {}),
                              }
                            : o,
                        ),
                      })
                    }}
                  />
                </Field>

                <Field label="Card tax (%) — Visa/Mastercard only">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.01}
                    disabled={!canEditPlans}
                    className="admin-input w-full font-mono text-sm"
                    value={((selected.cardTaxBps ?? 0) / 100).toString()}
                    onChange={(e) =>
                      patchPlan(selected.code, {
                        cardTaxBps: Math.min(
                          10000,
                          Math.max(0, Math.round((Number(e.target.value) || 0) * 100)),
                        ),
                      })
                    }
                  />
                </Field>

                <Field label="Availability">
                  <select
                    className="admin-select w-full text-sm"
                    disabled={!canEditPlans || selected.isSystem}
                    value={selected.availability}
                    onChange={(e) => patchPlan(selected.code, { availability: e.target.value })}
                  >
                    <option value="active">active (live in billing)</option>
                    <option value="coming_soon">coming_soon (hidden)</option>
                    <option value="retired">retired (no longer sold)</option>
                  </select>
                </Field>

                <Field label="Visibility">
                  <select
                    className="admin-select w-full text-sm"
                    disabled={!canEditPlans || selected.isSystem}
                    value={selected.visibility}
                    onChange={(e) => {
                      const vis: PlanVisibility =
                        e.target.value === 'private' ? 'private' : 'public'
                      patchPlan(selected.code, {
                        visibility: vis,
                        ...(vis === 'private' ? { inheritLowerTier: false } : {}),
                      })
                    }}
                  >
                    <option value="public">Public (visible on pricing page)</option>
                    <option value="private">Private Custom (assigned accounts only)</option>
                  </select>
                </Field>

                <Field label="Plan Role &amp; Slot">
                  <select
                    className="admin-select w-full text-sm"
                    disabled={
                      !canEditPlans ||
                      selected.isSystem ||
                      selected.isTeamPlan ||
                      selected.usageCounts.totalReferences > 0
                    }
                    title={
                      selected.usageCounts.totalReferences > 0
                        ? 'Slot identity is locked once subscriptions or payments reference this plan.'
                        : undefined
                    }
                    value={selected.planKind}
                    onChange={(e) => {
                      const nextKind: PlanKind = e.target.value === 'addon' ? 'addon' : 'base'
                      patchPlan(selected.code, {
                        planKind: nextKind,
                        ...(nextKind === 'addon'
                          ? { inheritLowerTier: false, strictModelSelection: true }
                          : { stackGroup: null }),
                      })
                    }}
                  >
                    <option value="base">Base Plan (single base slot)</option>
                    <option value="addon">Stackable Add-on (stacks alongside Base)</option>
                  </select>
                </Field>

                {selected.planKind === 'addon' && (
                  <Field label="Add-on Stack Group (optional)">
                    <input
                      className="admin-input w-full font-mono text-sm"
                      disabled={!canEditPlans || selected.usageCounts.totalReferences > 0}
                      placeholder="blank = self-slotted"
                      value={selected.stackGroup ?? ''}
                      onChange={(e) =>
                        patchPlan(selected.code, {
                          stackGroup: e.target.value.trim() ? e.target.value.trim().toLowerCase() : null,
                        })
                      }
                    />
                  </Field>
                )}

                <Field label="Ladder Inheritance">
                  <label className="flex items-center gap-2 cursor-pointer h-10 text-sm font-sans text-slate-200">
                    <input
                      type="checkbox"
                      disabled={
                        !canEditPlans ||
                        selected.isSystem ||
                        selected.visibility === 'private' ||
                        selected.planKind === 'addon'
                      }
                      className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                      checked={
                        selected.planKind === 'base' &&
                        selected.visibility === 'public' &&
                        selected.inheritLowerTier
                      }
                      onChange={(e) =>
                        patchPlan(selected.code, { inheritLowerTier: e.target.checked })
                      }
                    />
                    <span>Inherit from lower tier</span>
                  </label>
                </Field>

                <Field label="6-Catalog Selection Mode">
                  <label className="flex items-center gap-2 cursor-pointer h-10 text-sm font-sans text-slate-200">
                    <input
                      type="checkbox"
                      disabled={!canEditPlans || selected.planKind === 'addon'}
                      className="rounded border-white/20 text-emerald-500"
                      checked={selected.planKind === 'addon' ? true : selected.strictModelSelection}
                      onChange={(e) =>
                        patchPlan(selected.code, { strictModelSelection: e.target.checked })
                      }
                    />
                    <span>Strict explicit models (no All-Plans leak)</span>
                  </label>
                </Field>

                <Field label="Restricted Model ID Bypass (Default OFF)">
                  <label className="flex items-center gap-2 cursor-pointer h-10 text-sm font-sans text-amber-200">
                    <input
                      type="checkbox"
                      disabled={!canEditPlans}
                      className="rounded border-white/20 text-amber-500"
                      checked={selected.bypassIdentityVerification}
                      onChange={(e) =>
                        patchPlan(selected.code, {
                          bypassIdentityVerification: e.target.checked,
                        })
                      }
                    />
                    <span>Bypass ID card check for subscribers</span>
                  </label>
                </Field>

                <Field label="Request priority">
                  <select
                    className="admin-select w-full font-mono text-xs"
                    disabled={!canEditPlans}
                    value={selected.admissionPriority ?? ''}
                    onChange={(e) =>
                      patchPlan(selected.code, {
                        admissionPriority: e.target.value || null,
                      })
                    }
                  >
                    {PRIORITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="AI requests / minute">
                  <input
                    type="number"
                    min={1}
                    max={60000}
                    disabled={!canEditPlans}
                    className="admin-input w-full font-mono text-sm"
                    value={selected.limits.admission?.requestsPerMinute ?? ''}
                    placeholder="Tier default"
                    onChange={(e) =>
                      patchLimits(selected.code, {
                        admission: {
                          ...selected.limits.admission,
                          requestsPerMinute: e.target.value === '' ? null : Number(e.target.value),
                        },
                      })
                    }
                  />
                </Field>

                <Field label="Concurrent AI requests / user">
                  <input
                    type="number"
                    min={1}
                    max={256}
                    disabled={!canEditPlans}
                    className="admin-input w-full font-mono text-sm"
                    value={selected.limits.admission?.maxConcurrentRequests ?? ''}
                    placeholder="Tier default"
                    onChange={(e) =>
                      patchLimits(selected.code, {
                        admission: {
                          ...selected.limits.admission,
                          maxConcurrentRequests:
                            e.target.value === '' ? null : Number(e.target.value),
                        },
                      })
                    }
                  />
                </Field>

                <Field label="Max Daily Turns">
                  <input
                    type="number"
                    min={0}
                    placeholder="∞"
                    disabled={!canEditPlans}
                    className="admin-input w-full font-mono text-sm"
                    value={selected.limits.maxDailyTurns ?? ''}
                    onChange={(e) =>
                      patchLimits(selected.code, {
                        maxDailyTurns:
                          e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))),
                      })
                    }
                  />
                </Field>

                <Field label="Credits / 30 Days">
                  <input
                    type="number"
                    min={0}
                    disabled={!canEditPlans}
                    placeholder={selected.code === 'free' ? 'No monthly credits (—)' : 'Unlimited (—)'}
                    className="admin-input w-full font-mono text-sm"
                    value={selected.limits.creditsPerPeriod ?? ''}
                    onChange={(e) =>
                      patchLimits(selected.code, {
                        creditsPerPeriod:
                          e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))),
                      })
                    }
                  />
                  {selected.limits.creditsPerPeriod != null && tokensPerCredit > 0 && (
                    <div className="text-[11px] font-mono text-emerald-400 mt-1">
                      ≈ {(selected.limits.creditsPerPeriod * tokensPerCredit).toLocaleString()} baseline tokens
                    </div>
                  )}
                </Field>

                <Field label="Weekly Pacing Cap">
                  <input
                    type="number"
                    min={0}
                    disabled={!canEditPlans}
                    placeholder="Not paced (—)"
                    className="admin-input w-full font-mono text-sm"
                    value={selected.limits.creditsPerWeek ?? ''}
                    onChange={(e) =>
                      patchLimits(selected.code, {
                        creditsPerWeek:
                          e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))),
                      })
                    }
                  />
                  <div className="text-[11px] font-mono text-[var(--muted)] mt-1">
                    Credits granted each 7-day week in weekly mode. Empty = no weekly window.
                  </div>
                </Field>

                <Field label="Session Window (% of week)">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    disabled={!canEditPlans}
                    placeholder="Not paced (—)"
                    className="admin-input w-full font-mono text-sm"
                    value={selected.limits.creditsPer5hPercent ?? ''}
                    onChange={(e) =>
                      patchLimits(selected.code, {
                        creditsPer5hPercent:
                          e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))),
                      })
                    }
                  />
                  <div className="text-[11px] font-mono text-[var(--muted)] mt-1">
                    {sessionWindowCredits != null && selected.limits.creditsPerWeek != null
                      ? `≈ ${sessionWindowCredits.toLocaleString()} of ${selected.limits.creditsPerWeek.toLocaleString()} credits per window`
                      : 'Empty = no session window.'}
                  </div>
                </Field>

                <Field label="Top-Up Purchases">
                  <label className="flex items-center gap-2 cursor-pointer h-10 text-sm font-sans text-slate-200">
                    <input
                      type="checkbox"
                      disabled={!canEditPlans}
                      className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                      checked={selected.limits.topUpEnabled ?? false}
                      onChange={(e) => patchLimits(selected.code, { topUpEnabled: e.target.checked })}
                    />
                    <span>Can purchase credits</span>
                  </label>
                </Field>

                {selected.isTeamPlan && (
                  <Field label="Seat Credits (0 = split evenly)">
                    <input
                      type="number"
                      min={0}
                      disabled={!canEditPlans}
                      className="admin-input w-full font-mono text-sm"
                      value={selected.seatCredits ?? 0}
                      onChange={(e) =>
                        patchPlan(selected.code, {
                          seatCredits: Math.max(0, Math.round(Number(e.target.value)) || 0),
                        })
                      }
                    />
                    <div className="text-[11px] font-mono text-[var(--muted)] mt-1">
                      Empty/0 → shared pool splits evenly across seats.
                    </div>
                  </Field>
                )}
              </div>

              {/* Private Custom Plan Assignments */}
              {(selected.visibility === 'private' ||
                selected.assignedUsers.length > 0 ||
                selected.assignedOrganizations.length > 0) && (
                <PlanAssignmentsPanel
                  key={selected.code}
                  plan={selected}
                  canEdit={canEditPlans}
                  apiFetch={apiFetch}
                  onUpdated={() => reload('plans', selected.code)}
                />
              )}

              {/* Multi-cycle Billing Matrix */}
              {!selected.contactSales && !selected.isSystem && (
                <BillingOptionsEditor
                  monthlyPriceCents={selected.priceCents}
                  options={selected.billingOptions}
                  disabled={!canEditPlans}
                  onChangeMonthlyCents={(cents) =>
                    patchPlan(selected.code, { priceCents: cents })
                  }
                  onChangeOptions={(next: PlanBillingOption[]) =>
                    patchPlan(selected.code, { billingOptions: next })
                  }
                />
              )}

              {/* Public Pricing Page & Presentation */}
              <div>
                <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200 mb-3">
                  <Globe className="w-4 h-4 text-emerald-400" />
                  <span>Pricing Page Presentation &amp; Copy</span>
                </div>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    <Field label="Card Highlight">
                      <label className="flex items-center gap-2 cursor-pointer h-10 text-sm font-sans text-slate-200">
                        <input
                          type="checkbox"
                          disabled={!canEditPlans}
                          className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                          checked={selected.isFeatured}
                          onChange={(e) =>
                            patchPlan(selected.code, { isFeatured: e.target.checked })
                          }
                        />
                        <span>Featured card (inverted highlight)</span>
                      </label>
                    </Field>

                    <Field label="Badge Text (optional)">
                      <input
                        className="admin-input w-full text-sm"
                        disabled={!canEditPlans}
                        maxLength={40}
                        placeholder="e.g. Most popular"
                        value={selected.badgeText ?? ''}
                        onChange={(e) =>
                          patchPlan(selected.code, { badgeText: e.target.value || null })
                        }
                      />
                    </Field>

                    <Field label="Display Discount % (optional)">
                      <input
                        type="number"
                        min={0}
                        max={95}
                        disabled={!canEditPlans}
                        placeholder="None (—)"
                        className="admin-input w-full font-mono text-sm"
                        value={selected.displayDiscountPercent ?? ''}
                        onChange={(e) =>
                          patchPlan(selected.code, {
                            displayDiscountPercent:
                              e.target.value === ''
                                ? null
                                : Math.min(95, Math.max(0, Math.round(Number(e.target.value)))),
                          })
                        }
                      />
                    </Field>

                    <Field label="Sales-Led Mode">
                      <label className="flex items-center gap-2 cursor-pointer h-10 text-sm font-sans text-slate-200">
                        <input
                          type="checkbox"
                          disabled={!canEditPlans || selected.isSystem}
                          className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                          checked={selected.contactSales}
                          onChange={(e) =>
                            patchPlan(selected.code, { contactSales: e.target.checked })
                          }
                        />
                        <span>Contact sales (no self-serve checkout)</span>
                      </label>
                    </Field>

                    <Field label="Custom CTA Label (optional)">
                      <input
                        className="admin-input w-full text-sm"
                        disabled={!canEditPlans}
                        maxLength={48}
                        placeholder="Default CTA"
                        value={selected.ctaLabel ?? ''}
                        onChange={(e) =>
                          patchPlan(selected.code, { ctaLabel: e.target.value || null })
                        }
                      />
                    </Field>

                    <Field label="Custom CTA URL (optional)">
                      <input
                        className="admin-input w-full font-mono text-xs"
                        disabled={!canEditPlans}
                        maxLength={255}
                        placeholder="https://..., mailto:..., or /path"
                        value={selected.ctaUrl ?? ''}
                        onChange={(e) =>
                          patchPlan(selected.code, { ctaUrl: e.target.value || null })
                        }
                      />
                    </Field>
                  </div>

                  <Field label="Description">
                    <textarea
                      className="admin-input font-sans text-sm w-full min-h-16 resize-y"
                      disabled={!canEditPlans}
                      placeholder="Short marketing line shown under the plan name"
                      maxLength={500}
                      value={selected.description ?? ''}
                      onChange={(e) => patchPlan(selected.code, { description: e.target.value })}
                    />
                    <div className="text-[10px] text-slate-500 text-right mt-0.5 font-mono">
                      {(selected.description ?? '').length}/500
                    </div>
                  </Field>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="admin-field-label">Benefits</span>
                      {canEditPlans && (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 hover:text-emerald-300 transition-colors"
                          onClick={() => addBenefit(selected.code)}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add benefit</span>
                        </button>
                      )}
                    </div>

                    {selectedBenefits.length === 0 ? (
                      <div className="text-[11px] font-mono text-slate-500">
                        No benefits — the public page falls back to its default list.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {selectedBenefits.map((b, i, arr) => (
                          <div key={i} className="flex items-center gap-2">
                            <label
                              className="flex items-center gap-2 cursor-pointer flex-shrink-0"
                              title={b.included ? 'Shown as included' : 'Shown as excluded'}
                            >
                              <input
                                type="checkbox"
                                disabled={!canEditPlans}
                                className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                                checked={b.included}
                                onChange={(e) =>
                                  patchBenefit(selected.code, i, { included: e.target.checked })
                                }
                              />
                            </label>
                            <input
                              className="admin-input font-sans text-sm flex-1 min-w-0"
                              disabled={!canEditPlans}
                              placeholder="Benefit text"
                              maxLength={191}
                              value={b.text}
                              onChange={(e) =>
                                patchBenefit(selected.code, i, { text: e.target.value })
                              }
                            />
                            {canEditPlans && (
                              <>
                                <button
                                  type="button"
                                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                  disabled={i === 0}
                                  onClick={() => moveBenefit(selected.code, i, -1)}
                                  title="Move up"
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                                  disabled={i === arr.length - 1}
                                  onClick={() => moveBenefit(selected.code, i, 1)}
                                  title="Move down"
                                >
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors"
                                  onClick={() => removeBenefit(selected.code, i)}
                                  title="Remove benefit"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Features Entitlements */}
              <div>
                <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200 mb-3">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>Feature Entitlements</span>
                </div>
                <p className="text-[11px] font-mono text-slate-400 leading-snug mb-3">
                  {selected.inheritLowerTier && selected.visibility === 'public'
                    ? 'Inheritance is ON: this tier inherits features enabled on lower ladder tiers. Inherited toggles are locked.'
                    : 'Standalone mode: every feature toggle on this plan can be customized independently.'}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {catalog.map((feat) => {
                    const ent = selected.limits.features?.[feat.key] ?? {
                      enabled: false,
                      limit: null,
                    }
                    const inheritedCode =
                      selected.inheritLowerTier && selected.visibility === 'public'
                        ? selected.inheritedFrom[feat.key] ?? null
                        : null
                    const inheritedPlan = inheritedCode
                      ? plans.find((p) => p.code === inheritedCode)
                      : undefined
                    const locked = Boolean(inheritedCode)
                    return (
                      <div
                        key={feat.key}
                        className={`p-3.5 rounded-xl border border-white/10 bg-black/40 transition-colors flex items-center justify-between gap-3 ${
                          locked ? 'opacity-75' : 'hover:bg-black/60'
                        }`}
                      >
                        <label
                          className={`flex items-center gap-2.5 min-w-0 flex-1 ${
                            locked ? 'cursor-not-allowed' : 'cursor-pointer'
                          }`}
                          title={
                            locked
                              ? `Inherited from ${inheritedPlan?.name ?? inheritedCode}`
                              : feat.description
                          }
                        >
                          <input
                            type="checkbox"
                            className="rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                            checked={locked ? true : ent.enabled}
                            disabled={!canEditPlans || locked}
                            onChange={(e) =>
                              patchFeature(selected.code, feat.key, {
                                enabled: e.target.checked,
                              })
                            }
                          />
                          <div className="truncate">
                            <div className="text-xs font-semibold text-slate-200 truncate">
                              {feat.label}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">{feat.key}</div>
                            {locked && (
                              <div className="inline-flex items-center gap-1 text-[10px] font-mono text-[#9b8cff] truncate">
                                <Lock className="w-2.5 h-2.5" />
                                <span>from {inheritedPlan?.name ?? inheritedCode}</span>
                              </div>
                            )}
                          </div>
                        </label>
                        {feat.supportsLimit && (
                          <div className="w-20 flex-shrink-0">
                            <input
                              type="number"
                              min={0}
                              placeholder="∞"
                              className="admin-input font-mono text-xs w-full py-1 text-center disabled:opacity-50"
                              value={ent.limit ?? ''}
                              disabled={!canEditPlans || locked}
                              onChange={(e) =>
                                patchFeature(selected.code, feat.key, {
                                  limit:
                                    e.target.value === ''
                                      ? null
                                      : Math.max(0, Math.round(Number(e.target.value))),
                                })
                              }
                              title="Quota limit (leave blank for unlimited)"
                            />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Multi-Modality Model Access Matrix */}
              <ModalityModelsPanel
                key={selected.code}
                plan={selected}
                plans={plans}
                chatModels={models}
                modalityCatalogs={modalityCatalogs}
                subagentTiers={subagentTiers}
                canEdit={canEditPlans}
                apiFetch={apiFetch}
                onToggleChatModel={(modelCode, on) => toggleModel(selected.code, modelCode, on)}
                onToggleRestrictedModel={(modelCode, on) =>
                  toggleRestrictedModel(selected.code, modelCode, on)
                }
                onModalitySaved={() => reload('plans', selected.code)}
              />
            </div>
          )}
        </div>
      </div>

      {/* 2. CREDIT TOP-UP PANEL */}
      <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-5 shadow-sm">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.08] flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-sky-500/10 text-sky-400 border border-sky-500/30 font-mono">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white font-sans tracking-tight m-0">
                Credit Top-Up Configuration
              </h3>
              <p className="text-xs text-slate-400 font-sans mt-0.5 m-0">
                Determines how much credit $1 buys when allowances run out. Set rate to 0 to disable top-ups globally.
              </p>
            </div>
          </div>
          {canEditPlans && (
            <button className="btn-primary text-xs py-2 px-4" onClick={saveSettings}>
              Save Top-Up Settings
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="Credits Per $1">
            {numInput('creditsPerDollar')}
            <div className="text-[11px] font-mono text-slate-400 mt-1">
              {topupEnabled
                ? `$1.00 = ${settings.creditsPerDollar.toLocaleString()} credits`
                : 'Top-up disabled'}
            </div>
          </Field>

          <Field label="Minimum Purchase ($)">
            <input
              type="number"
              min={0.01}
              step={0.01}
              disabled={!canEditPlans}
              className="admin-input w-full font-mono text-xs"
              value={(settings.minTopupCents / 100).toString()}
              onChange={(e) =>
                patchSettings({
                  minTopupCents: Math.max(1, Math.round(Number(e.target.value) * 100)),
                })
              }
            />
            <div className="text-[11px] font-mono text-slate-400 mt-1">
              {topupEnabled
                ? `Min order: ${usd(settings.minTopupCents)} (${minCredits.toLocaleString()} credits)`
                : '—'}
            </div>
          </Field>

          <Field label="Card top-up tax (%)">
            <input
              type="number"
              min={0}
              max={100}
              step={0.01}
              disabled={!canEditPlans}
              className="admin-input w-full font-mono text-xs"
              value={((settings.cardTopupTaxBps ?? 0) / 100).toString()}
              onChange={(e) =>
                patchSettings({
                  cardTopupTaxBps: Math.min(
                    10000,
                    Math.max(0, Math.round(Number(e.target.value) * 100)),
                  ),
                })
              }
            />
            <div className="text-[11px] font-mono text-slate-400 mt-1">
              Visa/Mastercard (Dodo) top-ups only. 0 = no tax.
            </div>
          </Field>

          <Field label="Token Equivalence ($1)">
            <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 text-xs font-mono text-slate-200">
              {topupEnabled && tokensPerCredit > 0 ? (
                <>
                  <div className="text-emerald-400 font-bold">
                    {(settings.creditsPerDollar * tokensPerCredit).toLocaleString()} tokens
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    at 1× baseline model multiplier
                  </div>
                </>
              ) : (
                '—'
              )}
            </div>
          </Field>

          <Field label="Max Admin Credit Grant">
            {numInput('maxAdminCreditGrant')}
            <div className="text-[11px] font-mono text-slate-400 mt-1">
              {settings.maxAdminCreditGrant > 0 ? (
                <span>Hard ceiling per manual operator adjustment</span>
              ) : (
                <span className="text-rose-400 font-semibold">
                  0 — Admin adjustments disabled
                </span>
              )}
            </div>
          </Field>
        </div>

        <Field label="Public PAYG Blurb">
          <textarea
            className="admin-input font-sans text-sm w-full min-h-16 resize-y"
            disabled={!canEditPlans}
            placeholder="Top up credits anytime — pay only for what you use."
            maxLength={500}
            value={settings.paygDescription ?? ''}
            onChange={(e) => patchSettings({ paygDescription: e.target.value })}
          />
          <div className="text-[11px] font-mono text-slate-400 mt-1">
            Shown on the public Pay As You Go section. Leave blank to use the default blurb.
          </div>
        </Field>

        <Field label="Public Add-on Plans Blurb">
          <textarea
            className="admin-input font-sans text-sm w-full min-h-16 resize-y"
            disabled={!canEditPlans}
            placeholder={DEFAULT_ADDON_SECTION_DESCRIPTION}
            maxLength={500}
            value={settings.addonDescription ?? ''}
            onChange={(e) => patchSettings({ addonDescription: e.target.value })}
          />
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-400 mt-1">
            <span>
              Shown on the public Add-on plans section on /plans, /, and /dashboard/plan. Leave blank to use the default blurb.
            </span>
            <span className="shrink-0 text-[10px] text-slate-500">
              {(settings.addonDescription ?? '').length}/500
            </span>
          </div>
        </Field>

        <Field label="Default Provider Error Message">
          <textarea
            className="admin-input font-sans text-sm w-full min-h-16 resize-y"
            disabled={!canEditPlans}
            placeholder="The model is under high volume right now. Please wait a moment or switch to a different model."
            maxLength={300}
            value={settings.providerErrorDefault ?? ''}
            onChange={(e) => patchSettings({ providerErrorDefault: e.target.value })}
          />
          <div className="text-[11px] font-mono text-slate-400 mt-1">
            Shown to customers when an AI provider fails and the model has no message of its own
            (also used for image, video, audio and OCR).
          </div>
        </Field>

        {msg.__settings && (
          <div>
            <span
              className={`text-xs font-mono px-2.5 py-1 rounded-md border ${
                msg.__settings.startsWith('Error')
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {msg.__settings}
            </span>
          </div>
        )}
      </div>

      {/* 3. GLOBAL LIMITS & PROJECTION PANEL */}
      <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-5 shadow-sm">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-purple-500/10 text-purple-400 border border-purple-500/30 font-mono">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white font-sans tracking-tight m-0">
                Global Gateway Limits &amp; Profit Projection
              </h3>
              <p className="text-xs text-slate-400 font-sans mt-0.5 m-0">
                Credit baseline conversion, concurrency caps, and real-time margin projections against current model pricing.
              </p>
            </div>
          </div>

          <button
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
            onClick={() => setShowGlobals((v) => !v)}
          >
            <span>{showGlobals ? 'Hide Settings' : 'Show Settings'}</span>
            {showGlobals ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {showGlobals && (
          <div className="space-y-6 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <Field label="Baseline credits / 1M">
                {numInput('baselineCreditsPer1M', 1)}
                <div className="text-[11px] font-mono text-slate-400 mt-1">
                  1 credit = {tokensPerCredit ? tokensPerCredit.toLocaleString() : '—'} tokens
                </div>
              </Field>

              <Field label="Baseline Model (= 1×)">
                <select
                  className="admin-select w-full text-xs font-mono"
                  disabled={!canEditPlans}
                  value={settings.baselineModelCode ?? ''}
                  onChange={(e) => patchSettings({ baselineModelCode: e.target.value || null })}
                >
                  <option value="">(cheapest active model)</option>
                  {models.map((m) => (
                    <option key={m.code} value={m.code}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Input Ratio (%)">
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={!canEditPlans}
                  className="admin-input w-full font-mono text-xs"
                  value={Math.round((settings.assumedInputRatio ?? 0.67) * 100)}
                  onChange={(e) =>
                    patchSettings({
                      assumedInputRatio: Math.min(1, Math.max(0, Number(e.target.value) / 100)),
                    })
                  }
                />
              </Field>

              <Field label="Assumed Usage (%)">
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={!canEditPlans}
                  className="admin-input w-full font-mono text-xs"
                  value={settings.assumedUsagePercent}
                  onChange={(e) =>
                    patchSettings({
                      assumedUsagePercent: Math.min(
                        100,
                        Math.max(0, Math.round(Number(e.target.value))),
                      ),
                    })
                  }
                />
              </Field>

              <Field label="Infra Cost / User ($/mo)">
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  disabled={!canEditPlans}
                  className="admin-input w-full font-mono text-xs"
                  value={(settings.infraCostCentsPerUser / 100).toString()}
                  onChange={(e) =>
                    patchSettings({
                      infraCostCentsPerUser: Math.max(
                        0,
                        Math.round(Number(e.target.value) * 100),
                      ),
                    })
                  }
                />
              </Field>
            </div>

            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 mb-3">
                Feature Rollout Controls
              </div>
              <label className="flex items-start gap-2.5 p-3.5 rounded-xl border border-purple-500/25 bg-purple-500/[0.06] cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canEditPlans}
                  className="mt-0.5 rounded border-white/20 text-purple-500"
                  checked={settings.addonPlansEnabled === true}
                  onChange={(e) => patchSettings({ addonPlansEnabled: e.target.checked })}
                />
                <div className="text-xs">
                  <div className="font-semibold text-purple-200">
                    Enable Stackable Add-on Plan Sales &amp; Assignments (Server Feature Flag)
                  </div>
                  <div className="font-mono text-[11px] text-slate-400 mt-0.5">
                    Effective state: <strong className="text-slate-200">{addonPlansEnabled ? 'ENABLED' : 'DISABLED'}</strong>
                    {' '}(DB toggle: {addonPlansFlag?.dbEnabled ?? settings.addonPlansEnabled ? 'ON' : 'OFF'}
                    {addonPlansFlag?.envOverride ? `, env ADDON_PLANS_ENABLED=${addonPlansFlag.envOverride}` : ', no env override'}).
                    Controls whether Add-on plans appear on /plans, /, and /dashboard/plan and can be purchased or assigned. Turning OFF acts as an instant kill-switch for new Add-on sales while keeping existing subscribers&apos; Base + Add-on billing running cleanly.
                  </div>
                  {addonPlansFlag?.envOverride && (
                    <div className="mt-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 font-mono text-[11px] text-amber-200">
                      {addonPlansFlag.envOverride === 'true'
                        ? 'Environment override active (ADDON_PLANS_ENABLED=true): Add-on sales are FORCED ON and toggling this DB switch OFF will NOT halt purchases until the environment variable is unset or set to false.'
                        : 'Environment kill-switch active (ADDON_PLANS_ENABLED=false): Add-on sales are FORCED OFF regardless of this DB toggle until the environment variable is unset.'}
                    </div>
                  )}
                </div>
              </label>
            </div>

            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 mb-3">
                Abuse &amp; Gateway Limits (0 = unlimited)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Field label="Max Concurrent Streams">{numInput('maxConcurrentStreams')}</Field>
                <Field label="Max Tokens / Request">{numInput('maxTokensPerRequest')}</Field>
                <Field label="Max Requests / 5 Hours">{numInput('maxRequestsPer5h')}</Field>
              </div>
            </div>

            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 mb-3">
                Profit Margin Projection by Subscription Plan
              </div>
              {!proj || proj.plans.length === 0 ? (
                <EmptyState>No plans configured for projection.</EmptyState>
              ) : (
                <div className="table-scroll au-stage au-table-wrap border border-white/10 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-black/50 border-b border-white/10 text-slate-400 font-mono uppercase tracking-wider">
                        <th className="py-2.5 px-3">Plan</th>
                        <th className="py-2.5 px-3">Monthly Price</th>
                        <th className="py-2.5 px-3">Credits/Mo</th>
                        <th className="py-2.5 px-3">Worst Cost</th>
                        <th className="py-2.5 px-3">Expected Cost</th>
                        <th className="py-2.5 px-3">Expected Margin</th>
                        <th className="py-2.5 px-3 text-right">Health</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-sans">
                      {proj.plans.map((p) => (
                        <tr key={p.code} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-2.5 px-3 font-semibold text-white">
                            {p.name}{' '}
                            <span className="font-mono text-slate-400 font-normal">
                              ({p.code})
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-200">
                            {usd(p.priceCents)}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-200">
                            {p.creditsPerPeriod?.toLocaleString() ?? '∞'}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-400">
                            {p.worstCaseMonthlyCostCents == null
                              ? '—'
                              : usd(p.worstCaseMonthlyCostCents)}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-400">
                            {p.expectedMonthlyCostCents == null
                              ? '—'
                              : usd(p.expectedMonthlyCostCents)}
                          </td>
                          <td
                            className={`py-2.5 px-3 font-mono font-bold ${
                              (p.marginCents ?? 0) < 0 ? 'text-rose-400' : 'text-emerald-400'
                            }`}
                          >
                            {p.marginCents == null ? '—' : usd(p.marginCents)}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            {p.marginNegative ? (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-rose-500/15 text-rose-400 border border-rose-500/30">
                                LOSS AT CAP
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                PROFITABLE
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {canEditPlans && (
              <div className="flex items-center gap-3 pt-3">
                <button className="btn-primary text-xs py-2 px-5" onClick={saveSettings}>
                  Save Global Limits &amp; Projections
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {modalMode.open && (
        <CreatePlanModal
          plans={plans}
          chatModels={models}
          initialCloneFrom={modalMode.cloneFrom}
          addonPlansEnabled={addonPlansEnabled}
          apiFetch={apiFetch}
          onClose={() => setModalMode({ open: false })}
          onCreated={(createdCode) => reload('plans', createdCode)}
        />
      )}

      {previewOpen && (
        <PlanPreviewModal
          preview={previewData}
          loading={previewLoading}
          error={previewError}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </div>
  )
}
