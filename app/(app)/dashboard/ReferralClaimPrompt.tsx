'use client'

import { useEffect, useState } from 'react'
import { apiUrl } from '@/lib/config'
import { useReferralPreview } from '@/lib/useReferralPreview'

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
  const [dismissed, setDismissed] = useState(false)
  const [code, setCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [claimedCredits, setClaimedCredits] = useState<number | null>(null)

  const { status: previewStatus, referrerName } = useReferralPreview(code)

  // Every close route goes through here so the dashboard can continue to the
  // invite-link modal exactly once.
  function finish() {
    setDismissed(true)
    onFinished?.()
  }

  // Escape closes, like the checkout modal.
  useEffect(() => {
    if (dismissed) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDismissed(true)
        onFinished?.()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dismissed, onFinished])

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

  if (dismissed) return null
  // Stay hidden unless the program is enabled. Never advertise a bonus the
  // backend would silently decline.
  if (!program.enabled) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] px-4 py-8 overflow-y-auto"
      onClick={finish}
      role="dialog"
      aria-modal="true"
      aria-label="Add an invite code"
    >
      <div
        className="relative w-full max-w-[440px] rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-7 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
              Invite code
            </span>
            <h3 className="mt-1 text-[18px] font-semibold tracking-[-0.015em] text-[var(--ink-strong)]">
              Were you invited?
            </h3>
          </div>
          <button
            onClick={finish}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] text-[var(--mute)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink)]"
          >
            ✕
          </button>
        </div>

        {claimedCredits !== null ? (
          <div className="py-2">
            {/* credits is 0 when the configured bonus is 0, or when the grant
                itself failed after attribution was recorded. Say "applied"
                without promising an amount in that case. */}
            <p className="text-[13px] font-medium text-[var(--primary-text)]">
              {claimedCredits > 0
                ? `Code applied. ${claimedCredits.toLocaleString()} free credits added.`
                : 'Code applied.'}
            </p>
            <p className="mb-6 mt-1 text-[13px] leading-[1.5] text-[var(--mute)]">
              Your friend earns a reward after your first paid plan purchase.
            </p>
            <button
              onClick={finish}
              className="h-9 w-full rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
            >
              Continue
            </button>
          </div>
        ) : (
          <>
            <p className="mb-4 mt-1 text-[13px] leading-[1.5] text-[var(--body)]">
              If a friend shared an invite code with you, add it now to get{' '}
              <strong className="text-[var(--ink-strong)]">
                {program.refereeSignupCredits.toLocaleString()} free credits
              </strong>
              . You can skip this if you signed up on your own.
            </p>
            <form onSubmit={submit} className="flex flex-col gap-3">
              <input
                type="text"
                placeholder="Invite code"
                aria-label="Invite code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                autoComplete="off"
                spellCheck={false}
                autoFocus
                className="h-9 w-full rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas)] px-3 text-[13px] uppercase text-[var(--ink)] outline-none transition-colors focus:border-[var(--primary)]"
              />
              {previewStatus === 'valid' && (
                <p className="-mt-1 text-[13px] text-[var(--primary-text)]">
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
              {error && <p className="text-[13px] text-[var(--danger)]">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="h-9 rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? 'Applying…' : 'Apply code'}
              </button>
              <button
                type="button"
                onClick={finish}
                disabled={submitting}
                className="h-9 text-[13px] text-[var(--mute)] transition-colors hover:text-[var(--ink)] disabled:opacity-40"
              >
                Skip
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
