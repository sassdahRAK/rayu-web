import { redirect } from 'next/navigation'

/**
 * `/billing` moved to the signed-in console at `/dashboard/plan` (dashboard
 * migration packet B). This server component only redirects — the checkout,
 * promo claim, payment polling, and receipt flows all live on the new page.
 *
 * The query string is carried through: the Overview page's "Renew Plan" and
 * plan cards deep-link `/billing?plan=<code>`, and the new page pre-selects
 * the plan and scrolls to its checkout from the same parameter.
 */
export default async function BillingRedirect({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const params = await searchParams
  const qs = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string') qs.set(key, value)
    else if (Array.isArray(value)) value.forEach((v) => qs.append(key, v))
  }
  const query = qs.toString()
  redirect(query ? `/dashboard/plan?${query}` : '/dashboard/plan')
}
