'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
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
import { PromoCode, PromoOwner, readPlanList } from '../../types'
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
  Copy,
  Link2,
} from 'lucide-react'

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

type PromoState = 'active' | 'scheduled' | 'expired' | 'halted' | 'out_of_stock'

/**
 * Derived stock status. `usedCount` stays the single source of truth — there is
 * no stored state to drift, and `maxRedemptions` is a total cap (the per-account
 * limit of 1 is structural).
 */
function promoState(p: PromoCode, now = Date.now()): PromoState {
  if (!p.active) return 'halted'
  if (p.endsAt && new Date(p.endsAt).getTime() < now) return 'expired'
  if (p.startsAt && new Date(p.startsAt).getTime() > now) return 'scheduled'
  if (p.maxRedemptions != null && p.usedCount >= p.maxRedemptions) return 'out_of_stock'
  return 'active'
}

const PROMO_STATE_BADGE: Record<
  PromoState,
  { label: string; tone: 'active' | 'warn' | 'danger' | 'info' | 'default' }
> = {
  active: { label: 'ACTIVE', tone: 'active' },
  scheduled: { label: 'SCHEDULED', tone: 'info' },
  expired: { label: 'EXPIRED', tone: 'warn' },
  halted: { label: 'HALTED', tone: 'default' },
  out_of_stock: { label: 'OUT OF STOCK', tone: 'danger' },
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
  | 'ownerUserId'
  | 'ownerRewardCredits'
  | 'redeemerRewardCredits'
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
  ownerUserId: null,
  ownerRewardCredits: 0,
  redeemerRewardCredits: 0,
}

/**
 * Debounced user search + selected-account chip.
 *
 * The backend only resolves the owner for saved rows, so for a fresh create
 * draft the picked user is held locally until `selected` (from `promo.owner`)
 * arrives. Fetch errors deliberately leave the result list empty — a search
 * failure must not break the form.
 */
function OwnerPicker({
  value,
  selected,
  onChange,
  apiFetch,
}: {
  value: number | null
  selected: PromoOwner | null
  onChange: (patch: Partial<Pick<Editable, 'ownerUserId' | 'ownerRewardCredits'>>) => void
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
}) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState<PromoOwner[]>([])
  const [picked, setPicked] = useState<PromoOwner | null>(null)

  // `selected` is the SAVED owner (from the promo row); after the admin picks a
  // different account it is stale, so it only applies while its id still matches
  // the draft value — otherwise the chip would show the previous owner's email.
  const shown =
    value == null
      ? null
      : selected && selected.id === value
        ? selected
        : picked && picked.id === value
          ? picked
          : null

  useEffect(() => {
    const term = q.trim()
    if (!term) {
      setResults([])
      return
    }
    let cancelled = false
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const res = await apiFetch(
            `/admin/users?search=${encodeURIComponent(term)}&pageSize=6`
          )
          if (!res.ok) {
            if (!cancelled) setResults([])
            return
          }
          const data = (await res.json()) as { items?: PromoOwner[] }
          if (!cancelled) setResults((data.items ?? []).slice(0, 6))
        } catch {
          if (!cancelled) setResults([])
        }
      })()
    }, 350)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [q, apiFetch])

  return (
    <div>
      <div className="admin-field-label">Linked Account (referral owner)</div>
      {value != null ? (
        <div className="flex items-center gap-2 h-10 px-3 rounded-lg bg-white/5 border border-white/10">
          <Link2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="text-xs font-mono text-slate-200 truncate">
            {shown ? shown.email ?? shown.displayName ?? `#${shown.id}` : `User #${value}`}
          </span>
          {shown?.email && shown.displayName && (
            <span className="text-xs text-slate-500 truncate">{shown.displayName}</span>
          )}
          <button
            type="button"
            className="ml-auto text-[11px] font-mono text-rose-300 hover:text-rose-200 shrink-0"
            onClick={() => {
              setPicked(null)
              setQ('')
              setResults([])
              onChange({ ownerUserId: null, ownerRewardCredits: 0 })
            }}
          >
            Clear
          </button>
        </div>
      ) : (
        <div className="relative">
          <input
            className="admin-input w-full text-xs"
            placeholder="Search by email or name…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {results.length > 0 && (
            <div className="absolute z-20 mt-1 w-full rounded-lg border border-white/10 bg-[var(--bg2)] shadow-xl max-h-56 overflow-auto">
              {results.map((u) => (
                <button
                  type="button"
                  key={u.id}
                  className="w-full text-left px-3 py-2 hover:bg-white/5 transition-colors"
                  onClick={() => {
                    setPicked(u)
                    setQ('')
                    setResults([])
                    onChange({ ownerUserId: u.id })
                  }}
                >
                  <div className="text-xs font-mono text-slate-200 truncate">
                    {u.email ?? u.displayName ?? `#${u.id}`}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {u.displayName ? `${u.displayName} · ` : ''}#{u.id} · {u.status}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function PromoFields({
  draft,
  owner,
  apiFetch,
  planOptions,
  onChange,
}: {
  draft: Editable
  owner: PromoOwner | null
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  /** Every plan code from the one plan catalogue, in ladder order. */
  planOptions: string[]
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

      <Field label="Total Redemption Limit (blank = ∞)">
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
        <span className="block mt-1 text-[11px] text-slate-500 font-sans">
          Total across all accounts. Each account can redeem a code once.
        </span>
      </Field>

      <OwnerPicker
        value={draft.ownerUserId ?? null}
        selected={owner}
        apiFetch={apiFetch}
        onChange={onChange}
      />

      <Field label="Owner reward per redemption (credits)">
        <input
          type="number"
          min={0}
          disabled={draft.ownerUserId == null}
          className="admin-input w-full font-mono text-xs disabled:opacity-40 disabled:cursor-not-allowed"
          placeholder={draft.ownerUserId == null ? 'Link an account first' : '0'}
          value={draft.ownerRewardCredits ?? 0}
          onChange={(e) =>
            onChange({ ownerRewardCredits: Math.max(0, Math.round(Number(e.target.value) || 0)) })
          }
        />
      </Field>

      <Field label="New-account reward (credits)">
        <input
          type="number"
          min={0}
          className="admin-input w-full font-mono text-xs"
          value={draft.redeemerRewardCredits ?? 0}
          onChange={(e) =>
            onChange({ redeemerRewardCredits: Math.max(0, Math.round(Number(e.target.value) || 0)) })
          }
        />
      </Field>

      <div className="col-span-1 md:col-span-2 lg:col-span-3 text-[11px] text-slate-500 font-sans -mt-1">
        Rewards are paid only after a real paid plan purchase. The linked account can share the code; it cannot create codes.
      </div>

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
          Applicable Plans (empty = eligible for all personal and team plans)
        </div>
        <div className="flex flex-wrap gap-2">
          {planOptions.map((p) => {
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
  const { apiFetch, token, can } = useAdmin()
  const canEditPromo = can('promo.edit')
  const canViewPlans = can('plans.view')
  const [promos, setPromos] = useState<PromoCode[]>([])
  const [loaded, setLoaded] = useState(false)
  const [draft, setDraft] = useState<Editable>(EMPTY_DRAFT)
  const [creating, setCreating] = useState(false)
  const [msg, setMsg] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<PromoCode | null>(null)
  /** Plan codes for the "Applicable Plans" picker, read from the one catalogue. */
  const [planOptions, setPlanOptions] = useState<string[]>([])
  // Transient "Copied!" marker, keyed `${promoId}:link` / `${promoId}:code`.
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  function copyText(key: string, text: string) {
    try {
      void navigator.clipboard
        ?.writeText(text)
        .then(() => {
          setCopiedKey(key)
          window.setTimeout(() => setCopiedKey((k) => (k === key ? null : k)), 1500)
        })
        .catch(() => {})
    } catch {
      /* clipboard unavailable (insecure context) — ignore */
    }
  }

  const reload = useCallback(async () => {
    const [res, plansRes] = await Promise.all([
      apiFetch('/admin/promo-codes'),
      canViewPlans ? apiFetch('/admin/plans') : Promise.resolve(null),
    ])
    if (res.ok) setPromos((await res.json()) as PromoCode[])
    if (plansRes?.ok) {
      // Ladder order: the backend sorts by tier, but fall back to price for an
      // older payload that has no tier.
      const plans = readPlanList(await plansRes.json())
      plans.sort((a, b) => {
        const aTier = Number.isFinite(a.tier)
        const bTier = Number.isFinite(b.tier)
        if (aTier && bTier) return a.tier - b.tier
        if (aTier !== bTier) return aTier ? -1 : 1
        return a.priceCents - b.priceCents
      })
      setPlanOptions(plans.map((p) => p.code))
    }
    setLoaded(true)
  }, [apiFetch, canViewPlans])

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
      ownerUserId: d.ownerUserId ?? null,
      ownerRewardCredits: d.ownerRewardCredits ?? 0,
      redeemerRewardCredits: d.redeemerRewardCredits ?? 0,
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
  const outOfStockPromos = promos.filter(
    (p) => p.maxRedemptions != null && p.usedCount >= p.maxRedemptions
  ).length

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
          label="Slots Taken"
          value={totalRedemptions.toLocaleString()}
          icon={<Users className="w-4 h-4 text-purple-400" />}
          tone="purple"
        />
        <StatCard
          label="Out of Stock"
          value={outOfStockPromos.toLocaleString()}
          icon={<AlertTriangle className="w-4 h-4 text-rose-400" />}
          tone="rose"
        />
      </StatGrid>

      {/* Create Promo Card */}
      {canEditPromo && (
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

        <PromoFields
          draft={draft}
          owner={null}
          apiFetch={apiFetch}
          planOptions={planOptions}
          onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))}
        />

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
      )}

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
            const state = promoState(promo)
            const stateBadge = PROMO_STATE_BADGE[state]
            const exhausted =
              promo.maxRedemptions != null && promo.usedCount >= promo.maxRedemptions
            const left =
              promo.maxRedemptions != null
                ? Math.max(0, promo.maxRedemptions - promo.usedCount)
                : null
            const pct =
              promo.maxRedemptions != null && promo.maxRedemptions > 0
                ? Math.min(100, Math.round((promo.usedCount / promo.maxRedemptions) * 100))
                : null
            const barColor =
              pct != null && pct >= 100
                ? 'bg-rose-500'
                : pct != null && pct >= 80
                  ? 'bg-amber-400'
                  : 'bg-slate-500'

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

                    <Badge tone={stateBadge.tone} dot={state === 'active'}>
                      {stateBadge.label}
                    </Badge>

                    {exhausted && state !== 'out_of_stock' && (
                      <Badge tone="danger">
                        <AlertTriangle className="w-3 h-3" />
                        OUT OF STOCK
                      </Badge>
                    )}

                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/10 text-sky-300 border border-sky-500/25 text-xs font-mono font-bold">
                      {promo.discountType === 'percent'
                        ? `${promo.discountValue}% OFF`
                        : `$${(promo.discountValue / 100).toFixed(2)} OFF`}
                    </span>

                    <Badge tone={promo.owner ? 'info' : 'default'}>
                      {promo.owner
                        ? `Linked to ${promo.owner.email ?? promo.owner.displayName ?? `#${promo.owner.id}`}`
                        : 'No linked account'}
                    </Badge>

                    {(promo.ownerCreditsEarned ?? 0) > 0 && (
                      <span className="text-xs font-mono text-emerald-300">
                        Owner earned {promo.ownerCreditsEarned.toLocaleString()} credits
                      </span>
                    )}

                    <span className="inline-flex items-center gap-2 text-xs font-mono text-slate-300">
                      <span>
                        {promo.maxRedemptions == null
                          ? `${promo.usedCount} used (unlimited)`
                          : `${promo.usedCount} / ${promo.maxRedemptions} · ${left} left`}
                      </span>
                      <span
                        className="inline-block h-1.5 w-28 rounded-full bg-white/10 overflow-hidden"
                        title={promo.maxRedemptions == null ? 'Unlimited' : `${pct}% used`}
                      >
                        <span
                          className={`block h-full rounded-full ${barColor}`}
                          style={{ width: `${pct ?? 0}%` }}
                        />
                      </span>
                    </span>
                  </div>

                  {canEditPromo && (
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
                  )}
                </div>

                {/* Share link */}
                {promo.shareUrl && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                      Share link
                    </span>
                    <input
                      readOnly
                      value={promo.shareUrl}
                      className="admin-input flex-1 min-w-[220px] font-mono text-[11px]"
                      onFocus={(e) => e.currentTarget.select()}
                    />
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                      onClick={() => copyText(`${promo.id}:link`, promo.shareUrl)}
                    >
                      <Link2 className="w-3.5 h-3.5 text-sky-400" />
                      <span>{copiedKey === `${promo.id}:link` ? 'Copied!' : 'Copy Link'}</span>
                    </button>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-mono bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 transition-colors"
                      onClick={() => copyText(`${promo.id}:code`, promo.code)}
                    >
                      <Copy className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{copiedKey === `${promo.id}:code` ? 'Copied!' : 'Copy Code'}</span>
                    </button>
                  </div>
                )}

                {/* Form Fields */}
                <fieldset disabled={!canEditPromo} className="border-0 p-0 m-0 disabled:opacity-80">
                  <PromoFields
                    draft={promo}
                    owner={promo.owner}
                    apiFetch={apiFetch}
                    planOptions={planOptions}
                    onChange={(patch) => patchLocal(promo.id, patch)}
                  />
                </fieldset>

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
