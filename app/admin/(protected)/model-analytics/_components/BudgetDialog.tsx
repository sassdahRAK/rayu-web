'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { Field, errorText } from '@/components/admin/ui'
import { useAdmin } from '../../../AdminProvider'
import { modelsServedBy } from '../../../modelRoutes'
import type { HostedModel, Provider } from '../../../types'
import { fmtTokens } from './format'
import type { BudgetType, ProviderBudgetItem, ResetCycle } from './types'

export interface BudgetDialogProps {
  open: boolean
  budget: ProviderBudgetItem | null
  initialProviderId?: number | null
  initialBudgetType?: BudgetType
  providers: Provider[]
  models: HostedModel[]
  onClose: () => void
  onSaved: () => Promise<void> | void
}

const RESET_CYCLE_OPTIONS: Array<{ value: ResetCycle; label: string }> = [
  { value: 'none', label: 'No reset (fixed period)' },
  { value: 'daily', label: 'Daily (resets 00:00 UTC)' },
  { value: 'monthly', label: 'Monthly (resets on start-day UTC)' },
]

function todayUtcDate(): string {
  return new Date().toISOString().slice(0, 10)
}

function toUtcDateInput(iso: string | null | undefined): string {
  if (!iso) return ''
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toISOString().slice(0, 10)
}

function formatCentsInput(cents: number): string {
  return (cents / 100).toFixed(2)
}

/**
 * Modal dialog for creating or editing an upstream provider budget or flat-rate token quota.
 * Handles Escape/backdrop dismissal while blocking dismissal during an in-flight request.
 */
export function BudgetDialog({
  open,
  budget,
  initialProviderId = null,
  initialBudgetType = 'usd_budget',
  providers,
  models,
  onClose,
  onSaved,
}: BudgetDialogProps) {
  const { apiFetch } = useAdmin()
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  const llmProviders = useMemo(
    () => providers.filter((p) => (p.kind ?? 'llm') === 'llm' || p.id === budget?.providerId),
    [providers, budget?.providerId],
  )
  const providersRef = useRef({ llmProviders, providers })
  providersRef.current = { llmProviders, providers }

  const [providerId, setProviderId] = useState('')
  const [modelCode, setModelCode] = useState('')
  const [label, setLabel] = useState('')
  const [budgetType, setBudgetType] = useState<BudgetType>('usd_budget')
  const [budgetUsd, setBudgetUsd] = useState('')
  const [tokenQuota, setTokenQuota] = useState('')
  const [planCostUsd, setPlanCostUsd] = useState('')
  const [resetCycle, setResetCycle] = useState<ResetCycle>('none')
  const [periodStart, setPeriodStart] = useState(todayUtcDate)
  const [periodEnd, setPeriodEnd] = useState('')
  const [notes, setNotes] = useState('')
  const [active, setActive] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Reset draft only when the modal opens or target budget/prefill changes (never on background provider refreshes).
  useEffect(() => {
    if (!open) return
    setError(null)
    setWorking(false)
    if (budget) {
      setProviderId(String(budget.providerId))
      setModelCode(budget.modelCode ?? '')
      setLabel(budget.label)
      setBudgetType(budget.budgetType)
      setBudgetUsd(budget.budgetType === 'usd_budget' ? formatCentsInput(budget.budgetCents) : '')
      setTokenQuota(budget.budgetType === 'token_quota' ? budget.tokenQuota : '')
      setPlanCostUsd(budget.planCostCents > 0 ? formatCentsInput(budget.planCostCents) : '')
      setResetCycle(budget.resetCycle)
      setPeriodStart(toUtcDateInput(budget.periodStart) || todayUtcDate())
      setPeriodEnd(toUtcDateInput(budget.periodEnd))
      setNotes(budget.notes ?? '')
      setActive(budget.active)
    } else {
      const { llmProviders: llmList, providers: allList } = providersRef.current
      const defaultProvider =
        initialProviderId ??
        llmList[0]?.id ??
        allList[0]?.id ??
        null
      setProviderId(defaultProvider != null ? String(defaultProvider) : '')
      setModelCode('')
      setLabel('')
      setBudgetType(initialBudgetType)
      setBudgetUsd('')
      setTokenQuota('')
      setPlanCostUsd('')
      setResetCycle('none')
      setPeriodStart(todayUtcDate())
      setPeriodEnd('')
      setNotes('')
      setActive(true)
    }
  }, [open, budget, initialProviderId, initialBudgetType])

  // Populate default provider if providers finished loading after the create dialog opened.
  useEffect(() => {
    if (!open || budget || providerId !== '') return
    const fallback = llmProviders[0]?.id ?? providers[0]?.id
    if (fallback != null) {
      setProviderId(String(fallback))
    }
  }, [open, budget, providerId, llmProviders, providers])

  // Keep latest callbacks in refs so keydown/scroll-lock effects stay stable while typing.
  const closeRef = useRef(onClose)
  const workingRef = useRef(working)
  closeRef.current = onClose
  workingRef.current = working

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !workingRef.current) {
        closeRef.current()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  const numericProviderId = Number(providerId)
  const servedModels = useMemo(() => {
    if (!Number.isInteger(numericProviderId) || numericProviderId < 1) return []
    return modelsServedBy(models, numericProviderId)
  }, [models, numericProviderId])

  const unlinkedModelCode = useMemo(() => {
    if (!modelCode) return null
    return servedModels.some((m) => m.code === modelCode) ? null : modelCode
  }, [servedModels, modelCode])

  const normalizedQuotaPreview = useMemo(() => {
    const cleaned = tokenQuota.replace(/[\s,_]+/g, '')
    if (!cleaned || !/^\d+$/.test(cleaned)) return null
    const num = Number(cleaned)
    return Number.isFinite(num) ? fmtTokens(num) : null
  }, [tokenQuota])

  if (!open) return null

  const isEdit = budget !== null

  function handleProviderChange(nextValue: string) {
    setProviderId(nextValue)
    const nextId = Number(nextValue)
    if (modelCode && Number.isInteger(nextId) && nextId > 0) {
      const stillServed = modelsServedBy(models, nextId).some((m) => m.code === modelCode)
      if (!stillServed) setModelCode('')
    } else {
      setModelCode('')
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!isEdit && (!Number.isInteger(numericProviderId) || numericProviderId < 1)) {
      setError('Select an upstream provider.')
      return
    }

    const trimmedLabel = label.trim()
    if (!trimmedLabel) {
      setError('Enter a budget label.')
      return
    }
    if (trimmedLabel.length > 128) {
      setError('Label must be 128 characters or fewer.')
      return
    }

    let budgetCents = 0
    let cleanedQuota = '0'
    let planCostCents = 0

    if (budgetType === 'usd_budget') {
      const rawUsd = budgetUsd.trim()
      const parsedUsd = Number(rawUsd)
      if (!rawUsd || !Number.isFinite(parsedUsd) || parsedUsd < 0) {
        setError('Enter a valid non-negative USD budget amount.')
        return
      }
      budgetCents = Math.round(parsedUsd * 100)
      if (budgetCents > 2_147_483_647) {
        setError('USD budget exceeds the maximum supported cap ($21,474,836.47).')
        return
      }
    } else {
      cleanedQuota = tokenQuota.replace(/[\s,_]+/g, '')
      if (!cleanedQuota || !/^\d+$/.test(cleanedQuota)) {
        setError('Enter a whole non-negative token quota (e.g. 500000000).')
        return
      }
      if (BigInt(cleanedQuota) > 9_223_372_036_854_775_807n) {
        setError('Token quota exceeds the maximum 64-bit integer limit.')
        return
      }
      const rawPlanUsd = planCostUsd.trim()
      if (rawPlanUsd !== '') {
        const parsedPlanUsd = Number(rawPlanUsd)
        if (!Number.isFinite(parsedPlanUsd) || parsedPlanUsd < 0) {
          setError('Enter a valid non-negative plan cost in USD.')
          return
        }
        planCostCents = Math.round(parsedPlanUsd * 100)
        if (planCostCents > 2_147_483_647) {
          setError('Plan cost exceeds the maximum supported amount ($21,474,836.47).')
          return
        }
      }
    }

    if (!periodStart) {
      setError('Select a period start date.')
      return
    }

    const startIso =
      isEdit && budget && periodStart === toUtcDateInput(budget.periodStart)
        ? budget.periodStart
        : `${periodStart}T00:00:00.000Z`

    let endIso: string | null = null
    if (periodEnd) {
      endIso =
        isEdit && budget?.periodEnd && periodEnd === toUtcDateInput(budget.periodEnd)
          ? budget.periodEnd
          : `${periodEnd}T23:59:59.999Z`
      if (new Date(endIso) <= new Date(startIso)) {
        setError('Period end must be after period start.')
        return
      }
    }

    const trimmedModel = modelCode.trim()
    const trimmedNotes = notes.trim()
    if (trimmedNotes.length > 2000) {
      setError('Notes must be 2,000 characters or fewer.')
      return
    }

    const sharedFields = {
      label: trimmedLabel,
      budgetType,
      budgetCents,
      tokenQuota: cleanedQuota,
      planCostCents,
      resetCycle,
      periodStart: startIso,
      active,
    }

    const payload = isEdit
      ? {
          ...sharedFields,
          modelCode: trimmedModel || null,
          periodEnd: endIso,
          notes: trimmedNotes || null,
        }
      : {
          providerId: numericProviderId,
          ...sharedFields,
          ...(trimmedModel ? { modelCode: trimmedModel } : {}),
          ...(endIso ? { periodEnd: endIso } : {}),
          ...(trimmedNotes ? { notes: trimmedNotes } : {}),
        }

    setWorking(true)
    try {
      const res = await apiFetch(
        isEdit ? `/admin/model-analytics/budgets/${budget.id}` : '/admin/model-analytics/budgets',
        {
          method: isEdit ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      )
      if (!res.ok) {
        setError(await errorText(res))
        return
      }
      await onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save budget')
    } finally {
      setWorking(false)
    }
  }

  return (
    <div
      className="dialog-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !working) onClose()
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/10 bg-[var(--bg2)] p-6 shadow-2xl outline-none"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border)]">
          <div>
            <h2 id={titleId} className="m-0 text-lg font-bold text-white font-sans">
              {isEdit ? 'Edit Provider Budget' : 'Add Provider Budget'}
            </h2>
            <p className="m-0 mt-1 text-xs text-[var(--muted)] font-sans">
              Track prepaid USD balances or flat-rate token quotas against live gateway usage.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close budget dialog"
            disabled={working}
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-white hover:bg-white/5 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-xs font-mono"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Upstream Provider">
              <select
                className="admin-select w-full text-sm disabled:opacity-60"
                value={providerId}
                disabled={isEdit || working}
                onChange={(e) => handleProviderChange(e.target.value)}
              >
                {llmProviders.length === 0 && <option value="">No LLM providers found</option>}
                {llmProviders.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label ? `${p.label} (${p.name})` : p.name}
                    {!p.enabled ? ' — disabled' : ''}
                  </option>
                ))}
              </select>
              {isEdit && (
                <span className="block mt-1 text-[11px] text-[var(--muted)]">
                  Provider cannot be changed after creation.
                </span>
              )}
            </Field>

            <Field label="Model Scope (optional)">
              <select
                className="admin-select w-full text-sm"
                value={modelCode}
                disabled={working}
                onChange={(e) => setModelCode(e.target.value)}
              >
                <option value="">All models served by provider</option>
                {unlinkedModelCode && (
                  <option value={unlinkedModelCode}>{unlinkedModelCode} (current)</option>
                )}
                {servedModels.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.label ? `${m.label} (${m.code})` : m.code}
                    {!m.enabled ? ' — disabled' : ''}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field label="Budget Label">
            <input
              type="text"
              maxLength={128}
              required
              className="admin-input w-full text-sm"
              placeholder="e.g. DeepSeek Nov Wallet or Ollama Cloud Pro"
              value={label}
              disabled={working}
              onChange={(e) => setLabel(e.target.value)}
            />
          </Field>

          <div>
            <span className="admin-field-label">Budget Type</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={working}
                onClick={() => setBudgetType('usd_budget')}
                aria-pressed={budgetType === 'usd_budget'}
                className={`px-3 py-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                  budgetType === 'usd_budget'
                    ? 'border-[var(--green)] bg-[rgba(0,217,146,0.1)] text-white'
                    : 'border-[var(--border)] bg-[var(--bg3)] text-[var(--muted)] hover:text-white'
                }`}
              >
                <div className="text-xs font-mono font-semibold">USD Budget</div>
                <div className="text-[11px] opacity-75 mt-0.5">
                  Prepaid credit pool (e.g. DeepSeek, Anthropic)
                </div>
              </button>
              <button
                type="button"
                disabled={working}
                onClick={() => setBudgetType('token_quota')}
                aria-pressed={budgetType === 'token_quota'}
                className={`px-3 py-2.5 rounded-lg border text-left transition-all cursor-pointer ${
                  budgetType === 'token_quota'
                    ? 'border-[var(--green)] bg-[rgba(0,217,146,0.1)] text-white'
                    : 'border-[var(--border)] bg-[var(--bg3)] text-[var(--muted)] hover:text-white'
                }`}
              >
                <div className="text-xs font-mono font-semibold">Token Quota</div>
                <div className="text-[11px] opacity-75 mt-0.5">
                  Fixed token cap or flat-rate plan (e.g. Ollama, GLM)
                </div>
              </button>
            </div>
          </div>

          {budgetType === 'usd_budget' ? (
            <Field label="Budget Amount (USD)">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)] font-mono text-sm">
                  $
                </span>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  className="admin-input w-full pl-7 font-mono text-sm"
                  placeholder="100.00"
                  value={budgetUsd}
                  disabled={working}
                  onChange={(e) => setBudgetUsd(e.target.value)}
                />
              </div>
              <span className="block mt-1 text-[11px] text-[var(--muted)]">
                Stored as integer cents; real gateway micro-cent spend is subtracted automatically.
              </span>
            </Field>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Token Quota">
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  className="admin-input w-full font-mono text-sm"
                  placeholder="500000000"
                  value={tokenQuota}
                  disabled={working}
                  onChange={(e) => setTokenQuota(e.target.value)}
                />
                <span className="block mt-1 text-[11px] text-[var(--muted)] font-mono">
                  {normalizedQuotaPreview
                    ? `= ${normalizedQuotaPreview} tokens per cycle`
                    : 'Whole token count (e.g. 500000000 for 500M)'}
                </span>
              </Field>

              <Field label="Flat Plan Cost (USD, optional)">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)] font-mono text-sm">
                    $
                  </span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className="admin-input w-full pl-7 font-mono text-sm"
                    placeholder="20.00"
                    value={planCostUsd}
                    disabled={working}
                    onChange={(e) => setPlanCostUsd(e.target.value)}
                  />
                </div>
                <span className="block mt-1 text-[11px] text-[var(--muted)]">
                  Optional flat fee used to derive effective $/1M tokens.
                </span>
              </Field>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Reset Cycle">
              <select
                className="admin-select w-full text-sm"
                value={resetCycle}
                disabled={working}
                onChange={(e) => setResetCycle(e.target.value as ResetCycle)}
              >
                {RESET_CYCLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Period Start (UTC)">
              <input
                type="date"
                required
                className="admin-input w-full font-mono text-sm"
                value={periodStart}
                disabled={working}
                onChange={(e) => setPeriodStart(e.target.value)}
              />
            </Field>

            <Field label="Period End (UTC, optional)">
              <input
                type="date"
                className="admin-input w-full font-mono text-sm"
                value={periodEnd}
                disabled={working}
                onChange={(e) => setPeriodEnd(e.target.value)}
              />
            </Field>
          </div>

          <Field label="Notes (optional)">
            <textarea
              rows={2}
              maxLength={2000}
              className="admin-input w-full text-sm"
              placeholder="Account email, invoice reference, or capacity notes…"
              value={notes}
              disabled={working}
              onChange={(e) => setNotes(e.target.value)}
            />
          </Field>

          <label className="inline-flex items-center gap-2.5 text-xs font-mono text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20"
              checked={active}
              disabled={working}
              onChange={(e) => setActive(e.target.checked)}
            />
            <span>Active — include in live capacity totals and unbudgeted-provider checks</span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              className="btn-ghost text-xs py-2 px-4 disabled:opacity-50"
              disabled={working}
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary text-xs py-2 px-4 disabled:opacity-50"
              disabled={working}
            >
              {working ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
