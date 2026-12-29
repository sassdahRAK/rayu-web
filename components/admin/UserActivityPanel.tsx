'use client'

import type { ActivityBucket, UserActivity } from '@/app/admin/types'
import {
  Badge,
  EmptyState,
  Panel,
  StatCard,
  StatGrid,
  TableScroll,
  fmtDate,
  fmtDateTime,
} from './ui'

/**
 * What an account actually does, as opposed to what it was billed for.
 *
 * The two are genuinely different questions and this panel exists because the
 * Credits tab cannot answer the second one: `usage_events` records tool calls and
 * interactions that carry no charge, so a customer can look idle in the ledger while
 * being a heavy user here.
 */
export function UserActivityPanel({ activity }: { activity: UserActivity }) {
  const { totals, byProvider, byModel, byTool, bySource, byDay, recent } = activity
  const peak = Math.max(1, ...byDay.map((d) => d.count))
  const activeDays = byDay.filter((d) => d.count > 0).length

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <StatGrid>
        <StatCard
          label="Events all time"
          value={totals.allTime.toLocaleString()}
        />
        <StatCard
          label={`Events last ${activity.windowDays}d`}
          value={totals.window.toLocaleString()}
        />
        <StatCard
          label="Active days"
          value={`${activeDays}/${activity.windowDays}`}
          hint="Days with at least one event"
        />
        <StatCard
          label="Last active"
          value={
            activity.lastActiveAt ? fmtDate(activity.lastActiveAt) : 'Never'
          }
          hint={`joined ${fmtDate(activity.joinedAt)}`}
        />
      </StatGrid>

      <Panel title={`Daily activity — last ${activity.windowDays} days`}>
        {totals.window === 0 ? (
          <EmptyState>No activity in this window.</EmptyState>
        ) : (
          // A bar strip rather than a chart library: this panel needs shape and
          // gaps, not axes, and the admin bundle has no reason to grow for it.
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: 2,
              height: 90,
            }}
          >
            {byDay.map((d) => (
              <div
                key={d.date}
                title={`${d.date}: ${d.count} event(s)`}
                style={{
                  flex: 1,
                  minWidth: 2,
                  // Zero-activity days keep a 2px stub so the gap is visible as a
                  // gap rather than as missing data.
                  height: d.count === 0 ? 2 : `${(d.count / peak) * 100}%`,
                  background:
                    d.count === 0
                      ? 'rgba(255,255,255,0.08)'
                      : 'var(--green)',
                  opacity: d.count === 0 ? 1 : 0.75,
                  borderRadius: 1,
                }}
              />
            ))}
          </div>
        )}
      </Panel>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '1.5rem',
        }}
      >
        <BucketPanel title="By provider" buckets={byProvider} />
        <BucketPanel title="By model" buckets={byModel} />
        <BucketPanel title="By tool" buckets={byTool} />
        <BucketPanel title="By client" buckets={bySource} />
      </div>

      <Panel title="Recent events">
        {recent.length === 0 ? (
          <EmptyState>No events recorded.</EmptyState>
        ) : (
          <TableScroll variant="paper">
            <table style={{ marginTop: 0 }}>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Provider</th>
                  <th>Model</th>
                  <th>Tool</th>
                  <th>Client</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((e) => (
                  <tr key={e.id}>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.78rem',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {fmtDateTime(e.createdAt)}
                    </td>
                    <td>{e.provider}</td>
                    <td>{e.model ?? <span style={{ opacity: 0.5 }}>—</span>}</td>
                    <td>
                      {e.tool ?? (
                        <span style={{ opacity: 0.5 }}>chat</span>
                      )}
                    </td>
                    <td>
                      <Badge tone="default">{e.source}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
      </Panel>
    </div>
  )
}

/** A ranked breakdown with proportional bars, capped to keep the panel scannable. */
function BucketPanel({
  title,
  buckets,
}: {
  title: string
  buckets: ActivityBucket[]
}) {
  const shown = buckets.slice(0, 8)
  const rest = buckets.length - shown.length
  const max = Math.max(1, ...shown.map((b) => b.count))

  return (
    <Panel title={title}>
      {shown.length === 0 ? (
        <EmptyState>No data.</EmptyState>
      ) : (
        <div style={{ display: 'grid', gap: '0.55rem' }}>
          {shown.map((b) => (
            <div key={b.label}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.82rem',
                  marginBottom: 3,
                }}
              >
                <span
                  style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    opacity: 0.8,
                  }}
                  title={b.label}
                >
                  {b.label}
                </span>
                <span
                  style={{
                    fontFamily: 'DM Mono, monospace',
                    opacity: 0.7,
                    paddingLeft: '0.5rem',
                  }}
                >
                  {b.count.toLocaleString()}
                </span>
              </div>
              <div
                style={{
                  height: 4,
                  borderRadius: 2,
                  background: 'rgba(255,255,255,0.06)',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${(b.count / max) * 100}%`,
                    background: 'var(--green)',
                    opacity: 0.6,
                    borderRadius: 2,
                  }}
                />
              </div>
            </div>
          ))}
          {rest > 0 && (
            <div style={{ fontSize: '0.72rem', opacity: 0.45 }}>
              +{rest} more
            </div>
          )}
        </div>
      )}
    </Panel>
  )
}
