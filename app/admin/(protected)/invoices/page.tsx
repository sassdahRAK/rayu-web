'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Badge,
  EmptyState,
  Field,
  Pagination,
  SectionHeader,
  Skeleton,
  TableScroll,
  errorText,
  fmtDate,
  statusTone,
} from '@/components/admin/ui'
import { useAdmin } from '../../AdminProvider'
import { saveBlob } from '@/lib/download'
import { AdminInvoiceList, AdminInvoiceListItem } from '../../types'
import { Download, RefreshCw, Search, X } from 'lucide-react'

const STATUSES = [
  'all',
  'paid',
  'open',
  'draft',
  'void',
  'uncollectible',
  'refunded',
] as const

const KINDS = [
  { value: 'all', label: 'All kinds' },
  { value: 'subscription', label: 'Subscription' },
  { value: 'payg', label: 'Pay-as-you-go' },
  { value: 'proration', label: 'Proration' },
  { value: 'credit_note', label: 'Credit note' },
] as const

const KIND_LABELS: Record<string, string> = {
  subscription: 'Subscription',
  payg: 'Pay-as-you-go',
  proration: 'Proration',
  // Reads as "Refund" like the customer invoices table, so a reversal is
  // unambiguous in the operator register.
  credit_note: 'Refund',
}

/**
 * Money in the invoice's OWN currency.
 *
 * `usd()` from the admin helpers assumes dollars and rounds to whole units; an
 * invoice register that did the same would misreport a non-USD row and hide
 * cents. This mirrors the formatter in `InvoiceDocument`.
 */
function money(cents: number, currency: string): string {
  // ASCII hyphen, matching the document/panel money (and renderable in the PDF).
  const sign = cents < 0 ? '-' : ''
  const amount = (Math.abs(cents) / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return `${sign}${currency === 'USD' ? '$' : `${currency} `}${amount}`
}

/**
 * `statusTone` knows the payment vocabulary (paid/pending/failed); invoices add
 * open/draft/void/uncollectible/refunded, which need their own colour.
 */
function invoiceTone(status: string) {
  if (status === 'open') return 'info'
  if (status === 'draft') return 'warn'
  if (status === 'uncollectible') return 'danger'
  if (status === 'refunded') return 'purple'
  if (status === 'void') return 'default'
  return statusTone(status)
}

export default function InvoicesPage() {
  const { apiFetch, token } = useAdmin()
  const [data, setData] = useState<AdminInvoiceList | null>(null)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<(typeof STATUSES)[number]>('all')
  const [kind, setKind] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const [receiptBusyId, setReceiptBusyId] = useState<number | null>(null)

  const abortRef = useRef<AbortController | null>(null)

  const load = useCallback(async () => {
    // Only one request may be in flight: every new load (filter/page change,
    // refresh, remount) aborts the previous one, and an aborted response is
    // dropped before it can setState. Without this a slow request for an old
    // filter can resolve last and paint results that no longer match the UI.
    abortRef.current?.abort()
    const ac = new AbortController()
    abortRef.current = ac

    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: '20',
      })
      if (status !== 'all') params.set('status', status)
      if (kind !== 'all') params.set('kind', kind)
      if (query) params.set('q', query)

      const res = await apiFetch(`/admin/invoices?${params.toString()}`, {
        signal: ac.signal,
      })
      if (ac.signal.aborted) return
      if (!res.ok) {
        const text = await errorText(res)
        if (ac.signal.aborted) return
        setData(null)
        setError(text)
        return
      }
      const next = (await res.json()) as AdminInvoiceList
      if (ac.signal.aborted) return
      setData(next)
    } catch (e) {
      if (ac.signal.aborted) return
      setData(null)
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      if (!ac.signal.aborted) setLoading(false)
    }
  }, [apiFetch, page, status, kind, query])

  useEffect(() => {
    if (token) void load()
    return () => abortRef.current?.abort()
  }, [token, load])

  function submitSearch() {
    setPage(1)
    setQuery(search.trim())
  }

  function clearSearch() {
    setSearch('')
    setQuery('')
    setPage(1)
  }

  /**
   * Download one invoice's PDF by INVOICE id.
   *
   * Every row on this page IS an invoice, so there is no `invoiceId == null`
   * guard to make — unlike the payments ledger, where a row may not have settled
   * to an invoice yet.
   */
  async function downloadReceipt(row: AdminInvoiceListItem) {
    setReceiptBusyId(row.id)
    setMsg('')
    try {
      const res = await apiFetch(`/admin/invoices/${row.id}/receipt`)
      if (!res.ok) {
        setMsg(`Receipt download failed: ${await errorText(res)}`)
        return
      }
      const blob = await res.blob()
      saveBlob(blob, `${row.number}.pdf`)
    } catch (e) {
      setMsg(`Receipt download failed: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setReceiptBusyId(null)
    }
  }

  const items = data?.items ?? []

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Invoices"
        subtitle="Every issued document across subscriptions, pay-as-you-go, prorations and credit notes — the operator's verification register."
        actions={
          <button
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-medium text-[var(--text)] bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* Filters */}
      <div className="card rounded-xl border border-[var(--border)] p-4 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)] pointer-events-none" />
            <input
              className="admin-input w-full pl-10 pr-10"
              placeholder="Search by invoice number, promo code, or owner email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') submitSearch()
              }}
            />
            {search && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-[var(--muted)] hover:text-white"
              >
                <X size={14} />
              </button>
            )}
          </div>
          <button
            className="btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs font-mono font-semibold"
            onClick={submitSearch}
          >
            <Search size={13} />
            <span>Search</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border)]">
          <Field label="Status">
            <select
              className="admin-select w-full text-xs font-mono"
              value={status}
              onChange={(e) => {
                setPage(1)
                setStatus(e.target.value as (typeof STATUSES)[number])
              }}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === 'all' ? 'All statuses' : s}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Kind">
            <select
              className="admin-select w-full text-xs font-mono"
              value={kind}
              onChange={(e) => {
                setPage(1)
                setKind(e.target.value)
              }}
            >
              {KINDS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      {msg && (
        <div className="p-3.5 rounded-xl text-xs font-mono border bg-[rgba(255,189,46,0.08)] border-[rgba(255,189,46,0.25)] text-[#ffbd2e]">
          {msg}
        </div>
      )}

      {error ? (
        <div className="card p-6 rounded-xl border border-[rgba(255,51,102,0.25)] bg-[rgba(255,51,102,0.06)] text-xs font-mono text-[var(--red)]">
          Could not load invoices: {error}
        </div>
      ) : !data ? (
        <div className="card p-6 rounded-xl border border-[var(--border)]">
          <Skeleton height={260} />
        </div>
      ) : items.length === 0 ? (
        <div className="card p-10 rounded-xl border border-[var(--border)]">
          <EmptyState>No invoices match the selected filters.</EmptyState>
        </div>
      ) : (
        <TableScroll variant="paper">
          <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[rgba(3,5,7,0.4)] shadow-sm">
            <table className="w-full text-left border-collapse text-sm m-0 border-0 bg-transparent">
              <thead>
                <tr className="border-b border-[var(--border)] bg-white/[0.03]">
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Number
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Owner
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Kind
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Promo
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Total
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Status
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider">
                    Issued
                  </th>
                  <th className="py-3 px-4 text-xs font-mono font-medium text-[var(--muted)] uppercase tracking-wider text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {items.map((i) => (
                  <tr key={i.id} className="hover:bg-white/[0.03] transition-colors group">
                    <td className="py-3 px-4">
                      <Link
                        href={`/admin/invoices/${i.id}`}
                        className="font-mono text-xs text-[var(--green)] hover:underline"
                      >
                        {i.number}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <div className="min-w-0">
                        <div className="font-mono text-xs text-white truncate max-w-[220px]">
                          {i.ownerLabel ?? '—'}
                        </div>
                        <div className="text-[10px] font-mono text-[var(--muted)] uppercase tracking-wider">
                          {i.ownerType}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-mono bg-white/5 border border-white/10 text-white">
                        {KIND_LABELS[i.kind] ?? i.kind}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {i.promoCode ? (
                        <span className="font-mono text-xs text-[var(--green)]">
                          {i.promoCode}
                        </span>
                      ) : (
                        <span className="text-xs font-mono text-[var(--muted)] opacity-40">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {/* `totalCents` is stored positive with the sign carried by
                          `kind`, so a credit note must be negated here or a
                          reversal reads as revenue. */}
                      <div
                        className={`font-mono text-sm font-semibold ${
                          i.kind === 'credit_note'
                            ? 'text-[var(--red)]'
                            : 'text-[var(--green)]'
                        }`}
                      >
                        {money(
                          i.kind === 'credit_note' ? -i.totalCents : i.totalCents,
                          i.currency,
                        )}
                      </div>
                      {i.discountCents > 0 && (
                        <div className="font-mono text-[10px] text-[var(--muted)]">
                          {money(-i.discountCents, i.currency)} discount
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <Badge tone={invoiceTone(i.status)} dot={i.status === 'paid'}>
                        {i.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-[var(--muted)]">
                      {fmtDate(i.issuedAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-mono text-[var(--text)] bg-white/5 hover:bg-white/10 border border-[var(--border)] transition-colors cursor-pointer disabled:opacity-50"
                        onClick={() => void downloadReceipt(i)}
                        disabled={receiptBusyId === i.id}
                        title={`Download ${i.number}.pdf`}
                      >
                        <Download size={11} />
                        <span>{receiptBusyId === i.id ? 'Preparing…' : 'PDF'}</span>
                      </button>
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
    </div>
  )
}
