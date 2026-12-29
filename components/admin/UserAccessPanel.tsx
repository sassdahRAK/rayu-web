'use client'

import Link from 'next/link'
import {
  IDENTITY_PROVIDER_LABELS,
  type AccessApiKey,
  type UserAccess,
} from '@/app/admin/types'
import {
  Badge,
  EmptyState,
  Panel,
  StatCard,
  StatGrid,
  TableScroll,
  fmtDate,
  fmtDateTime,
  statusTone,
} from './ui'

/**
 * How an account is reached and what can act on its behalf.
 *
 * Read-only by itself. The revoke / force-logout / verification controls are passed
 * in by the page that owns their confirmation flows, so this component stays usable
 * as a pure inspection view.
 */
export function UserAccessPanel({
  access,
  actions,
  onRevokeKey,
}: {
  access: UserAccess
  /** Slot for lifecycle controls (force logout, password reset, verification). */
  actions?: React.ReactNode
  /** Provided once key revocation is wired up; omitted renders no revoke button. */
  onRevokeKey?: (keyId: number, name: string) => void
}) {
  const { identity, accounts, apiKeys, telegram, memberships, referrals } = access
  const liveKeys = apiKeys.filter((k) => k.status === 'active' && !k.expired)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <StatGrid>
        <StatCard
          label="Sign-in methods"
          value={accounts.length + (identity.hasPassword ? 1 : 0)}
          hint={identity.hasPassword ? 'includes email + password' : 'OAuth only'}
        />
        <StatCard
          label="Live API keys"
          value={liveKeys.length}
          hint={`${apiKeys.length} total ever created`}
        />
        <StatCard
          label="Team seats"
          value={memberships.filter((m) => m.status === 'active').length}
          hint={
            memberships.length > memberships.filter((m) => m.status === 'active').length
              ? `${memberships.length} including removed`
              : undefined
          }
        />
        <StatCard
          label="Referrals sent"
          value={referrals.sent.length}
          hint={`${referrals.sent.filter((r) => r.status === 'rewarded').length} rewarded`}
        />
      </StatGrid>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.5rem',
        }}
      >
        <Panel title="Identity" right={actions}>
          <div style={{ display: 'grid', gap: '0.6rem' }}>
            <Row label="Email verified">
              <Badge tone={identity.emailVerified ? 'active' : 'warn'}>
                {identity.emailVerified ? 'verified' : 'unverified'}
              </Badge>
            </Row>
            <Row label="Password login">
              {identity.hasPassword ? (
                <Badge tone="active">set</Badge>
              ) : (
                <span style={{ opacity: 0.55 }}>none — OAuth only</span>
              )}
            </Row>
            <Row label="Referral code">
              {identity.referralCode ? (
                <span style={{ fontFamily: 'DM Mono, monospace' }}>
                  {identity.referralCode}
                </span>
              ) : (
                <span style={{ opacity: 0.5 }}>not yet minted</span>
              )}
            </Row>
            {/* A non-zero epoch means somebody has signed this account out at
                least once. The audit trail says who and why. */}
            <Row label="Session epoch">
              {identity.tokenVersion === 0 ? (
                <span style={{ opacity: 0.55 }}>0 — never signed out</span>
              ) : (
                <span style={{ fontFamily: 'DM Mono, monospace' }}>
                  {identity.tokenVersion}
                </span>
              )}
            </Row>
            <Row label="Telegram">
              {telegram ? (
                <span>
                  {telegram.username ? `@${telegram.username}` : 'linked'}
                  <span
                    style={{
                      opacity: 0.5,
                      fontFamily: 'DM Mono, monospace',
                      fontSize: '0.75rem',
                      marginLeft: '0.4rem',
                    }}
                  >
                    chat {telegram.chatId}
                  </span>
                </span>
              ) : (
                <span style={{ opacity: 0.5 }}>not linked</span>
              )}
            </Row>
          </div>
        </Panel>

        <Panel title="Sign-in identities">
          {accounts.length === 0 ? (
            <EmptyState>
              {identity.hasPassword
                ? 'No OAuth providers — this account signs in with email and password.'
                : 'No sign-in identities on record.'}
            </EmptyState>
          ) : (
            <div style={{ display: 'grid', gap: '0.7rem' }}>
              {accounts.map((a) => (
                <div
                  key={a.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '1rem',
                    paddingBottom: '0.6rem',
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.9rem' }}>
                      {IDENTITY_PROVIDER_LABELS[a.provider] ?? a.provider}
                    </div>
                    {/* The provider's subject id — an identifier, not a
                        credential. Tokens are never returned by this endpoint. */}
                    <div
                      style={{
                        fontSize: '0.7rem',
                        opacity: 0.45,
                        fontFamily: 'DM Mono, monospace',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {a.providerAccountId}
                    </div>
                  </div>
                  <div
                    style={{
                      fontSize: '0.75rem',
                      opacity: 0.5,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    linked {fmtDate(a.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel title="API keys">
        {apiKeys.length === 0 ? (
          <EmptyState>No API keys created.</EmptyState>
        ) : (
          <TableScroll variant="paper">
            <table style={{ marginTop: 0 }}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Key</th>
                  <th>State</th>
                  <th>Limits</th>
                  <th>Last used</th>
                  <th>Created</th>
                  {onRevokeKey && <th></th>}
                </tr>
              </thead>
              <tbody>
                {apiKeys.map((k) => (
                  <tr key={k.id}>
                    <td>{k.name}</td>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.78rem',
                      }}
                    >
                      {k.maskedKey}
                    </td>
                    <td>
                      <KeyState keyRow={k} />
                    </td>
                    <td style={{ fontSize: '0.78rem', opacity: 0.75 }}>
                      <KeyLimits keyRow={k} />
                    </td>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.78rem',
                      }}
                    >
                      {k.lastUsedAt ? (
                        fmtDateTime(k.lastUsedAt)
                      ) : (
                        <span style={{ opacity: 0.5 }}>Never</span>
                      )}
                    </td>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.78rem',
                      }}
                    >
                      {fmtDate(k.createdAt)}
                    </td>
                    {onRevokeKey && (
                      <td>
                        {/* Revocation is a status flip, so an already-revoked key
                            has nothing to do. */}
                        {k.status === 'active' && (
                          <button
                            className="btn-ghost"
                            style={{
                              padding: '3px 10px',
                              fontSize: '0.75rem',
                              color: 'var(--red)',
                              borderColor: 'rgba(255,51,102,0.3)',
                            }}
                            onClick={() => onRevokeKey(k.id, k.name)}
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
      </Panel>

      {memberships.length > 0 && (
        <Panel title="Team seats">
          <TableScroll variant="paper">
            <table style={{ marginTop: 0 }}>
              <thead>
                <tr>
                  <th>Team</th>
                  <th>Role</th>
                  <th>Seat credits</th>
                  <th>Status</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {memberships.map((m) => (
                  <tr key={m.id}>
                    <td>
                      {m.organizationName}
                      <span
                        style={{
                          opacity: 0.5,
                          fontFamily: 'DM Mono, monospace',
                          fontSize: '0.75rem',
                          marginLeft: '0.4rem',
                        }}
                      >
                        {m.organizationSlug}
                      </span>
                    </td>
                    <td style={{ textTransform: 'uppercase', fontSize: '0.78rem' }}>
                      {m.role}
                    </td>
                    <td style={{ fontFamily: 'DM Mono, monospace' }}>
                      {/* Remaining of granted: 0/0 means "never given an
                          allowance", 0/500 means "spent it all". */}
                      {m.bucketCredits.toLocaleString()} /{' '}
                      {m.bucketQuota.toLocaleString()}
                    </td>
                    <td>
                      <Badge tone={statusTone(m.status)}>{m.status}</Badge>
                    </td>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.8rem',
                      }}
                    >
                      {fmtDate(m.joinedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </Panel>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.5rem',
        }}
      >
        <Panel title="Invited by">
          {referrals.received ? (
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              <Row label="Referrer">
                <Link
                  href={`/admin/users/${referrals.received.referrerId}`}
                  style={{ color: 'var(--green)' }}
                >
                  {referrals.received.referrerEmail ??
                    referrals.received.referrerName ??
                    `#${referrals.received.referrerId}`}
                </Link>
              </Row>
              <Row label="Status">
                <Badge tone={statusTone(referrals.received.status)}>
                  {referrals.received.status}
                </Badge>
              </Row>
              <Row label="Signup bonus received">
                {referrals.received.refereeCreditsGranted.toLocaleString()} credits
              </Row>
              <Row label="When">{fmtDate(referrals.received.createdAt)}</Row>
            </div>
          ) : (
            <EmptyState>Signed up directly — not referred.</EmptyState>
          )}
        </Panel>

        <Panel title="Referrals sent">
          {referrals.sent.length === 0 ? (
            <EmptyState>Has not invited anyone.</EmptyState>
          ) : (
            <TableScroll variant="paper">
              <table style={{ marginTop: 0 }}>
                <thead>
                  <tr>
                    <th>Invited</th>
                    <th>Status</th>
                    <th>Reward</th>
                    <th>When</th>
                  </tr>
                </thead>
                <tbody>
                  {referrals.sent.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <Link
                          href={`/admin/users/${r.refereeId}`}
                          style={{ color: 'var(--green)' }}
                        >
                          {r.refereeEmail ?? r.refereeName ?? `#${r.refereeId}`}
                        </Link>
                      </td>
                      <td>
                        <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                      </td>
                      <td style={{ fontFamily: 'DM Mono, monospace' }}>
                        {r.referrerRewardCredits != null
                          ? `${r.referrerRewardCredits.toLocaleString()}`
                          : '—'}
                      </td>
                      <td
                        style={{
                          fontFamily: 'DM Mono, monospace',
                          fontSize: '0.8rem',
                        }}
                      >
                        {fmtDate(r.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
          )}
        </Panel>
      </div>
    </div>
  )
}

/**
 * A key's effective state.
 *
 * `expired` is distinguished from `revoked` on purpose: both stop the key working,
 * but only one of them was somebody's decision — and "expired" is the answer to
 * "my key stopped working and I didn't touch it".
 */
function KeyState({ keyRow }: { keyRow: AccessApiKey }) {
  if (keyRow.status === 'revoked') {
    return (
      <span>
        <Badge tone="danger">revoked</Badge>
        {keyRow.revokedAt && (
          <div style={{ fontSize: '0.7rem', opacity: 0.5, marginTop: 2 }}>
            {fmtDate(keyRow.revokedAt)}
          </div>
        )}
      </span>
    )
  }
  if (keyRow.expired) {
    return (
      <span>
        <Badge tone="warn">expired</Badge>
        <div style={{ fontSize: '0.7rem', opacity: 0.5, marginTop: 2 }}>
          {fmtDate(keyRow.expiresAt)}
        </div>
      </span>
    )
  }
  return <Badge tone="active">active</Badge>
}

/** Per-key restrictions, or a note that only the plan's limits apply. */
function KeyLimits({ keyRow }: { keyRow: AccessApiKey }) {
  const parts: string[] = []
  if (keyRow.creditLimit != null) {
    parts.push(`${keyRow.creditLimit.toLocaleString()} credits/period`)
  }
  if (keyRow.rateLimitRpm) parts.push(`${keyRow.rateLimitRpm} rpm`)
  const models = Array.isArray(keyRow.allowedModels)
    ? (keyRow.allowedModels as string[])
    : []
  if (models.length > 0) parts.push(`${models.length} model(s)`)
  if (parts.length === 0) {
    return <span style={{ opacity: 0.5 }}>plan limits only</span>
  }
  return <span>{parts.join(' · ')}</span>
}

function Row({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: '1rem',
        fontSize: '0.88rem',
      }}
    >
      <span style={{ opacity: 0.55 }}>{label}</span>
      <span style={{ textAlign: 'right' }}>{children}</span>
    </div>
  )
}
