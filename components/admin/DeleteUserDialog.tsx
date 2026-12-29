'use client'

import { useEffect, useState } from 'react'
import type { DeleteMode } from '@/app/admin/types'
import { Field } from './ui'

export interface DeleteRequest {
  userId: number
  /** The account's own address. The operator must reproduce it to proceed. */
  email: string | null
  /** Non-empty when the user administers teams — blocks hard delete server-side. */
  ownedTeams?: string[]
}

/**
 * Confirms account removal, in one of two modes.
 *
 * The mode picker defaults to anonymize and describes what each one keeps, because
 * the difference is not cosmetic: one satisfies an erasure request while preserving
 * the financial record, the other destroys revenue history. An operator choosing
 * between them needs to see that stated, not inferred from a word.
 */
export function DeleteUserDialog({
  request,
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  request: DeleteRequest | null
  busy: boolean
  error: string
  onConfirm: (mode: DeleteMode, reason: string, confirmEmail: string) => void
  onCancel: () => void
}) {
  const [mode, setMode] = useState<DeleteMode>('anonymize')
  const [reason, setReason] = useState('')
  const [confirmEmail, setConfirmEmail] = useState('')

  // Reset on open — including the MODE. Leaving a previous 'hard' selection
  // sticky would mean the next erasure silently escalates.
  useEffect(() => {
    if (request) {
      setMode('anonymize')
      setReason('')
      setConfirmEmail('')
    }
  }, [request])

  if (!request) return null

  const expected = (request.email ?? '').trim().toLowerCase()
  const emailMatches =
    expected.length > 0 && confirmEmail.trim().toLowerCase() === expected
  const ownsTeams = (request.ownedTeams?.length ?? 0) > 0
  // Mirrors the server guard rather than replacing it: the backend refuses this
  // outright, and disabling it here means the operator learns why before typing
  // out a reason and an email address for a request that cannot succeed.
  const hardBlocked = mode === 'hard' && ownsTeams
  const canSubmit =
    reason.trim().length >= 3 && emailMatches && !hardBlocked && !busy

  return (
    <div className="dialog-overlay" onClick={busy ? undefined : onCancel}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <h3 style={{ marginTop: 0 }}>Delete account</h3>
        <p
          style={{
            margin: '0 0 1rem',
            fontFamily: 'DM Mono, monospace',
            fontSize: '0.82rem',
            opacity: 0.7,
          }}
        >
          #{request.userId} · {request.email ?? 'no email on record'}
        </p>

        <div style={{ display: 'grid', gap: '0.6rem', marginBottom: '1rem' }}>
          <ModeOption
            value="anonymize"
            selected={mode === 'anonymize'}
            onSelect={setMode}
            disabled={busy}
            title="Anonymize (recommended)"
            body="Erases email, name, avatar, password, OAuth logins and the Telegram link. Revokes API keys and ends every session. Payments and credit history are KEPT — erasure covers personal data, while transaction records carry separate retention obligations and are what revenue figures are built from. The email address is freed for re-registration."
          />
          <ModeOption
            value="hard"
            selected={mode === 'hard'}
            onSelect={setMode}
            disabled={busy}
            danger
            title="Hard delete"
            body="Removes the row and cascades across payments, credit history, usage, referrals and subscriptions. Reported revenue changes retroactively, because historical totals are summed from live payment rows. Use only when erasing the financial record is itself the requirement."
          />
        </div>

        {mode === 'hard' && (
          <p
            style={{
              fontSize: '0.8rem',
              lineHeight: 1.6,
              color: 'var(--red)',
              border: '1px solid rgba(255,51,102,0.35)',
              borderRadius: 6,
              padding: '0.6rem 0.8rem',
            }}
          >
            <strong>This is irreversible.</strong> Past revenue attributed to this
            account will disappear from every historical total and chart.
          </p>
        )}

        {hardBlocked && (
          <p
            style={{
              fontSize: '0.8rem',
              lineHeight: 1.6,
              color: '#ffbd2e',
              border: '1px solid rgba(255,189,46,0.35)',
              borderRadius: 6,
              padding: '0.6rem 0.8rem',
            }}
          >
            Hard delete is blocked: this user administers{' '}
            <strong>{request.ownedTeams?.join(', ')}</strong>. Team ownership
            cascades, so deleting this account would also delete those teams with
            their members, subscriptions and credit pools. Transfer ownership first,
            or anonymize instead — that leaves the teams intact.
          </p>
        )}

        <div style={{ display: 'grid', gap: '1rem' }}>
          <Field label="Reason (required, recorded in the audit trail)">
            <textarea
              className="admin-input"
              style={{ width: '100%', minHeight: 64, resize: 'vertical' }}
              placeholder="e.g. GDPR erasure request received 27 Aug — ticket #7043"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={busy}
            />
          </Field>

          <Field
            label={
              expected
                ? `Type the account email (${request.email}) to confirm`
                : 'This account has no email — deletion cannot be confirmed'
            }
          >
            <input
              className="admin-input"
              style={{ width: '100%' }}
              value={confirmEmail}
              onChange={(e) => setConfirmEmail(e.target.value)}
              disabled={busy || !expected}
              autoComplete="off"
            />
            {confirmEmail.trim() !== '' && !emailMatches && (
              <div
                style={{ fontSize: '0.72rem', color: 'var(--red)', marginTop: 2 }}
              >
                Does not match the account email.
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
            onClick={() =>
              onConfirm(mode, reason.trim(), confirmEmail.trim())
            }
          >
            {busy
              ? 'Working…'
              : mode === 'hard'
                ? 'Hard delete'
                : 'Anonymize'}
          </button>
        </div>
      </div>
    </div>
  )
}

function ModeOption({
  value,
  selected,
  onSelect,
  disabled,
  danger,
  title,
  body,
}: {
  value: DeleteMode
  selected: boolean
  onSelect: (m: DeleteMode) => void
  disabled?: boolean
  danger?: boolean
  title: string
  body: string
}) {
  return (
    <label
      style={{
        display: 'flex',
        gap: '0.6rem',
        alignItems: 'flex-start',
        padding: '0.7rem 0.85rem',
        border: `1px solid ${
          selected
            ? danger
              ? 'rgba(255,51,102,0.45)'
              : 'rgba(137,94,246,0.4)'
            : 'rgba(255,255,255,0.08)'
        }`,
        borderRadius: 6,
        cursor: disabled ? 'default' : 'pointer',
        background: selected ? 'rgba(255,255,255,0.03)' : 'transparent',
      }}
    >
      <input
        type="radio"
        name="delete-mode"
        checked={selected}
        onChange={() => onSelect(value)}
        disabled={disabled}
        style={{ marginTop: 3 }}
      />
      <span>
        <span
          style={{
            display: 'block',
            fontSize: '0.9rem',
            color: danger && selected ? 'var(--red)' : undefined,
          }}
        >
          {title}
        </span>
        <span
          style={{
            display: 'block',
            fontSize: '0.78rem',
            opacity: 0.6,
            lineHeight: 1.55,
            marginTop: 2,
          }}
        >
          {body}
        </span>
      </span>
    </label>
  )
}
