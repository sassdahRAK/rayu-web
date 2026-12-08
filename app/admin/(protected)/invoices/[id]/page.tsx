'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import InvoiceDocument from '@/components/billing/InvoiceDocument'
import {
  Panel,
  SectionHeader,
  Skeleton,
  errorText,
  fmtDateTime,
} from '@/components/admin/ui'
import { useAdmin } from '../../../AdminProvider'
import { saveBlob } from '@/lib/download'
import type { AdminInvoiceDetail } from '../../../types'
import {
  ArrowLeft,
  Building2,
  FileWarning,
  ShieldCheck,
  User,
} from 'lucide-react'

/** Shared frame so loading, 404 and error states keep the operator layout. */
function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/invoices"
        className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--green)] hover:underline"
      >
        <ArrowLeft size={13} />
        <span>All invoices</span>
      </Link>
      {children}
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm">
      <dt className="opacity-55">{label}</dt>
      <dd className="text-right font-mono text-xs break-all">{value}</dd>
    </div>
  )
}

export default function AdminInvoiceDetailPage() {
  const params = useParams<{ id: string }>()
  const invoiceId = Number(params?.id)
  const validId = Number.isInteger(invoiceId) && invoiceId > 0
  const { apiFetch, token } = useAdmin()

  const [detail, setDetail] = useState<AdminInvoiceDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [error, setError] = useState('')
  const [downloadBusy, setDownloadBusy] = useState(false)
  const [downloadError, setDownloadError] = useState('')

  const load = useCallback(async () => {
    if (!validId) {
      setNotFound(true)
      setLoading(false)
      return
    }
    setLoading(true)
    setError('')
    setNotFound(false)
    try {
      const res = await apiFetch(`/admin/invoices/${invoiceId}`)
      if (res.status === 404) {
        setDetail(null)
        setNotFound(true)
        return
      }
      if (!res.ok) {
        setDetail(null)
        setError(await errorText(res))
        return
      }
      setDetail((await res.json()) as AdminInvoiceDetail)
    } catch (e) {
      setDetail(null)
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setLoading(false)
    }
  }, [apiFetch, invoiceId, validId])

  useEffect(() => {
    if (token) void load()
  }, [token, load])

  const download = useCallback(async () => {
    if (!validId || downloadBusy) return
    setDownloadBusy(true)
    setDownloadError('')
    try {
      const res = await apiFetch(`/admin/invoices/${invoiceId}/receipt`)
      if (!res.ok) {
        setDownloadError(await errorText(res))
        return
      }
      const blob = await res.blob()
      saveBlob(blob, `${detail?.number ?? `invoice-${invoiceId}`}.pdf`)
    } catch (e) {
      setDownloadError(e instanceof Error ? e.message : String(e))
    } finally {
      setDownloadBusy(false)
    }
  }, [apiFetch, invoiceId, validId, downloadBusy, detail?.number])

  if (loading) {
    return (
      <Frame>
        <SectionHeader title="Invoice" subtitle="Loading document…" />
        <Skeleton height={420} />
      </Frame>
    )
  }

  if (notFound) {
    return (
      <Frame>
        <SectionHeader title="Invoice not found" />
        <div className="card p-10 rounded-xl border border-[var(--border)]">
          <div className="flex flex-col items-center gap-3 text-center">
            <FileWarning size={28} className="text-[#ffbd2e]" />
            <p className="m-0 text-sm text-[var(--muted)]">
              This invoice does not exist, or its id is invalid.
            </p>
            <Link
              href="/admin/invoices"
              className="text-xs font-mono text-[var(--green)] hover:underline"
            >
              Return to the invoice register
            </Link>
          </div>
        </div>
      </Frame>
    )
  }

  if (error || !detail) {
    return (
      <Frame>
        <SectionHeader title="Invoice" subtitle="Could not load this document." />
        <div className="card p-6 rounded-xl border border-[rgba(255,51,102,0.25)] bg-[rgba(255,51,102,0.06)] text-xs font-mono text-[var(--red)]">
          {error || 'The API returned no invoice.'}
        </div>
      </Frame>
    )
  }

  const owner = detail.owner
  const OwnerIcon = owner.type === 'org' ? Building2 : User
  const terms = detail.termsAcceptance

  return (
    <Frame>
      <SectionHeader
        title={`Invoice ${detail.number}`}
        subtitle="Operator verification view — the same document the customer receives, plus the recorded owner and terms acceptance."
      />

      {/* Owner identity + terms acceptance sit above the document so an operator
          sees who and what was agreed before reading the money. */}
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Owner identity">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-lg bg-[rgba(137,94,246,0.08)] border border-[rgba(137,94,246,0.2)] flex items-center justify-center text-[var(--green)]">
              <OwnerIcon size={16} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">
                {owner.label ?? '—'}
              </div>
              <div className="text-[11px] font-mono text-[var(--muted)] uppercase tracking-wider">
                {owner.type} #{owner.id}
              </div>
            </div>
          </div>
          <dl className="space-y-1.5">
            <DetailRow label="Owner type" value={owner.type} />
            <DetailRow label="Owner ID" value={owner.id} />
            <DetailRow label="Payment" value={detail.paymentId != null ? `#${detail.paymentId}` : '—'} />
          </dl>
        </Panel>

        <Panel title="Terms acceptance">
          {terms ? (
            <dl className="space-y-1.5">
              <DetailRow label="Version" value={terms.version} />
              <DetailRow label="Accepted at" value={fmtDateTime(terms.acceptedAt)} />
              <DetailRow label="Source" value={terms.source} />
            </dl>
          ) : (
            <div className="flex items-start gap-2 text-xs font-mono text-[#ffbd2e]">
              <ShieldCheck size={14} className="shrink-0 mt-0.5" />
              <span>Not recorded</span>
            </div>
          )}
        </Panel>
      </div>

      <InvoiceDocument
        detail={detail}
        variant="admin"
        onDownload={download}
        downloadBusy={downloadBusy}
      />

      {downloadError && (
        <div className="p-3.5 rounded-xl text-xs font-mono border bg-[rgba(255,51,102,0.08)] border-[rgba(255,51,102,0.25)] text-[var(--red)]">
          Receipt download failed: {downloadError}
        </div>
      )}
    </Frame>
  )
}
