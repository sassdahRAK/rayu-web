'use client'

import { useEffect, useState } from 'react'

/** The subset of GET /me/referrals this modal needs. */
export interface ReferralProgram {
  referralCode: string | null
  referralLink: string | null
  enabled: boolean
  refereeSignupCredits: number
  defaultReferrerRewardCredits: number
  /** True only on the response that minted the code — the one-time trigger. */
  isNewCode?: boolean
}

/**
 * One-time "here is your invite link" modal.
 *
 * Shown by the dashboard when GET /me/referrals reports `isNewCode` — i.e. this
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
      // Clipboard unavailable (permissions/insecure context) — the link stays
      // selectable in the read-only input.
    }
  }

  const refereeCredits = data.refereeSignupCredits.toLocaleString()
  const referrerCredits = data.defaultReferrerRewardCredits.toLocaleString()

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm px-4 py-8 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Invite friends"
    >
      <div
        className="relative w-full max-w-[480px] bg-[var(--bg2)] border border-[var(--border-bright)] rounded-xl shadow-[0_20px_60px_rgba(0,0,0,0.7)] p-7 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <span className="font-[Times_New_Roman,monospace] text-[var(--green)] text-[0.85rem] uppercase tracking-[2px]">
              {'//_INVITE_FRIENDS'}
            </span>
            <h3 className="text-[1.35rem] font-bold mt-1">Your invite link is ready</h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 w-9 h-9 flex items-center justify-center rounded-md border border-[var(--border)] text-[var(--muted)] hover:text-white hover:border-[rgba(255,255,255,0.3)] transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Both amounts are admin-configurable and may legitimately be 0, so
            never promise a bonus the program does not actually pay. */}
        <p className="text-[0.9rem] opacity-65 leading-relaxed mb-5">
          Share your personal link.{' '}
          {data.refereeSignupCredits > 0 ? (
            <>
              Your friend gets{' '}
              <strong className="text-white">{refereeCredits} free credits</strong> when they sign
              up
            </>
          ) : (
            'Your friend signs up with it'
          )}
          {data.defaultReferrerRewardCredits > 0 ? (
            <>
              , and you earn <strong className="text-white">{referrerCredits} credits</strong>{' '}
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
          className="w-full px-[0.9rem] py-[0.7rem] font-mono text-[0.85rem] mb-2 bg-[var(--bg3)] text-[var(--text)] border border-[var(--border)] rounded-md outline-none focus:border-[var(--green)]"
        />
        {data.referralCode && (
          <div className="text-[0.78rem] opacity-45 mb-4">
            Your code:{' '}
            <span className="font-mono text-[0.85rem]">{data.referralCode}</span>
          </div>
        )}

        <div className="flex items-center gap-2.5 mt-2">
          <button
            type="button"
            onClick={() => void copyLink()}
            disabled={!data.referralLink}
            className="flex-1 bg-white/10 hover:bg-white/15 text-white border border-white/15 px-5 py-2.5 text-[1rem] font-semibold rounded-md transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {copied ? 'Copied!' : 'Copy link'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 bg-[var(--green)] text-[#030507] px-5 py-2.5 text-[1rem] font-semibold rounded-md hover:bg-[var(--green-dim)] transition-colors cursor-pointer"
          >
            Continue
          </button>
        </div>

        <p className="text-[0.78rem] opacity-45 mt-4 mb-0">
          You can find this link any time in your profile menu → Referrals.
        </p>
      </div>
    </div>
  )
}
