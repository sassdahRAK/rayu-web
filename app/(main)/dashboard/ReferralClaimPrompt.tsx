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
 * capture rules as signup — nothing about eligibility is re-implemented here.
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
  onClaimed,
}: {
  token: string
  onClaimed?: () => void
}) {
  const [program, setProgram] = useState<ProgramInfo | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [code, setCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [claimedCredits, setClaimedCredits] = useState<number | null>(null)

  const { status: previewStatus, referrerName } = useReferralPreview(code)

  // The prompt explains the offer, so read the live program settings from the
  // existing referrals endpoint. A failed read leaves the prompt closed.
  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const res = await fetch(apiUrl('/me/referrals'), {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!res.ok) return
        const data = (await res.json()) as ProgramInfo
        if (!cancelled) {
          setProgram({
            enabled: data.enabled,
            refereeSignupCredits: data.refereeSignupCredits,
          })
        }
      } catch {
        // Leave program null → prompt stays closed.
      }
    })()
    return () => {
      cancelled = true
    }
  }, [token])

  // Escape closes, like the checkout modal.
  useEffect(() => {
    if (dismissed) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDismissed(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dismissed])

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
  // Stay hidden until the program is known to be enabled — never advertise a
  // bonus the backend would silently decline.
  if (!program || !program.enabled) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm px-4 py-8 overflow-y-auto"
      onClick={() => setDismissed(true)}
      role="dialog"
      aria-modal="true"
      aria-label="Add an invite code"
    >
      <div
        className="relative w-full max-w-[440px] bg-[var(--bg2)] border border-[var(--border-bright)] rounded-xl shadow-[0_20px_60px_rgba(0,0,0,0.7)] p-7 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <span className="font-[Times_New_Roman,monospace] text-[var(--green)] text-[0.85rem] uppercase tracking-[2px]">
              {'//_INVITE_CODE'}
            </span>
            <h3 className="text-[1.35rem] font-bold mt-1">Were you invited?</h3>
          </div>
          <button
            onClick={() => setDismissed(true)}
            aria-label="Close"
            className="shrink-0 w-9 h-9 flex items-center justify-center rounded-md border border-[var(--border)] text-[var(--muted)] hover:text-white hover:border-[rgba(255,255,255,0.3)] transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {claimedCredits !== null ? (
          <div className="py-2">
            {/* credits is 0 when the configured bonus is 0 — or when the grant
                itself failed after attribution was recorded. Say "applied"
                without promising an amount in that case. */}
            <p className="text-[var(--green)] font-semibold mb-2">
              {claimedCredits > 0
                ? `Code applied — ${claimedCredits.toLocaleString()} free credits added.`
                : 'Code applied.'}
            </p>
            <p className="text-[0.9rem] opacity-60 mb-6">
              Your friend earns a reward after your first paid plan purchase.
            </p>
            <button
              onClick={() => setDismissed(true)}
              className="w-full bg-[var(--green)] text-[#030507] px-5 py-2.5 text-[1rem] font-semibold rounded-md hover:bg-[var(--green-dim)] transition-colors cursor-pointer"
            >
              Continue
            </button>
          </div>
        ) : (
          <>
            <p className="text-[0.9rem] opacity-65 leading-relaxed mb-4">
              If a friend shared an invite code with you, add it now to get{' '}
              <strong className="text-white">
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
                className="px-[0.9rem] py-[0.7rem] uppercase"
              />
              {previewStatus === 'valid' && (
                <p className="text-[0.85rem] text-[var(--green)] -mt-1">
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
                <p className="text-[0.85rem] text-[var(--muted)] -mt-1">Code not recognised</p>
              )}
              {error && <p className="text-[var(--red)] text-[0.9rem]">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="bg-[var(--green)] text-[#030507] px-5 py-2.5 text-[1rem] font-semibold rounded-md hover:bg-[var(--green-dim)] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {submitting ? 'Applying…' : 'Apply code'}
              </button>
              <button
                type="button"
                onClick={() => setDismissed(true)}
                disabled={submitting}
                className="text-[0.85rem] opacity-55 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-40"
              >
                Skip — I wasn&apos;t invited
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
