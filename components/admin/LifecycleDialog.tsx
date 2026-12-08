'use client'

import { useEffect, useState } from 'react'
import { Field } from './ui'

export type LifecycleKind =
  | 'force-logout'
  | 'revoke-key'
  | 'verify-email'
  | 'unverify-email'
  | 'password-reset'

export interface LifecycleRequest {
  kind: LifecycleKind
  /** The key being revoked. */
  keyId?: number
  /** Shown for context so the operator can see what they are acting on. */
  label?: string
}

const COPY: Record<
  LifecycleKind,
  {
    title: string
    verb: string
    danger: boolean
    blurb: string
    /** Requires typing CONFIRM — reserved for actions that hand over a credential. */
    typedConfirm?: boolean
  }
> = {
  'force-logout': {
    title: 'Sign out everywhere',
    verb: 'Sign out',
    danger: true,
    blurb:
      'Advances the account’s session epoch, so every issued token becomes stale — including refresh tokens, so the client cannot refresh its way back in. Backend and dashboard access stop immediately.',
  },
  'revoke-key': {
    title: 'Revoke API key',
    verb: 'Revoke',
    danger: true,
    blurb:
      'Marks the key revoked. It stops working at once, and the key row is kept rather than deleted so the spend it paid for stays attributable.',
  },
  'verify-email': {
    title: 'Mark email verified',
    verb: 'Mark verified',
    danger: false,
    blurb:
      'Asserts verification the system never observed. Record how you confirmed the address — a support call, domain ownership, an existing OAuth identity — because that justification is what separates this from skipping verification.',
  },
  'unverify-email': {
    title: 'Mark email unverified',
    verb: 'Mark unverified',
    danger: true,
    blurb:
      'Clears the verified flag. Use when an address turns out not to belong to the account holder.',
  },
  'password-reset': {
    title: 'Reset password',
    verb: 'Reset password',
    danger: true,
    typedConfirm: true,
    blurb:
      'Issues a single-use temporary password and invalidates every session. The password is shown once and stored nowhere.',
  },
}

/**
 * Collects the mandatory reason for a lifecycle action.
 *
 * Password reset additionally requires typing CONFIRM. That is not ceremony: with no
 * email channel, a reset leaves the operator holding a working credential for
 * somebody else's account until the user changes it. An action with that property
 * should not be one misplaced click away.
 */
export function LifecycleDialog({
  request,
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  request: LifecycleRequest | null
  busy: boolean
  error: string
  onConfirm: (reason: string) => void
  onCancel: () => void
}) {
  const [reason, setReason] = useState('')
  const [confirmWord, setConfirmWord] = useState('')

  useEffect(() => {
    if (request) {
      setReason('')
      setConfirmWord('')
    }
  }, [request])

  if (!request) return null

  const copy = COPY[request.kind]
  const confirmed = !copy.typedConfirm || confirmWord.trim() === 'CONFIRM'
  const canSubmit = reason.trim().length >= 3 && confirmed && !busy

  return (
    <div className="dialog-overlay" onClick={busy ? undefined : onCancel}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ marginTop: 0 }}>{copy.title}</h3>
        {request.label && (
          <p
            style={{
              margin: '0 0 0.5rem',
              fontFamily: 'DM Mono, monospace',
              fontSize: '0.82rem',
              opacity: 0.7,
            }}
          >
            {request.label}
          </p>
        )}
        <p style={{ opacity: 0.7, fontSize: '0.88rem', lineHeight: 1.6 }}>
          {copy.blurb}
        </p>

        {request.kind === 'force-logout' && (
          // Stated up front: it is easy to assume "signed out" means "cut off",
          // and for inference traffic it does not.
          <p
            style={{
              fontSize: '0.8rem',
              lineHeight: 1.6,
              opacity: 0.75,
              border: '1px solid rgba(255,189,46,0.3)',
              borderRadius: 6,
              padding: '0.6rem 0.8rem',
            }}
          >
            <strong style={{ color: '#ffbd2e' }}>Scope:</strong> the gateway does not
            check the session epoch, so an already-issued access token can still
            reach it until it expires (about an hour). To stop inference traffic
            immediately, suspend the account or revoke its API keys.
          </p>
        )}

        <div style={{ display: 'grid', gap: '1rem', marginTop: '0.5rem' }}>
          <Field label="Reason (required, recorded in the audit trail)">
            <textarea
              className="admin-input"
              style={{ width: '100%', minHeight: 64, resize: 'vertical' }}
              placeholder={
                request.kind === 'verify-email'
                  ? 'e.g. Confirmed by support call — caller matched account details, ticket #6210'
                  : 'e.g. Credential suspected compromised — ticket #6210'
              }
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={busy}
            />
          </Field>

          {copy.typedConfirm && (
            <Field label="Type CONFIRM to proceed">
              <input
                className="admin-input"
                style={{ width: '100%' }}
                value={confirmWord}
                onChange={(e) => setConfirmWord(e.target.value)}
                disabled={busy}
                autoComplete="off"
              />
            </Field>
          )}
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
            onClick={() => onConfirm(reason.trim())}
          >
            {busy ? 'Working…' : copy.verb}
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * Shows a temporary password exactly once.
 *
 * Deliberately a blocking dialog with no auto-dismiss: the value is unrecoverable
 * after this, so closing it must be a decision rather than a stray click on the
 * backdrop.
 */
export function TemporaryPasswordDialog({
  password,
  note,
  onClose,
}: {
  password: string | null
  note: string
  onClose: () => void
}) {
  const [copied, setCopied] = useState(false)
  if (!password) return null

  return (
    <div className="dialog-overlay">
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ marginTop: 0 }}>Temporary password</h3>
        <p style={{ opacity: 0.75, fontSize: '0.88rem', lineHeight: 1.6 }}>{note}</p>
        <div
          style={{
            fontFamily: 'DM Mono, monospace',
            fontSize: '0.95rem',
            background: 'rgba(137,94,246,0.06)',
            border: '1px solid rgba(137,94,246,0.25)',
            borderRadius: 6,
            padding: '0.8rem 1rem',
            overflowWrap: 'anywhere',
            userSelect: 'all',
          }}
        >
          {password}
        </div>
        <p style={{ color: 'var(--red)', fontSize: '0.82rem', marginTop: '0.8rem' }}>
          This is shown once. Once you close this dialog it cannot be retrieved — run
          the reset again if you lose it.
        </p>
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '0.6rem',
            marginTop: '1rem',
          }}
        >
          <button
            className="btn-ghost"
            onClick={() => {
              void navigator.clipboard
                ?.writeText(password)
                .then(() => setCopied(true))
                .catch(() => setCopied(false))
            }}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button className="btn-primary" onClick={onClose}>
            I have saved it
          </button>
        </div>
      </div>
    </div>
  )
}
