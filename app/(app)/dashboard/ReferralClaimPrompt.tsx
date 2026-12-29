'use client'

import { useState } from 'react'
import { apiUrl } from '@/lib/config'
import { useReferralPreview } from '@/lib/useReferralPreview'
import { Button, Dialog } from '@/components/app/ui'

/**
 * One-shot "have a friend's invite code?" prompt, shown only when the Google
 * exchange that created this account reported `referralClaimable`. That flag is
 * transient (never persisted), so this mounts at most once per first visit;
 * the backend additionally refuses claims outside the freshness window.
 *
 * Claiming reuses POST /me/referrals/claim, which delegates to the same
 * capture rules as signup. Nothing about eligibility is re-implemented here.
 *
 * `program` is owned by the dashboard (one GET /me/referrals serves both this
 * prompt and the invite modal), so the two never race to mint the referral code.
 */

interface ProgramInfo {
  enabled: boolean
  refereeSignupCredits: number
}

interface ClaimResult {
  captured: boolean
  reason?: string
  credits?: number
}

const REASON_MESSAGES: Record<string, string> = {
  unknown_code: "That code wasn't recognised.",
  disabled: 'Referrals are currently unavailable.',
  self_referral: "You can't use your own invite code.",
  cap_reached: "That code can't accept more referrals right now.",
  already_referred: 'This account is already linked to an invite code.',
  window_closed: 'The window to add an invite code has closed.',
  not_eligible: "This account isn't eligible for an invite bonus.",
  no_code: 'Enter an invite code first.',
  error: "We couldn't apply that code. Please try again later.",
}

export default function ReferralClaimPrompt({
  token,
  program,
  onClaimed,
  onFinished,
}: {
  token: string
  program: ProgramInfo
  onClaimed?: () => void
  /** Called on every close path (skip, claim, backdrop, Escape, ✕). */
  onFinished?: () => void
}) {
  const [closed, setClosed] = useState(false)
  const [code, setCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [claimedCredits, setClaimedCredits] = useState<number | null>(null)

  const { status: previewStatus, referrerName } = useReferralPreview(code)

  // Every close route (skip, ✕, backdrop, Escape, Continue) goes through here so
  // the dashboard can continue to the invite-link modal exactly once.
  function finish() {
    if (closed || submitting) return
    setClosed(true)
    onFinished?.()
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = code.trim().toUpperCase()
    if (!trimmed) {
      setError(REASON_MESSAGES.no_code)
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch(apiUrl('/me/referrals/claim'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ code: trimmed }),
      })
      if (!res.ok) throw new Error(`Claim failed (${res.status})`)
      const result = (await res.json()) as ClaimResult
      if (!result.captured) {
        setError(REASON_MESSAGES[result.reason ?? 'error'] ?? REASON_MESSAGES.error)
        return
      }
      setClaimedCredits(result.credits ?? 0)
      onClaimed?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (closed) return null
  // Stay hidden unless the program is enabled. Never advertise a bonus the
  // backend would silently decline.
  if (!program.enabled) return null

  return (
    <Dialog
      open
      onClose={finish}
      title={claimedCredits !== null ? 'Invite code applied' : 'Were you invited?'}
      footer={
        claimedCredits !== null ? (
          <Button onClick={finish}>Continue</Button>
        ) : undefined
      }
    >
      {claimedCredits !== null ? (
        <div className="space-y-2">
          {/* credits is 0 when the configured bonus is 0, or when the grant
              itself failed after attribution was recorded. Say "applied"
              without promising an amount in that case. */}
          <p className="m-0 text-[13.5px] font-medium text-[var(--success)]" role="status">
            {claimedCredits > 0
              ? `${claimedCredits.toLocaleString()} free credits added to your account.`
              : 'Your invite code was recorded.'}
          </p>
          <p className="m-0 text-[13px] leading-[1.55] text-[var(--mute)]">
            Your friend earns a reward after your first paid plan purchase.
          </p>
        </div>
      ) : (
        <>
          <p className="m-0 text-[13.5px] leading-[1.6] text-[var(--body)]">
            If a friend shared an invite code with you, add it now to get{' '}
            <strong className="text-[var(--ink-strong)]">
              {program.refereeSignupCredits.toLocaleString()} free credits
            </strong>
            . You can skip this if you signed up on your own.
          </p>
          <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
            <label className="block">
              <span className="mb-1.5 block font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-[var(--mute)]">
                Invite code
              </span>
              <input
                data-autofocus
                type="text"
                placeholder="Paste invite code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={previewStatus === 'invalid' || Boolean(error)}
                className="h-11 w-full rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3 font-mono text-[13.5px] uppercase tracking-[0.04em] text-[var(--ink)] placeholder:normal-case placeholder:tracking-normal placeholder:text-[var(--mute)] focus:border-[var(--primary)]"
              />
            </label>
            {previewStatus === 'valid' && (
              <p className="-mt-1 text-[13px] text-[var(--success)]">
                {referrerName ? (
                  <>
                    Invited by <strong>{referrerName}</strong>
                  </>
                ) : (
                  'Invite code recognised'
                )}
              </p>
            )}
            {previewStatus === 'invalid' && (
              <p className="-mt-1 text-[13px] text-[var(--mute)]">Code not recognised</p>
            )}
            {error && (
              <p role="alert" className="-mt-1 text-[13px] text-[var(--danger)]">
                {error}
              </p>
            )}
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Applying…' : 'Apply code'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={finish}
              disabled={submitting}
              className="w-full"
            >
              Skip for now
            </Button>
          </form>
        </>
      )}
    </Dialog>
  )
}
