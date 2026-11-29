'use client'
export const dynamic = 'force-dynamic'

/**
 * Settings: a display-only account view (profile, current plan, session).
 *
 * The migration plan forbids new backend endpoints and there is no
 * PATCH /me, so nothing here is editable: the profile comes straight from
 * the Rayu session the shell already resolved, the plan comes from
 * GET /me/entitlements, and the session card only explains where the Rayu
 * token lives and what signing out clears.
 *
 * Auth: CustomerShell already gates the whole app group, so this page does
 * not duplicate the gate. It renders after `ready` and treats `me === null`
 * as "show fallbacks", never as a redirect. The plan fetch fails into its own
 * card so a billing outage cannot blank the page.
 */
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { useCustomer } from '@/lib/useCustomer'
import { Button, money, PageHeader, Pill, Skeleton } from '@/components/app/ui'
import { useConfirmSignOut } from '@/components/app/ConfirmSignOut'

/** GET /me/entitlements: only the plan fields this page surfaces. */
interface Entitlements {
  plan: {
    code: string
    name: string
    priceCents: number
    availability: string
    currentPeriodEnd: string | null
  }
}

const cardClass = 'rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5'
const cardTitle = 'text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]'
const overline =
  'font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]'

const linkButtonClass =
  'inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)]'

/** Short date, or a plain word when there is no date to show. */
function dateLabel(value: string | null | undefined, empty: string): string {
  if (!value) return empty
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'None'
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/** Label/value row: mono overline label, 13px value. */
function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--hairline)] py-2.5 last:border-b-0">
      <span className={overline}>{label}</span>
      <span className="min-w-0 text-[13px] text-[var(--ink)]">{children}</span>
    </div>
  )
}

export default function SettingsPage() {
  const { token, me, ready, apiFetch, logout } = useCustomer()
  // Same confirm as the sidebar: one dialog component for every voluntary sign-out.
  const { requestSignOut, signOutDialog } = useConfirmSignOut(logout)

  const [ent, setEnt] = useState<Entitlements | null>(null)
  const [planLoading, setPlanLoading] = useState(false)
  const [planError, setPlanError] = useState('')

  const loadEntitlements = useCallback(
    async (signal?: AbortSignal) => {
      if (!token) return
      setPlanLoading(true)
      setPlanError('')
      try {
        const res = await apiFetch('/me/entitlements', { signal })
        if (!res.ok) throw new Error(`Error ${res.status}`)
        setEnt((await res.json()) as Entitlements)
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setPlanError(e instanceof Error ? e.message : String(e))
      } finally {
        if (!signal?.aborted) setPlanLoading(false)
      }
    },
    [token, apiFetch],
  )

  useEffect(() => {
    if (!token) return
    const ac = new AbortController()
    void loadEntitlements(ac.signal)
    return () => ac.abort()
  }, [token, loadEntitlements])

  const name = me?.displayName || me?.email || 'Account'
  const initial = name.charAt(0).toUpperCase()

  if (!ready) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Account"
          title="Settings"
          description="Your profile, current plan, and session details, read-only."
        />
        <Skeleton h={160} />
        <Skeleton h={160} />
        <Skeleton h={120} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Your profile, current plan, and session details, read-only."
      />

      {/* Profile ------------------------------------------------------------ */}
      <section className={cardClass}>
        <h2 className={cardTitle}>Profile</h2>
        <div className="mt-4 flex items-center gap-4">
          {me?.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={me.avatarUrl}
              alt=""
              className="h-14 w-14 shrink-0 rounded-full border border-[var(--hairline)] object-cover"
            />
          ) : (
            <div
              aria-hidden
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[var(--hairline)] bg-[var(--canvas-3)] font-mono text-lg font-semibold text-[var(--primary-text)]"
            >
              {initial}
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate text-[15px] font-semibold text-[var(--ink-strong)]">{name}</div>
            <div className="mt-0.5 text-[13px] text-[var(--mute)]">
              {me?.email ?? 'No email on this account'}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <DetailRow label="User ID">
            <span className="font-mono">{me ? `#${me.id}` : 'None'}</span>
          </DetailRow>
          <DetailRow label="Role">
            <Pill tone={me?.role === 'admin' ? 'warning' : 'default'} dot>
              {me?.role ?? 'None'}
            </Pill>
          </DetailRow>
        </div>

        <p className="mt-4 hidden text-[13px] leading-[1.5] text-[var(--mute)] sm:block">
          Profile details come from the sign-in provider you used (Google or email), so they cannot
          be edited here.
        </p>
      </section>

      {/* Plan --------------------------------------------------------------- */}
      <section className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className={cardTitle}>Plan</h2>
          <Link href="/dashboard/plan" className={linkButtonClass}>
            Manage plan
          </Link>
        </div>

        {planError ? (
          <div className="mt-4">
            <p className="text-[13px] leading-[1.5] text-[var(--danger)]">
              Could not load your plan: {planError}
            </p>
            <Button variant="outline" className="mt-3" onClick={() => void loadEntitlements()}>
              Try again
            </Button>
          </div>
        ) : planLoading || !ent ? (
          <Skeleton h={96} className="mt-4" />
        ) : (
          <div className="mt-4">
            <DetailRow label="Plan">
              <span className="font-semibold text-[var(--ink-strong)]">{ent.plan.name}</span>
            </DetailRow>
            <DetailRow label="Price">
              <span className="font-mono">
                {ent.plan.priceCents === 0 ? 'Free' : `${money(ent.plan.priceCents)}/mo`}
              </span>
            </DetailRow>
            <DetailRow label="Availability">
              <Pill tone={ent.plan.availability === 'active' ? 'positive' : 'warning'} dot>
                {ent.plan.availability === 'active' ? 'Available' : ent.plan.availability}
              </Pill>
            </DetailRow>
            <DetailRow label="Period ends">
              <span className="font-mono">
                {dateLabel(ent.plan.currentPeriodEnd, 'No paid period')}
              </span>
            </DetailRow>
          </div>
        )}
      </section>

      {/* Session ------------------------------------------------------------ */}
      <section className={cardClass}>
        <h2 className={cardTitle}>Session</h2>
        <p className="mt-2 max-w-2xl text-[13px] leading-[1.5] text-[var(--body)]">
          Your Rayu session lives in this browser (
          <span className="font-mono text-[12px]">rayu_session</span> in localStorage) and
          refreshes on its own, so the CLI, Studio, and this console keep working without
          re-entering passwords. Signing out clears it from this browser.
        </p>
        <div className="mt-4">
          <Button variant="danger" onClick={requestSignOut}>
            Sign out
          </Button>
        </div>
      </section>
      {signOutDialog}

      {/* Links -------------------------------------------------------------- */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px]">
        <Link href="/terms" className="text-[var(--primary-text)] hover:underline">
          Payment terms
        </Link>
        <Link href="/docs" className="text-[var(--primary-text)] hover:underline">
          Documentation
        </Link>
      </div>
    </div>
  )
}
