'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Badge,
  CardSkeleton,
  EmptyState,
  Field,
  Panel,
  SectionHeader,
  TableScroll,
  errorText,
  usd,
} from '@/components/admin/ui'
import { notifyGatewayConfigChanged, type ConfigChangeReason } from '@/lib/gatewayNotify'
import { useAdmin } from '../../AdminProvider'
import {
  AppSettings,
  CreditProjection,
  FeatureCatalogItem,
  FeatureEntitlement,
  PlanAdminView,
  PlanBenefitView,
  PlanModelOption,
  PlansResponse,
} from '../../types'
import {
  CreditCard,
  Sparkles,
  ShieldCheck,
  Layers,
  Settings2,
  ChevronDown,
  ChevronUp,
  Check,
  Plus,
  AlertTriangle,
  TrendingUp,
  Coins,
  DollarSign,
  Activity,
  Zap,
  CheckCircle2,
  Info,
  Globe,
  Trash2,
} from 'lucide-react'

export default function PlansAndCreditsPage() {
  const { apiFetch, token } = useAdmin()
  const [catalog, setCatalog] = useState<FeatureCatalogItem[]>([])
  const [models, setModels] = useState<PlanModelOption[]>([])
  const [plans, setPlans] = useState<PlanAdminView[]>([])
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [proj, setProj] = useState<CreditProjection | null>(null)
  const [msg, setMsg] = useState<Record<string, string>>({})
  const [savingCode, setSavingCode] = useState<string | null>(null)
  const [showGlobals, setShowGlobals] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const reload = useCallback(async (reason: ConfigChangeReason = 'manual') => {
    await notifyGatewayConfigChanged(token, reason)

    const [pr, sr, cp] = await Promise.all([
      apiFetch('/admin/plans'),
      apiFetch('/admin/credit-settings'),
      apiFetch('/admin/credit-projection'),
    ])
    if (pr.ok) {
      const data = (await pr.json()) as PlansResponse
      setCatalog(data.catalog)
      setModels(data.models)
      setPlans(data.plans)
    }
    if (sr.ok) setSettings((await sr.json()) as AppSettings)
    if (cp.ok) setProj((await cp.json()) as CreditProjection)
    setLoaded(true)
  }, [apiFetch, token])

  useEffect(() => {
    if (token) void reload()
  }, [token, reload])

  function patchPlan(code: string, patch: Partial<PlanAdminView>) {
    setPlans((prev) => prev.map((p) => (p.code === code ? { ...p, ...patch } : p)))
  }
  function patchFeature(code: string, key: string, patch: Partial<FeatureEntitlement>) {
    setPlans((prev) =>
      prev.map((p) =>
        p.code === code ? { ...p, features: { ...p.features, [key]: { ...p.features[key], ...patch } } } : p,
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
              allowedModelCodes: on
                ? [...p.allowedModelCodes, modelCode]
                : p.allowedModelCodes.filter((c) => c !== modelCode),
            },
      ),
    )
  }
  function patchSettings(patch: Partial<AppSettings>) {
    setSettings((prev) => (prev ? { ...prev, ...patch } : prev))
  }
  function patchBenefit(code: string, index: number, patch: Partial<PlanBenefitView>) {
    setPlans((prev) =>
      prev.map((p) =>
        p.code === code
          ? { ...p, benefits: (p.benefits ?? []).map((b, i) => (i === index ? { ...b, ...patch } : b)) }
          : p,
      ),
    )
  }
  function addBenefit(code: string) {
    setPlans((prev) =>
      prev.map((p) =>
        p.code === code ? { ...p, benefits: [...(p.benefits ?? []), { text: '', included: true }] } : p,
      ),
    )
  }
  function removeBenefit(code: string, index: number) {
    setPlans((prev) =>
      prev.map((p) =>
        p.code === code ? { ...p, benefits: (p.benefits ?? []).filter((_, i) => i !== index) } : p,
      ),
    )
  }
  function moveBenefit(code: string, index: number, dir: -1 | 1) {
    setPlans((prev) =>
      prev.map((p) => {
        if (p.code !== code) return p
        const list = [...(p.benefits ?? [])]
        const target = index + dir
        if (target < 0 || target >= list.length) return p
        ;[list[index], list[target]] = [list[target], list[index]]
        return { ...p, benefits: list }
      }),
    )
  }

  async function savePlan(plan: PlanAdminView) {
    setSavingCode(plan.code)
    setMsg((m) => ({ ...m, [plan.code]: '' }))
    try {
      const res = await apiFetch(`/admin/plans/${plan.code}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: plan.name,
          priceCents: plan.priceCents,
          availability: plan.availability,
          maxDailyTurns: plan.maxDailyTurns,
          creditsPerPeriod: plan.creditsPerPeriod,
          creditsPerWeek: plan.creditsPerWeek,
          creditsPer5hPercent: plan.creditsPer5hPercent,
          topUpEnabled: plan.topUpEnabled,
          isTeamPlan: plan.isTeamPlan,
          seatCredits: plan.seatCredits,
          features: plan.features,
          description: plan.description ?? undefined,
          benefits: plan.benefits ?? undefined,
        }),
      })
      if (!res.ok) {
        const detail = await errorText(res)
        setMsg((m) => ({ ...m, [plan.code]: `Error: ${detail}` }))
        return
      }
      const access = await apiFetch(`/admin/plans/${plan.code}/models`, {
        method: 'PUT',
        body: JSON.stringify({ modelCodes: plan.allowedModelCodes }),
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
    } finally {
      setSavingCode(null)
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
        maxConcurrentStreams: settings.maxConcurrentStreams,
        maxTokensPerRequest: settings.maxTokensPerRequest,
        maxRequestsPer5h: settings.maxRequestsPer5h,
        baselineModelCode: settings.baselineModelCode ?? undefined,
        assumedInputRatio: settings.assumedInputRatio,
        assumedUsagePercent: settings.assumedUsagePercent,
        infraCostCentsPerUser: settings.infraCostCentsPerUser,
        maxAdminCreditGrant: settings.maxAdminCreditGrant,
        paygDescription: settings.paygDescription ?? undefined,
      }),
    })
    const detail = res.ok ? '' : await errorText(res)
    setMsg((m) => ({ ...m, __settings: res.ok ? 'Saved successfully.' : `Error: ${detail}` }))
    if (res.ok) await reload('plans')
  }

  const modelsByProvider = useMemo(() => {
    const out = new Map<string, PlanModelOption[]>()
    for (const m of models) {
      const list = out.get(m.provider) ?? []
      list.push(m)
      out.set(m.provider, list)
    }
    return [...out.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [models])

  if (!loaded || !settings) return <CardSkeleton rows={6} />

  const numInput = (key: keyof AppSettings, min = 0) => (
    <input
      type="number"
      min={min}
      className="admin-input w-full font-mono text-xs"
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

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Plans & Credits"
        subtitle="Configure customer subscription tiers, monthly allowances, feature flags, and hosted model access privileges."
      />

      {/* 1. PLANS LIST */}
      <div className="flex flex-col gap-6">
        {plans.map((plan) => (
          <div
            key={plan.code}
            className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-6 relative overflow-hidden shadow-sm"
          >
            {/* Plan Header */}
            <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-3.5 flex-wrap">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-emerald-500/10 text-[var(--green)] border border-emerald-500/30 font-mono">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="text-xl font-bold text-white font-sans tracking-tight m-0">
                      {plan.name}
                    </h3>
                    <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-slate-300">
                      {plan.code}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border ${
                        plan.availability === 'active'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      <span>{plan.availability}</span>
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 font-mono mt-1">
                    {usd(plan.priceCents)}/month ·{' '}
                    {plan.creditsPerPeriod
                      ? `${plan.creditsPerPeriod.toLocaleString()} credits / month`
                      : // On Free, an empty allowance means "no monthly credit", not
                        // "unlimited": free users are BYOK-only until one is set.
                        plan.code === 'free'
                        ? 'No monthly credits'
                        : 'Unlimited quota'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 ml-auto">
                <button
                  className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4"
                  disabled={savingCode === plan.code}
                  onClick={() => savePlan(plan)}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{savingCode === plan.code ? 'Saving…' : 'Save Plan'}</span>
                </button>
              </div>
            </div>

            {/* Plan Configuration Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              <Field label="Price ($/mo)">
                <input
                  type="number"
                  min={0}
                  className="admin-input w-full font-mono text-sm"
                  value={(plan.priceCents / 100).toString()}
                  onChange={(e) =>
                    patchPlan(plan.code, { priceCents: Math.max(0, Math.round(Number(e.target.value) * 100)) })
                  }
                />
              </Field>

              <Field label="Availability">
                <select
                  className="admin-select w-full text-sm"
                  value={plan.availability}
                  onChange={(e) =>
                    patchPlan(plan.code, { availability: e.target.value as PlanAdminView['availability'] })
                  }
                >
                  <option value="active">active (live in billing)</option>
                  <option value="coming_soon">coming_soon (hidden)</option>
                </select>
              </Field>

              <Field label="Team plan">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 cursor-pointer accent-[var(--primary)]"
                    checked={plan.isTeamPlan}
                    onChange={(e) =>
                      patchPlan(plan.code, { isTeamPlan: e.target.checked })
                    }
                  />
                  <span className="text-[var(--body)]">
                    Bought by an organization — funds the team&apos;s shared pool
                  </span>
                </label>
                <div className="mt-1.5 text-[11px] font-mono text-slate-400 leading-snug">
                  Team plans never appear in the personal picker, and a person cannot buy
                  one. Un-checking is refused while individual subscribers still hold it.
                </div>
              </Field>

              {plan.isTeamPlan && (
                <Field label="Seat credits (0 = split evenly)">
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    className="admin-input w-full font-mono text-sm"
                    value={plan.seatCredits}
                    onChange={(e) =>
                      patchPlan(plan.code, {
                        seatCredits: Math.max(0, Math.round(Number(e.target.value) || 0)),
                      })
                    }
                  />
                  <div className="mt-1.5 text-[11px] font-mono text-slate-400 leading-snug">
                    Default quota per member. 0 splits the pool evenly across active
                    members, which adapts as people join. The team admin can override any
                    member&apos;s quota.
                  </div>
                </Field>
              )}

              <Field label="Max Daily Turns">
                <input
                  type="number"
                  min={0}
                  placeholder="∞"
                  className="admin-input w-full font-mono text-sm"
                  value={plan.maxDailyTurns ?? ''}
                  onChange={(e) =>
                    patchPlan(plan.code, {
                      maxDailyTurns: e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))),
                    })
                  }
                />
              </Field>

              <Field label="Credits / 30 Days">
                <input
                  type="number"
                  min={0}
                  placeholder={plan.code === 'free' ? 'No monthly credits (—)' : 'Unlimited (—)'}
                  className="admin-input w-full font-mono text-sm"
                  value={plan.creditsPerPeriod ?? ''}
                  onChange={(e) =>
                    patchPlan(plan.code, {
                      creditsPerPeriod:
                        e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))),
                    })
                  }
                />
                {plan.creditsPerPeriod != null && tokensPerCredit > 0 && (
                  <div className="text-[11px] font-mono text-emerald-400 mt-1">
                    ≈ {(plan.creditsPerPeriod * tokensPerCredit).toLocaleString()} baseline tokens
                  </div>
                )}
                {plan.code === 'free' && (
                  <div className="text-[11px] font-mono text-slate-400 mt-1 leading-snug">
                    Given to every Free user each month and reset on renewal — unused credit
                    expires, exactly like a paid period. Leave empty for BYOK-only.
                  </div>
                )}
              </Field>

              <Field label="Weekly Pacing Cap">
                <input
                  type="number"
                  min={0}
                  placeholder="Not paced (—)"
                  className="admin-input w-full font-mono text-sm"
                  value={plan.creditsPerWeek ?? ''}
                  onChange={(e) =>
                    patchPlan(plan.code, {
                      creditsPerWeek:
                        e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))),
                    })
                  }
                />
                <div className="text-[11px] font-mono text-[var(--muted)] mt-1">
                  Credits released per week. Empty = no weekly window.
                </div>
              </Field>

              {/*
                A PERCENTAGE, not an amount, and the helper below shows what it
                resolves to. Storing the amount separately is what let the two drift
                apart: raising the weekly cap left the session window where it was,
                silently changing the share of the week a user could spend in one
                sitting.
              */}
              <Field label="Session Window (% of week)">
                <input
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Not paced (—)"
                  className="admin-input w-full font-mono text-sm"
                  value={plan.creditsPer5hPercent ?? ''}
                  onChange={(e) =>
                    patchPlan(plan.code, {
                      creditsPer5hPercent:
                        e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))),
                    })
                  }
                />
                <div className="text-[11px] font-mono text-[var(--muted)] mt-1">
                  {plan.creditsPer5h != null && plan.creditsPerWeek != null
                    ? `≈ ${plan.creditsPer5h.toLocaleString()} of ${plan.creditsPerWeek.toLocaleString()} credits per session window`
                    : 'Empty = no session window. Cannot exceed 100% of the week.'}
                </div>
              </Field>

              <Field label="Top-Up Purchases">
                <label className="flex items-center gap-2 cursor-pointer h-10 text-sm font-sans text-slate-200">
                  <input
                    type="checkbox"
                    className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                    checked={plan.topUpEnabled}
                    onChange={(e) => patchPlan(plan.code, { topUpEnabled: e.target.checked })}
                  />
                  <span>Can purchase credits</span>
                </label>
              </Field>
            </div>

            {/* Public Pricing Page copy */}
            <div>
              <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200 mb-3">
                <Globe className="w-4 h-4 text-emerald-400" />
                <span>Public Pricing Page</span>
              </div>
              <div className="space-y-4">
                <Field label="Description">
                  <textarea
                    className="admin-input font-sans text-sm w-full min-h-16 resize-y"
                    placeholder="Short marketing line shown under the plan name"
                    maxLength={500}
                    value={plan.description ?? ''}
                    onChange={(e) => patchPlan(plan.code, { description: e.target.value })}
                  />
                  <div className="text-[10px] text-slate-500 text-right mt-0.5 font-mono">
                    {(plan.description ?? '').length}/500
                  </div>
                </Field>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="admin-field-label">Benefits</span>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 hover:text-emerald-300 transition-colors"
                      onClick={() => addBenefit(plan.code)}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add benefit</span>
                    </button>
                  </div>

                  {(plan.benefits ?? []).length === 0 ? (
                    <div className="text-[11px] font-mono text-slate-500">
                      No benefits — the public page falls back to its default list.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {(plan.benefits ?? []).map((b, i, arr) => (
                        <div key={i} className="flex items-center gap-2">
                          <label
                            className="flex items-center gap-2 cursor-pointer flex-shrink-0"
                            title={b.included ? 'Shown as included' : 'Shown as excluded'}
                          >
                            <input
                              type="checkbox"
                              className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                              checked={b.included}
                              onChange={(e) => patchBenefit(plan.code, i, { included: e.target.checked })}
                            />
                          </label>
                          <input
                            className="admin-input font-sans text-sm flex-1 min-w-0"
                            placeholder="Benefit text"
                            maxLength={191}
                            value={b.text}
                            onChange={(e) => patchBenefit(plan.code, i, { text: e.target.value })}
                          />
                          <button
                            type="button"
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                            disabled={i === 0}
                            onClick={() => moveBenefit(plan.code, i, -1)}
                            title="Move up"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                            disabled={i === arr.length - 1}
                            onClick={() => moveBenefit(plan.code, i, 1)}
                            title="Move down"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-colors"
                            onClick={() => removeBenefit(plan.code, i)}
                            title="Remove benefit"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {catalog.map((feat) => {
                  const ent = plan.features[feat.key] ?? { enabled: false, limit: null }
                  return (
                    <div
                      key={feat.key}
                      className="p-3.5 rounded-xl border border-white/10 bg-black/40 hover:bg-black/60 transition-colors flex items-center justify-between gap-3"
                    >
                      <label className="flex items-center gap-2.5 cursor-pointer min-w-0 flex-1">
                        <input
                          type="checkbox"
                          className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                          checked={ent.enabled}
                          onChange={(e) => patchFeature(plan.code, feat.key, { enabled: e.target.checked })}
                        />
                        <div className="truncate">
                          <div className="text-xs font-semibold text-slate-200 truncate" title={feat.description}>
                            {feat.label}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">{feat.key}</div>
                        </div>
                      </label>
                      {feat.supportsLimit && (
                        <div className="w-20 flex-shrink-0">
                          <input
                            type="number"
                            min={0}
                            placeholder="∞"
                            className="admin-input font-mono text-xs w-full py-1 text-center"
                            value={ent.limit ?? ''}
                            onChange={(e) =>
                              patchFeature(plan.code, feat.key, {
                                limit: e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))),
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

            {/* Model Access Matrix */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>Model Access ({plan.allowedModelCodes.length} of {models.length} permitted)</span>
                </div>
              </div>

              {models.length === 0 ? (
                <EmptyState>No hosted models found. Add models on the Providers page.</EmptyState>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {modelsByProvider.map(([provider, list]) => {
                    const allOn = list.every((m) => plan.allowedModelCodes.includes(m.code))
                    return (
                      <div
                        key={provider}
                        className="p-3.5 rounded-xl border border-white/10 bg-black/40 space-y-2.5"
                      >
                        <div className="flex items-center justify-between pb-2 border-b border-white/5">
                          <span className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">
                            {provider}
                          </span>
                          <button
                            type="button"
                            className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 transition-colors"
                            onClick={() => {
                              for (const m of list) toggleModel(plan.code, m.code, !allOn)
                            }}
                          >
                            {allOn ? 'Disable All' : 'Enable All'}
                          </button>
                        </div>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                          {list.map((m) => {
                            const checked = plan.allowedModelCodes.includes(m.code)
                            return (
                              <label
                                key={m.code}
                                className="flex items-center gap-2 text-xs font-mono cursor-pointer py-1 px-1.5 rounded hover:bg-white/5 transition-colors"
                              >
                                <input
                                  type="checkbox"
                                  className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                                  checked={checked}
                                  onChange={(e) => toggleModel(plan.code, m.code, e.target.checked)}
                                />
                                <span className={checked ? 'text-slate-200 font-medium' : 'text-slate-400'}>
                                  {m.label}
                                </span>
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

            {/* Status Message Footer */}
            {msg[plan.code] && (
              <div className="pt-2">
                <span
                  className={`text-xs font-mono px-2.5 py-1 rounded-md border ${
                    msg[plan.code].startsWith('Error')
                      ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  }`}
                >
                  {msg[plan.code]}
                </span>
              </div>
            )}
          </div>
        ))}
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
          <button className="btn-primary text-xs py-2 px-4" onClick={saveSettings}>
            Save Top-Up Settings
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Field label="Credits Per $1">
            {numInput('creditsPerDollar')}
            <div className="text-[11px] font-mono text-slate-400 mt-1">
              {topupEnabled ? `$1.00 = ${settings.creditsPerDollar.toLocaleString()} credits` : 'Top-up disabled'}
            </div>
          </Field>

          <Field label="Minimum Purchase ($)">
            <input
              type="number"
              min={0.01}
              step={0.01}
              className="admin-input w-full font-mono text-xs"
              value={(settings.minTopupCents / 100).toString()}
              onChange={(e) =>
                patchSettings({ minTopupCents: Math.max(1, Math.round(Number(e.target.value) * 100)) })
              }
            />
            <div className="text-[11px] font-mono text-slate-400 mt-1">
              {topupEnabled
                ? `Min order: ${usd(settings.minTopupCents)} (${minCredits.toLocaleString()} credits)`
                : '—'}
            </div>
          </Field>

          <Field label="Token Equivalence ($1)">
            <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 text-xs font-mono text-slate-200">
              {topupEnabled && tokensPerCredit > 0 ? (
                <>
                  <div className="text-emerald-400 font-bold">
                    {(settings.creditsPerDollar * tokensPerCredit).toLocaleString()} tokens
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">at 1× baseline model multiplier</div>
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
                <span className="text-rose-400 font-semibold">0 — Admin adjustments disabled</span>
              )}
            </div>
          </Field>
        </div>

        <Field label="Public PAYG Blurb">
          <textarea
            className="admin-input font-sans text-sm w-full min-h-16 resize-y"
            placeholder="Top up credits anytime — pay only for what you use."
            maxLength={500}
            value={settings.paygDescription ?? ''}
            onChange={(e) => patchSettings({ paygDescription: e.target.value })}
          />
          <div className="text-[11px] font-mono text-slate-400 mt-1">
            Shown on the public Pay As You Go section. Leave blank to use the default blurb.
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
            {showGlobals ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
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
                  className="admin-input w-full font-mono text-xs"
                  value={Math.round((settings.assumedInputRatio ?? 0.67) * 100)}
                  onChange={(e) =>
                    patchSettings({ assumedInputRatio: Math.min(1, Math.max(0, Number(e.target.value) / 100)) })
                  }
                />
              </Field>

              <Field label="Assumed Usage (%)">
                <input
                  type="number"
                  min={0}
                  max={100}
                  className="admin-input w-full font-mono text-xs"
                  value={settings.assumedUsagePercent}
                  onChange={(e) =>
                    patchSettings({
                      assumedUsagePercent: Math.min(100, Math.max(0, Math.round(Number(e.target.value)))),
                    })
                  }
                />
              </Field>

              <Field label="Infra Cost / User ($/mo)">
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  className="admin-input w-full font-mono text-xs"
                  value={(settings.infraCostCentsPerUser / 100).toString()}
                  onChange={(e) =>
                    patchSettings({ infraCostCentsPerUser: Math.max(0, Math.round(Number(e.target.value) * 100)) })
                  }
                />
              </Field>
            </div>

            {/* Gateway Limits */}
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

            {/* Profit Projection Table */}
            <div>
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-slate-200 mb-3">
                Profit Margin Projection by Subscription Plan
              </div>
              {!proj || proj.plans.length === 0 ? (
                <EmptyState>No plans configured for projection.</EmptyState>
              ) : (
                <div className="table-scroll border border-white/10 rounded-xl overflow-hidden">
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
                            {p.name} <span className="font-mono text-slate-400 font-normal">({p.code})</span>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-200">{usd(p.priceCents)}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-200">
                            {p.creditsPerPeriod?.toLocaleString() ?? '∞'}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-400">
                            {p.worstCaseMonthlyCostCents == null ? '—' : usd(p.worstCaseMonthlyCostCents)}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-400">
                            {p.expectedMonthlyCostCents == null ? '—' : usd(p.expectedMonthlyCostCents)}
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

            <div className="flex items-center gap-3 pt-3">
              <button className="btn-primary text-xs py-2 px-5" onClick={saveSettings}>
                Save Global Limits &amp; Projections
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
