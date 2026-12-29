'use client'

import { useEffect, useState } from 'react'
import { Field, usd } from './ui'

export interface RefundRequest {
  paymentId: number
  amountCents: number
  /** Shown for context when refunding from the global payments list. */
  userEmail?: string | null
  /** Payment rail. 'dodo' switches to a real processor refund; omitted keeps the local-only clawback. */
  provider?: string
}

/**
 * Confirms a top-up clawback.
 *
 * Two gates, for two different mistakes. The REASON guards against an
 * unexplained refund appearing in the audit trail months later with no way to tell
 * whether it was deliberate. The TYPED PAYMENT ID guards against refunding the wrong
 * row — the failure mode of a button in a long table, where the click lands one line
 * off and nothing on screen contradicts it. Typing the id forces the operator to
 * read the row they are acting on.
 *
 * For Dodo payments (`provider === 'dodo'`) the same gates apply, but the refund is
 * REAL: it is issued at Dodo, and credits reverse only when Dodo's webhook confirms
 * it — so the copy says "initiated", never "reversed", and the processor-reference
 * input is hidden because Dodo generates its own refund id.
 */
export function RefundDialog({
  request,
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  request: RefundRequest | null
  busy: boolean
  error: string
  onConfirm: (reason: string, ref: string) => void
  onCancel: () => void
}) {
  const [reason, setReason] = useState('')
  const [ref, setRef] = useState('')
  const [confirmId, setConfirmId] = useState('')

  // Reset on open so neither a stale reason nor a stale confirmation can carry
  // over to a different payment.
  useEffect(() => {
    if (request) {
      setReason('')
      setRef('')
      setConfirmId('')
    }
  }, [request])

  if (!request) return null

  const isDodo = request.provider === 'dodo'
  const idMatches = confirmId.trim() === String(request.paymentId)
  const canSubmit = reason.trim().length >= 3 && idMatches && !busy

  return (
    <div className="dialog-overlay" onClick={busy ? undefined : onCancel}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ marginTop: 0 }}>
          {isDodo ? 'Refund payment via Dodo' : 'Refund credit purchase'}
        </h3>
        {isDodo ? (
          <>
            <p style={{ opacity: 0.7, fontSize: '0.88rem', lineHeight: 1.6 }}>
              Issues a <strong>real refund</strong> of{' '}
              <strong>{usd(request.amountCents)}</strong> through Dodo for payment{' '}
              <strong>#{request.paymentId}</strong>
              {request.userEmail ? ` (${request.userEmail})` : ''}. The card charge
              is refunded at the processor, not just marked locally.
            </p>
            <p style={{ opacity: 0.6, fontSize: '0.82rem', lineHeight: 1.6 }}>
              Credits are not reversed yet — the credit reversal happens when Dodo
              confirms the refund via webhook. Until then the payment stays paid and
              the balance is unchanged. Dodo generates its own refund id, so no
              processor reference is needed.
            </p>
          </>
        ) : (
          <>
            <p style={{ opacity: 0.7, fontSize: '0.88rem', lineHeight: 1.6 }}>
              Claws back <strong>{usd(request.amountCents)}</strong> of credits from
              payment <strong>#{request.paymentId}</strong>
              {request.userEmail ? ` (${request.userEmail})` : ''}. The purchase and its
              credits are both marked refunded, which removes them from the spendable
              balance immediately.
            </p>
            <p style={{ opacity: 0.6, fontSize: '0.82rem', lineHeight: 1.6 }}>
              Credits the user has already spent are not recovered — the balance clamps
              at zero rather than going negative. This does not move money at the
              processor; issue that refund in Stripe or ABA separately and record its
              reference below.
            </p>
          </>
        )}

        <div style={{ display: 'grid', gap: '1rem', marginTop: '0.5rem' }}>
          <Field label="Reason (required, recorded in the audit trail)">
            <textarea
              className="admin-input"
              style={{ width: '100%', minHeight: 64, resize: 'vertical' }}
              placeholder={
                isDodo
                  ? 'e.g. Duplicate charge — refunding via Dodo, ticket #5120'
                  : 'e.g. Duplicate charge — customer refunded via Stripe, ticket #5120'
              }
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={busy}
            />
          </Field>

          {/* Dodo generates its own refund id, so there is nothing to record. */}
          {!isDodo && (
            <Field label="Processor reference (optional)">
              <input
                className="admin-input"
                style={{ width: '100%' }}
                placeholder="Stripe refund id or ABA reversal id"
                value={ref}
                onChange={(e) => setRef(e.target.value)}
                disabled={busy}
              />
            </Field>
          )}

          <Field label={`Type the payment id (${request.paymentId}) to confirm`}>
            <input
              className="admin-input"
              style={{ width: '100%' }}
              value={confirmId}
              onChange={(e) => setConfirmId(e.target.value)}
              disabled={busy}
              autoComplete="off"
            />
            {confirmId.trim() !== '' && !idMatches && (
              <div
                style={{
                  fontSize: '0.72rem',
                  color: 'var(--red)',
                  marginTop: 2,
                }}
              >
                Does not match payment #{request.paymentId}.
              </div>
            )}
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
            style={{ background: 'var(--red)', boxShadow: 'none', color: 'var(--on-danger)' }}
            disabled={!canSubmit}
            onClick={() => onConfirm(reason.trim(), ref.trim())}
          >
            {busy
              ? isDodo
                ? 'Initiating…'
                : 'Refunding…'
              : isDodo
                ? 'Initiate refund'
                : 'Refund'}
          </button>
        </div>
      </div>
    </div>
  )
}
