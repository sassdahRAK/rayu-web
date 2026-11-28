'use client'
export const dynamic = 'force-dynamic'

/**
 * Customer invoice detail: the same document the post-payment panel shows, at a
 * stable URL the invoices table can link to.
 *
 * Ported from `app/(main)/billing/invoices/[id]/page.tsx` — the data path is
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
        <Link href="/dashboard/plan" className="mb-3 inline-block text-sm text-[var(--primary)] hover:underline">
          ← Back to plan
        </Link>
        <PageHeader eyebrow="Workspace" title="Invoice" description={subtitle} />
      </div>

      {!ready && <Skeleton h={160} />}

      {ready && authError && (
        <Surface>
          <p className="text-sm text-[var(--danger)]">{authError}</p>
        </Surface>
      )}

      {ready && !authError && !token && (
        <Surface>
          <p className="text-sm text-[var(--body)]">Please sign in to view this invoice.</p>
        </Surface>
      )}

      {ready && token && validId && loading && <Skeleton h={160} />}

      {ready && token && !validId && (
        <Surface>
          <p className="text-sm text-[var(--body)]">This invoice does not exist.</p>
        </Surface>
      )}

      {ready && token && validId && !loading && (error || !detail) && (
        <Surface>
          <div className="rounded-md border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-sm text-[var(--body)]">
            <p>
              {/not\s*found|404/i.test(error)
                ? 'Invoice not found, or it does not belong to this account.'
                : `Could not load this invoice: ${error || 'unexpected response'}`}
            </p>
            <Link href="/dashboard/plan" className="mt-2 inline-block text-[var(--primary)] underline">
              Back to plan
            </Link>
          </div>
        </Surface>
      )}

      {ready && token && detail && (
        <>
          {downloadError && <p className="text-sm text-[var(--danger)]">{downloadError}</p>}
          <InvoiceDocument
            detail={detail}
            onDownload={() => void download()}
            downloadBusy={downloadBusy}
          />
        </>
      )}
    </div>
  )
}
