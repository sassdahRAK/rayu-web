'use client'
export const dynamic = 'force-dynamic'

/**
 * Referrals and promo codes: same page, same endpoint (GET /me/referrals), same
 * one-code-per-account rules; only the chrome moved to the console's hairline
 * primitives. The shell's sidebar now frames it.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Copy, Share2 } from 'lucide-react'
import { apiUrl } from '@/lib/config'
import { useCustomer } from '@/lib/useCustomer'
import {
  actionClass,
  DataTable,
  EmptyState,
  PageHeader,
  Pill,
  Skeleton,
  Stat,
  StatRow,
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
  'h-11 min-w-0 flex-1 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3 font-mono text-[12px] text-[var(--ink)] transition-colors focus:border-[var(--primary)]'

const cardClass = 'rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5'
const sectionTitle = 'text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]'

/** Text+icon button that keeps its label on desktop and shows the icon on phones. */
const secondaryBtn = actionClass('outline', 'md')
const primaryBtn = actionClass('primary', 'md')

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
      // Clipboard unavailable (permissions or an insecure context). The link
      // stays selectable in the read-only input.
    }
  }

  async function copyPromo(id: number, kind: 'link' | 'code', text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setPromoCopied({ id, kind })
      if (promoCopyTimer.current) clearTimeout(promoCopyTimer.current)
      promoCopyTimer.current = setTimeout(() => setPromoCopied(null), 2000)
    } catch {
      // Clipboard unavailable. The share link stays selectable in the input and
      // the code is still visible on the card.
    }
  }

  // Authenticate the same way /dashboard does: a valid `rayu_session` in
  // localStorage is enough. NextAuth's `unauthenticated` status must NOT gate
  // this page, because an email/password user holds a Rayu session but has no
  // NextAuth cookie and would otherwise be wrongly told to sign in.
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
        <div className={cardClass}>
          <p className="text-[13px] leading-[1.5] text-[var(--danger)]">{authError}</p>
        </div>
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
        <div className={cardClass}>
          <p className="text-[13px] leading-[1.5] text-[var(--body)]">
            Please sign in to view your referrals.
          </p>
        </div>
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
        <div
          role="alert"
          className="rounded-[12px] border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-[13px] text-[var(--danger)]"
        >
          {loadError}
        </div>
      )}
      {!data && !loadError && <Skeleton h={90} />}

      {/* The user's own code/link is ALWAYS shown when we have it, whether or not
          the program is currently accepting signups: it is their permanent invite
          handle. */}
      {data && (
        <div className={cardClass}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--mute)]">
              Your invite link
            </div>
            {data.referralCode && (
              <span className="text-[12px] text-[var(--mute)]">
                Code:{' '}
                <span className="ml-0.5 rounded-md border border-[var(--hairline)] bg-[var(--canvas)] px-1.5 py-0.5 font-mono text-[12px] font-semibold text-[var(--ink-strong)]">
                  {data.referralCode}
                </span>
              </span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              type="text"
              readOnly
              value={data.referralLink ?? ''}
              placeholder={data.referralCode ? undefined : 'Your referral code is not ready yet'}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Your referral link"
              className={readOnlyInputClass}
            />
            <button
              type="button"
              onClick={() => void copyLink()}
              disabled={!data.referralLink}
              aria-label={copied ? 'Link copied' : 'Copy link'}
              className={primaryBtn}
            >
              {copied ? (
                <Check size={14} aria-hidden />
              ) : (
                <Copy size={14} aria-hidden />
              )}
              <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy link'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Paused notice: says the link still works, instead of hiding it. */}
      {data && !enabled && (
        <div className={cardClass}>
          <p className="m-0 text-[13px] leading-[1.5] text-[var(--body)]">
            <strong className="text-[var(--ink-strong)]">The referral program is paused.</strong>{' '}
            Your link above still works, but new signups and rewards are not being paid while it is
            off.
          </p>
          <p className="mt-1.5 text-[12px] text-[var(--mute)]">This can be turned back on at any time.</p>
        </div>
      )}

      {data && enabled && (
        <>
          <StatRow>
            <Stat label="Friends invited" value={data.stats.invitedCount.toLocaleString()} />
            <Stat label="Earned rewards" value={data.stats.rewardedCount.toLocaleString()} />
            <Stat
              label="Credits earned"
              value={data.stats.creditsEarned.toLocaleString()}
              tone="positive"
            />
          </StatRow>

          <div className={cardClass}>
            <h2 className={`m-0 ${sectionTitle}`}>How it works</h2>
            <ol className="m-0 mt-4 list-none space-y-3 p-0 text-[13px] leading-[1.55] text-[var(--body)]">
              <li className="flex gap-3">
                <span aria-hidden="true" className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] font-mono text-[10.5px] font-semibold text-[var(--mute)]">1</span>
                <span>Share your link with a friend.</span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden="true" className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] font-mono text-[10.5px] font-semibold text-[var(--mute)]">2</span>
                <span>
                They sign up and get{' '}
                <strong className="text-[var(--ink-strong)]">
                  {data.refereeSignupCredits.toLocaleString()} free credits
                </strong>
                .
                </span>
              </li>
              <li className="flex gap-3">
                <span aria-hidden="true" className="mt-0.5 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border border-[var(--hairline-strong)] font-mono text-[10.5px] font-semibold text-[var(--mute)]">3</span>
                <span>
                When they buy their first plan, you earn{' '}
                <strong className="text-[var(--ink-strong)]">
                  {data.defaultReferrerRewardCredits.toLocaleString()} credits
                </strong>{' '}
                (some plans pay a different reward).
                </span>
              </li>
            </ol>
          </div>

          <div className={cardClass}>
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2 className={sectionTitle}>Your referrals</h2>
              {data.referrals.length > 0 && (
                <span className="font-mono text-[11px] text-[var(--mute)]">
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
              <DataTable className="rc-cards" head={['Friend', 'Signed up', 'Status', 'Reward']}>
                {data.referrals.map((r) => {
                  const rewarded = r.status === 'rewarded'
                  return (
                    <tr key={r.id}>
                      <td className="text-[var(--ink)]" data-label="">{r.refereeName}</td>
                      <td className="hidden font-mono text-[12px] sm:table-cell" data-label="Signed up">
                        {new Date(r.createdAt).toLocaleDateString()}
                      </td>
                      <td data-label="Status">
                        {rewarded ? (
                          <Pill tone="positive" dot>
                            Rewarded
                          </Pill>
                        ) : (
                          <>
                            <Pill tone="info">Signed up</Pill>
                            <div className="mt-1.5 hidden text-[12px] leading-[1.45] text-[var(--mute)] sm:block">
                              Reward when they buy their first paid plan.
                            </div>
                          </>
                        )}
                      </td>
                      <td className="font-mono" data-label="Reward">
                        {rewarded && r.referrerRewardCredits != null
                          ? `+${r.referrerRewardCredits.toLocaleString()}`
                          : 'None'}
                      </td>
                    </tr>
                  )
                })}
              </DataTable>
            )}
          </div>
        </>
      )}

      {/* PROMO CODES: issued to this account by Rayu. Rendered outside the
          `enabled` block above, because codes are a separate program and keep
          working while the signup-referral program is paused. Only
          code/link/counts are shown, never redeemer identities. */}
      {data && !!data.promoCodes?.length && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
              Your promo codes
            </h2>
            <span className="font-mono text-[11px] text-[var(--mute)]">
              {data.promoCodes.length} total
            </span>
          </div>
          <p className="hidden max-w-2xl text-[13px] leading-[1.5] text-[var(--mute)] sm:block">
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
              <div key={p.id} className={cardClass}>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-[8px] border border-[var(--hairline)] bg-[var(--canvas)] px-2 py-1 font-mono text-[14px] font-semibold tracking-[0.02em] text-[var(--ink-strong)]">
                    {p.code}
                  </span>
                  <Pill tone={st.tone} dot={st.tone === 'positive'}>
                    {st.label}
                  </Pill>
                  <span className="ml-auto font-mono text-[12.5px] font-medium text-[var(--ink)]">{discount}</span>
                </div>
                {p.description && (
                  <p className="mb-0 mt-2 hidden text-[13px] leading-[1.5] text-[var(--body)] sm:block">
                    {p.description}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[12px] text-[var(--mute)]">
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
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-4">
                  <input
                    type="text"
                    readOnly
                    value={p.shareLink}
                    onFocus={(e) => e.currentTarget.select()}
                    aria-label={`Share link for promo code ${p.code}`}
                    className={readOnlyInputClass}
                  />
                  <button
                    type="button"
                    onClick={() => void copyPromo(p.id, 'link', p.shareLink)}
                    aria-label={linkCopied ? 'Share link copied' : 'Copy share link'}
                    className={secondaryBtn}
                  >
                    <Share2 size={14} aria-hidden />
                    <span className="hidden sm:inline">{linkCopied ? 'Copied' : 'Copy link'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyPromo(p.id, 'code', p.code)}
                    aria-label={codeCopied ? 'Code copied' : 'Copy code'}
                    className={secondaryBtn}
                  >
                    <Copy size={14} aria-hidden />
                    <span className="hidden sm:inline">{codeCopied ? 'Copied' : 'Copy code'}</span>
                  </button>
                </div>
              </div>
            )
          })}
        </section>
      )}
    </div>
  )
}
