'use client'

/**
 * Team subscription catalogue.
 *
 * A product line of its own: these tiers live in `team_plans`, are sold only
 * through the team checkout rail, and never appear in the personal picker. They
 * used to be edited with a "Team plan" checkbox on the PERSONAL plan card, which
 * could not express a team tier's own price, allowance, seat quota or features —
 * this page edits the real rows.
 */
import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  CardSkeleton,
  Field,
  Panel,
  SectionHeader,
  errorText,
  usd,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import type { FeatureCatalogItem, PlansResponse } from '../../types'
import {
  ChevronDown,
  ChevronUp,
  Coins,
  Plus,
  Save,
  Trash2,
  Users,
} from 'lucide-react'

interface TeamPlanBenefit {
  text: string
  included: boolean
}

interface TeamPlanView {
  id: number
  code: string
  name: string
  priceCents: number
  availability: 'active' | 'coming_soon'
  creditsPerPeriod: number
  creditsPerWeek: number | null
  creditsPer5hPercent: number | null
  topUpEnabled: boolean
  seatCredits: number
  description: string | null
  /** Marketing bullets shown on the public team-pricing card. */
  benefits: TeamPlanBenefit[] | null
  features: Record<string, { enabled: boolean; limit?: number | null }> | null
  sortOrder: number
}

export default function TeamPlansPage() {
  const { apiFetch, token } = useAdmin()
  const [plans, setPlans] = useState<TeamPlanView[]>([])
  const [catalog, setCatalog] = useState<FeatureCatalogItem[]>([])
  const [msg, setMsg] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)

  const reload = useCallback(async () => {
    const [tr, cr] = await Promise.all([
      apiFetch('/admin/team-plans'),
      apiFetch('/admin/plans'),
    ])
    if (tr.ok) setPlans((await tr.json()) as TeamPlanView[])
    if (cr.ok) setCatalog(((await cr.json()) as PlansResponse).catalog)
    setLoaded(true)
  }, [apiFetch])

  useEffect(() => {
    void reload()
  }, [reload, token])

  function patch(code: string, changes: Partial<TeamPlanView>) {
    setPlans((list) =>
      list.map((p) => (p.code === code ? { ...p, ...changes } : p)),
    )
  }

  function featureEnabled(plan: TeamPlanView, key: string): boolean {
    return plan.features?.[key]?.enabled === true
  }

  function toggleFeature(plan: TeamPlanView, key: string) {
    const current = plan.features ?? {}
    patch(plan.code, {
      features: {
        ...current,
        [key]: { enabled: !featureEnabled(plan, key), limit: current[key]?.limit ?? null },
      },
    })
  }

  function patchBenefit(code: string, index: number, patch: Partial<TeamPlanBenefit>) {
    setPlans((list) =>
      list.map((p) =>
        p.code === code
          ? {
              ...p,
              benefits: (p.benefits ?? []).map((b, i) =>
                i === index ? { ...b, ...patch } : b,
              ),
            }
          : p,
      ),
    )
  }

  function addBenefit(code: string) {
    setPlans((list) =>
      list.map((p) =>
        p.code === code
          ? { ...p, benefits: [...(p.benefits ?? []), { text: '', included: true }] }
          : p,
      ),
    )
  }

  function removeBenefit(code: string, index: number) {
    setPlans((list) =>
      list.map((p) =>
        p.code === code
          ? { ...p, benefits: (p.benefits ?? []).filter((_, i) => i !== index) }
          : p,
      ),
    )
  }

  function moveBenefit(code: string, index: number, dir: -1 | 1) {
    setPlans((list) =>
      list.map((p) => {
        if (p.code !== code) return p
        const items = [...(p.benefits ?? [])]
        const target = index + dir
        if (target < 0 || target >= items.length) return p
        ;[items[index], items[target]] = [items[target], items[index]]
        return { ...p, benefits: items }
      }),
    )
  }

  async function save(plan: TeamPlanView) {
    setSaving(plan.code)
    setMsg((m) => ({ ...m, [plan.code]: '' }))
    try {
      const res = await apiFetch(`/admin/team-plans/${plan.code}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: plan.name,
          priceCents: plan.priceCents,
          availability: plan.availability,
          creditsPerPeriod: plan.creditsPerPeriod,
          creditsPerWeek: plan.creditsPerWeek,
          creditsPer5hPercent: plan.creditsPer5hPercent,
          topUpEnabled: plan.topUpEnabled,
          seatCredits: plan.seatCredits,
          description: plan.description ?? undefined,
          benefits: plan.benefits ?? undefined,
          features: plan.features ?? undefined,
        }),
      })
      if (!res.ok) {
        const detail = await errorText(res)
        setMsg((m) => ({ ...m, [plan.code]: `Error: ${detail}` }))
        return
      }
      setMsg((m) => ({ ...m, [plan.code]: 'Saved. Members see this immediately.' }))
      await reload()
    } finally {
      setSaving(null)
    }
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Team Plans"
        subtitle="Subscription tiers a team buys for its shared credit pool. A member's features are their personal plan OR their team's plan."
      />

      {!loaded && <CardSkeleton rows={4} />}

      {loaded && plans.length === 0 && (
        <Panel>
          <p className="text-sm text-slate-400">
            No team tiers exist yet. They are seeded on boot from the built-in
            catalogue.
          </p>
        </Panel>
      )}

      {plans.map((plan) => (
        <div
          key={plan.code}
          className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-6 relative overflow-hidden shadow-sm"
        >
          <div className="flex items-center justify-between gap-4 flex-wrap pb-4 border-b border-white/[0.08]">
            <div className="flex items-center gap-3.5 flex-wrap">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-sky-500/10 text-sky-300 border border-sky-500/30 font-mono">
                <Users size={18} />
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="text-base font-semibold text-white m-0">{plan.name}</h3>
                  <span className="font-mono text-[11px] text-slate-500">{plan.code}</span>
                  <Badge tone={plan.availability === 'active' ? 'active' : 'default'}>
                    {plan.availability}
                  </Badge>
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {usd(plan.priceCents)} · {plan.creditsPerPeriod.toLocaleString()} credits /
                  period · {plan.seatCredits > 0 ? `${plan.seatCredits.toLocaleString()} per seat` : 'split evenly'}
                </div>
              </div>
            </div>
            <button
              className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4"
              disabled={saving === plan.code}
              onClick={() => void save(plan)}
            >
              <Save size={14} />
              {saving === plan.code ? 'Saving…' : 'Save'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <Field label="Display name">
              <input
                className="admin-input w-full text-sm"
                value={plan.name}
                onChange={(e) => patch(plan.code, { name: e.target.value })}
              />
            </Field>

            <Field label="Price (USD)">
              <input
                type="number"
                min={0}
                step="0.01"
                className="admin-input w-full font-mono text-sm"
                value={(plan.priceCents / 100).toFixed(2)}
                onChange={(e) =>
                  patch(plan.code, {
                    priceCents: Math.max(0, Math.round(Number(e.target.value) * 100) || 0),
                  })
                }
              />
            </Field>

            <Field label="Availability">
              <select
                className="admin-select w-full text-sm"
                value={plan.availability}
                onChange={(e) =>
                  patch(plan.code, {
                    availability: e.target.value as TeamPlanView['availability'],
                  })
                }
              >
                <option value="active">active (sold to teams)</option>
                <option value="coming_soon">coming_soon (hidden)</option>
              </select>
            </Field>

            <Field label="Credits per period">
              <input
                type="number"
                min={0}
                className="admin-input w-full font-mono text-sm"
                value={plan.creditsPerPeriod}
                onChange={(e) =>
                  patch(plan.code, {
                    creditsPerPeriod: Math.max(0, Math.round(Number(e.target.value)) || 0),
                  })
                }
              />
              <div className="mt-1.5 text-[11px] font-mono text-slate-400 leading-snug">
                The shared pool. {plan.creditsPerPeriod.toLocaleString()} credits, split
                across seats each period.
              </div>
            </Field>

            <Field label="Seat credits (0 = split evenly)">
              <input
                type="number"
                min={0}
                className="admin-input w-full font-mono text-sm"
                value={plan.seatCredits}
                onChange={(e) =>
                  patch(plan.code, {
                    seatCredits: Math.max(0, Math.round(Number(e.target.value)) || 0),
                  })
                }
              />
            </Field>

            <Field label="Weekly cap (blank = none)">
              <input
                type="number"
                min={0}
                className="admin-input w-full font-mono text-sm"
                value={plan.creditsPerWeek ?? ''}
                onChange={(e) =>
                  patch(plan.code, {
                    creditsPerWeek: e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))),
                  })
                }
              />
            </Field>

            <Field label="5-hour window (%)">
              <input
                type="number"
                min={0}
                max={100}
                className="admin-input w-full font-mono text-sm"
                value={plan.creditsPer5hPercent ?? ''}
                onChange={(e) =>
                  patch(plan.code, {
                    creditsPer5hPercent:
                      e.target.value === '' ? null : Math.min(100, Math.max(0, Math.round(Number(e.target.value)))),
                  })
                }
              />
            </Field>

            <Field label="Credit top-ups">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm pt-2">
                <input
                  type="checkbox"
                  className="h-4 w-4 cursor-pointer accent-[var(--primary)]"
                  checked={plan.topUpEnabled}
                  onChange={(e) => patch(plan.code, { topUpEnabled: e.target.checked })}
                />
                <span className="text-[var(--body)]">Teams may buy extra credits</span>
              </label>
            </Field>
          </div>

          <Field label="Description (public pricing page)">
            <textarea
              className="admin-input w-full text-sm"
              rows={2}
              maxLength={500}
              value={plan.description ?? ''}
              onChange={(e) => patch(plan.code, { description: e.target.value })}
            />
          </Field>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="admin-field-label m-0">Benefits</span>
              <button
                type="button"
                className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 hover:text-emerald-300 transition-colors"
                onClick={() => addBenefit(plan.code)}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add benefit</span>
              </button>
            </div>
            <p className="text-[11px] font-mono text-slate-400 leading-snug mb-3">
              Bullet points shown on the public team-pricing card, under the
              description.
            </p>

            {(plan.benefits ?? []).length === 0 ? (
              <div className="text-[11px] font-mono text-slate-500">
                No benefits yet — the public card shows only the description.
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
                        onChange={(e) =>
                          patchBenefit(plan.code, i, { included: e.target.checked })
                        }
                      />
                    </label>
                    <input
                      className="admin-input font-sans text-sm flex-1 min-w-0"
                      placeholder="Benefit text"
                      maxLength={191}
                      value={b.text}
                      onChange={(e) =>
                        patchBenefit(plan.code, i, { text: e.target.value })
                      }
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

          <div>
            <div className="flex items-center gap-2 mb-3">
              <Coins size={14} className="text-slate-400" />
              <span className="admin-field-label m-0">Member features</span>
            </div>
            <p className="text-[11px] font-mono text-slate-400 leading-snug mb-3">
              A member gets their PERSONAL plan OR this — whichever grants more. Joining a
              team can add a feature, never remove one.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
              {catalog.map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-white/10 px-3 py-2.5 text-sm"
                >
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 cursor-pointer accent-[var(--primary)]"
                    checked={featureEnabled(plan, item.key)}
                    onChange={() => toggleFeature(plan, item.key)}
                  />
                  <span>
                    <span className="text-[var(--body)]">{item.label}</span>
                    <span className="block text-[11px] font-mono text-slate-500 leading-snug">
                      {item.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          {msg[plan.code] && (
            <p className="text-xs font-mono text-slate-300 m-0">{msg[plan.code]}</p>
          )}
        </div>
      ))}
    </div>
  )
}
