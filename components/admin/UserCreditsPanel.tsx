'use client'

import {
  GRANT_SOURCE_LABELS,
  type UserCredits,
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
  usd,
} from './ui'

/** Credits are whole-ish numbers; a sub-credit turn still needs to be visible. */
const fmtCredits = (n: number) =>
  n === 0
    ? '0'
    : Math.abs(n) < 1
      ? n.toFixed(3)
      : n.toLocaleString(undefined, { maximumFractionDigits: 1 })

const fmtTokens = (n: number) => n.toLocaleString()

/**
 * A user's full credit position: plan allowance, pay-as-you-go balance, grant
 * provenance, and consumption broken out by model, source, API key and team.
 *
 * `actions` is a slot rather than built-in controls so this stays a pure read view;
 * the grant/deduct/void controls are passed in by the page that owns them.
 */
export function UserCreditsPanel({
  credits,
  actions,
  onVoidTopup,
  onCompensate,
}: {
  credits: UserCredits
  actions?: React.ReactNode
  /** Provided once credit adjustment is wired up; omitted renders no void button. */
  onVoidTopup?: (topupId: number) => void
  onCompensate?: (ledgerRowId: number, credits: number) => void
}) {
  const { plan, topup, consumption, grants, settings } = credits

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <StatGrid>
        <StatCard
          label="Top-up balance"
          value={fmtCredits(topup.balance)}
          hint="Authoritative — gates requests"
        />
        <StatCard
          label={plan.unlimited ? 'Plan allowance' : 'Plan remaining'}
          value={
            plan.unlimited
              ? 'Unlimited'
              : fmtCredits(plan.remainingCredits ?? 0)
          }
          hint={
            plan.unlimited
              ? `${plan.name} — no cap`
              : `of ${fmtCredits(plan.creditsPerPeriod ?? 0)} this period`
          }
        />
        <StatCard
          label="Spent this period"
          value={fmtCredits(plan.consumedCredits)}
          hint={`${plan.events.toLocaleString()} turns · derived from ledger`}
        />
        <StatCard
          label="Lifetime spend"
          value={fmtCredits(consumption.lifetime.credits)}
          hint={`real cost ${usd(consumption.lifetime.realCostCents)}`}
        />
      </StatGrid>

      {/* The distinction between an authoritative reading and a reconstructed one
          is not a footnote: an operator who quotes the wrong one to a customer
          has told them something untrue. */}
      <Panel title="How to read these numbers">
        <ul
          style={{
            margin: 0,
            paddingLeft: '1.1rem',
            fontSize: '0.85rem',
            opacity: 0.75,
            lineHeight: 1.7,
          }}
        >
          <li>
            <strong>Top-up balance is authoritative.</strong> It comes from the same
            reader the gateway uses to gate requests.
          </li>
          <li>
            <strong>Plan consumption is derived.</strong> The live plan counter lives
            in the gateway&apos;s Redis, keyed by the period end. This figure is
            re-summed from the credit ledger
            {plan.periodScoped
              ? ' over the current period'
              : ' over all time (no period could be resolved)'}
            , so it can disagree after a Redis eviction or gateway restart.
          </li>
          <li>
            1 credit = {fmtTokens(settings.tokensPerCredit)} tokens (baseline{' '}
            {fmtTokens(settings.baselineCreditsPer1M)} credits per 1M).
          </li>
        </ul>
      </Panel>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.5rem',
        }}
      >
        <Panel title="Plan position">
          <dl style={{ margin: 0, display: 'grid', gap: '0.6rem' }}>
            <Row label="Plan">
              {plan.name} ({usd(plan.priceCents)})
            </Row>
            <Row label="Allowance per period">
              {plan.unlimited
                ? 'Unlimited'
                : `${fmtCredits(plan.creditsPerPeriod ?? 0)} credits`}
            </Row>
            <Row label="Period start">{fmtDateTime(plan.periodStart)}</Row>
            <Row label="Period end">
              {plan.periodEnd ? fmtDateTime(plan.periodEnd) : 'No expiry'}
            </Row>
            <Row label="Daily turn cap">
              {plan.maxDailyTurns ?? 'Unlimited'}
            </Row>
            <Row label="Top-up allowed">
              <Badge tone={plan.topUpEnabled ? 'active' : 'default'}>
                {plan.topUpEnabled ? 'yes' : 'no'}
              </Badge>
            </Row>
            <Row label="Real AI cost this period">
              {usd(plan.consumedRealCostCents)}
            </Row>
          </dl>
        </Panel>

        <Panel title="Top-up bucket" right={actions}>
          <dl style={{ margin: 0, display: 'grid', gap: '0.6rem' }}>
            <Row label="Spendable balance">
              <strong>{fmtCredits(topup.balance)} credits</strong>
            </Row>
            <Row label="Granted (all sources)">
              {fmtCredits(topup.grantedTotal)}
            </Row>
            <Row label="Consumed">{fmtCredits(topup.consumedTotal)}</Row>
          </dl>
          {topup.bySource.length > 0 && (
            <div style={{ marginTop: '1rem' }}>
              <div
                style={{
                  fontSize: '0.7rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  opacity: 0.5,
                  marginBottom: '0.5rem',
                }}
              >
                Provenance
              </div>
              {topup.bySource.map((s) => (
                <div
                  key={s.source}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.85rem',
                    padding: '0.3rem 0',
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                  }}
                >
                  <span style={{ opacity: 0.75 }}>
                    {GRANT_SOURCE_LABELS[s.source] ?? s.source}
                    <span style={{ opacity: 0.5 }}> ×{s.count}</span>
                  </span>
                  <span style={{ fontFamily: 'DM Mono, monospace' }}>
                    {s.credits < 0 ? '' : '+'}
                    {fmtCredits(s.credits)}
                    {s.amountCents > 0 && (
                      <span style={{ opacity: 0.5 }}> ({usd(s.amountCents)})</span>
                    )}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Spend by model">
        {consumption.byModel.length === 0 ? (
          <EmptyState>No credit consumption recorded.</EmptyState>
        ) : (
          <TableScroll>
            <table style={{ marginTop: 0 }}>
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Credits</th>
                  <th>Billable tokens</th>
                  <th>Real cost</th>
                  <th>Turns</th>
                </tr>
              </thead>
              <tbody>
                {consumption.byModel.map((m) => (
                  <tr key={m.modelCode}>
                    <td>{m.modelCode}</td>
                    <td style={{ fontFamily: 'DM Mono, monospace' }}>
                      {fmtCredits(m.credits)}
                    </td>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.8rem',
                        opacity: 0.7,
                      }}
                    >
                      {fmtTokens(m.billableTokens)}
                    </td>
                    <td style={{ fontFamily: 'DM Mono, monospace' }}>
                      {usd(m.realCostCents)}
                    </td>
                    <td style={{ fontFamily: 'DM Mono, monospace' }}>
                      {m.events.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
      </Panel>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.5rem',
        }}
      >
        <Panel title="Spend by bucket">
          {consumption.bySource.length === 0 ? (
            <EmptyState>Nothing spent yet.</EmptyState>
          ) : (
            <dl style={{ margin: 0, display: 'grid', gap: '0.6rem' }}>
              {consumption.bySource.map((s) => (
                <Row key={s.source} label={s.source}>
                  {fmtCredits(s.credits)} credits · {s.events.toLocaleString()}{' '}
                  turns
                </Row>
              ))}
            </dl>
          )}
        </Panel>

        <Panel title="Spend by API key">
          {consumption.byApiKey.length === 0 ? (
            <EmptyState>No attributed usage.</EmptyState>
          ) : (
            <dl style={{ margin: 0, display: 'grid', gap: '0.6rem' }}>
              {consumption.byApiKey.map((k) => (
                <Row key={k.apiKeyId ?? 'interactive'} label={k.name}>
                  {fmtCredits(k.credits)} credits
                  {k.maskedKey && (
                    <span
                      style={{
                        opacity: 0.5,
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.75rem',
                        marginLeft: '0.4rem',
                      }}
                    >
                      {k.maskedKey}
                    </span>
                  )}
                </Row>
              ))}
            </dl>
          )}
        </Panel>
      </div>

      {consumption.byOrganization.length > 0 && (
        <Panel title="Spend against team pools">
          <dl style={{ margin: 0, display: 'grid', gap: '0.6rem' }}>
            {consumption.byOrganization.map((o) => (
              <Row
                key={o.organizationId ?? 'none'}
                label={o.name ?? `Org #${o.organizationId}`}
              >
                {fmtCredits(o.credits)} credits · {usd(o.realCostCents)} real cost
              </Row>
            ))}
          </dl>
        </Panel>
      )}

      <Panel title="Grant history">
        {grants.length === 0 ? (
          <EmptyState>No credit grants on record.</EmptyState>
        ) : (
          <TableScroll>
            <table style={{ marginTop: 0 }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Source</th>
                  <th>Credits</th>
                  <th>Paid</th>
                  <th>Status</th>
                  <th>Date</th>
                  {onVoidTopup && <th></th>}
                </tr>
              </thead>
              <tbody>
                {grants.map((g) => (
                  <tr key={g.id}>
                    <td style={{ fontFamily: 'DM Mono, monospace' }}>{g.id}</td>
                    <td>{GRANT_SOURCE_LABELS[g.source] ?? g.source}</td>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        color: g.credits < 0 ? 'var(--red)' : undefined,
                      }}
                    >
                      {g.credits < 0 ? '' : '+'}
                      {fmtCredits(g.credits)}
                    </td>
                    <td style={{ fontFamily: 'DM Mono, monospace' }}>
                      {g.amountCents > 0 ? usd(g.amountCents) : '—'}
                    </td>
                    <td>
                      <Badge tone={statusTone(g.status)}>{g.status}</Badge>
                      {g.voidedReason && (
                        <div
                          style={{
                            fontSize: '0.7rem',
                            opacity: 0.55,
                            marginTop: 2,
                            maxWidth: 220,
                          }}
                          title={g.voidedReason}
                        >
                          {g.voidedReason}
                        </div>
                      )}
                    </td>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.8rem',
                      }}
                    >
                      {fmtDate(g.createdAt)}
                    </td>
                    {onVoidTopup && (
                      <td>
                        {/* Only a live, positive, paid grant can be voided.
                            Voiding a deduction would ADD credits back, and
                            voiding an already-voided row is a no-op server-side
                            — neither belongs behind a button. */}
                        {g.status === 'paid' && g.credits > 0 && (
                          <button
                            className="btn-ghost"
                            style={{
                              padding: '3px 10px',
                              fontSize: '0.75rem',
                              color: 'var(--red)',
                              borderColor: 'rgba(255,51,102,0.3)',
                            }}
                            onClick={() => onVoidTopup(g.id)}
                          >
                            Void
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

      <Panel title="Recent consumption">
        {consumption.recent.length === 0 ? (
          <EmptyState>No usage recorded.</EmptyState>
        ) : (
          <TableScroll>
            <table style={{ marginTop: 0 }}>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Model</th>
                  <th>In / Out</th>
                  <th>Billable</th>
                  <th>Credits</th>
                  <th>Bucket</th>
                  {onCompensate && <th></th>}
                </tr>
              </thead>
              <tbody>
                {consumption.recent.map((r) => (
                  <tr key={r.id}>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.78rem',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {fmtDateTime(r.createdAt)}
                    </td>
                    <td>{r.modelCode}</td>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.78rem',
                        opacity: 0.7,
                      }}
                    >
                      {fmtTokens(r.inTokens)} / {fmtTokens(r.outTokens)}
                    </td>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.78rem',
                      }}
                    >
                      {fmtTokens(r.billableTokens)}
                    </td>
                    <td style={{ fontFamily: 'DM Mono, monospace' }}>
                      {fmtCredits(r.credits)}
                    </td>
                    <td>
                      <Badge tone="default">{r.source}</Badge>
                    </td>
                    {onCompensate && (
                      <td>
                        <button
                          className="btn-ghost"
                          style={{ padding: '3px 10px', fontSize: '0.75rem' }}
                          onClick={() => onCompensate(r.id, r.credits)}
                          title="Grant the user credits equal to this charge"
                        >
                          Compensate
                        </button>
                      </td>
                    )}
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

function Row({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: '1rem',
        fontSize: '0.88rem',
      }}
    >
      <dt style={{ opacity: 0.55 }}>{label}</dt>
      <dd style={{ margin: 0, textAlign: 'right' }}>{children}</dd>
    </div>
  )
}
