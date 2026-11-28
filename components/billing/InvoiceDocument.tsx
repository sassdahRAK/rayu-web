'use client'

/**
 * One invoice document, rendered identically on every customer surface.
 *
 * # Why it is presentational
 *
 * The post-payment panel and `/billing/invoices/[id]` both need the same document.
 * Fetching lives in the page (and in `lib/billingApi.ts`), so this component never
 * makes a request and can never disagree with the route that supplied the data.
 *
 * # One reference: the PDF
 *
 * The downloadable PDF (`receipt-pdf.ts` in rayu-backend) is the reference
 * document. Every string that appears on both surfaces (money, dates, period,
 * totals labels, credits) comes from the shared pure helpers in
 * `lib/billingApi.ts`, which mirror the PDF's implementations exactly. If this
 * component formatted anything locally the two documents could drift, and a
 * customer comparing them would be right to distrust both.
 */
import Link from 'next/link'
import { Download } from 'lucide-react'
import type { ReactNode } from 'react'
import {
  formatInvoiceCredits,
  formatInvoiceDate,
  formatInvoiceDateTime,
  formatInvoiceMoney,
  formatInvoicePeriod,
  invoicePromoRow,
  invoiceTotalLabel,
  type InvoiceDetail,
} from '@/lib/billingApi'
import { LOCAL_PAYMENT_TERMS_VERSION } from '@/lib/terms'

const BRAND_GREEN = 'var(--primary-text)'
/** Same red as `RECEIPT_CREDIT_NOTE_COLOR` in rayu-backend's receipt branding. */
const CREDIT_NOTE_RED = 'var(--danger)'
/** A refund is money coming back, not a charge, so it is amber, never the green accent. */
const REFUND_COLOR = 'var(--warn)'

const CREDITS_POLICY =
  'Plan credits are allocated for each subscription period. Unused plan credits ' +
  'move into a new period when you renew before expiry; they are not carried after ' +
  'the subscription expires. Purchased pay-as-you-go credits are never reset and ' +
  'remain available until used.'

const MANUAL_RENEWAL_NOTICE =
  'Your subscription does not renew automatically. To continue using paid ' +
  'features, select a plan and complete a new payment when you wish to renew.'

function statusLabel(status: string): string {
  const text = status.trim()
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : 'None'
}

/** Human label for a STORED payment provider; never derived from the plan. */
function paymentMethodLabel(provider: string | null | undefined): string {
  switch ((provider ?? '').trim().toLowerCase()) {
    case 'aba':
      return 'KHQR, ABA Bank'
    case 'bakong':
      return 'KHQR, Bakong'
    case 'stripe':
      return 'Card, Stripe'
    case 'promo':
      return 'Promotion (no payment)'
    default:
      return (provider ?? '').trim() || 'None'
  }
}

/**
 * The plain integer, exactly like the PDF's `String(quantity)`.
 *
 * Quantities are small line-item counts, so grouping (`1,000`) only adds noise
 * on a receipt. Any difference between the screen and the download is a
 * defect, not a preference.
 */
function quantityLabel(quantity: number): string {
  return String(quantity)
}

function documentLabel(kind: string, status: string): string {
  if (kind === 'credit_note') return 'CREDIT NOTE'
  if (status === 'open' || status === 'draft') return 'INVOICE'
  return 'PAYMENT RECEIPT'
}

function Row({
  label,
  value,
  tone,
  strong,
  mono,
}: {
  label: string
  value: ReactNode
  tone?: string
  strong?: boolean
  mono?: boolean
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-[13px] text-[var(--mute)]">
        <span className={strong ? 'font-medium text-[var(--ink)]' : undefined}>{label}</span>
      </dt>
      <dd
        className={`text-right text-[13px] tabular-nums ${mono ? 'break-all font-mono text-[12px]' : ''} ${
          strong ? 'font-semibold' : 'text-[var(--body)]'
        }`}
        style={tone ? { color: tone } : undefined}
      >
        {value}
      </dd>
    </div>
  )
}

export interface InvoiceDocumentProps {
  detail: InvoiceDetail
  onDownload?: () => void
  downloadBusy?: boolean
  /** `admin` additionally exposes the raw stored provider for verification. */
  variant?: 'customer' | 'admin'
}

export default function InvoiceDocument({
  detail,
  onDownload,
  downloadBusy = false,
  variant = 'customer',
}: InvoiceDocumentProps) {
  // Defensive: the column is JSON and an older/partial payload may not be an array.
  const items = Array.isArray(detail.lineItems) ? detail.lineItems : []
  const label = documentLabel(detail.kind, detail.status)
  const isCreditNote = detail.kind === 'credit_note'
  const isPaid = detail.status === 'paid'
  // PDF parity: a missing display name must not make the email print twice.
  const buyerName = detail.buyer?.displayName?.trim() || null
  const buyerEmail = detail.buyer?.email?.trim() || null
  const metaPaidDate = detail.paidAt ?? detail.payment?.paidAt ?? null
  const paymentPaidDate = detail.payment?.paidAt ?? detail.paidAt ?? null
  const reference = detail.payment?.externalRef ?? detail.payment?.stripePaymentIntentId ?? null
  const paymentStatus = statusLabel(detail.payment?.status || detail.status)
  // Seller identity comes from the API (the admin-editable `invoice_settings` row),
  // never a constant here. Optional chaining keeps an older backend that predates
  // the `seller` field from crashing the panel during a rolling deploy.
  const seller = detail.seller
  const addressLines = (seller?.addressLines ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const sellerPhone = seller?.phone?.trim() ?? ''
  const sellerTaxId = seller?.taxId?.trim() ?? ''
  const sellerEmail = seller?.supportEmail?.trim() ?? ''
  const sellerWebsite = seller?.website?.trim() ?? ''
  const sellerContacts = [sellerEmail, sellerWebsite].filter(Boolean).join(' · ')
  const footerNote = seller?.footerNote?.trim() ?? ''

  const promo = invoicePromoRow(detail.promoCode, detail.discountCents, detail.currency)
  // A credit note's amounts are stored positive and the kind carries the sign, so
  // the sign is re-applied at the one place a human reads it. Its colour is the
  // reversal red, never the brand green used for a charge.
  const totalValue = isCreditNote
    ? formatInvoiceMoney(-Math.abs(detail.totalCents), detail.currency)
    : formatInvoiceMoney(detail.totalCents, detail.currency)
  const totalTone = isCreditNote ? CREDIT_NOTE_RED : BRAND_GREEN

  const renewal = detail.renewal
  const autoRenew = renewal?.autoRenew === true
  const hasPeriod = detail.periodStart != null || detail.periodEnd != null
  const showSubscription = renewal != null || hasPeriod
  const subscriptionEnds = detail.periodEnd ?? renewal?.subscriptionEnds ?? null

  // A credit note names the invoice it reverses; the reference lives on the first
  // line item's metadata, exactly as the PDF reads it.
  const originalInvoiceNumber = isCreditNote
    ? (() => {
        const metadata = items[0]?.metadata
        if (!metadata || typeof metadata !== 'object') return null
        const value = (metadata as Record<string, unknown>).originalInvoiceNumber
        return typeof value === 'string' && value ? value : null
      })()
    : null

  // The version the buyer actually accepted; a document that predates the record
  // falls back to the constant the current terms page publishes.
  const termsVersion = detail.termsVersion?.trim() || LOCAL_PAYMENT_TERMS_VERSION

  return (
    <article className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5 tabular-nums sm:p-7">
      {/* ---------------------------------------------------------------- header */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--hairline)] pb-5">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
            RayuCode
          </p>
          <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink-strong)]">
            {label}
          </h2>
          <p className="mt-1 break-all font-mono text-[12px] text-[var(--mute)]">{detail.number}</p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          {/* A credit note is `paid` the moment it is issued, but it is a reversal,
              not an acknowledgement that money was received. */}
          {isPaid && !isCreditNote && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--primary-line)] bg-[var(--primary-tint)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--primary-text)]">
              <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--primary)]" />
              Paid
            </span>
          )}
          {onDownload && (
            <button
              type="button"
              onClick={onDownload}
              disabled={downloadBusy}
              aria-label="Download invoice"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-[var(--hairline)] bg-[var(--canvas-soft)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:border-[var(--hairline-soft)] hover:text-[var(--ink-strong)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download size={14} aria-hidden="true" />
              <span className="hidden sm:inline">{downloadBusy ? 'Preparing…' : 'Download PDF'}</span>
            </button>
          )}
        </div>
      </header>

      {/* ----------------------------------------------------------------- dates */}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-b border-[var(--hairline)] py-4 text-[13px] sm:grid-cols-4">
        <div>
          <dt className="text-[var(--mute)]">Issued</dt>
          <dd className="mt-0.5 text-[var(--ink)]">{formatInvoiceDate(detail.issuedAt)}</dd>
        </div>
        <div>
          <dt className="text-[var(--mute)]">Paid</dt>
          <dd className="mt-0.5 text-[var(--ink)]">{formatInvoiceDate(metaPaidDate)}</dd>
        </div>
        <div>
          <dt className="text-[var(--mute)]">Status</dt>
          <dd className="mt-0.5 text-[var(--ink)]">{statusLabel(detail.status)}</dd>
        </div>
        <div>
          <dt className="text-[var(--mute)]">Currency</dt>
          <dd className="mt-0.5 text-[var(--ink)]">{detail.currency}</dd>
        </div>
      </dl>

      {/* ------------------------------------------------------- billed to / from */}
      <div className="grid gap-4 border-b border-[var(--hairline)] py-5 sm:grid-cols-2 sm:gap-6">
        <section>
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
            Billed to
          </h3>
          <p className="mt-1.5 font-medium text-[var(--ink)]">
            {buyerName ?? buyerEmail ?? 'None'}
          </p>
          {buyerName && buyerEmail && (
            <p className="mt-0.5 break-all text-[13px] leading-[1.5] text-[var(--mute)]">
              {buyerEmail}
            </p>
          )}
        </section>

        <section>
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
            From
          </h3>
          {seller?.legalName?.trim() && (
            <p className="mt-1.5 font-medium text-[var(--ink)]">{seller.legalName}</p>
          )}
          {sellerPhone && (
            <p className="mt-0.5 text-[13px] leading-[1.5] text-[var(--mute)]">
              Phone: {sellerPhone}
            </p>
          )}
          {addressLines.map((line, index) => (
            <p key={`${line}-${index}`} className="mt-0.5 text-[13px] leading-[1.5] text-[var(--mute)]">
              {line}
            </p>
          ))}
          {sellerTaxId && (
            <p className="mt-0.5 text-[13px] leading-[1.5] text-[var(--mute)]">
              Tax ID: {sellerTaxId}
            </p>
          )}
          {sellerEmail && (
            <p className="mt-0.5 break-all text-[13px] leading-[1.5] text-[var(--mute)]">
              {sellerEmail}
            </p>
          )}
          {sellerWebsite && (
            <p className="mt-0.5 break-all text-[13px] leading-[1.5] text-[var(--mute)]">
              {sellerWebsite}
            </p>
          )}
        </section>
      </div>

      {/* ------------------------------------------------------------- line items */}
      <section className="py-5">
        <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
          Line items
        </h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[460px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--hairline)]">
                <th className="py-2 pr-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                  Description
                </th>
                <th className="py-2 pr-3 text-right font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                  Qty
                </th>
                <th className="py-2 pr-3 text-right font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                  Unit
                </th>
                <th className="py-2 text-right font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <tr key={`${item.description}-${index}`} className="border-t border-[var(--hairline)]">
                  <td className="py-2.5 pr-3 text-[var(--body)]">{item.description}</td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-[var(--body)]">
                    {quantityLabel(item.quantity)}
                  </td>
                  <td className="py-2.5 pr-3 text-right tabular-nums text-[var(--body)]">
                    {formatInvoiceMoney(item.unitAmountCents, detail.currency)}
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-[var(--ink)]">
                    {formatInvoiceMoney(item.amountCents, detail.currency)}
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-3 text-[var(--mute)]">
                    No line items.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ----------------------------------------------------------------- totals */}
      <div className="flex justify-end border-t border-[var(--hairline)] pt-4">
        <div className="w-full max-w-[340px]">
          <dl className="space-y-1.5">
            <Row label="Subtotal" value={formatInvoiceMoney(detail.subtotalCents, detail.currency)} />
            {/* A frozen promo code prints even at a $0 discount: the code is part
                of the purchase record, not just the arithmetic. */}
            {promo && (
              <Row
                label={promo.label}
                value={promo.value}
                tone={detail.discountCents > 0 ? BRAND_GREEN : undefined}
              />
            )}
            {detail.taxCents > 0 && (
              <Row label="Tax" value={formatInvoiceMoney(detail.taxCents, detail.currency)} />
            )}
            <div className="!mt-2 border-t border-[var(--hairline)] pt-2">
              <Row
                label={invoiceTotalLabel(detail.kind, detail.status)}
                value={totalValue}
                tone={totalTone}
                strong
              />
            </div>
            {/* Only when it says something the total does not. */}
            {!isCreditNote && detail.amountPaidCents !== detail.totalCents && (
              <Row
                label="Amount paid"
                value={formatInvoiceMoney(detail.amountPaidCents, detail.currency)}
              />
            )}
            {/* Stored positive: this is money returned, not an extra charge. */}
            {detail.amountRefundedCents > 0 && (
              <Row
                label="Refunded"
                value={formatInvoiceMoney(detail.amountRefundedCents, detail.currency)}
                tone={REFUND_COLOR}
              />
            )}
            {detail.credits > 0 && (
              <Row
                label={isCreditNote ? 'Credits reversed' : 'Credits granted'}
                value={
                  isCreditNote
                    ? `-${formatInvoiceCredits(detail.credits)}`
                    : formatInvoiceCredits(detail.credits)
                }
              />
            )}
          </dl>
          {originalInvoiceNumber && (
            <p className="mt-2 text-right text-[12px] text-[var(--mute)]">
              Against invoice {originalInvoiceNumber}
            </p>
          )}
        </div>
      </div>

      {/* The policy answers "do I keep these?". It does NOT qualify a reversal:
          a credit note's credits have already been taken back. */}
      {detail.credits > 0 && !isCreditNote && (
        <p className="mt-4 text-[12px] leading-[1.5] text-[var(--mute)]">{CREDITS_POLICY}</p>
      )}

      {/* ------------------------------------------------------- subscription term */}
      {showSubscription && (
        <section className="mt-5">
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
            Subscription
          </h3>
          <dl className="mt-2 space-y-1.5">
            {detail.periodStart && detail.periodEnd && (
              <Row
                label="Subscription period"
                value={formatInvoicePeriod(detail.periodStart, detail.periodEnd)}
              />
            )}
            {autoRenew ? (
              <>
                {subscriptionEnds && (
                  <Row label="Next billing date" value={formatInvoiceDate(subscriptionEnds)} />
                )}
                <Row label="Automatic renewal" value="Yes" />
              </>
            ) : (
              <>
                {subscriptionEnds && (
                  <Row label="Subscription ends" value={formatInvoiceDate(subscriptionEnds)} />
                )}
                <Row label="Renewal" value="Manual renewal required" />
                <Row label="Automatic renewal" value="No" />
              </>
            )}
          </dl>
          {!autoRenew && (
            <p className="mt-2 text-[12px] leading-[1.5] text-[var(--mute)]">
              {MANUAL_RENEWAL_NOTICE}
            </p>
          )}
        </section>
      )}

      {/* ---------------------------------------------------------------- payment */}
      {detail.payment && (
        <section className="mt-5">
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--mute)]">
            Payment
          </h3>
          <dl className="mt-2 space-y-1.5">
            <Row label="Payment method" value={paymentMethodLabel(detail.payment.provider)} />
            {reference && <Row label="Transaction reference" value={reference} mono />}
            {paymentPaidDate && (
              <Row label="Payment date" value={formatInvoiceDateTime(paymentPaidDate)} />
            )}
            <Row label="Status" value={paymentStatus} />
            {variant === 'admin' && (
              <Row label="Provider (raw)" value={detail.payment.provider} mono />
            )}
          </dl>
        </section>
      )}

      {/* ----------------------------------------------------------------- footer */}
      <footer className="mt-6 border-t border-[var(--hairline)] pt-4 text-[12px] leading-[1.5] text-[var(--mute)]">
        {footerNote && <p>{footerNote}</p>}
        {sellerContacts && <p className={footerNote ? 'mt-1' : ''}>{sellerContacts}</p>}
        <p className={footerNote || sellerContacts ? 'mt-2' : ''}>
          Local payment terms apply.{' '}
          <Link
            href="/terms"
            className="text-[var(--primary-text)] underline underline-offset-2"
          >
            rayucode.com/terms
          </Link>
        </p>
        <p className="mt-1">Terms version: {termsVersion}</p>
      </footer>
    </article>
  )
}
