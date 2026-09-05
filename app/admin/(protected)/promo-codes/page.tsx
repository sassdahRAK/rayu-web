'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  CardSkeleton,
  ConfirmDialog,
  Field,
  Panel,
  SectionHeader,
  StatCard,
  StatGrid,
  fmtDateTime,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import { PromoCode } from '../../types'
import {
  Tag,
  Percent,
  DollarSign,
  Calendar,
  Users,
  Check,
  Trash2,
  Plus,
  Play,
  Pause,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Layers,
} from 'lucide-react'

const PLAN_OPTIONS = ['basic', 'pro', 'pro_plus', 'max', 'enterprise', 'free']

function toLocalInput(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function fromLocalInput(v: string): string | null {
  if (!v) return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

type Editable = Pick<
  PromoCode,
  | 'code'
  | 'description'
  | 'discountType'
  | 'discountValue'
  | 'appliesToPlans'
  | 'maxRedemptions'
  | 'startsAt'
  | 'endsAt'
  | 'active'
>

const EMPTY_DRAFT: Editable = {
  code: '',
  description: '',
  discountType: 'percent',
  discountValue: 10,
  appliesToPlans: [],
  maxRedemptions: null,
  startsAt: null,
  endsAt: null,
  active: true,
}

function PromoFields({
  draft,
  onChange,
}: {
  draft: Editable
  onChange: (patch: Partial<Editable>) => void
}) {
  const plans = draft.appliesToPlans ?? []
  const togglePlan = (p: string) => {
    const next = plans.includes(p) ? plans.filter((x) => x !== p) : [...plans, p]
    onChange({ appliesToPlans: next })
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <Field label="Promo Code">
        <input
          className="admin-input w-full font-mono text-xs uppercase"
          value={draft.code}
          placeholder="RAYU-SPECIAL"
          onChange={(e) => onChange({ code: e.target.value.toUpperCase() })}
        />
      </Field>

      <Field label="Description (Internal Note)">
        <input
          className="admin-input w-full font-sans text-xs"
          value={draft.description ?? ''}
          placeholder="Promotional campaign or referral"
          onChange={(e) => onChange({ description: e.target.value })}
        />
      </Field>

      <Field label="Discount Type">
        <select
          className="admin-select w-full text-xs"
          value={draft.discountType}
          onChange={(e) => onChange({ discountType: e.target.value as Editable['discountType'] })}
        >
          <option value="percent">Percentage (%)</option>
          <option value="fixed">Fixed Currency ($ off)</option>
        </select>
      </Field>

      <Field label={draft.discountType === 'percent' ? 'Percentage (0–100%)' : 'Discount ($ off)'}>
        <input
          type="number"
          min={0}
          className="admin-input w-full font-mono text-xs"
          value={
            draft.discountType === 'percent'
              ? draft.discountValue
              : (draft.discountValue / 100).toString()
          }
          onChange={(e) => {
            const raw = Number(e.target.value)
            const val =
              draft.discountType === 'percent'
                ? Math.max(0, Math.min(100, Math.round(raw)))
                : Math.max(0, Math.round(raw * 100))
            onChange({ discountValue: val })
          }}
        />
      </Field>

      <Field label="Max Redemptions (blank = ∞)">
        <input
          type="number"
          min={1}
          className="admin-input w-full font-mono text-xs"
          placeholder="Unlimited (∞)"
          value={draft.maxRedemptions ?? ''}
          onChange={(e) =>
            onChange({ maxRedemptions: e.target.value === '' ? null : Math.max(1, Math.round(Number(e.target.value))) })
          }
        />
      </Field>

      <Field label="Active State">
        <label className="flex items-center gap-2.5 cursor-pointer h-10 text-xs font-mono text-slate-200">
          <input
            type="checkbox"
            className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
            checked={draft.active}
            onChange={(e) => onChange({ active: e.target.checked })}
          />
          <span>{draft.active ? 'Active (Accepting redemptions)' : 'Inactive (Halted)'}</span>
        </label>
      </Field>

      <Field label="Valid From (optional)">
        <input
          type="datetime-local"
          className="admin-input w-full font-mono text-xs"
          value={toLocalInput(draft.startsAt)}
          onChange={(e) => onChange({ startsAt: fromLocalInput(e.target.value) })}
        />
      </Field>

      <Field label="Valid Until (optional)">
        <input
          type="datetime-local"
          className="admin-input w-full font-mono text-xs"
          value={toLocalInput(draft.endsAt)}
          onChange={(e) => onChange({ endsAt: fromLocalInput(e.target.value) })}
        />
      </Field>

      <div className="col-span-1 md:col-span-2 lg:col-span-3">
        <div className="text-xs font-mono text-slate-400 uppercase tracking-wider mb-2">
          Applicable Plans (empty = eligible for all plans)
        </div>
        <div className="flex flex-wrap gap-2">
          {PLAN_OPTIONS.map((p) => {
            const isSelected = plans.includes(p)
            return (
              <button
                type="button"
                key={p}
                onClick={() => togglePlan(p)}
                className={`px-3 py-1 rounded-lg text-xs font-mono border transition-all ${
                  isSelected
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 font-semibold'
                    : 'bg-white/5 text-slate-400 border-white/10 hover:border-white/20'
                }`}
              >
                {p}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default function PromoCodesPage() {
  const { apiFetch, token } = useAdmin()
  const [promos, setPromos] = useState<PromoCode[]>([])
  const [loaded, setLoaded] = useState(false)
  const [draft, setDraft] = useState<Editable>(EMPTY_DRAFT)
  const [creating, setCreating] = useState(false)
  const [msg, setMsg] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<PromoCode | null>(null)

  const reload = useCallback(async () => {
    const res = await apiFetch('/admin/promo-codes')
    if (res.ok) setPromos((await res.json()) as PromoCode[])
    setLoaded(true)
  }, [apiFetch])

  useEffect(() => {
    if (token) void reload()
  }, [token, reload])

  function bodyFromDraft(d: Editable) {
    return {
      code: d.code.trim(),
      description: d.description?.trim() || null,
      discountType: d.discountType,
      discountValue: d.discountValue,
      appliesToPlans: (d.appliesToPlans ?? []).length ? d.appliesToPlans : null,
      maxRedemptions: d.maxRedemptions,
      startsAt: d.startsAt,
      endsAt: d.endsAt,
      active: d.active,
    }
  }

  async function create() {
    setCreating(true)
    setMsg((m) => ({ ...m, new: '' }))
    try {
      const res = await apiFetch('/admin/promo-codes', {
        method: 'POST',
        body: JSON.stringify(bodyFromDraft(draft)),
      })
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { message?: string }
        setMsg((m) => ({ ...m, new: `Error: ${err.message ?? res.status}` }))
        return
      }
      setDraft(EMPTY_DRAFT)
      await reload()
      setMsg((m) => ({ ...m, new: 'Promo code created.' }))
    } finally {
      setCreating(false)
    }
  }

  function patchLocal(id: number, patch: Partial<PromoCode>) {
    setPromos((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  }

  async function save(promo: PromoCode) {
    setSavingId(promo.id)
    setMsg((m) => ({ ...m, [promo.id]: '' }))
    try {
      const res = await apiFetch(`/admin/promo-codes/${promo.id}`, {
        method: 'PATCH',
        body: JSON.stringify(bodyFromDraft(promo)),
      })
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { message?: string }
        setMsg((m) => ({ ...m, [promo.id]: `Error: ${err.message ?? res.status}` }))
        return
      }
      const updated = (await res.json()) as PromoCode
      patchLocal(promo.id, updated)
      setMsg((m) => ({ ...m, [promo.id]: 'Saved.' }))
    } finally {
      setSavingId(null)
    }
  }

  async function setActive(promo: PromoCode, active: boolean) {
    const res = await apiFetch(`/admin/promo-codes/${promo.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    })
    if (res.ok) patchLocal(promo.id, (await res.json()) as PromoCode)
  }

  async function remove(promo: PromoCode) {
    setConfirmDelete(null)
    const res = await apiFetch(`/admin/promo-codes/${promo.id}`, { method: 'DELETE' })
    if (res.ok) setPromos((prev) => prev.filter((p) => p.id !== promo.id))
  }

  if (!loaded) return <CardSkeleton rows={6} />

  const totalPromos = promos.length
  const activePromos = promos.filter((p) => p.active).length
  const totalRedemptions = promos.reduce((sum, p) => sum + (p.usedCount || 0), 0)

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Promotional & Discount Codes"
        subtitle="Manage campaign discount coupons, plan restrictions, customer redemption limits, and promotional activation schedules."
      />

      {/* KPI Stats */}
      <StatGrid>
        <StatCard
          label="Total Codes"
          value={totalPromos.toLocaleString()}
          icon={<Tag className="w-4 h-4 text-emerald-400" />}
          tone="green"
        />
        <StatCard
          label="Active Campaigns"
          value={activePromos.toLocaleString()}
          icon={<Sparkles className="w-4 h-4 text-sky-400" />}
          tone="blue"
        />
        <StatCard
          label="Total Redemptions"
          value={totalRedemptions.toLocaleString()}
          icon={<Users className="w-4 h-4 text-purple-400" />}
          tone="purple"
        />
      </StatGrid>

      {/* Create Promo Card */}
      <div className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-6 space-y-4 shadow-sm">
        <div className="flex items-center gap-3 pb-3 border-b border-white/10">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
            <Plus className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white font-sans m-0">Create New Promo Code</h3>
            <p className="text-xs text-slate-400 font-sans mt-0.5 m-0">Configure coupon rules, limits, and schedules.</p>
          </div>
        </div>

        <PromoFields draft={draft} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))} />

        <div className="flex items-center gap-3 pt-2">
          <button
            className="btn-primary inline-flex items-center gap-2 text-xs py-2 px-4"
            disabled={creating || !draft.code.trim()}
            onClick={create}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{creating ? 'Creating…' : 'Create Promo Code'}</span>
          </button>
          {msg.new && (
            <span
              className={`text-xs font-mono px-2 py-0.5 rounded border ${
                msg.new.startsWith('Error')
                  ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                  : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              }`}
            >
              {msg.new}
            </span>
          )}
        </div>
      </div>

      {/* Promo List */}
      <div className="space-y-4">
        <h3 className="text-xs font-mono font-bold tracking-wider uppercase text-slate-200">
          Existing Promo Codes ({promos.length})
        </h3>

        {promos.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] text-center text-xs font-mono text-slate-400">
            No promo codes created yet.
          </div>
        ) : (
          promos.map((promo) => {
            const pct = promo.maxRedemptions
              ? Math.min(100, Math.round((promo.usedCount / promo.maxRedemptions) * 100))
              : null

            return (
              <div
                key={promo.id}
                className="rounded-2xl border border-white/10 bg-[var(--bg2)] backdrop-blur-md p-5 space-y-4 hover:border-white/20 transition-all shadow-sm"
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-3 flex-wrap pb-3 border-b border-white/10">
                  <div className="flex items-center gap-3 flex-wrap">
                    <code className="px-3 py-1 rounded-lg bg-black/60 border border-white/10 text-emerald-400 font-mono text-sm font-bold tracking-wider">
                      {promo.code}
                    </code>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium border ${
                        promo.active
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-slate-700/30 text-slate-400 border-slate-600/30'
                      }`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                      <span>{promo.active ? 'ACTIVE' : 'ENDED'}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/25 text-xs font-mono font-bold">
                      {promo.discountType === 'percent'
                        ? `${promo.discountValue}% OFF`
                        : `$${(promo.discountValue / 100).toFixed(2)} OFF`}
                    </span>

                    <span className="text-xs font-mono text-slate-300">
                      {promo.maxRedemptions == null
                        ? `${promo.usedCount} redemptions (unlimited)`
                        : `${promo.usedCount} / ${promo.maxRedemptions} redemptions (${pct}%)`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-mono border transition-colors ${
                        promo.active
                          ? 'bg-amber-500/10 text-amber-300 border-amber-500/20 hover:bg-amber-500/20'
                          : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20 hover:bg-emerald-500/20'
                      }`}
                      onClick={() => setActive(promo, !promo.active)}
                    >
                      {promo.active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      <span>{promo.active ? 'Halt Campaign' : 'Activate Campaign'}</span>
                    </button>

                    <button
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                      disabled={savingId === promo.id}
                      onClick={() => save(promo)}
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{savingId === promo.id ? 'Saving…' : 'Save Changes'}</span>
                    </button>

                    <button
                      className="p-1.5 rounded-lg text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-colors"
                      onClick={() => setConfirmDelete(promo)}
                      title="Delete code"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Form Fields */}
                <PromoFields draft={promo} onChange={(patch) => patchLocal(promo.id, patch)} />

                {/* Active Window */}
                <div className="text-xs font-mono text-slate-400 pt-1 flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Valid Window: {fmtDateTime(promo.startsAt)} → {fmtDateTime(promo.endsAt)}</span>
                </div>

                {msg[promo.id] && (
                  <div>
                    <span
                      className={`text-xs font-mono px-2 py-0.5 rounded border ${
                        msg[promo.id].startsWith('Error')
                          ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      }`}
                    >
                      {msg[promo.id]}
                    </span>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete !== null}
        title="Delete Promo Code?"
        message={`Permanently remove promo code "${confirmDelete?.code}". Redemptions records tied to it will also be deleted.`}
        confirmLabel="Delete Code"
        tone="danger"
        onConfirm={() => confirmDelete && remove(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  )
}
