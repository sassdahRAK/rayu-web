'use client'
export const dynamic = 'force-dynamic'

/**
 * Models: the signed-in user's hosted model catalog.
 * Displays active usable models (`allowedModels`) AND discoverable restricted /
 * policy-gated models (`hostedModels` with `accessStatus` requiring approval or
 * policy acceptance). Selecting a locked restricted model shows the admin-request
 * / policy-acceptance notice with a direct link to `/dashboard/models/request/[code]`.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Copy,
  FileCheck2,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react'
import { apiUrl } from '@/lib/config'
import { isModelAvailable, type ModelAvailabilityFields } from '@/lib/modelAvailability'
import { ModelDiscountBadge } from '@/components/ModelDiscountBadge'
import { useCustomer } from '@/lib/useCustomer'
import { EmptyState, PageHeader, Skeleton } from '@/components/app/ui'

type ModelAccessStatus =
  | 'allowed'
  | 'policy_acceptance_required'
  | 'identity_verification_required'
  | 'request_required'
  | 'request_pending'
  | 'request_rejected'
  | 'plan_required'
  | 'restricted'
  | 'denied'
  | 'disabled'

interface AllowedModel extends ModelAvailabilityFields {
  code: string
  label: string
  description: string | null
  creditMultiplier: number
  creditPricePer1M: {
    input: number
    output: number
    cacheRead: number
    cacheWrite: number
  }
  discountPercent?: number
  contextWindow: number | null
  maxInputTokens?: number | null
  maxOutputTokens?: number | null
  supportsReasoning: boolean
  supportsImage: boolean
  supportsTools: boolean
  accessMode?: 'public' | 'restricted'
  accessStatus?: ModelAccessStatus
  requiresPolicy?: boolean
  policyVersion?: number | null
  policyTitle?: string | null
  requestUrl?: string | null
}

/** GET /me/entitlements: only the fields this page reads. */
interface Entitlements {
  plan: { code: string; name: string }
  creditConfig: { tokensPerCredit: number }
  allowedModels?: AllowedModel[]
  hostedModels?: AllowedModel[]
}

function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}k`
  return n.toLocaleString()
}

const cardClass =
  'rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5'
const tagClass =
  'rounded border border-[var(--hairline)] px-2 py-1 font-mono text-[10px] text-[var(--mute)]'

function isGovernanceLocked(m: AllowedModel): boolean {
  return (
    m.accessStatus === 'request_required' ||
    m.accessStatus === 'request_pending' ||
    m.accessStatus === 'request_rejected' ||
    m.accessStatus === 'policy_acceptance_required' ||
    m.accessStatus === 'identity_verification_required'
  )
}

export default function ModelsPage() {
  const { token, ready, authError } = useCustomer()
  const [ent, setEnt] = useState<Entitlements | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [search, setSearch] = useState('')
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [selectedLockedModel, setSelectedLockedModel] = useState<AllowedModel | null>(null)

  useEffect(() => {
    if (!token) return
    let canceled = false
    void (async () => {
      try {
        const res = await fetch(apiUrl('/me/entitlements'), {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) {
          if (!canceled) setLoadFailed(true)
          return
        }
        const data = (await res.json()) as Entitlements
        if (!canceled) {
          setEnt(data)
          setLoadFailed(false)
        }
      } catch {
        if (!canceled) setLoadFailed(true)
      }
    })()
    return () => {
      canceled = true
    }
  }, [token])

  const allowedModels = useMemo(
    () => (ent?.allowedModels ?? []).filter((m) => isModelAvailable(m)),
    [ent],
  )

  const restrictedModels = useMemo(() => {
    const allowedCodes = new Set(allowedModels.map((m) => m.code))
    return (ent?.hostedModels ?? []).filter(
      (m) => isModelAvailable(m) && !allowedCodes.has(m.code) && isGovernanceLocked(m),
    )
  }, [ent, allowedModels])

  const filteredAllowed = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return allowedModels
    return allowedModels.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        (m.description ?? '').toLowerCase().includes(q),
    )
  }, [allowedModels, search])

  const filteredRestricted = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return restrictedModels
    return restrictedModels.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        (m.description ?? '').toLowerCase().includes(q),
    )
  }, [restrictedModels, search])

  function copyCode(code: string) {
    void navigator.clipboard.writeText(code)
    setCopiedCode(code)
    setTimeout(() => setCopiedCode(null), 2000)
  }

  if (!ready) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Develop"
          title="Models"
          description="Models you can use with Rayu."
        />
        <Skeleton h={40} />
        <Skeleton h={240} />
      </div>
    )
  }

  if (authError) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Develop" title="Models" />
        <div className={cardClass}>
          <p className="text-[13px] leading-[1.5] text-[var(--danger)]">{authError}</p>
        </div>
      </div>
    )
  }

  if (!token) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Develop" title="Models" />
        <div className={cardClass}>
          <p className="text-[13px] leading-[1.5] text-[var(--body)]">
            Please sign in to view the model catalog.
          </p>
        </div>
      </div>
    )
  }

  const tokensPerCredit = ent?.creditConfig.tokensPerCredit ?? 0
  const totalCount = allowedModels.length + restrictedModels.length

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Develop"
        title="Models"
        description={
          tokensPerCredit > 0
            ? `Models you can use with Rayu. 1 credit is about ${compact(tokensPerCredit)} tokens at 1.0×.`
            : 'Models you can use with Rayu.'
        }
        actions={
          <Link
            href="/dashboard/plan"
            className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]"
          >
            See plans
          </Link>
        }
      />

      <div className="relative max-w-sm">
        <Search
          size={14}
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--mute)]"
        />
        <input
          type="text"
          placeholder="Search model code, name, or description"
          aria-label="Search models"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 w-full rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] pl-9 pr-3 text-[13px] text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--mute)] focus:border-[var(--primary)]"
        />
      </div>

      {/* Inline banner shown immediately when user selects a locked/restricted model */}
      {selectedLockedModel && (
        <div
          role="alert"
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 sm:p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <ShieldAlert size={18} className="mt-0.5 shrink-0 text-amber-400" aria-hidden />
              <div className="space-y-1.5">
                <div className="text-[13.5px] font-semibold text-[var(--ink-strong)]">
                  {selectedLockedModel.accessStatus === 'policy_acceptance_required'
                    ? `Policy acceptance required for ${selectedLockedModel.label}`
                    : selectedLockedModel.accessStatus === 'identity_verification_required'
                      ? `Identity verification required for ${selectedLockedModel.label}`
                      : selectedLockedModel.accessStatus === 'request_pending'
                        ? `Access request pending review for ${selectedLockedModel.label}`
                        : `Administrator approval required for ${selectedLockedModel.label}`}
                </div>
                <p className="m-0 text-[12.5px] leading-[1.55] text-[var(--body)]">
                  {selectedLockedModel.accessStatus === 'policy_acceptance_required'
                    ? `You have been granted access to ${selectedLockedModel.code}, but you must review and accept the active usage policy${selectedLockedModel.policyVersion ? ` (v${selectedLockedModel.policyVersion})` : ''} before using this model.`
                    : selectedLockedModel.accessStatus === 'identity_verification_required'
                      ? `Your active plan includes access to ${selectedLockedModel.code}. Complete one-time identity verification and accept the usage policy to activate it.`
                      : selectedLockedModel.accessStatus === 'request_pending'
                        ? `Your request to use ${selectedLockedModel.code} has been submitted and is waiting for an administrator to review your identity verification.`
                        : `You must request access from an administrator through the link below (or subscribe to an eligible plan) and accept the usage policy to use ${selectedLockedModel.code}.`}
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-2.5">
                  <Link
                    href={`/dashboard/models/request/${encodeURIComponent(selectedLockedModel.code)}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--primary)] px-3 text-[12px] font-semibold text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
                  >
                    {selectedLockedModel.accessStatus === 'policy_acceptance_required'
                      ? 'Review & Accept Policy'
                      : selectedLockedModel.accessStatus === 'identity_verification_required'
                        ? 'Verify Identity & Activate'
                        : selectedLockedModel.accessStatus === 'request_pending'
                          ? 'View Request Status'
                          : 'Open Access Request & Policy Form'}
                    <ArrowRight size={13} aria-hidden />
                  </Link>
                  <span className="font-mono text-[11px] text-[var(--mute)]">
                    /dashboard/models/request/{selectedLockedModel.code}
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedLockedModel(null)}
              aria-label="Dismiss notice"
              className="rounded-md p-1 text-[var(--mute)] hover:bg-[var(--canvas-soft)] hover:text-[var(--ink)]"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}

      {loadFailed ? (
        <div className={cardClass}>
          <p className="text-[13px] leading-[1.5] text-[var(--danger)]">
            Could not load your model catalog right now. Try again in a moment.
          </p>
        </div>
      ) : ent == null ? (
        <>
          <Skeleton h={40} />
          <Skeleton h={220} />
        </>
      ) : totalCount === 0 ? (
        <EmptyState
          title="No hosted models on your plan"
          description="Hosted models come with a paid plan. Upgrade to unlock the catalog, or use your own provider keys with an API key."
          action={
            <Link
              href="/dashboard/plan"
              className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
            >
              View plans
            </Link>
          }
        />
      ) : filteredAllowed.length === 0 && filteredRestricted.length === 0 ? (
        <EmptyState
          title="No models match your search"
          description={`Nothing in your catalog of ${totalCount} models matches “${search.trim()}”.`}
        />
      ) : (
        <div className="space-y-8">
          {filteredAllowed.length > 0 && (
            <section className="space-y-3">
              {filteredRestricted.length > 0 && (
                <h2 className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--mute)]">
                  Active Models ({filteredAllowed.length})
                </h2>
              )}
              <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(280px,1fr))]">
                {filteredAllowed.map((m) => (
                  <div key={m.code} className={`${cardClass} flex flex-col justify-between`}>
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[13.5px] font-medium text-[var(--ink-strong)]">
                          {m.label}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <ModelDiscountBadge discountPercent={m.discountPercent} />
                          {m.creditMultiplier !== 1 && (
                            <span className="shrink-0 rounded-full border border-[var(--hairline)] px-2 py-0.5 font-mono text-[10px] text-[var(--mute)]">
                              {m.creditMultiplier}×
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyCode(m.code)}
                        aria-label={`Copy model ID ${m.code}`}
                        className="mt-1 flex w-full items-center justify-between gap-2 rounded-[6px] text-left font-mono text-[11px] text-[var(--mute)] transition-colors hover:text-[var(--ink)]"
                      >
                        <code className="truncate">{m.code}</code>
                        {copiedCode === m.code ? (
                          <Check size={12} aria-hidden className="shrink-0 text-[var(--primary-text)]" />
                        ) : (
                          <Copy size={12} aria-hidden className="shrink-0" />
                        )}
                      </button>
                      <p className="mt-3 hidden min-h-10 text-[12px] leading-[1.45] text-[var(--mute)] sm:block">
                        {m.description ?? 'No model description has been published yet.'}
                      </p>
                    </div>

                    <div className="mt-4">
                      <div className="grid grid-cols-3 gap-2 border-t border-[var(--hairline)] pt-3">
                        {(
                          [
                            ['Input', m.creditPricePer1M.input],
                            ['Output', m.creditPricePer1M.output],
                            ['Cache', m.creditPricePer1M.cacheRead],
                          ] as const
                        ).map(([label, value]) => (
                          <div key={label} className="rounded-[8px] bg-[var(--canvas)] px-2 py-1.5">
                            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--mute)]">
                              {label}
                            </div>
                            <div className="mt-0.5 font-mono text-[11px] font-semibold text-[var(--ink)]">
                              {compact(value)} credits / 1M
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {m.contextWindow != null && (
                          <span className={tagClass}>{compact(m.contextWindow)} context</span>
                        )}
                        {m.maxInputTokens != null && m.maxInputTokens !== m.contextWindow && (
                          <span className={tagClass}>{compact(m.maxInputTokens)} max in</span>
                        )}
                        {m.maxOutputTokens != null && (
                          <span className={tagClass}>{compact(m.maxOutputTokens)} max out</span>
                        )}
                        {m.supportsReasoning && <span className={tagClass}>Reasoning</span>}
                        {m.supportsImage && <span className={tagClass}>Vision</span>}
                        {m.supportsTools && <span className={tagClass}>Tools</span>}
                        {m.requiresPolicy && (
                          <Link
                            href={`/dashboard/models/request/${encodeURIComponent(m.code)}`}
                            className="rounded border border-[var(--hairline)] px-2 py-1 font-mono text-[10px] text-[var(--primary-text)] hover:border-[var(--primary)]"
                          >
                            Policy v{m.policyVersion ?? 1}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {filteredRestricted.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="m-0 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-400">
                  Restricted &amp; Approval-Required Models ({filteredRestricted.length})
                </h2>
                <span className="text-[11px] text-[var(--mute)]">
                  Select a model to request admin access &amp; accept its usage policy
                </span>
              </div>
              <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(280px,1fr))]">
                {filteredRestricted.map((m) => {
                  const statusBadge =
                    m.accessStatus === 'policy_acceptance_required' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
                        <FileCheck2 size={10} aria-hidden />
                        Accept Policy
                      </span>
                    ) : m.accessStatus === 'identity_verification_required' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] text-sky-400">
                        <ShieldCheck size={10} aria-hidden />
                        Verify Identity
                      </span>
                    ) : m.accessStatus === 'request_pending' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 font-mono text-[10px] text-sky-400">
                        <Clock size={10} aria-hidden />
                        Pending Review
                      </span>
                    ) : m.accessStatus === 'request_rejected' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/35 bg-rose-500/10 px-2 py-0.5 font-mono text-[10px] text-rose-400">
                        <AlertTriangle size={10} aria-hidden />
                        Declined · Re-apply
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-400">
                        <Lock size={10} aria-hidden />
                        Request Access
                      </span>
                    )

                  return (
                    <div
                      key={m.code}
                      onClick={() => setSelectedLockedModel(m)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setSelectedLockedModel(m)
                        }
                      }}
                      className={`${cardClass} flex cursor-pointer flex-col justify-between transition-colors hover:border-amber-500/50`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-[13.5px] font-medium text-[var(--ink-strong)]">
                            {m.label}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <ModelDiscountBadge discountPercent={m.discountPercent} />
                            {statusBadge}
                          </div>
                        </div>
                        <div className="mt-1 font-mono text-[11px] text-[var(--mute)]">
                          <code>{m.code}</code>
                        </div>
                        <p className="mt-3 min-h-10 text-[12px] leading-[1.45] text-[var(--mute)]">
                          {m.description ?? 'Restricted model requiring administrator approval and policy agreement.'}
                        </p>
                      </div>

                      <div className="mt-4 border-t border-[var(--hairline)] pt-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10.5px] text-[var(--mute)]">
                            {m.policyTitle ? `${m.policyTitle} (v${m.policyVersion ?? 1})` : 'Policy required'}
                          </span>
                          <Link
                            href={`/dashboard/models/request/${encodeURIComponent(m.code)}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--primary-text)] hover:underline"
                          >
                            {m.accessStatus === 'policy_acceptance_required'
                              ? 'Accept policy'
                              : m.accessStatus === 'identity_verification_required'
                                ? 'Verify identity'
                                : m.accessStatus === 'request_pending'
                                  ? 'View status'
                                  : 'Request access'}
                            <ArrowRight size={12} aria-hidden />
                          </Link>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
