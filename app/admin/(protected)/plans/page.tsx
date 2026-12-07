'use client'

/**
 * The single subscription-ladder editor.
 *
 * One `plans` table backs both audiences (personal and team), so there is one
 * editor: pick a tier on the left, edit it on the right. The backend owns the
 * ladder order (`tier`), the audience flag (`isTeamPlan`) and which features a
 * tier inherits from the one below (`inheritedFrom`). Inherited features are
 * shown read-only with a "from <tier>" label; the backend refuses a save that
 * would disable one, and any such 400 is surfaced verbatim next to the plan.
 *
 * Old backends that predate the ladder still load: `readPlansResponse` falls
 * back to price order and shows every toggle as editable.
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
import { useAdmin } from '../../AdminProvider'
import {
  AppSettings,
  CreditProjection,
  FeatureCatalogItem,
  FeatureEntitlement,
  PlanAdminView,
  PlanBenefitView,
  PlanLimitsView,
  PlanModelOption,
  planBenefits,
  readPlansResponse,
} from '../../types'
import {
  CreditCard,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
  Check,
  Plus,
  TrendingUp,
  Coins,
  Globe,
  Trash2,
  Lock,
} from 'lucide-react'
import { SubagentTierBadges } from '../providers/_components/ModelTable'

/** Ladder order, with a price fallback for a backend that predates `tier`. */
function comparePlans(a: PlanAdminView, b: PlanAdminView): number {
  const aTier = Number.isFinite(a.tier)
  const bTier = Number.isFinite(b.tier)
  if (aTier && bTier) return a.tier - b.tier
  if (aTier !== bTier) return aTier ? -1 : 1
  return a.priceCents - b.priceCents
}

/** The lower tier a hosted model comes from, if this plan inherits it. */
function inheritedModelFrom(
  plan: PlanAdminView,
  modelCode: string,
  plans: PlanAdminView[],
): PlanAdminView | null {
  if (!Number.isFinite(plan.tier)) return null
  let best: PlanAdminView | null = null
  for (const other of plans) {
    if (other.code === plan.code) continue
    if (!Number.isFinite(other.tier) || other.tier >= plan.tier) continue
    if (!other.models.includes(modelCode)) continue
    if (!best || other.tier > best.tier) best = other
  }
  return best
}

export default function PlansAndCreditsPage() {
  const { apiFetch, token, can } = useAdmin()
  const canEditPlans = can('plans.edit')
  const [catalog, setCatalog] = useState<FeatureCatalogItem[]>([])
  const [models, setModels] = useState<PlanModelOption[]>([])
  const [plans, setPlans] = useState<PlanAdminView[]>([])
  const [settings, setSettings] = useState<AppSettings | null>(null)
  const [proj, setProj] = useState<CreditProjection | null>(null)
  const [msg, setMsg] = useState<Record<string, string>>({})
  const [savingCode, setSavingCode] = useState<string | null>(null)
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [showGlobals, setShowGlobals] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const reload = useCallback(
    async (reason?: ConfigChangeReason) => {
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
        setPlans(data.plans)
        setSelectedCode((current) => current ?? data.plans[0]?.code ?? null)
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
                  [key]: { ...(p.limits.features?.[key] ?? { enabled: false, limit: null }), ...patch },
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

  async function savePlan(plan: PlanAdminView) {
    setSavingCode(plan.code)
    setMsg((m) => ({ ...m, [plan.code]: '' }))
    try {
      const body: Record<string, unknown> = {
        name: plan.name,
        priceCents: plan.priceCents,
        cardTaxBps: plan.cardTaxBps ?? 0,
        availability: plan.availability,
        admission: plan.limits.admission ? {
          requestsPerMinute: plan.limits.admission.requestsPerMinute ?? null,
          maxConcurrentRequests: plan.limits.admission.maxConcurrentRequests ?? null,
        } : undefined,
        maxDailyTurns: plan.limits.maxDailyTurns ?? null,
        creditsPerPeriod: plan.limits.creditsPerPeriod ?? null,
        creditsPerWeek: plan.limits.creditsPerWeek ?? null,
        creditsPer5hPercent: plan.limits.creditsPer5hPercent ?? null,
        topUpEnabled: plan.limits.topUpEnabled ?? false,
        features: plan.limits.features ?? {},
        description: plan.description ?? undefined,
        benefits: planBenefits(plan.benefits),
      }
      // Seat quota is a team-tier concept; never send it for a personal tier.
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
      const access = await apiFetch(`/admin/plans/${plan.code}/models`, {
        method: 'PUT',
        body: JSON.stringify({ modelCodes: plan.models }),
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
        // Blank is sent as-is: the backend collapses it to null (built-in text).
        providerErrorDefault: settings.providerErrorDefault ?? undefined,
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

  // Compute the tier→model mapping from per-model subagentTiers tags.
  // First enabled model by sortOrder wins per tier (models are already sorted).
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

  const selected = plans.find((p) => p.code === selectedCode) ?? plans[0] ?? null
  const selectedBenefits = selected ? planBenefits(selected.benefits) : []
  const sessionWindowCredits = (() => {
    if (!selected) return null
    const week = selected.limits.creditsPerWeek
    const pct = selected.limits.creditsPer5hPercent
    if (week == null || pct == null || week <= 0 || pct <= 0) return null
    const derived = Math.floor((week * pct) / 100)
    return derived > 0 ? derived : null
  })()

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Plans & Credits"
        subtitle="One subscription ladder for personal and team tiers. Each tier inherits the features and model access of the tier below it."
      />

      {/* 1. TIER LADDER */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-6 items-start">
        <aside className="space-y-1.5 lg:sticky lg:top-4">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[var(--muted)] px-1 mb-2">
            Tier ladder
          </div>
          {plans.length === 0 && (
            <EmptyState>No plans found. They are seeded on backend boot.</EmptyState>
          )}
          {plans.map((plan) => {
            const active = plan.code === selected?.code
            return (
              <button
                key={plan.code}
                type="button"
                onClick={() => setSelectedCode(plan.code)}
                className={`w-full text-left px-3.5 py-3 rounded-xl border transition-colors ${
                  active
                    ? 'bg-emerald-500/10 border-emerald-500/40 shadow-[0_0_12px_rgba(0,255,136,0.08)]'
                    : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white truncate font-sans">
                    {plan.name}
                  </span>
                  <Badge tone={plan.isTeamPlan ? 'info' : 'default'}>
                    {plan.isTeamPlan ? 'Team' : 'Personal'}
                  </Badge>
                </div>
                <div className="flex items-center justify-between gap-2 mt-1 font-mono text-[11px] text-slate-400">
                  <span>{usd(plan.priceCents)}/mo</span>
                  <span className="text-slate-500">
                    {Number.isFinite(plan.tier) ? `T${plan.tier} · ${plan.code}` : plan.code}
                  </span>
                </div>
              </button>
            )
          })}
        </aside>

        <div className="min-w-0">
          {!selected ? (
            <EmptyState>Select a tier to edit.</EmptyState>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-6 relative overflow-hidden shadow-sm">
              {/* Plan Header */}
              <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-white/[0.08]">
                <div className="flex items-center gap-3.5 flex-wrap">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-emerald-500/10 text-[var(--green)] border border-emerald-500/30 font-mono">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="text-xl font-bold text-white font-sans tracking-tight m-0">
                        {selected.name}
                      </h3>
                      <span className="text-xs font-mono px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-slate-300">
                        {selected.code}
                      </span>
                      <Badge tone={selected.isTeamPlan ? 'info' : 'default'}>
                        {selected.isTeamPlan ? 'Team tier' : 'Personal tier'}
                      </Badge>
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
                      {usd(selected.priceCents)}/month ·{' '}
                      {selected.limits.creditsPerPeriod
                        ? `${selected.limits.creditsPerPeriod.toLocaleString()} credits / month`
                        : selected.code === 'free'
                          ? 'No monthly credits'
                          : 'Unlimited quota'}
                    </div>
                  </div>
                </div>

                {canEditPlans && (
                  <div className="flex items-center gap-3 ml-auto">
                    <button
                      className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4"
                      disabled={savingCode === selected.code}
                      onClick={() => void savePlan(selected)}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{savingCode === selected.code ? 'Saving…' : 'Save Tier'}</span>
                    </button>
                  </div>
                )}
              </div>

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
                    value={selected.name}
                    onChange={(e) => patchPlan(selected.code, { name: e.target.value })}
                  />
                </Field>

                <Field label="Price ($/mo)">
                  <input
                    type="number"
                    min={0}
                    className="admin-input w-full font-mono text-sm"
                    value={(selected.priceCents / 100).toString()}
                    onChange={(e) =>
                      patchPlan(selected.code, {
                        priceCents: Math.max(0, Math.round(Number(e.target.value) * 100)),
                      })
                    }
                  />
                </Field>

                <Field label="Card tax (%) — Visa/Mastercard only">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.01}
                    className="admin-input w-full font-mono text-sm"
                    value={((selected.cardTaxBps ?? 0) / 100).toString()}
                    onChange={(e) =>
                      patchPlan(selected.code, {
                        cardTaxBps: Math.min(10000, Math.max(0, Math.round(Number(e.target.value) * 100))),
                      })
                    }
                  />
                </Field>

                <Field label="Availability">
                  <select
                    className="admin-select w-full text-sm"
                    value={selected.availability}
                    onChange={(e) => patchPlan(selected.code, { availability: e.target.value })}
                  >
                    <option value="active">active (live in billing)</option>
                    <option value="coming_soon">coming_soon (hidden)</option>
                    <option value="retired">retired (no longer sold)</option>
                  </select>
                </Field>

                <Field label="Request priority">
                  <span className="text-sm">{selected.limits.admission?.priority ?? selected.code} {selected.code === 'basic' ? '(Student)' : ''}</span>
                </Field>
                <Field label="AI requests / minute">
                  <input type="number" min={1} max={60000} className="admin-input w-full font-mono text-sm"
                    value={selected.limits.admission?.requestsPerMinute ?? ''} placeholder="Tier default"
                    onChange={e => patchLimits(selected.code, { admission: { ...selected.limits.admission,
                      requestsPerMinute: e.target.value === '' ? null : Number(e.target.value) } })} />
                </Field>
                <Field label="Concurrent AI requests / user">
                  <input type="number" min={1} max={256} className="admin-input w-full font-mono text-sm"
                    value={selected.limits.admission?.maxConcurrentRequests ?? ''} placeholder="Tier default"
                    onChange={e => patchLimits(selected.code, { admission: { ...selected.limits.admission,
                      maxConcurrentRequests: e.target.value === '' ? null : Number(e.target.value) } })} />
                </Field>

                <Field label="Max Daily Turns">
                  <input
                    type="number"
                    min={0}
                    placeholder="∞"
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
                  {selected.code === 'free' ? (
                    <div className="text-[11px] font-mono text-slate-400 mt-1 leading-snug">
                      Given to every Free user each month and reset on renewal — unused credit
                      expires, exactly like a paid period. Leave empty for BYOK-only.
                    </div>
                  ) : (
                    <div className="text-[11px] font-mono text-[var(--muted)] mt-1 leading-snug">
                      Monthly allowance when Use All Credits mode is turned on (not divided by 4).
                    </div>
                  )}
                </Field>

                <Field label="Weekly Pacing Cap">
                  <input
                    type="number"
                    min={0}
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
                    Credits granted each 7-day week in default weekly mode (not capped by monthly total). Empty = no weekly window.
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
                      ? `≈ ${sessionWindowCredits.toLocaleString()} of ${selected.limits.creditsPerWeek.toLocaleString()} credits per session window`
                      : 'Empty = no session window. Cannot exceed 100% of the week.'}
                  </div>
                </Field>

                <Field label="Top-Up Purchases">
                  <label className="flex items-center gap-2 cursor-pointer h-10 text-sm font-sans text-slate-200">
                    <input
                      type="checkbox"
                      className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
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
                      className="admin-input w-full font-mono text-sm"
                      value={selected.seatCredits ?? 0}
                      onChange={(e) =>
                        patchPlan(selected.code, {
                          seatCredits: Math.max(0, Math.round(Number(e.target.value)) || 0),
                        })
                      }
                    />
                    <div className="text-[11px] font-mono text-[var(--muted)] mt-1">
                      A team tier only. Empty/0 → the shared pool splits evenly across seats.
                    </div>
                  </Field>
                )}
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
                                className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                                checked={b.included}
                                onChange={(e) => patchBenefit(selected.code, i, { included: e.target.checked })}
                              />
                            </label>
                            <input
                              className="admin-input font-sans text-sm flex-1 min-w-0"
                              placeholder="Benefit text"
                              maxLength={191}
                              value={b.text}
                              onChange={(e) => patchBenefit(selected.code, i, { text: e.target.value })}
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
                  A tier inherits every feature enabled on the tier below it. Inherited
                  toggles are locked; the backend refuses a save that disables one.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {catalog.map((feat) => {
                    const ent = selected.limits.features?.[feat.key] ?? { enabled: false, limit: null }
                    const inheritedCode = selected.inheritedFrom[feat.key] ?? null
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
                          title={locked ? `Inherited from ${inheritedPlan?.name ?? inheritedCode}` : feat.description}
                        >
                          <input
                            type="checkbox"
                            className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                            checked={locked ? true : ent.enabled}
                            disabled={locked}
                            onChange={(e) => patchFeature(selected.code, feat.key, { enabled: e.target.checked })}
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
                              disabled={locked}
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

              {/* Model Access Matrix */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    <span>
                      Model Access ({selected.models.length} of {models.length} permitted)
                    </span>
                  </div>
                </div>

                {models.length === 0 ? (
                  <EmptyState>No hosted models found. Add models on the Providers page.</EmptyState>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {modelsByProvider.map(([provider, list]) => {
                      const editable = list.filter(
                        (m) => !inheritedModelFrom(selected, m.code, plans),
                      )
                      const allOn = editable.every((m) => selected.models.includes(m.code))
                      return (
                        <div
                          key={provider}
                          className="p-3.5 rounded-xl border border-white/10 bg-black/40 space-y-2.5"
                        >
                          <div className="flex items-center justify-between pb-2 border-b border-white/5">
                            <span className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider">
                              {provider}
                            </span>
                            {canEditPlans && editable.length > 0 && (
                              <button
                                type="button"
                                className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 transition-colors"
                                onClick={() => {
                                  for (const m of editable) toggleModel(selected.code, m.code, !allOn)
                                }}
                              >
                                {allOn ? 'Disable All' : 'Enable All'}
                              </button>
                            )}
                          </div>
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                            {list.map((m) => {
                              const inheritedFromPlan = inheritedModelFrom(selected, m.code, plans)
                              const checked =
                                selected.models.includes(m.code) || inheritedFromPlan != null
                              const locked = inheritedFromPlan != null
                              return (
                                <label
                                  key={m.code}
                                  className={`flex items-center gap-2 text-xs font-mono py-1 px-1.5 rounded transition-colors ${
                                    locked ? 'cursor-not-allowed opacity-75' : 'cursor-pointer hover:bg-white/5'
                                  }`}
                                  title={
                                    locked
                                      ? `Inherited from ${inheritedFromPlan.name} (tier ${inheritedFromPlan.tier})`
                                      : undefined
                                  }
                                >
                                  <input
                                    type="checkbox"
                                    className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
                                    checked={checked}
                                    disabled={locked}
                                    onChange={(e) => toggleModel(selected.code, m.code, e.target.checked)}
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

          <Field label="Card top-up tax (%)">
            <input
              type="number"
              min={0}
              max={100}
              step={0.01}
              className="admin-input w-full font-mono text-xs"
              value={((settings.cardTopupTaxBps ?? 0) / 100).toString()}
              onChange={(e) =>
                patchSettings({
                  cardTopupTaxBps: Math.min(10000, Math.max(0, Math.round(Number(e.target.value) * 100))),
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

        <Field label="Default Provider Error Message">
          <textarea
            className="admin-input font-sans text-sm w-full min-h-16 resize-y"
            placeholder="The model is under high volume right now. Please wait a moment or switch to a different model."
            maxLength={300}
            value={settings.providerErrorDefault ?? ''}
            onChange={(e) => patchSettings({ providerErrorDefault: e.target.value })}
          />
          <div className="text-[11px] font-mono text-slate-400 mt-1">
            Shown to customers when an AI provider fails and the model has no message of its own
            (also used for image, video, audio and OCR). Never shown for Rayu&apos;s own capacity
            limits. Leave blank to use the built-in text.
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
    </div>
  )
}
