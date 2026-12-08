'use client'
export const dynamic = 'force-dynamic'

/**
 * Customer invoice detail: the same document the post-payment panel shows, at a
 * stable URL the invoices table can link to.
 *
 * Ported from `app/(main)/billing/invoices/[id]/page.tsx`. The data path is
 * unchanged (GET /billing/invoices/:id via `billingApi.invoiceDetail`, PDF via
 * `downloadInvoicePdf`, document via `InvoiceDocument`). Only the chrome moved
 * into the console shell: `PageHeader`/`Surface` instead of the marketing
 * frame, a back link to `/dashboard/plan`, and gating on `!token` from
 * `useCustomer` (never on the NextAuth status). The old URL redirects here.
 *
 * The API enforces ownership and answers 404 for another user's invoice, so a
 * resolved payload is always this account's. The PDF stays a separate optional
 * download; the HTML document is the primary view.
 */
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { ArrowLeft, Download } from 'lucide-react'
import InvoiceDocument from '@/components/billing/InvoiceDocument'
import { billingApi, downloadInvoicePdf, type InvoiceDetail } from '@/lib/billingApi'
import { saveBlob } from '@/lib/download'
import { useCustomer } from '@/lib/useCustomer'
import { PageHeader, Skeleton, Surface } from '@/components/app/ui'

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>()
  const invoiceId = Number(params?.id)
  const validId = Number.isInteger(invoiceId) && invoiceId > 0
  const { token, ready, authError } = useCustomer()

  const [detail, setDetail] = useState<InvoiceDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [downloadBusy, setDownloadBusy] = useState(false)
  const [downloadError, setDownloadError] = useState('')

  useEffect(() => {
    if (!token || !validId) return
    const ac = new AbortController()
    setLoading(true)
    setError('')
    void billingApi
      .invoiceDetail(token, invoiceId, ac.signal)
      .then((next) => {
        if (!ac.signal.aborted) setDetail(next)
      })
      .catch((e: unknown) => {
        if (ac.signal.aborted) return
        setDetail(null)
        setError(e instanceof Error ? e.message : String(e))
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading(false)
      })
    return () => ac.abort()
  }, [token, invoiceId, validId])

  const download = useCallback(async () => {
    if (!token || !validId || downloadBusy) return
    setDownloadBusy(true)
    setDownloadError('')
    try {
      const blob = await downloadInvoicePdf(token, invoiceId)
      saveBlob(blob, `${detail?.number ?? `invoice-${invoiceId}`}.pdf`)
    } catch (e) {
      setDownloadError(e instanceof Error ? e.message : String(e))
    } finally {
      setDownloadBusy(false)
    }
  }, [token, validId, downloadBusy, invoiceId, detail?.number])

  const subtitle = !validId ? 'Not found' : detail ? detail.number : `Invoice ${invoiceId}`

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/plan"
            aria-label="Back to plan"
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)]"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span className="hidden sm:inline">Back to plan</span>
          </Link>
          {ready && token && detail && (
            <button
              type="button"
              onClick={() => void download()}
              disabled={downloadBusy}
              aria-label="Download receipt"
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)] disabled:opacity-50"
            >
              <Download size={15} aria-hidden="true" />
              <span className="hidden sm:inline">
                {downloadBusy ? 'Preparing…' : 'Download receipt'}
              </span>
            </button>
          )}
        </div>
        <PageHeader eyebrow="Workspace" title="Invoice" description={subtitle} />
      </div>

      {!ready && <Skeleton h={160} />}

      {ready && authError && (
        <Surface className="p-4 sm:p-5">
          <p className="text-[13px] leading-[1.5] text-[var(--danger)]">{authError}</p>
        </Surface>
      )}

      {ready && !authError && !token && (
        <Surface className="p-4 sm:p-5">
          <p className="text-[13px] leading-[1.5] text-[var(--body)]">
            Please sign in to view this invoice.
          </p>
        </Surface>
      )}

      {ready && token && validId && loading && <Skeleton h={160} />}

      {ready && token && !validId && (
        <Surface className="p-4 sm:p-5">
          <p className="text-[13px] leading-[1.5] text-[var(--body)]">
            This invoice does not exist.
          </p>
        </Surface>
      )}

      {ready && token && validId && !loading && (error || !detail) && (
        <Surface className="p-4 sm:p-5">
          <div className="rounded-lg border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-[13px] leading-[1.5] text-[var(--body)]">
            <p>
              {/not\s*found|404/i.test(error)
                ? 'Invoice not found, or it does not belong to this account.'
                : `Could not load this invoice: ${error || 'unexpected response'}`}
            </p>
            <Link
              href="/dashboard/plan"
              className="mt-2 inline-flex h-9 items-center text-[13px] font-medium text-[var(--primary-text)] underline"
            >
              Back to plan
            </Link>
          </div>
        </Surface>
      )}

      {ready && token && detail && (
        <>
          {downloadError && (
            <p className="text-[13px] leading-[1.5] text-[var(--danger)]">{downloadError}</p>
          )}
          <InvoiceDocument detail={detail} downloadBusy={downloadBusy} />
        </>
      )}
    </div>
  )
}
