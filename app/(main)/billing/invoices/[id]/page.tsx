'use client'
export const dynamic = 'force-dynamic'

/**
 * Customer invoice detail: the same document the post-payment panel shows, at a
 * stable URL the invoices table can link to.
 *
 * The API enforces ownership and answers 404 for another user's invoice, so a
 * resolved payload is always this account's. The PDF stays a separate optional
 * download; the HTML document is the primary view.
 */
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import InvoiceDocument from '@/components/billing/InvoiceDocument'
import { billingApi, downloadInvoicePdf, type InvoiceDetail } from '@/lib/billingApi'
import { saveBlob } from '@/lib/download'
import { useRayuToken } from '@/lib/useRayuToken'

/** Shared frame so the loading, error and ready states keep the billing layout. */
function Frame({ subtitle, children }: { subtitle?: string; children: ReactNode }) {
  return (
    <main className="relative z-[2] mx-auto max-w-[1200px] px-10 py-16">
      <Link
        href="/billing"
        className="mb-6 inline-block text-sm text-[var(--green)] hover:underline"
      >
        ← Back to billing
      </Link>
      <div className="mb-8">
        <span className="font-[Times_New_Roman,monospace] text-[var(--green)] text-[1.02rem] uppercase tracking-[2px] mb-3 inline-flex items-center before:content-['//_'] before:text-[var(--muted)]">
          BILLING
        </span>
        <h1 className="mt-2">Invoice</h1>
        {subtitle && <p className="opacity-60">{subtitle}</p>}
      </div>
      {children}
    </main>
  )
}

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>()
  const invoiceId = Number(params?.id)
  const validId = Number.isInteger(invoiceId) && invoiceId > 0
  const { token, authError, status } = useRayuToken()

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

  if (status === 'loading') {
    return (
      <Frame>
        <p className="opacity-60">Loading…</p>
      </Frame>
    )
  }

  if (authError) {
    return (
      <Frame>
        <p className="text-[var(--red)]">{authError}</p>
      </Frame>
    )
  }

  if (!token) {
    return (
      <Frame>
        <p className="opacity-60">Please sign in to view this invoice.</p>
      </Frame>
    )
  }

  if (!validId) {
    return (
      <Frame subtitle="Not found">
        <p className="opacity-60">This invoice does not exist.</p>
      </Frame>
    )
  }

  if (loading) {
    return (
      <Frame subtitle={`Invoice ${invoiceId}`}>
        <p className="opacity-60">Loading invoice…</p>
      </Frame>
    )
  }

  if (error || !detail) {
    const notFound = /not\s*found|404/i.test(error)
    return (
      <Frame subtitle={`Invoice ${invoiceId}`}>
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm">
          <p>
            {notFound
              ? 'Invoice not found, or it does not belong to this account.'
              : `Could not load this invoice: ${error || 'unexpected response'}`}
          </p>
          <Link href="/billing" className="mt-2 inline-block underline">
            Back to billing
          </Link>
        </div>
      </Frame>
    )
  }

  return (
    <Frame subtitle={detail.number}>
      {downloadError && (
        <p className="mb-3 text-sm text-[var(--red)]">{downloadError}</p>
      )}
      <InvoiceDocument
        detail={detail}
        onDownload={() => void download()}
        downloadBusy={downloadBusy}
      />
    </Frame>
  )
}
