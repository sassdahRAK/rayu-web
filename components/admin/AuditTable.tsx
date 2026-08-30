'use client'

import Link from 'next/link'
import { Fragment, useState } from 'react'
import {
  AUDIT_SENSITIVE_ACTIONS,
  type AuditEntry,
  type AuditParty,
} from '@/app/admin/types'
import { Badge, EmptyState, TableScroll, fmtDateTime } from './ui'

/**
 * Renders the admin audit trail.
 *
 * Shared by the global `/admin/audit` view and the per-user Audit tab, which differ
 * only in whether the target column is worth showing — a user-scoped trail has the
 * same target on every row.
 */
export function AuditTable({
  items,
  showTarget = true,
}: {
  items: AuditEntry[]
  /** Hide the target column when every row shares one (the per-user tab). */
  showTarget?: boolean
}) {
  // Which rows have their diff expanded. Collapsed by default: a diff is several
  // lines of JSON, and the trail is normally skimmed for "who did what, when".
  const [open, setOpen] = useState<Set<number>>(new Set())

  function toggle(id: number) {
    setOpen((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  if (items.length === 0) {
    return <EmptyState>No admin actions recorded.</EmptyState>
  }

  return (
    <TableScroll>
      <table style={{ marginTop: 0 }}>
        <thead>
          <tr>
            <th style={{ width: 150 }}>When</th>
            <th>Action</th>
            <th>Operator</th>
            {showTarget && <th>Target</th>}
            <th>Reason</th>
            <th style={{ width: 80 }}></th>
          </tr>
        </thead>
        <tbody>
          {items.map((e) => {
            const expanded = open.has(e.id)
            const hasDiff = e.before != null || e.after != null
            return (
              // The key belongs on the Fragment, not the inner rows: an expanded
              // entry renders TWO sibling <tr>s, so the fragment is what the list
              // reconciler actually diffs.
              <Fragment key={e.id}>
                <tr>
                  <td
                    style={{
                      fontFamily: 'DM Mono, monospace',
                      fontSize: '0.78rem',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {fmtDateTime(e.createdAt)}
                  </td>
                  <td>
                    <Badge
                      tone={
                        AUDIT_SENSITIVE_ACTIONS.has(e.action) ? 'danger' : 'default'
                      }
                    >
                      {e.action}
                    </Badge>
                    {e.targetId && (
                      <span
                        style={{
                          marginLeft: '0.5rem',
                          opacity: 0.5,
                          fontFamily: 'DM Mono, monospace',
                          fontSize: '0.75rem',
                        }}
                      >
                        {e.targetType}:{e.targetId}
                      </span>
                    )}
                  </td>
                  <td>
                    <PartyCell party={e.actor} />
                  </td>
                  {showTarget && (
                    <td>
                      {e.target ? (
                        <PartyCell party={e.target} link />
                      ) : (
                        <span style={{ opacity: 0.4 }}>—</span>
                      )}
                    </td>
                  )}
                  <td
                    style={{
                      maxWidth: 240,
                      fontSize: '0.85rem',
                      opacity: e.reason ? 0.85 : 0.4,
                    }}
                  >
                    {e.reason || '—'}
                  </td>
                  <td>
                    {hasDiff && (
                      <button
                        className="btn-ghost"
                        style={{ padding: '3px 10px', fontSize: '0.75rem' }}
                        onClick={() => toggle(e.id)}
                      >
                        {expanded ? 'Hide' : 'Diff'}
                      </button>
                    )}
                  </td>
                </tr>
                {expanded && (
                  <tr>
                    <td colSpan={showTarget ? 6 : 5} style={{ padding: 0 }}>
                      <DiffPanel
                        before={e.before}
                        after={e.after}
                        ip={e.ip}
                        userAgent={e.userAgent}
                      />
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </TableScroll>
  )
}

/**
 * One party (operator or target).
 *
 * A `deleted` party is still shown by identity rather than as a bare id — the whole
 * point of the stored email snapshot is that an erased account remains readable
 * here. The strikethrough marks that the account is gone, not that the record is.
 */
function PartyCell({ party, link }: { party: AuditParty; link?: boolean }) {
  const label = party.email ?? party.displayName ?? `#${party.id}`
  const body = (
    <span
      style={{
        textDecoration: party.deleted ? 'line-through' : undefined,
        opacity: party.deleted ? 0.55 : 1,
      }}
      title={party.deleted ? 'Account no longer exists' : undefined}
    >
      {label}
    </span>
  )
  // Never link a deleted account: the detail page would 404.
  if (link && !party.deleted) {
    return (
      <Link href={`/admin/users/${party.id}`} style={{ color: 'var(--green)' }}>
        {body}
      </Link>
    )
  }
  return body
}

/** The before/after payload plus request provenance, shown when a row is expanded. */
function DiffPanel({
  before,
  after,
  ip,
  userAgent,
}: {
  before: unknown
  after: unknown
  ip: string | null
  userAgent: string | null
}) {
  return (
    <div
      style={{
        background: 'rgba(255,255,255,0.02)',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        padding: '0.9rem 1rem',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '1rem',
        }}
      >
        <DiffSide label="Before" value={before} />
        <DiffSide label="After" value={after} />
      </div>
      <div
        style={{
          marginTop: '0.75rem',
          fontSize: '0.72rem',
          opacity: 0.45,
          fontFamily: 'DM Mono, monospace',
        }}
      >
        ip {ip ?? '—'} · {userAgent ?? 'unknown client'}
      </div>
    </div>
  )
}

function DiffSide({ label, value }: { label: string; value: unknown }) {
  return (
    <div>
      <div
        style={{
          fontSize: '0.7rem',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          opacity: 0.5,
          marginBottom: '0.35rem',
        }}
      >
        {label}
      </div>
      <pre
        style={{
          margin: 0,
          fontSize: '0.75rem',
          fontFamily: 'DM Mono, monospace',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          opacity: value == null ? 0.35 : 0.85,
          maxHeight: 260,
          overflow: 'auto',
        }}
      >
        {value == null ? '—' : JSON.stringify(value, null, 2)}
      </pre>
    </div>
  )
}
