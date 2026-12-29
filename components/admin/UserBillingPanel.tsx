'use client'

import {
  PAYMENT_RAIL_LABELS,
  type PaymentItem,
  type UserBilling,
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

/**
 * A user's billing position: rails used, processor records, subscription history,
 * promo redemptions, and every payment with its correlation ids.
 *
 * `onRefundTopup` is optional so this component is usable as a pure read view;
 * the page that owns the confirmation flow supplies it.
 */
export function UserBillingPanel({
  billing,
  payments,
  onRefundTopup,
}: {
  billing: UserBilling
  payments: PaymentItem[]
  /** Provided once refunds are wired up; omitted renders no refund button. */
  onRefundTopup?: (paymentId: number, amountCents: number) => void
}) {
  const { totals, rails, subscriptions, promoRedemptions } = billing

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      <StatGrid>
        <StatCard
          label="Lifetime spend"
          value={usd(totals.lifetimeSpendCents)}
          hint={`${totals.paidCount} paid payment${totals.paidCount === 1 ? '' : 's'}`}
        />
        <StatCard
          label="Refunded"
          value={usd(totals.refundedCents)}
          hint={`${totals.refundedCount} refund${totals.refundedCount === 1 ? '' : 's'}`}
        />
        <StatCard
          label="Discounts given"
          value={usd(totals.discountCents)}
          hint="Promo codes applied at checkout"
        />
        <StatCard
          label="Customer since"
          value={totals.firstPaidAt ? fmtDate(totals.firstPaidAt) : 'Never paid'}
          hint={
            totals.lastPaidAt ? `last paid ${fmtDate(totals.lastPaidAt)}` : undefined
          }
        />
      </StatGrid>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '1.5rem',
        }}
      >
        <Panel title="Payment methods">
          {/* Stated plainly so nobody goes looking for card details that were
              never stored. */}
          <p
            style={{
              margin: '0 0 0.9rem',
              fontSize: '0.8rem',
              opacity: 0.55,
              lineHeight: 1.6,
            }}
          >
            No card details are stored. Stripe returns only the last four digits and
            none of it is persisted; Bakong and ABA are QR transfers with no saved
            instrument. What follows is the set of rails this account has actually
            transacted on.
          </p>
          {rails.length === 0 ? (
            <EmptyState>No payment attempts on record.</EmptyState>
          ) : (
            <div style={{ display: 'grid', gap: '0.7rem' }}>
              {rails.map((r) => (
                <div
                  key={r.provider}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    gap: '1rem',
                    paddingBottom: '0.6rem',
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.9rem' }}>
                      {PAYMENT_RAIL_LABELS[r.provider] ?? r.provider}
                    </div>
                    <div style={{ fontSize: '0.72rem', opacity: 0.5 }}>
                      {r.paidCount} paid of {r.attemptedCount} attempted
                      {r.refundedCount > 0 &&
                        ` · ${r.refundedCount} refunded (${usd(r.refundedCents)})`}
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: 'DM Mono, monospace',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {usd(r.paidCents)}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: '1rem', display: 'grid', gap: '0.5rem' }}>
            <Row label="Stripe customer">
              {billing.stripeCustomerId ? (
                <span
                  style={{ fontFamily: 'DM Mono, monospace', fontSize: '0.8rem' }}
                >
                  {billing.stripeCustomerId}
                </span>
              ) : (
                <span style={{ opacity: 0.5 }}>None — never paid by card</span>
              )}
            </Row>
          </div>
        </Panel>

        <Panel title="Payment outcomes">
          {Object.keys(totals.byStatus).length === 0 ? (
            <EmptyState>Nothing to summarise.</EmptyState>
          ) : (
            <div style={{ display: 'grid', gap: '0.6rem' }}>
              {Object.entries(totals.byStatus)
                .sort(([, a], [, b]) => b.count - a.count)
                .map(([status, agg]) => (
                  <Row
                    key={status}
                    label={status}
                    labelNode={
                      <Badge tone={statusTone(status)}>{status}</Badge>
                    }
                  >
                    {agg.count} · {usd(agg.cents)}
                  </Row>
                ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel title="Subscription history">
        {subscriptions.length === 0 ? (
          <EmptyState>No subscriptions on record.</EmptyState>
        ) : (
          <TableScroll variant="paper">
            <table style={{ marginTop: 0 }}>
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Started</th>
                  <th>Period end</th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((s) => (
                  <tr key={s.id}>
                    <td>
                      {s.planName}
                      {s.planKind === 'addon' && (
                        <span style={{ marginLeft: '0.4rem' }}>
                          <Badge tone="purple">Add-on</Badge>
                        </span>
                      )}
                      <span
                        style={{
                          opacity: 0.5,
                          fontFamily: 'DM Mono, monospace',
                          fontSize: '0.75rem',
                          marginLeft: '0.4rem',
                        }}
                      >
                        {s.planCode}
                        {s.billingMonths && s.billingMonths > 1
                          ? ` · ${s.billingMonths}mo`
                          : ''}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'DM Mono, monospace' }}>
                      {usd(s.priceCents)}
                    </td>
                    <td>
                      <Badge tone={statusTone(s.status)}>{s.status}</Badge>
                    </td>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.8rem',
                      }}
                    >
                      {fmtDate(s.startedAt)}
                    </td>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.8rem',
                      }}
                    >
                      {s.currentPeriodEnd ? fmtDate(s.currentPeriodEnd) : 'No expiry'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
      </Panel>

      {promoRedemptions.length > 0 && (
        <Panel title="Promo codes used">
          <TableScroll variant="paper">
            <table style={{ marginTop: 0 }}>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Plan</th>
                  <th>Original</th>
                  <th>Discount</th>
                  <th>Paid</th>
                  <th>Status</th>
                  <th>When</th>
                </tr>
              </thead>
              <tbody>
                {promoRedemptions.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontFamily: 'DM Mono, monospace' }}>{r.code}</td>
                    <td>{r.planCode ?? '—'}</td>
                    <td style={{ fontFamily: 'DM Mono, monospace' }}>
                      {usd(r.originalCents)}
                    </td>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        color: 'var(--green)',
                      }}
                    >
                      −{usd(r.discountCents)}
                    </td>
                    <td style={{ fontFamily: 'DM Mono, monospace' }}>
                      {usd(r.finalCents)}
                    </td>
                    <td>
                      <Badge tone={statusTone(r.status)}>{r.status}</Badge>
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
        </Panel>
      )}

      <Panel title="Payment history">
        {payments.length === 0 ? (
          <EmptyState>No payments on record.</EmptyState>
        ) : (
          <TableScroll variant="paper">
            <table style={{ marginTop: 0 }}>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Rail</th>
                  <th>Plan</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Reference</th>
                  <th>Date</th>
                  {onRefundTopup && <th></th>}
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontFamily: 'DM Mono, monospace' }}>{p.id}</td>
                    <td>
                      {PAYMENT_RAIL_LABELS[p.provider] ?? p.provider}
                      {p.organizationName && (
                        <div style={{ fontSize: '0.7rem', opacity: 0.55 }}>
                          team: {p.organizationName}
                        </div>
                      )}
                    </td>
                    <td>{p.planCode ?? <span style={{ opacity: 0.5 }}>credits</span>}</td>
                    <td style={{ fontFamily: 'DM Mono, monospace' }}>
                      {usd(p.amountCents)}
                      {!!p.discountCents && p.discountCents > 0 && (
                        <div
                          style={{
                            fontSize: '0.7rem',
                            color: 'var(--green)',
                            opacity: 0.8,
                          }}
                        >
                          −{usd(p.discountCents)} promo
                        </div>
                      )}
                    </td>
                    <td>
                      <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                    </td>
                    {/* The processor reference is what makes a dispute
                        reconcilable against the provider's own record. */}
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.72rem',
                        opacity: 0.7,
                        maxWidth: 200,
                        overflowWrap: 'anywhere',
                      }}
                    >
                      <ProcessorRef payment={p} />
                    </td>
                    <td
                      style={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: '0.78rem',
                        whiteSpace: 'nowrap',
                      }}
                      title={`created ${fmtDateTime(p.createdAt)}`}
                    >
                      {p.paidAt ? fmtDate(p.paidAt) : fmtDate(p.createdAt)}
                    </td>
                    {onRefundTopup && (
                      <td>
                        {/* Only a PAID credit purchase can be clawed back. A plan
                            payment has no top-up row behind it, and a row that is
                            already refunded would be a server-side no-op. */}
                        {p.status === 'paid' && p.planCode == null && (
                          <button
                            className="btn-ghost"
                            style={{
                              padding: '3px 10px',
                              fontSize: '0.75rem',
                              color: 'var(--red)',
                              borderColor: 'rgba(255,51,102,0.3)',
                            }}
                            onClick={() => onRefundTopup(p.id, p.amountCents)}
                          >
                            Refund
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
    </div>
  )
}

/**
 * The best available processor reference for a payment.
 *
 * Rails carry different identifiers: Stripe rows have a PaymentIntent (the id the
 * refund handler looks up by), KHQR rows have an md5 correlation hash, and ABA rows
 * carry a transaction id in `externalRef`. Showing whichever exists beats showing an
 * empty column labelled with one rail's vocabulary.
 */
function ProcessorRef({ payment }: { payment: PaymentItem }) {
  const ref =
    payment.stripePaymentIntentId ??
    payment.stripeChargeId ??
    payment.externalRef ??
    payment.md5
  if (!ref) return <span style={{ opacity: 0.4 }}>—</span>
  return <span title={ref}>{ref}</span>
}

function Row({
  label,
  labelNode,
  children,
}: {
  label: string
  labelNode?: React.ReactNode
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
      <span style={{ opacity: labelNode ? 1 : 0.55 }}>{labelNode ?? label}</span>
      <span style={{ textAlign: 'right' }}>{children}</span>
    </div>
  )
}
