'use client'

import { useEffect, useState } from 'react'
import { Field } from './ui'

export type AdjustKind = 'grant' | 'deduct' | 'void' | 'compensate'

export interface AdjustRequest {
  kind: AdjustKind
  /** Pre-filled amount. Absent for a void (the row's own amount is used). */
  credits?: number
  /** The grant being voided. */
  topupId?: number
  /** The metered charge being compensated. */
  creditLedgerId?: number
}

const COPY: Record<
  AdjustKind,
  { title: string; verb: string; danger: boolean; blurb: string }
> = {
  grant: {
    title: 'Grant credits',
    verb: 'Grant',
    danger: false,
    blurb:
      'Adds spendable credits with no payment behind them. Takes effect immediately and is not counted as revenue.',
  },
  deduct: {
    title: 'Deduct credits',
    verb: 'Deduct',
    danger: true,
    blurb:
      'Removes credits from the top-up balance. If the amount exceeds the balance it is clamped, so the balance lands on zero rather than leaving a hidden debt.',
  },
  void: {
    title: 'Void this grant',
    verb: 'Void',
    danger: true,
    blurb:
      'Marks the grant voided so it stops counting toward the balance. The row is kept, not deleted — it stays as evidence the credits were once issued.',
  },
  compensate: {
    title: 'Compensate this charge',
    verb: 'Compensate',
    danger: false,
    blurb:
      'Issues credits equal to the disputed charge. The original ledger entry is left untouched: the tokens were served, so this is a credit note rather than an edit.',
  },
}

/**
 * Collects the mandatory reason (and amount, where applicable) for a credit
 * adjustment.
 *
 * The reason field is not a formality — it is the only thing that distinguishes a
 * legitimate support action from unexplained money movement when the audit trail is
 * read back months later. The confirm button stays disabled until it is filled, and
 * the backend rejects anything shorter than three characters regardless.
 */
export function CreditAdjustDialog({
  request,
  cap,
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  request: AdjustRequest | null
  /** AppSettings.maxAdminCreditGrant, shown inline so the limit is discoverable. */
  cap: number
  busy: boolean
  error: string
  onConfirm: (credits: number | undefined, reason: string) => void
  onCancel: () => void
}) {
  const [reason, setReason] = useState('')
  const [credits, setCredits] = useState('')

  // Reset on open so a previous reason can never be silently reused for a
  // different action.
  useEffect(() => {
    if (request) {
      setReason('')
      setCredits(request.credits != null ? String(Math.ceil(request.credits)) : '')
    }
  }, [request])

  if (!request) return null

  const copy = COPY[request.kind]
  const needsAmount = request.kind !== 'void'
  const amount = Number(credits)
  const amountValid = !needsAmount || (Number.isFinite(amount) && amount >= 1)
  const overCap = needsAmount && cap > 0 && amount > cap
  const canSubmit =
    reason.trim().length >= 3 && amountValid && !overCap && cap > 0 && !busy

  return (
    <div className="dialog-overlay" onClick={busy ? undefined : onCancel}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ marginTop: 0 }}>{copy.title}</h3>
        <p style={{ opacity: 0.7, fontSize: '0.88rem', lineHeight: 1.6 }}>
          {copy.blurb}
        </p>

        {cap <= 0 && (
          <p
            style={{
              color: 'var(--red)',
              fontSize: '0.85rem',
              border: '1px solid rgba(255,51,102,0.3)',
              borderRadius: 6,
              padding: '0.6rem 0.8rem',
            }}
          >
            Admin credit adjustment is disabled. Set “Max admin credit adjustment”
            above 0 on the Plans &amp; Credits page first.
          </p>
        )}

        <div style={{ display: 'grid', gap: '1rem', marginTop: '0.5rem' }}>
          {needsAmount && (
            <Field label="Credits">
              <input
                className="admin-input"
                style={{ width: '100%' }}
                type="number"
                min={1}
                max={cap > 0 ? cap : undefined}
                value={credits}
                onChange={(e) => setCredits(e.target.value)}
                disabled={busy}
              />
              <div
                style={{
                  fontSize: '0.72rem',
                  opacity: overCap ? 1 : 0.5,
                  marginTop: 2,
                  color: overCap ? 'var(--red)' : undefined,
                }}
              >
                {overCap
                  ? `Exceeds the per-action limit of ${cap.toLocaleString()} credits.`
                  : `Per-action limit: ${cap.toLocaleString()} credits.`}
              </div>
            </Field>
          )}

          <Field label="Reason (required, recorded in the audit trail)">
            <textarea
              className="admin-input"
              style={{ width: '100%', minHeight: 72, resize: 'vertical' }}
              placeholder="e.g. Goodwill credit for the 12 Aug outage — ticket #4821"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={busy}
            />
          </Field>
        </div>

        {error && (
          <p style={{ color: 'var(--red)', fontSize: '0.85rem' }}>{error}</p>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.6rem',
            marginTop: '1.25rem',
          }}
        >
          <button className="btn-ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </button>
          <button
            className="btn-primary"
            style={
              copy.danger
                ? { background: 'var(--red)', boxShadow: 'none', color: '#fff' }
                : undefined
            }
            disabled={!canSubmit}
            onClick={() =>
              onConfirm(needsAmount ? amount : undefined, reason.trim())
            }
          >
            {busy ? 'Working…' : copy.verb}
          </button>
        </div>
      </div>
    </div>
  )
}
