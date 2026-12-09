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
import { saveBlob } from '@/lib/download'
import { PAYMENT_RAIL_LABELS, PaymentItem } from '../../types'
import {
  Receipt,
  Layers,
  DollarSign,
  RotateCcw,
  CreditCard,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Download,
} from 'lucide-react'

const STATUSES = ['all', 'paid', 'pending', 'failed', 'refunded'] as const

/** Human labels for `payments.reviewReason` (Dodo manual-review flags). */
const REVIEW_REASON_LABELS: Record<string, string> = {
  paid_after_cancel: 'Paid after cancel',
  paid_after_expiry: 'Paid after expiry',
  dispute_opened: 'Dispute opened',
}

interface PaymentList {
  items: PaymentItem[]
  total: number
  page: number
  pageSize: number
}

export default function PaymentsPage() {
  const { apiFetch, token, can } = useAdmin()
  const canRefund = can('refunds.manage')
  const [data, setData] = useState<PaymentList | null>(null)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<(typeof STATUSES)[number]>('all')
  const [refund, setRefund] = useState<RefundRequest | null>(null)
  const [refundBusy, setRefundBusy] = useState(false)
  const [refundError, setRefundError] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [receiptBusyId, setReceiptBusyId] = useState<number | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiFetch(`/admin/payments?page=${page}&pageSize=20`)
      if (res.ok) setData((await res.json()) as PaymentList)
    } finally {
      setLoading(false)
    }
  }, [apiFetch, page])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  async function submitRefund(reason: string, ref: string) {
    if (!refund) return
    setRefundBusy(true)
    setRefundError('')
    try {
      // Dodo refunds are REAL: the endpoint initiates the refund at Dodo, and the
      // local credit reversal only happens later on Dodo's refund.succeeded
      // webhook. So this reports "initiated", never "refunded".
      if (refund.provider === 'dodo') {
        const res = await apiFetch(
          `/admin/payments/${refund.paymentId}/refund-dodo`,
          {
            method: 'POST',
            body: JSON.stringify({ reason }),
          },
        )
        if (!res.ok) {
          setRefundError(await errorText(res))
          return
        }
        const result = (await res.json()) as {
          paymentId: number
          refundId: string
          status: string
        }
        setMsg(
          `Payment #${refund.paymentId}: refund initiated at Dodo (${result.refundId}) — credits reverse when Dodo confirms.`,
        )
        setRefund(null)
        await load()
        return
      }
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

  /**
   * Download the receipt PDF for one payment.
   *
   * Uses the ADMIN token via `apiFetch` — the admin receipt route is an operator
   * surface, unlike the customer-facing /billing/invoices/:id/pdf which takes the
   * rayu session token.
   */
  async function downloadReceipt(p: PaymentItem) {
    if (p.invoiceId == null) return
    setReceiptBusyId(p.id)
    setMsg('')
    try {
      const res = await apiFetch(`/admin/payments/${p.id}/receipt`)
      if (!res.ok) {
        setMsg(`Receipt download failed: ${await errorText(res)}`)
        return
      }
      const blob = await res.blob()
      saveBlob(blob, `${p.invoiceNumber ?? `receipt-${p.id}`}.pdf`)
    } finally {
      setReceiptBusyId(null)
    }
  }

  const visible = (data?.items ?? []).filter(
    (p) => status === 'all' || p.status === status,
  )
  const pagePaidCents = visible
    .filter((p) => p.status === 'paid')
    .reduce((s, p) => s + p.amountCents, 0)

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Payments Ledger"
        subtitle="Global transaction history, subscription billing events, and refund processing."
        actions={
          <div className="flex items-center gap-3 flex-wrap">
            <div className="seg text-xs">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  className={`capitalize px-3 py-1.5 text-xs font-mono ${status === s ? 'active' : ''}`}
                  onClick={() => setStatus(s)}
                >
                  {s}
                </button>
              ))}
            </div>
            <button
              onClick={() => void load()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium text-[var(--text)] bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        }
      />

      {/* KPI Stats */}
      <StatGrid>
        <StatCard
          label="Total Transactions"
          value={data?.total ? data.total.toLocaleString() : '—'}
          hint="Across all gateways"
          tone="blue"
          icon={<Receipt size={16} />}
        />
        <StatCard
          label="Current Page Filter"
          value={visible.length.toLocaleString()}
          hint={status === 'all' ? 'Unfiltered view' : `Status "${status}"`}
          tone="default"
          icon={<Layers size={16} />}
        />
        <StatCard
          label="Settled Volume (Page)"
          value={usd(pagePaidCents)}
          hint="Completed payments on page"
          tone="green"
          icon={<DollarSign size={16} />}
        />
      </StatGrid>

      {msg && (
        <div
          className={`p-3.5 rounded-xl text-xs font-mono border ${
            msg.includes('already') || msg.includes('failed') || msg.includes('initiated')
              ? 'bg-[rgba(255,189,46,0.08)] border-[rgba(255,189,46,0.25)] text-[#ffbd2e]'
              : 'bg-[rgba(137,94,246,0.08)] border-[rgba(137,94,246,0.25)] text-[var(--green)]'
          }`}
        >
          {msg}
        </div>
      )}

      {/* Table */}
      {!data ? (
        <div className="card p-6 rounded-xl border border-[var(--border)]">
          <Skeleton height={260} />
        </div>
      ) : visible.length === 0 ? (
        <div className="card p-10 rounded-xl border border-[var(--border)]">
          <EmptyState>No payments found matching the selected filter.</EmptyState>
        </div>
      ) : (
        <TableScroll>
          <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[rgba(3,5,7,0.4)] shadow-sm">
            <table className="w-full text-left border-collapse text-sm m-0 border-0 bg-transparent">
              <thead>
                <tr className="border-b border-[var(--border)] bg-white/[0.03]">
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    ID
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Customer Account
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Product / Tier
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Payment Gateway
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Amount
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Status
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Date
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {visible.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.03] transition-colors group">
                    <td className="py-3 px-4 font-mono text-xs text-[var(--muted)]">
                      #{p.id}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[rgba(137,94,246,0.12)] to-white/5 border border-[var(--border)] flex items-center justify-center text-[10px] font-mono font-bold text-[var(--green)] shrink-0">
                          {(p.userEmail?.[0] || 'U').toUpperCase()}
                        </div>
                        <span className="font-mono text-xs text-white truncate max-w-[200px]">
                          {p.userEmail ?? '—'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {p.planCode ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono bg-white/5 border border-white/10 text-white">
                          {p.planCode.toUpperCase()}
                          {p.isTeamPlan && (
                            <span className="text-[10px] text-[#36c5ff]">TEAM</span>
                          )}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono bg-[rgba(54,197,255,0.08)] border border-[rgba(54,197,255,0.2)] text-[#36c5ff]">
                          CREDITS
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[var(--muted)]">
                      {PAYMENT_RAIL_LABELS[p.provider] ?? p.provider}
                      {p.provider === 'dodo' && p.dodoPaymentId && (
                        <div
                          className="text-[10px] opacity-60 break-all max-w-[180px]"
                          title={p.dodoPaymentId}
                        >
                          {p.dodoPaymentId}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-sm font-semibold text-[var(--green)]">
                      {usd(p.amountCents)}
                      {(p.taxCents ?? 0) > 0 && (
                        <div className="mt-0.5 text-[10px] font-normal text-[var(--muted)]">
                          {/* Cents precision: usd() rounds to whole dollars, which
                              would render a sub-$1 tax as "$0". */}
                          +${((p.taxCents ?? 0) / 100).toFixed(2)} tax
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <Badge tone={statusTone(p.status)} dot={p.status === 'paid'}>
                        {p.status}
                      </Badge>
                      {p.reviewReason && (
                        <div className="mt-1">
                          <Badge tone="warn">
                            {REVIEW_REASON_LABELS[p.reviewReason] ?? p.reviewReason}
                          </Badge>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[var(--muted)]">
                      {fmtDate(p.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {p.invoiceId != null && (
                          <button
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono text-[var(--text)] bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer disabled:opacity-50"
                            onClick={() => void downloadReceipt(p)}
                            disabled={receiptBusyId === p.id}
                            title={p.invoiceNumber ?? undefined}
                          >
                            <Download size={11} />
                            <span>{receiptBusyId === p.id ? 'Preparing…' : 'Receipt'}</span>
                          </button>
                        )}
                        {/* ABA/Stripe: paid individual top-ups only (local clawback).
                            Dodo: any paid payment — the refund is a full processor
                            refund, so plan and team rows qualify too. */}
                        {canRefund &&
                        ((p.status === 'paid' && p.planCode == null && !p.isTeamPlan) ||
                          (p.provider === 'dodo' && p.status === 'paid')) ? (
                          <button
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono text-[var(--red)] bg-[rgba(255,51,102,0.08)] hover:bg-[rgba(255,51,102,0.18)] border border-[rgba(255,51,102,0.25)] transition-colors cursor-pointer"
                            onClick={() =>
                              setRefund({
                                paymentId: p.id,
                                amountCents: p.amountCents,
                                userEmail: p.userEmail ?? null,
                                provider: p.provider,
                              })
                            }
                          >
                            <RotateCcw size={11} />
                            <span>Refund</span>
                          </button>
                        ) : p.invoiceId == null ? (
                          <span className="text-xs font-mono text-[var(--muted)] opacity-40">—</span>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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

      <div className="flex items-center gap-2 text-xs font-mono text-[var(--muted)]">
        <ShieldCheck size={14} className="text-[var(--green)]" />
        <span>
          Every refund is recorded in the{' '}
          <Link href="/admin/audit" className="text-[var(--green)] hover:underline">
            audit trail
          </Link>{' '}
          with operator credentials and justification.
        </span>
      </div>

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
