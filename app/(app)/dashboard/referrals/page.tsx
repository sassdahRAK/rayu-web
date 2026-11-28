'use client'
export const dynamic = 'force-dynamic'

/**
 * Referrals & Promo Codes — same page, same endpoint (GET /me/referrals), same
 * one-code-per-account rules; only the chrome moved to the console's hairline
 * primitives. The marketing `.container` layout is gone; the shell's sidebar
 * now frames it.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { useCustomer } from '@/lib/useCustomer'
import {
  Button,
  DataTable,
  EmptyState,
  PageHeader,
  Pill,
  Skeleton,
  Stat,
  StatRow,
  Surface,
  type PillTone,
} from '@/components/app/ui'

interface MyReferralRow {
  id: number
  refereeName: string
  status: 'signed_up' | 'rewarded' | string
  createdAt: string
  rewardedAt?: string | null
  referrerRewardCredits?: number | null
}

/** A promo code an admin issued to (linked to) this account. */
interface MyPromoEntry {
  id: number
  code: string
  description: string | null
  discountType: 'percent' | 'fixed'
  discountValue: number
  ownerRewardCredits: number
  redeemerRewardCredits: number
  usedCount: number
  maxRedemptions: number | null
  active: boolean
  startsAt: string | null
  endsAt: string | null
  /** e.g. https://rayucode.com/plans?promo=CODE */
  shareLink: string
  /** Sum of applied redemptions with rewards granted. */
  creditsEarned: number
}

interface MyReferralsResponse {
  referralCode: string | null
  referralLink: string | null
  enabled: boolean
  refereeSignupCredits: number
  defaultReferrerRewardCredits: number
  stats: { invitedCount: number; rewardedCount: number; creditsEarned: number }
  referrals: MyReferralRow[]
  /** Returned even when the signup-referral program is paused. */
  promoCodes: MyPromoEntry[]
}

/**
 * Derived stock/validity state. `usedCount` is the single source of truth; the
 * per-account limit is structural (1), so `maxRedemptions` is the total cap.
 */
function promoStatus(p: MyPromoEntry): { label: string; tone: PillTone } {
  if (!p.active) {
    return { label: 'Paused', tone: 'default' }
  }
  const now = Date.now()
  if (p.endsAt && new Date(p.endsAt).getTime() <= now) {
    return { label: 'Expired', tone: 'danger' }
  }
  if (p.maxRedemptions != null && p.usedCount >= p.maxRedemptions) {
    return { label: 'Out of stock', tone: 'danger' }
  }
  if (p.startsAt && new Date(p.startsAt).getTime() > now) {
    return { label: 'Scheduled', tone: 'default' }
  }
  return { label: 'Active', tone: 'positive' }
}

const readOnlyInputClass =
  'min-w-0 flex-1 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-3 py-2 font-mono text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--primary)]'

export default function ReferralsPage() {
  const { token, authError, status } = useCustomer()
  const [data, setData] = useState<MyReferralsResponse | null>(null)
  const [loadError, setLoadError] = useState('')
  const [copied, setCopied] = useState(false)
  // Per-promo copied feedback, separate from the referral-link `copied` flag
  // above so one section's toast never lights up the other's buttons.
  const [promoCopied, setPromoCopied] = useState<{ id: number; kind: 'link' | 'code' } | null>(null)
  const promoCopyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (promoCopyTimer.current) clearTimeout(promoCopyTimer.current)
  }, [])

  const load = useCallback(async () => {
    if (!token) return
    try {
      const res = await fetch(apiUrl('/me/referrals'), {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        setLoadError(`Could not load your referrals (${res.status}).`)
        return
      }
      setData((await res.json()) as MyReferralsResponse)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err))
    }
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  async function copyLink() {
    if (!data?.referralLink) return
    try {
      await navigator.clipboard.writeText(data.referralLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard unavailable (permissions/insecure context) — the link stays
      // selectable in the read-only input.
    }
  }

  async function copyPromo(id: number, kind: 'link' | 'code', text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setPromoCopied({ id, kind })
      if (promoCopyTimer.current) clearTimeout(promoCopyTimer.current)
      promoCopyTimer.current = setTimeout(() => setPromoCopied(null), 2000)
    } catch {
      // Clipboard unavailable — the share link stays selectable in the input
      // and the code is still visible on the card.
    }
  }

  // Authenticate the same way /dashboard does: a valid `rayu_session` in
  // localStorage is sufficient. NextAuth's `unauthenticated` status must NOT
  // gate this page — an email/password user holds a Rayu session but has no
  // NextAuth cookie, and would otherwise be wrongly told to sign in.
  if (status === 'loading' && !token) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Develop"
          title="Referrals"
          description="Invite friends for free credits, earn on their first plan, and track promo codes."
        />
        <Skeleton h={90} />
        <Skeleton h={160} />
      </div>
    )
  }
  if (authError) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Develop"
          title="Referrals"
          description="Invite friends for free credits, earn on their first plan, and track promo codes."
        />
        <Surface>
          <p className="text-sm text-[var(--danger)]">{authError}</p>
        </Surface>
      </div>
    )
  }
  if (!token) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Develop"
          title="Referrals"
          description="Invite friends for free credits, earn on their first plan, and track promo codes."
        />
        <Surface>
          <p className="text-sm text-[var(--body)]">Please sign in to view your referrals.</p>
        </Surface>
      </div>
    )
  }

  const enabled = data?.enabled ?? false

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Develop"
        title="Referrals"
        description={
          // Only promise credits once the program is known to be live.
          !data || enabled
            ? `Invite friends for ${(
                data?.refereeSignupCredits ?? 0
              ).toLocaleString()} free credits, earn on their first plan, and track promo codes.`
            : 'Your invite link, earned credits, and promo codes.'
        }
      />

      {loadError && (
        <div className="rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-sm text-[var(--danger)]">
          {loadError}
        </div>
      )}
      {!data && !loadError && <Skeleton h={90} />}

      {/* The user's own code/link is ALWAYS shown when we have it, whether or not
          the program is currently accepting signups: it is their permanent invite
          handle, and hiding it is exactly why nobody could find their referral. */}
      {data && (
        <Surface>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              readOnly
              value={data.referralLink ?? ''}
              placeholder={data.referralCode ? undefined : 'Your referral code is not ready yet'}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Your referral link"
              className={readOnlyInputClass}
            />
            <Button onClick={() => void copyLink()} disabled={!data.referralLink}>
              {copied ? 'Copied!' : 'Copy link'}
            </Button>
          </div>
          {data.referralCode && (
            <div className="mt-2.5 text-xs text-[var(--mute)]">
              Your code:{' '}
              <span className="font-mono text-[var(--body)]">{data.referralCode}</span>
            </div>
          )}
        </Surface>
      )}

      {/* Paused notice — says the link works but the bonus is off, instead of
          hiding the link entirely. */}
      {data && !enabled && (
        <Surface>
          <p className="m-0 text-sm leading-6 text-[var(--body)]">
            <strong className="text-[var(--ink-strong)]">The referral program is paused.</strong>{' '}
            Your link above still works, but new signups and rewards are not being paid out while
            it is off.
          </p>
          <p className="mt-1.5 text-xs text-[var(--mute)]">This can be switched back on at any time.</p>
        </Surface>
      )}

      {data && enabled && (
        <>
          {/* STATS */}
          <StatRow>
            <Stat label="Friends invited" value={data.stats.invitedCount.toLocaleString()} />
            <Stat label="Earned rewards" value={data.stats.rewardedCount.toLocaleString()} />
            <Stat label="Credits earned" value={data.stats.creditsEarned.toLocaleString()} tone="positive" />
          </StatRow>

          {/* HOW IT WORKS */}
          <Surface>
            <h2 className="font-display text-base font-semibold text-[var(--ink-strong)]">How it works</h2>
            <ol className="mb-0 mt-3 list-decimal space-y-1.5 pl-5 text-sm leading-6 text-[var(--body)]">
              <li>Share your link with a friend.</li>
              <li>
                They sign up and instantly get{' '}
                <strong className="text-[var(--ink-strong)]">
                  {data.refereeSignupCredits.toLocaleString()} free credits
                </strong>
                .
              </li>
              <li>
                When they make their first plan purchase, you earn{' '}
                <strong className="text-[var(--ink-strong)]">
                  {data.defaultReferrerRewardCredits.toLocaleString()} credits
                </strong>{' '}
                (some plans may pay a different reward).
              </li>
            </ol>
          </Surface>

          {/* HISTORY */}
          <Surface>
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className="font-display text-base font-semibold text-[var(--ink-strong)]">
                Your referrals
              </h2>
              {data.referrals.length > 0 && (
                <span className="font-mono text-xs text-[var(--mute)]">
                  {data.referrals.length} total
                </span>
              )}
            </div>
            {data.referrals.length === 0 ? (
              <EmptyState
                title="No referrals yet"
                description="Everyone who signs up through your link appears here."
              />
            ) : (
              <DataTable head={['Friend', 'Signed up', 'Status', 'Reward']}>
                {data.referrals.map((r) => {
                  const rewarded = r.status === 'rewarded'
                  return (
                    <tr key={r.id}>
                      <td className="text-[var(--ink)]">{r.refereeName}</td>
                      <td className="font-mono text-xs">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                      <td>
                        {rewarded ? (
                          <Pill tone="positive" dot>
                            Rewarded
                          </Pill>
                        ) : (
                          <>
                            <Pill tone="info">Signed up</Pill>
                            <div className="mt-1.5 text-xs text-[var(--mute)]">
                              Reward when they make their first paid plan purchase.
                            </div>
                          </>
                        )}
                      </td>
                      <td className="font-mono">
                        {rewarded && r.referrerRewardCredits != null
                          ? `+${r.referrerRewardCredits.toLocaleString()}`
                          : '—'}
                      </td>
                    </tr>
                  )
                })}
              </DataTable>
            )}
          </Surface>
        </>
      )}

      {/* PROMO CODES — issued to this account by Rayu. Rendered outside the
          `enabled` block above: codes are a separate program and keep working
          while the signup-referral program is paused. Only code/link/counts are
          shown — never redeemer identities. */}
      {data && !!data.promoCodes?.length && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[var(--ink-strong)]">
              Your promo codes
            </h2>
            <span className="font-mono text-xs text-[var(--mute)]">
              {data.promoCodes.length} total
            </span>
          </div>
          <p className="max-w-2xl text-sm leading-6 text-[var(--mute)]">
            Codes are issued by Rayu. Buyers get the discount at checkout, and you earn credits
            after a real paid purchase.
          </p>
          {data.promoCodes.map((p) => {
            const st = promoStatus(p)
            const discount =
              p.discountType === 'fixed'
                ? `$${(p.discountValue / 100).toFixed(2)} off`
                : `${p.discountValue}% off`
            const usage =
              p.maxRedemptions != null
                ? `${p.usedCount.toLocaleString()} / ${p.maxRedemptions.toLocaleString()}`
                : `${p.usedCount.toLocaleString()} used (unlimited)`
            const linkCopied = promoCopied?.id === p.id && promoCopied.kind === 'link'
            const codeCopied = promoCopied?.id === p.id && promoCopied.kind === 'code'
            return (
              <Surface key={p.id}>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-base font-bold text-[var(--ink-strong)]">
                    {p.code}
                  </span>
                  <Pill tone={st.tone} dot={st.tone === 'positive'}>
                    {st.label}
                  </Pill>
                  <span className="text-sm text-[var(--body)]">{discount}</span>
                </div>
                {p.description && (
                  <p className="mb-0 mt-2 text-sm leading-6 text-[var(--body)]">{p.description}</p>
                )}
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-[var(--mute)]">
                  <span>
                    Usage:{' '}
                    <strong className="font-mono text-[var(--body)]">{usage}</strong>
                  </span>
                  <span>
                    Credits earned:{' '}
                    <strong className="font-mono text-[var(--body)]">
                      {(p.creditsEarned ?? 0).toLocaleString()}
                    </strong>
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    readOnly
                    value={p.shareLink}
                    onFocus={(e) => e.currentTarget.select()}
                    aria-label={`Share link for promo code ${p.code}`}
                    className={readOnlyInputClass}
                  />
                  <Button onClick={() => void copyPromo(p.id, 'link', p.shareLink)}>
                    {linkCopied ? 'Copied!' : 'Copy Link'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => void copyPromo(p.id, 'code', p.code)}
                  >
                    {codeCopied ? 'Copied!' : 'Copy Code'}
                  </Button>
                </div>
              </Surface>
            )
          })}
        </section>
      )}
    </div>
  )
}
