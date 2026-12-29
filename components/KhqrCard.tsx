'use client'

/**
 * The ABA KHQR card, shown while a QR payment is pending.
 *
 * The teal header, red KHQR strip and white QR body are the bank's own payment
 * branding, so they keep their brand colors (a QR also has to sit on white to
 * scan in dark mode). Everything around them (type, spacing, buttons, radii)
 * uses the console tokens like the rest of the customer UI.
 */
import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Copy } from 'lucide-react'

interface KhqrCardProps {
  /** Merchant / receiver name */
  merchant: string
  /** Amount in main currency (e.g. USD) */
  amount: string
  /** Currency code to display (USD, KHR, etc.) */
  currency: string
  /** The QR payload */
  qrValue: string
  /** QR code size in px */
  qrSize?: number
  /** Optional receiver account number to show below the QR */
  accountNumber?: string
  /** Optional bank name (defaults to "ABA BANK") */
  bankName?: string
  onCancel?: () => void
  onRetry?: () => void
  status?: 'pending' | 'paid' | 'failed'
  /** Public checkout passes its EN/KH switch here; dashboard surfaces stay English. */
  km?: boolean
}

const BAND = '#0a5c6e'

export default function KhqrCard({
  merchant,
  amount,
  currency,
  qrValue,
  qrSize = 200,
  accountNumber,
  bankName = 'ABA BANK',
  onCancel,
  onRetry,
  status = 'pending',
  km = false,
}: KhqrCardProps) {
  const [copied, setCopied] = useState(false)

  async function copyAmount() {
    try {
      await navigator.clipboard.writeText(amount)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard is unavailable (insecure context); the amount stays readable.
    }
  }

  return (
    <div className="mx-auto w-full max-w-[380px] overflow-hidden rounded-lg border border-[var(--hairline)]">
      {/* Top brand header bar */}
      <div className="flex items-center justify-between px-5 py-4" style={{ background: BAND }}>
        <span className="font-sans text-[0.9rem] font-bold uppercase tracking-[0.08em] text-white">
          {bankName}
        </span>
        <span className="font-sans text-[0.75rem] text-white/70">{km ? 'ការទូទាត់ KHQR' : 'KHQR Payment'}</span>
      </div>

      {/* Red label strip */}
      <div className="flex items-center gap-2 bg-[#e31c25] px-5 py-2.5">
        <span className="font-mono text-[0.95rem] font-bold uppercase tracking-[0.06em] text-white">
          KHQR
        </span>
      </div>

      {/* White card body. White is deliberate: a QR must scan in dark mode too. */}
      <div className="flex flex-col items-center bg-white px-6 py-7">
        <div className="mb-5 text-center font-sans text-base font-semibold uppercase tracking-[0.04em] text-[#1a1a2e]">
          {merchant}
        </div>

        <div className="mb-5 w-full border-b border-dashed border-[#c0c0c0]" />

        <div className="mb-5 flex items-center justify-center rounded-lg border border-[#e5e5e5] bg-white p-4">
          <QRCodeSVG value={qrValue} size={qrSize} />
        </div>

        <div className="mb-5 w-full border-b border-dashed border-[#c0c0c0]" />

        <div className="flex items-center gap-2 font-mono text-[1.1rem] font-medium text-[#1a1a2e]">
          <span className="text-[0.85rem]">$</span>
          <span className="tabular-nums">{amount}</span>
          <span className="text-[0.85rem]">{currency}</span>
          <button
            type="button"
            onClick={() => void copyAmount()}
            aria-label={km ? 'ចម្លងចំនួនទឹកប្រាក់' : 'Copy amount'}
            className="ml-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-[#ddd] bg-[#f8f8f8] px-3 text-[13px] font-medium text-[#555] transition-colors hover:bg-[#eee]"
          >
            <Copy size={14} aria-hidden="true" />
            <span className="hidden sm:inline">{copied ? (km ? 'បានចម្លង' : 'Copied') : (km ? 'ចម្លង' : 'Copy')}</span>
          </button>
        </div>

        {accountNumber && (
          <div className="mt-3 font-mono text-[0.82rem] text-[#555]">{km ? 'គណនី៖' : 'Account:'} {accountNumber}</div>
        )}

        {/* Status / actions */}
        <div className="mt-5 w-full">
          {status === 'pending' && (
            <>
              <p className="mb-3.5 hidden text-center text-[13px] leading-[1.5] text-[#888] sm:block">
                {km ? 'កំពុងរង់ចាំការបញ្ជាក់ការទូទាត់ប្រាក់…' : 'Waiting for payment confirmation...'}
              </p>
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex h-9 w-full items-center justify-center rounded-[10px] border border-[#ddd] bg-[#f8f8f8] px-3.5 text-[13px] font-medium text-[#555] transition-colors hover:bg-[#eee]"
                >
                  {km ? 'បោះបង់' : 'Cancel'}
                </button>
              )}
            </>
          )}

          {status === 'paid' && (
            <div className="text-center">
              <div className="mb-2 text-[1.2rem] font-bold text-[var(--primary-text)]">
                {km ? 'ការទូទាត់ប្រាក់ត្រូវបានបញ្ជាក់' : 'Payment confirmed'}
              </div>
              <p className="mb-3.5 hidden text-[13px] leading-[1.5] text-[#666] sm:block">
                {km ? 'សូមអរគុណសម្រាប់ការទូទាត់ប្រាក់របស់អ្នក។' : 'Thank you for your payment.'}
              </p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
                >
                  {km ? 'រួចរាល់' : 'Done'}
                </button>
              )}
            </div>
          )}

          {status === 'failed' && (
            <div className="text-center">
              <div className="mb-2 text-[1.1rem] font-semibold text-[var(--danger)]">
                {km ? 'ការទូទាត់ប្រាក់បរាជ័យ' : 'Payment failed'}
              </div>
              <p className="mb-3.5 hidden text-[13px] leading-[1.5] text-[#666] sm:block">
                {km ? 'មានបញ្ហាបានកើតឡើង។ សូមព្យាយាមម្តងទៀត។' : 'Something went wrong. Please try again.'}
              </p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[var(--primary)] px-3.5 text-[13px] font-medium text-[var(--on-primary-button)] transition-colors hover:bg-[var(--primary-soft)]"
                >
                  {km ? 'ព្យាយាមម្តងទៀត' : 'Try again'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom brand footer */}
      <div
        className="flex items-center justify-center gap-2 px-5 py-3"
        style={{ background: BAND }}
      >
        <span className="font-sans text-[0.8rem] font-bold uppercase tracking-[0.1em] text-white">
          {bankName}
        </span>
        <span className="font-sans text-[0.75rem] text-white/50">{km ? 'ការទូទាត់សុវត្ថិភាព' : 'SECURE PAYMENT'}</span>
      </div>
    </div>
  )
}
