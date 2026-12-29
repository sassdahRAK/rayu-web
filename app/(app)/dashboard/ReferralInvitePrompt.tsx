'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button, Dialog } from '@/components/app/ui'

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
    <Dialog
      open
      onClose={onClose}
      title="Your invite link is ready"
      footer={
        <>
          <Button
            variant="outline"
            onClick={() => void copyLink()}
            disabled={!data.referralLink}
          >
            {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
            {copied ? 'Copied' : 'Copy link'}
          </Button>
          <Button onClick={onClose}>Continue</Button>
        </>
      }
    >
      {/* Both amounts are admin-configurable and may legitimately be 0, so
          never promise a bonus the program does not actually pay. */}
      <p className="m-0 text-[13.5px] leading-[1.6] text-[var(--body)]">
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

      <div className="mt-4 rounded-[12px] border border-[var(--hairline)] bg-[var(--canvas)] p-3">
        <label
          htmlFor="referral-invite-link"
          className="mb-1.5 block font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-[var(--mute)]"
        >
          Your invite link
        </label>
        <input
          id="referral-invite-link"
          type="text"
          readOnly
          value={data.referralLink ?? ''}
          onFocus={(e) => e.currentTarget.select()}
          className="h-11 w-full rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3 font-mono text-[12.5px] text-[var(--ink)] focus:border-[var(--primary)]"
        />
        {data.referralCode && (
          <div className="mt-2 text-[12px] text-[var(--mute)]">
            Your code:{' '}
            <span className="font-mono text-[13px] font-semibold text-[var(--ink)]">{data.referralCode}</span>
          </div>
        )}
      </div>

      <p className="m-0 mt-4 text-[12px] leading-[1.5] text-[var(--mute)]">
        You can find this link any time in your profile menu, under Referrals.
      </p>
    </Dialog>
  )
}
