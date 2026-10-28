import { redirect } from 'next/navigation'

/**
 * `/billing/invoices/:id` moved to the signed-in console at
 * `/dashboard/invoices/:id` (dashboard migration packet B). The invoice
 * document, PDF download, and ownership-enforced fetch all live there; this
 * page only forwards the id, because `components/billing/BillingPanels`
 * (InvoicesTable) and old bookmarks still point at this URL.
 */
export default async function InvoiceRedirect({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  redirect(`/dashboard/invoices/${encodeURIComponent(id)}`)
}
