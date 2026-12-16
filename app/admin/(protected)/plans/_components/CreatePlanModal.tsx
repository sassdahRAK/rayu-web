'use client'

import { useState } from 'react'
import { Copy, Plus, X } from 'lucide-react'
import { Field, errorText } from '@/components/admin/ui'
import type { PlanAdminView, PlanVisibility } from '../../../types'

function slugifyPlanCode(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32)
}

/**
 * Create-or-clone dynamic plan modal (`POST /admin/plans` or
 * `POST /admin/plans/:code/clone`).
 */
export default function CreatePlanModal({
  plans,
  initialCloneFrom,
  apiFetch,
  onClose,
  onCreated,
}: {
  plans: PlanAdminView[]
  initialCloneFrom?: PlanAdminView | null
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>
  onClose: () => void
  onCreated: (createdCode: string) => Promise<void>
}) {
  const [cloneFromCode, setCloneFromCode] = useState(initialCloneFrom?.code ?? '')
  const [name, setName] = useState(initialCloneFrom ? `${initialCloneFrom.name} Copy` : '')
  const [code, setCode] = useState(
    initialCloneFrom ? slugifyPlanCode(`${initialCloneFrom.code}_copy`) : '',
  )
  const [codeEdited, setCodeEdited] = useState(Boolean(initialCloneFrom))
  const [isTeamPlan, setIsTeamPlan] = useState(initialCloneFrom?.isTeamPlan ?? false)
  const [visibility, setVisibility] = useState<PlanVisibility>(
    initialCloneFrom?.visibility ?? 'public',
  )
  const [inheritLowerTier, setInheritLowerTier] = useState(
    initialCloneFrom
      ? initialCloneFrom.visibility === 'public' && initialCloneFrom.inheritLowerTier
      : true,
  )
  const [priceUsd, setPriceUsd] = useState(
    initialCloneFrom ? (initialCloneFrom.priceCents / 100).toString() : '15',
  )
  const [tierInput, setTierInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const effectiveCode = codeEdited ? code.trim().toLowerCase() : slugifyPlanCode(name)
  const isValidCode = /^[a-z][a-z0-9_-]{1,31}$/.test(effectiveCode)

  function handleCloneSourceChange(nextSource: string) {
    setCloneFromCode(nextSource)
    if (!nextSource) {
      setName('')
      setCode('')
      setCodeEdited(false)
      setIsTeamPlan(false)
      setPriceUsd('15')
      return
    }
    const src = plans.find((p) => p.code === nextSource)
    if (!src) return
    setIsTeamPlan(src.isTeamPlan)
    setPriceUsd((src.priceCents / 100).toString())
    if (visibility === 'public') {
      setInheritLowerTier(src.inheritLowerTier)
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !isValidCode) return
    setBusy(true)
    setError('')
    try {
      const parsedTier = tierInput.trim() !== '' ? Math.round(Number(tierInput)) : undefined
      let res: Response
      if (cloneFromCode) {
        res = await apiFetch(`/admin/plans/${encodeURIComponent(cloneFromCode)}/clone`, {
          method: 'POST',
          body: JSON.stringify({
            code: effectiveCode,
            name: name.trim(),
            visibility,
            inheritLowerTier: visibility === 'private' ? false : inheritLowerTier,
            ...(parsedTier !== undefined && Number.isFinite(parsedTier) ? { tier: parsedTier } : {}),
          }),
        })
      } else {
        const priceCents = Math.max(0, Math.round((Number(priceUsd) || 0) * 100))
        res = await apiFetch('/admin/plans', {
          method: 'POST',
          body: JSON.stringify({
            code: effectiveCode,
            name: name.trim(),
            isTeamPlan,
            visibility,
            inheritLowerTier: visibility === 'private' ? false : inheritLowerTier,
            priceCents,
            ...(parsedTier !== undefined && Number.isFinite(parsedTier) ? { tier: parsedTier } : {}),
          }),
        })
      }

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
      aria-label={cloneFromCode ? 'Clone Plan' : 'Create Dynamic Plan'}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-white/15 bg-[var(--bg2)] p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              {cloneFromCode ? <Copy className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-white m-0">
                {cloneFromCode ? `Clone "${cloneFromCode}"` : 'New Dynamic Plan'}
              </h3>
              <p className="text-xs text-slate-400 m-0">
                Create a public ladder tier or a private custom plan for specific accounts.
              </p>
            </div>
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

        <form onSubmit={(e) => void submit(e)} className="space-y-4">
          <Field label="Start from">
            <select
              className="admin-select w-full text-sm"
              value={cloneFromCode}
              onChange={(e) => handleCloneSourceChange(e.target.value)}
            >
              <option value="">Blank plan</option>
              {plans
                .filter((p) => p.availability !== 'retired')
                .map((p) => (
                  <option key={p.code} value={p.code}>
                    Clone from {p.name} ({p.code})
                  </option>
                ))}
            </select>
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field label="Display Name">
              <input
                required
                className="admin-input w-full text-sm"
                placeholder="e.g. Agency VIP"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>

            <Field label="Plan Slug (immutable)">
              <input
                required
                className="admin-input w-full font-mono text-sm"
                placeholder="agency_vip"
                value={effectiveCode}
                onChange={(e) => {
                  setCodeEdited(true)
                  setCode(e.target.value)
                }}
              />
              <div className="text-[10px] font-mono text-slate-400 mt-1">
                {effectiveCode && !isValidCode
                  ? '2-32 chars: lowercase letters, digits, underscores; start with a letter.'
                  : 'Used in URLs, promos, and model allowlists.'}
              </div>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                <option value="public">Public (shown on pricing page)</option>
                <option value="private">Private Custom (assigned users/orgs only)</option>
              </select>
            </Field>

            {!cloneFromCode && (
              <Field label="Audience">
                <select
                  className="admin-select w-full text-sm"
                  value={isTeamPlan ? 'team' : 'personal'}
                  onChange={(e) => setIsTeamPlan(e.target.value === 'team')}
                >
                  <option value="personal">Personal subscription</option>
                  <option value="team">Team / Organization pool</option>
                </select>
              </Field>
            )}

            {!cloneFromCode && (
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
            )}

            <Field label="Ladder Tier (optional)">
              <input
                type="number"
                min={1}
                placeholder="Auto-assign next free tier"
                className="admin-input w-full font-mono text-sm"
                value={tierInput}
                onChange={(e) => setTierInput(e.target.value)}
              />
            </Field>
          </div>

          {visibility === 'public' && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-white/10 bg-black/30 cursor-pointer">
              <input
                type="checkbox"
                className="mt-0.5 rounded border-white/20 text-[#895ef6] focus:ring-[#895ef6]/20"
                checked={inheritLowerTier}
                onChange={(e) => setInheritLowerTier(e.target.checked)}
              />
              <div>
                <div className="text-xs font-semibold text-slate-200">
                  Inherit features &amp; chat models from lower ladder tier
                </div>
                <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                  Turn off for standalone/niche plans (e.g. OCR-only or custom-bundle tiers).
                </div>
              </div>
            </label>
          )}

          {error && (
            <div className="text-xs font-mono px-3 py-2 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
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
              <span>{busy ? 'Creating…' : cloneFromCode ? 'Clone Plan' : 'Create Plan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
