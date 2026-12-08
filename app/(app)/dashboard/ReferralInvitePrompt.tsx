'use client'

import { useEffect, useState } from 'react'

/** The subset of GET /me/referrals this modal needs. */
export interface ReferralProgram {
  referralCode: string | null
  referralLink: string | null
  enabled: boolean
  refereeSignupCredits: number
  defaultReferrerRewardCredits: number
  /** True only on the response that minted the code, the one-time trigger. */
  isNewCode?: boolean
}

/**
 * One-time "here is your invite link" modal.
 *
 * Shown by the dashboard when GET /me/referrals reports `isNewCode`, i.e. this
 * load is the call that minted the account's code. Codes are minted lazily and
 * never rotate, so the flag is true exactly once per account: every existing
 * user sees this on their next dashboard load after the feature ships, and
 * never again. No extra column or localStorage marker is involved.
 */
export default function ReferralInvitePrompt({
  data,
  onClose,
}: {
  data: ReferralProgram
  onClose: () => void
}) {
  const [copied, setCopied] = useState(false)

  // Escape closes, matching the claim prompt and checkout modal.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  async function copyLink() {
    if (!data.referralLink) return
    try {
      await navigator.clipboard.writeText(data.referralLink)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard unavailable (permissions/insecure context). The link stays
      // selectable in the read-only input.
    }
  }

  const refereeCredits = data.refereeSignupCredits.toLocaleString()
  const referrerCredits = data.defaultReferrerRewardCredits.toLocaleString()

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] px-4 py-8 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Invite friends"
    >
      <div
        className="relative w-full max-w-[480px] rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-7 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Invite friends
            </span>
            <h3 className="mt-1 text-[18px] font-semibold tracking-[-0.015em] text-[var(--ink-strong)]">
              Your invite link is ready
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] text-[var(--mute)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink)]"
          >
            ✕
          </button>
        </div>

        {/* Both amounts are admin-configurable and may legitimately be 0, so
            never promise a bonus the program does not actually pay. */}
        <p className="mb-5 mt-1 text-[13px] leading-[1.5] text-[var(--body)]">
          Share your personal link.{' '}
          {data.refereeSignupCredits > 0 ? (
            <>
              Your friend gets{' '}
              <strong className="text-[var(--ink-strong)]">{refereeCredits} free credits</strong> when they sign
              up
            </>
          ) : (
            'Your friend signs up with it'
          )}
          {data.defaultReferrerRewardCredits > 0 ? (
            <>
              , and you earn <strong className="text-[var(--ink-strong)]">{referrerCredits} credits</strong>{' '}
              after their first paid plan purchase.
            </>
          ) : (
            ' and joins your network.'
          )}
        </p>

        <input
          type="text"
          readOnly
          value={data.referralLink ?? ''}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Your referral link"
          className="mb-2 h-9 w-full rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3 font-mono text-[13px] text-[var(--ink)] outline-none transition-colors focus:border-[var(--primary)]"
        />
        {data.referralCode && (
          <div className="mb-4 text-[12px] text-[var(--mute)]">
            Your code:{' '}
            <span className="font-mono text-[13px] text-[var(--ink)]">{data.referralCode}</span>
          </div>
        )}

        <div className="mt-2 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void copyLink()}
            disabled={!data.referralLink}
            className="h-9 flex-1 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {copied ? 'Copied!' : 'Copy link'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 flex-1 rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
          >
            Continue
          </button>
        </div>

        <p className="mb-0 mt-4 text-[12px] leading-[1.45] text-[var(--mute)]">
          You can find this link any time in your profile menu, under Referrals.
        </p>
      </div>
    </div>
  )
}
