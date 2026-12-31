'use client'

/**
 * The billing view: subscription state, both credit balances, and history.
 *
 * # Why this is a component rather than a rewritten page
 *
 * `app/(app)/dashboard/plan/page.tsx` also owns checkout (KHQR rendering, card
 * redirect, promo preview, payment polling), and that machinery is orthogonal to
 * how billing STATE is displayed. Replacing the whole page would mean
 * re-testing checkout to change a balance readout. This section is dropped into
 * the existing page instead, so the two concerns can move independently.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AddonSubscriptionsPanel,
  CreditsPanel,
  InvoicesTable,
  LedgerTable,
  PaygHistoryTable,
  SubscriptionPanel,
} from '@/components/billing/BillingPanels'
import {
  activeAddonSubscriptionsOf,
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
   * Called with the freshly loaded overview (or nothing on failure) so a parent
   * can read fields it needs without issuing a second `/billing/overview` request.
   */
  onOverview?: (overview: BillingOverview | null) => void
  /** Preselect this plan in the page's checkout, ready to pay for another period. */
  onRenew?: (planCode: string, billingInterval?: string) => void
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
  const rootRef = useRef<HTMLDivElement | null>(null)

  // `/dashboard/plan#billing-history` deep link: select the invoices tab once
  // hydrated, then scroll the loaded section into view because the anchor does
  // not exist in the server-rendered loading state.
  useEffect(() => {
    if (typeof window === 'undefined' || window.location.hash !== '#billing-history') return
    setTab('invoices')
  }, [])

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

  useEffect(() => {
    if (!overview) return
    if (typeof window === 'undefined' || window.location.hash !== '#billing-history') return
    const frame = requestAnimationFrame(() => {
      rootRef.current?.scrollIntoView({ block: 'start' })
    })
    return () => cancelAnimationFrame(frame)
  }, [overview])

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
   * `<a download>` and revokes the object URL immediately after (the same pattern
   * the admin CSV export uses). A guard on `downloadingId` stops a double click
   * firing two fetches.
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
    return (
      <p className="m-0 text-[13px] leading-[1.5] text-[var(--mute)]">
        Sign in to see your billing details.
      </p>
    )
  }
  if (error && !overview) {
    return (
      <section id="billing-history" role="alert" className="scroll-mt-24 rounded-[14px] border border-[var(--danger-line)] bg-[var(--danger-tint)] p-4 text-[13px] leading-[1.5]">
        <p className="m-0">Could not load billing: {error}</p>
        <button
          type="button"
          onClick={() => void load()}
          className="mt-2 inline-flex h-11 items-center rounded-lg px-1 font-medium text-[var(--danger)] underline"
        >
          Try again
        </button>
      </section>
    )
  }
  if (!overview) {
    return (
      <p id="billing-history" className="m-0 scroll-mt-24 text-[13px] leading-[1.5] text-[var(--mute)]">Loading billing…</p>
    )
  }

  return (
    <div ref={rootRef} id="billing-history" className="scroll-mt-24 space-y-5">
      {notice && (
        <div role="status" className="rounded-[12px] border border-[var(--success-line)] bg-[var(--success-tint)] p-3.5 text-[13px] leading-[1.5] text-[var(--success)]">
          {notice}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-[12px] border border-[var(--danger-line)] bg-[var(--danger-tint)] p-3.5 text-[13px] leading-[1.5] text-[var(--danger)]">
          {error}
        </div>
      )}

      {/* A team buyer's PERSONAL subscription below stays Free by design. The
          team plan is what they hold and what the gateway bills, so without this
          banner the page read "Free" to someone who just paid for Team Max. */}
      {overview.team && (
        <div className="rounded-[14px] border border-[var(--primary-line)] bg-[var(--primary-tint)] p-4 text-[13px] leading-[1.5] text-[var(--primary-text)]">
          <strong>{overview.team.planName}</strong> is active via your team
          {overview.team.periodEnd
            ? ` until ${new Date(overview.team.periodEnd).toLocaleDateString()}`
            : ''}
          . Hosted usage is billed to the team&apos;s shared pool. The personal
          subscription below is separate.
        </div>
      )}

      <SubscriptionPanel
        overview={overview}
        busy={busy}
        onCancel={() =>
          void run(
            () => billingApi.cancel(token, overview.subscription.id ?? undefined),
            'Your plan will end at the period end.',
          )
        }
        onReactivate={() =>
          void run(
            () => billingApi.reactivate(token, overview.subscription.id ?? undefined),
            'Your plan will stay active.',
          )
        }
        onCancelPendingChange={() =>
          void run(
            () => billingApi.cancelPlanChange(token, overview.subscription.id ?? undefined),
            'The scheduled plan change was cancelled.',
          )
        }
        onRenew={() =>
          onRenew?.(overview.subscription.planCode, overview.subscription.billingInterval)
        }
      />

      <AddonSubscriptionsPanel
        addons={activeAddonSubscriptionsOf(overview)}
        token={token}
        busy={busy}
        onCancel={(subscriptionId) =>
          void run(
            () => billingApi.cancel(token, subscriptionId),
            'Your add-on will end at the period end. Your base plan is unchanged.',
          )
        }
        onReactivate={(subscriptionId) =>
          void run(
            () => billingApi.reactivate(token, subscriptionId),
            'Your add-on will stay active.',
          )
        }
        onCancelPendingChange={(subscriptionId) =>
          void run(
            () => billingApi.cancelPlanChange(token, subscriptionId),
            'The scheduled add-on plan change was cancelled.',
          )
        }
        onRenew={(planCode, billingInterval) => onRenew?.(planCode, billingInterval)}
        onRefresh={() => load()}
      />

      <CreditsPanel
        credits={overview.credits}
        addonCount={activeAddonSubscriptionsOf(overview).length}
      />

      <section className="rounded-[14px] border border-[var(--hairline)] bg-[var(--canvas-soft)] p-4 sm:p-5">
        <div className="flex flex-wrap gap-5 border-b border-[var(--hairline)]">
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
              className={`relative -mb-px h-11 px-0.5 text-[12.5px] transition-colors ${
                tab === id
                  ? 'font-medium text-[var(--ink-strong)]'
                  : 'text-[var(--mute)] hover:text-[var(--ink)]'
              }`}
            >
              {label}
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 -bottom-px h-0.5 rounded-full ${
                  tab === id ? 'bg-[var(--primary)]' : 'bg-transparent'
                }`}
              />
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
        Shown deliberately during the migration: while the billing source is not
        the new one, these figures come from the new engine but the old one is
        still the one being believed, so support needs to know which is which.
      */}
      {overview.authority !== 'v2' && (
        <p className="text-[12.5px] leading-[1.5] text-[var(--mute)]">
          Billing is still moving to the new system. Some figures may change.
        </p>
      )}
    </div>
  )
}
