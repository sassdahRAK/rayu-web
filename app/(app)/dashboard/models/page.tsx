'use client'
export const dynamic = 'force-dynamic'

/**
 * Models: the hosted model catalog from the old dashboard's "Hosted Models"
 * tab, moved to its own route unchanged in substance. The list is
 * `allowedModels` from GET /me/entitlements, searched over label/code/description.
 * Which models appear here is decided by the plan, so the page says so and
 * links to /dashboard/plan.
 *
 * Auth: gate on `!token` only. An email/password user holds a `rayu_session`
 * with no NextAuth cookie, so NextAuth's `unauthenticated` status is not
 * "signed out" (see lib/useCustomer).
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Check, Copy, Search } from 'lucide-react'
import { apiUrl } from '@/lib/config'
import { isModelAvailable, type ModelAvailabilityFields } from '@/lib/modelAvailability'
import { useCustomer } from '@/lib/useCustomer'
import { EmptyState, PageHeader, Skeleton } from '@/components/app/ui'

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
  contextWindow: number | null
  maxInputTokens?: number | null
  maxOutputTokens?: number | null
  supportsReasoning: boolean
  supportsImage: boolean
  supportsTools: boolean
}

/** GET /me/entitlements: only the fields this page reads. */
interface Entitlements {
  plan: { code: string; name: string }
  creditConfig: { tokensPerCredit: number }
  allowedModels?: AllowedModel[]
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

export default function ModelsPage() {
  const { token, ready, authError } = useCustomer()
  const [ent, setEnt] = useState<Entitlements | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [search, setSearch] = useState('')
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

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

  // The plan decides WHICH models this account may use; the backend decides
  // which of those are still servable. A disabled model the catalog still lists
  // is dropped here, so the page never advertises something that cannot run.
  // Missing availability fields mean "show it" (see lib/modelAvailability).
  const allowedModels = useMemo(
    () => (ent?.allowedModels ?? []).filter((m) => isModelAvailable(m)),
    [ent],
  )
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return allowedModels
    return allowedModels.filter(
      (m) =>
        m.label.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        (m.description ?? '').toLowerCase().includes(q),
    )
  }, [allowedModels, search])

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
      ) : allowedModels.length === 0 ? (
        <EmptyState
          title="No hosted models on your plan"
          description="Hosted models come with a paid plan. Upgrade to unlock the catalog, or use your own provider keys with an API key."
          action={
            <Link
              href="/dashboard/plan"
              className="inline-flex h-9 items-center gap-2 rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary)] transition-colors hover:bg-[var(--primary-soft)]"
            >
              View plans
            </Link>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No models match your search"
          description={`Nothing in your catalog of ${allowedModels.length} models matches “${search.trim()}”.`}
        />
      ) : (
        <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(280px,1fr))]">
          {filtered.map((m) => (
            <div key={m.code} className={`${cardClass} flex flex-col justify-between`}>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[13.5px] font-medium text-[var(--ink-strong)]">{m.label}</div>
                  {m.creditMultiplier !== 1 && (
                    <span className="shrink-0 rounded-full border border-[var(--hairline)] px-2 py-0.5 font-mono text-[10px] text-[var(--mute)]">
                      {m.creditMultiplier}×
                    </span>
                  )}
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
                <div className="grid grid-cols-2 gap-2 border-t border-[var(--hairline)] pt-3">
                  {(
                    [
                      ['Input', m.creditPricePer1M.input],
                      ['Output', m.creditPricePer1M.output],
                      ['Cache read', m.creditPricePer1M.cacheRead],
                      ['Cache write', m.creditPricePer1M.cacheWrite],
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
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
