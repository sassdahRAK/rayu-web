'use client'

/**
 * The v2 billing view: subscription state, both credit balances, and history.
 *
 * # Why this is a component rather than a rewritten page
 *
 * `app/(app)/dashboard/plan/page.tsx` also owns checkout — KHQR rendering, Stripe redirect,
 * promo preview, payment polling — and that machinery is orthogonal to how billing
 * STATE is displayed. Replacing the whole page would mean re-testing checkout to change
 * a balance readout. This section is dropped into the existing page instead, so the two
 * concerns can move independently.
 */
import { useCallback, useEffect, useState } from 'react'
import {
  CreditsPanel,
  InvoicesTable,
  LedgerTable,
  PaygHistoryTable,
  SubscriptionPanel,
} from '@/components/billing/BillingPanels'
import {
  billingApi,
  downloadInvoicePdf,
  type BillingOverview,
  type InvoiceRow,
  type LedgerRowV2,
  type PaygHistoryRow,
} from '@/lib/billingApi'
import { saveBlob } from '@/lib/download'

type Tab = 'ledger' | 'purchases' | 'invoices'

export default function BillingOverviewSection({
  token,
  refreshKey = 0,
  onOverview,
  onRenew,
}: {
  token: string | null
  refreshKey?: number
  /**
   * Called with the freshly-loaded overview (or nothing on failure) so a parent can
   * read fields it needs without issuing a second `/billing/overview` request.
   */
  onOverview?: (overview: BillingOverview | null) => void
  /** Preselect this plan in the page's checkout, ready to pay for another period. */
  onRenew?: (planCode: string) => void
}) {
  const [overview, setOverview] = useState<BillingOverview | null>(null)
  const [ledger, setLedger] = useState<LedgerRowV2[]>([])
  const [purchases, setPurchases] = useState<PaygHistoryRow[]>([])
  const [invoices, setInvoices] = useState<InvoiceRow[]>([])
  const [tab, setTab] = useState<Tab>('ledger')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [downloadingId, setDownloadingId] = useState<number | null>(null)

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!token) return
      try {
        // Fetched together: the page is useless with only some of it, so a partial
        // render would just show numbers that disagree with each other.
        const [o, l, p, i] = await Promise.all([
          billingApi.overview(token, signal),
          billingApi.ledger(token, 50, signal),
          billingApi.paygHistory(token, 50, signal),
          billingApi.invoices(token, 25, signal),
        ])
        setOverview(o)
        setLedger(l.rows)
        setPurchases(p.rows)
        setInvoices(i.rows)
        setError(null)
        onOverview?.(o)
      } catch (e) {
        if ((e as Error).name === 'AbortError') return
        setError((e as Error).message)
      }
    },
    [token, onOverview],
  )

  useEffect(() => {
    const ac = new AbortController()
    void load(ac.signal)
    return () => ac.abort()
  }, [load, refreshKey])

  /**
   * Run a mutation, then RELOAD rather than patching local state.
   *
   * A plan change or cancellation can move several things at once (status, pending
   * plan, and sometimes credit), so reconstructing the new state in the client would
   * be guesswork that drifts from the server. One extra fetch is cheaper than a wrong
   * balance.
   */
  const run = useCallback(
    async (fn: () => Promise<unknown>, fallbackNotice: string) => {
      setBusy(true)
      setError(null)
      setNotice(null)
      try {
        const r = (await fn()) as { message?: string } | undefined
        setNotice(r?.message ?? fallbackNotice)
        await load()
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setBusy(false)
      }
    },
    [load],
  )

  /**
   * Download one invoice as a PDF.
   *
   * The blob is handed to the shared `saveBlob` helper, which clicks a synthetic
   * `<a download>` and revokes the object URL immediately after — the same
   * pattern the admin CSV export uses. A guard on `downloadingId` stops a
   * double-click firing two fetches.
   */
  const handleDownload = useCallback(
    async (invoice: InvoiceRow) => {
      if (!token || downloadingId != null) return
      setError(null)
      setNotice(null)
      setDownloadingId(invoice.id)
      try {
        const blob = await downloadInvoicePdf(token, invoice.id)
        saveBlob(blob, `${invoice.number}.pdf`)
        setNotice(`Receipt ${invoice.number} downloaded.`)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setDownloadingId(null)
      }
    },
    [token, downloadingId],
  )

  if (!token) {
    return <p className="text-sm opacity-60">Sign in to see your billing details.</p>
  }
  if (error && !overview) {
    return (
      <div className="rounded border border-red-500/40 bg-red-500/10 p-4 text-sm">
        <p>Could not load billing: {error}</p>
        <button type="button" onClick={() => void load()} className="mt-2 underline">
          Try again
        </button>
      </div>
    )
  }
  if (!overview) return <p className="text-sm opacity-50">Loading billing…</p>

  return (
    <div className="space-y-5">
      {notice && (
        <div className="rounded border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded border border-red-500/40 bg-red-500/10 p-3 text-sm">{error}</div>
      )}

      {/* A team buyer's PERSONAL subscription below stays Free by design — the
          team plan is what they hold and what the gateway bills. Without this
          banner the page read "Free" to someone who just paid for Team Max. */}
      {overview.team && (
        <div className="rounded-lg border border-[var(--primary-line)] bg-[var(--primary-tint)] p-4 text-sm text-[var(--primary-text)]">
          <strong>{overview.team.planName}</strong> is active via your team
          {overview.team.periodEnd
            ? ` until ${new Date(overview.team.periodEnd).toLocaleDateString()}`
            : ''}
          . Hosted usage is billed to the team&apos;s shared pool; the personal
          subscription below is separate.
        </div>
      )}

      <SubscriptionPanel
        overview={overview}
        busy={busy}
        onCancel={() =>
          void run(() => billingApi.cancel(token), 'Your plan will end at the period end.')
        }
        onReactivate={() =>
          void run(() => billingApi.reactivate(token), 'Your plan will stay active.')
        }
        onCancelPendingChange={() =>
          void run(
            () => billingApi.cancelPlanChange(token),
            'The scheduled plan change was cancelled.',
          )
        }
        onRenew={() => onRenew?.(overview.subscription.planCode)}
      />

      <CreditsPanel credits={overview.credits} />

      <section className="rounded-lg border border-[var(--hairline)] bg-[var(--canvas-soft)] p-5">
        <div className="flex flex-wrap gap-1 border-b border-[var(--hairline)] pb-3 text-sm">
          {(
            [
              ['ledger', 'Credit activity'],
              ['purchases', 'Purchases'],
              ['invoices', 'Invoices'],
            ] as Array<[Tab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className={`rounded px-3 py-1 transition-colors ${
                tab === id
                  ? 'bg-[var(--canvas-3)] font-medium text-[var(--ink-strong)]'
                  : 'text-[var(--mute)] hover:text-[var(--ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="mt-4">
          {tab === 'ledger' && <LedgerTable rows={ledger} />}
          {tab === 'purchases' && <PaygHistoryTable rows={purchases} />}
          {tab === 'invoices' && (
            <InvoicesTable rows={invoices} onDownload={handleDownload} />
          )}
        </div>
      </section>

      {/*
        Surfaced deliberately during the migration: while the authority is 'legacy' or
        'shadow' these figures come from the new engine but the old one is still the
        one being believed, so a support conversation needs to know which is which.
      */}
      {overview.authority !== 'v2' && (
        <p className="text-xs opacity-40">
          Billing engine: {overview.authority} (migration in progress)
        </p>
      )}
    </div>
  )
}
