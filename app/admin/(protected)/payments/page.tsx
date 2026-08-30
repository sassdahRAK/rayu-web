'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  EmptyState,
  Pagination,
  SectionHeader,
  Skeleton,
  StatCard,
  StatGrid,
  TableScroll,
  errorText,
  fmtDate,
  statusTone,
  usd,
} from '@/components/admin/ui'
import {
  RefundDialog,
  type RefundRequest,
} from '@/components/admin/RefundDialog'
import { useAdmin } from '../../AdminProvider'
import { PAYMENT_RAIL_LABELS, PaymentItem } from '../../types'

const STATUSES = ['all', 'paid', 'pending', 'failed', 'refunded'] as const

interface PaymentList {
  items: PaymentItem[]
  total: number
  page: number
  pageSize: number
}

export default function PaymentsPage() {
  const { apiFetch, token } = useAdmin()
  const [data, setData] = useState<PaymentList | null>(null)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<(typeof STATUSES)[number]>('all')
  const [refund, setRefund] = useState<RefundRequest | null>(null)
  const [refundBusy, setRefundBusy] = useState(false)
  const [refundError, setRefundError] = useState('')
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const res = await apiFetch(`/admin/payments?page=${page}&pageSize=20`)
    if (res.ok) setData((await res.json()) as PaymentList)
  }, [apiFetch, page])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  /**
   * Claw back a paid credit purchase.
   *
   * The backend guards on `status='paid'`, so a replay reports `clawedBack: false`;
   * the message says so rather than claiming a refund that did not happen.
   */
  async function submitRefund(reason: string, ref: string) {
    if (!refund) return
    setRefundBusy(true)
    setRefundError('')
    try {
      const res = await apiFetch(
        `/admin/payments/${refund.paymentId}/refund-topup`,
        {
          method: 'POST',
          body: JSON.stringify({ reason, ref: ref || undefined }),
        },
      )
      if (!res.ok) {
        setRefundError(await errorText(res))
        return
      }
      const result = (await res.json()) as {
        clawedBack: boolean
        credits: number
      }
      setMsg(
        result.clawedBack
          ? `Payment #${refund.paymentId} refunded — ${result.credits} credits clawed back.`
          : `Payment #${refund.paymentId} was already refunded; nothing changed.`,
      )
      setRefund(null)
      await load()
    } finally {
      setRefundBusy(false)
    }
  }

  // NOTE this filters the CURRENT PAGE only, and the counts below say so. The
  // backend list route takes no status filter, so claiming otherwise would
  // misreport totals — the same trap the users list fell into.
  const visible = (data?.items ?? []).filter(
    (p) => status === 'all' || p.status === status,
  )
  const pagePaidCents = visible
    .filter((p) => p.status === 'paid')
    .reduce((s, p) => s + p.amountCents, 0)

  return (
    <div>
      <SectionHeader
        title="Payments"
        subtitle="All payment records across users. Credit purchases can be clawed back here."
        actions={
          <div className="seg">
            {STATUSES.map((s) => (
              <button
                key={s}
                className={status === s ? 'active' : ''}
                onClick={() => setStatus(s)}
              >
                {s}
              </button>
            ))}
          </div>
        }
      />

      <div style={{ marginBottom: '1.5rem' }}>
        <StatGrid>
          <StatCard label="Payments (all statuses)" value={data?.total ?? '—'} />
          <StatCard
            label="Shown on this page"
            value={visible.length}
            hint={status === 'all' ? undefined : `filtered to "${status}"`}
          />
          <StatCard
            label="Paid on this page"
            value={usd(pagePaidCents)}
            hint="This page only, not a lifetime total"
          />
        </StatGrid>
      </div>

      {msg && (
        <p
          style={{
            fontSize: '0.9rem',
            color: msg.includes('already') ? '#ffbd2e' : 'var(--green)',
          }}
        >
          {msg}
        </p>
      )}

      {!data ? (
        <Skeleton height={240} />
      ) : visible.length === 0 ? (
        <EmptyState>No payments found.</EmptyState>
      ) : (
        <TableScroll>
          <table style={{ marginTop: 0 }}>
            <thead>
              <tr>
                <th>ID</th>
                <th>User</th>
                <th>Plan</th>
                <th>Rail</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontFamily: 'DM Mono, monospace' }}>{p.id}</td>
                  <td>{p.userEmail ?? '—'}</td>
                  <td>
                    {p.planCode ?? (
                      <span style={{ opacity: 0.6 }}>credits</span>
                    )}
                  </td>
                  <td>{PAYMENT_RAIL_LABELS[p.provider] ?? p.provider}</td>
                  <td style={{ fontFamily: 'DM Mono, monospace' }}>
                    {usd(p.amountCents)}
                  </td>
                  <td>
                    <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                  </td>
                  <td
                    style={{
                      fontFamily: 'DM Mono, monospace',
                      fontSize: '0.8rem',
                    }}
                  >
                    {fmtDate(p.createdAt)}
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {/* Only a PAID credit purchase can be clawed back: a plan
                        payment has no top-up row behind it, so the backend would
                        reject it with 404. */}
                    {p.status === 'paid' && p.planCode == null && (
                      <button
                        className="btn-ghost"
                        style={{
                          padding: '3px 10px',
                          fontSize: '0.75rem',
                          color: 'var(--red)',
                          borderColor: 'rgba(255,51,102,0.3)',
                        }}
                        onClick={() =>
                          setRefund({
                            paymentId: p.id,
                            amountCents: p.amountCents,
                            userEmail: p.userEmail ?? null,
                          })
                        }
                      >
                        Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      )}

      {data && (
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          total={data.total}
          onPage={setPage}
        />
      )}

      <p style={{ marginTop: '1.5rem', fontSize: '0.8rem', opacity: 0.5 }}>
        Every refund is recorded in the{' '}
        <Link href="/admin/audit" style={{ color: 'var(--green)' }}>
          audit trail
        </Link>{' '}
        with the operator and reason.
      </p>

      <RefundDialog
        request={refund}
        busy={refundBusy}
        error={refundError}
        onConfirm={submitRefund}
        onCancel={() => {
          setRefund(null)
          setRefundError('')
        }}
      />
    </div>
  )
}
